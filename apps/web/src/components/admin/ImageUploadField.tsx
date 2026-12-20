import { For, Show, createMemo, createSignal, createUniqueId } from "solid-js";
import type { LocalizedText } from "../../content/journeys/types";
import type { MediaImage } from "../../content/media";
import type { Locale } from "../../i18n";
import type { AdminMediaAssetDto } from "./types";

export interface ImageUploadFieldProps {
  readonly value: MediaImage | undefined;
  readonly onChange: (next: MediaImage | undefined) => void;
  readonly label: string;
  readonly description?: string;
  readonly fallbackPreviewUrl?: string;
  readonly allowAltText?: boolean;
  readonly showReset?: boolean;
  readonly onReset?: () => void;
  readonly disabled?: boolean;
  readonly onUploaded?: (asset: AdminMediaAssetDto) => void;
}

const ACCEPTED_IMAGE_TYPES = "image/webp,image/jpeg,image/png,image/avif";

const ALT_LOCALES: readonly { readonly locale: Locale; readonly label: string }[] = [
  { locale: "en", label: "EN" },
  { locale: "zh-Hans", label: "简体中文" },
  { locale: "zh-Hant", label: "繁體中文" },
];

async function extractErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string; message?: string };
    return body.error ?? body.message ?? fallback;
  } catch {
    return fallback;
  }
}

function formatFileSize(bytes: number): string {
  const intFmt = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 });
  const decFmt = new Intl.NumberFormat(undefined, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  if (!Number.isFinite(bytes) || bytes < 0) {
    return `${intFmt.format(0)}\u00A0B`;
  }
  if (bytes < 1024) {
    return `${intFmt.format(bytes)}\u00A0B`;
  }
  const kb = bytes / 1024;
  if (kb < 1024) {
    return `${intFmt.format(Math.round(kb))}\u00A0KB`;
  }
  return `${decFmt.format(kb / 1024)}\u00A0MB`;
}

function normalizeAlt(alt: LocalizedText | undefined): LocalizedText | undefined {
  if (!alt) {
    return undefined;
  }
  const hasAny =
    alt.en.trim().length > 0 ||
    alt["zh-Hans"].trim().length > 0 ||
    alt["zh-Hant"].trim().length > 0;
  return hasAny ? alt : undefined;
}

export function ImageUploadField(props: ImageUploadFieldProps) {
  const fieldId = createUniqueId();
  let fileInputRef: HTMLInputElement | undefined;

  const [uploading, setUploading] = createSignal(false);
  const [uploadError, setUploadError] = createSignal<string | null>(null);
  const [uploadNotice, setUploadNotice] = createSignal<string | null>(null);

  const [libraryOpen, setLibraryOpen] = createSignal(false);
  const [libraryLoading, setLibraryLoading] = createSignal(false);
  const [libraryError, setLibraryError] = createSignal<string | null>(null);
  const [libraryAssets, setLibraryAssets] = createSignal<readonly AdminMediaAssetDto[]>([]);

  const previewUrl = createMemo(() => props.value?.url?.trim() || props.fallbackPreviewUrl || "");
  const isShowingFallback = createMemo(
    () => !props.value?.url?.trim() && Boolean(props.fallbackPreviewUrl),
  );
  const hasAltText = createMemo(() => Boolean(normalizeAlt(props.value?.alt)));

  const fetchLibrary = async (): Promise<void> => {
    setLibraryLoading(true);
    setLibraryError(null);

    try {
      const response = await fetch("/api/admin/media", {
        credentials: "same-origin",
        headers: { Accept: "application/json" },
      });

      if (!response.ok) {
        const message = await extractErrorMessage(
          response,
          `Failed to load media library (HTTP ${response.status}).`,
        );
        setLibraryError(message);
        return;
      }

      const data = (await response.json()) as { assets?: AdminMediaAssetDto[] };
      setLibraryAssets(data.assets ?? []);
    } catch (error) {
      setLibraryError(error instanceof Error ? error.message : "Unable to load media library.");
    } finally {
      setLibraryLoading(false);
    }
  };

  const handleToggleLibrary = (): void => {
    const nextOpen = !libraryOpen();
    setLibraryOpen(nextOpen);
    if (nextOpen) {
      void fetchLibrary();
    }
  };

  const handleSelectAsset = (asset: AdminMediaAssetDto): void => {
    const existingAlt = normalizeAlt(props.value?.alt);
    props.onChange({
      url: asset.url,
      key: asset.key,
      ...(existingAlt ? { alt: existingAlt } : {}),
    });
    setUploadError(null);
    setUploadNotice(null);
    setLibraryOpen(false);
  };

  const handleFileChange = async (event: Event): Promise<void> => {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file || uploading()) {
      return;
    }

    setUploading(true);
    setUploadError(null);
    setUploadNotice(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/admin/media", {
        method: "POST",
        credentials: "same-origin",
        headers: { Accept: "application/json" },
        body: formData,
      });

      if (!response.ok) {
        const message = await extractErrorMessage(
          response,
          `Upload failed (HTTP ${response.status}).`,
        );
        setUploadError(message);
        return;
      }

      const data = (await response.json()) as { asset?: AdminMediaAssetDto };
      if (!data.asset) {
        setUploadError("Upload succeeded but server returned no asset metadata.");
        return;
      }

      const existingAlt = normalizeAlt(props.value?.alt);
      props.onChange({
        url: data.asset.url,
        key: data.asset.key,
        ...(existingAlt ? { alt: existingAlt } : {}),
      });
      setLibraryAssets((prev) => [data.asset!, ...prev.filter((a) => a.key !== data.asset!.key)]);
      setUploadNotice(`Uploaded ${data.asset.originalName ?? data.asset.key}.`);
      props.onUploaded?.(data.asset);
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : "Unable to upload image.");
    } finally {
      input.value = "";
      setUploading(false);
    }
  };

  const handleUrlInput = (nextUrl: string): void => {
    setUploadError(null);
    const trimmed = nextUrl.trim();
    if (!trimmed) {
      props.onChange(undefined);
      return;
    }

    const existingAlt = normalizeAlt(props.value?.alt);
    const keepKey = props.value?.url === trimmed ? props.value.key : undefined;
    props.onChange({
      url: trimmed,
      ...(keepKey ? { key: keepKey } : {}),
      ...(existingAlt ? { alt: existingAlt } : {}),
    });
  };

  const handleAltInput = (locale: Locale, text: string): void => {
    const currentUrl = props.value?.url?.trim();
    if (!currentUrl) {
      return;
    }

    const currentAlt: LocalizedText = props.value?.alt ?? {
      en: "",
      "zh-Hans": "",
      "zh-Hant": "",
    };

    const nextAlt: LocalizedText = {
      ...currentAlt,
      [locale]: text,
    };

    const normalized = normalizeAlt(nextAlt);
    props.onChange({
      url: currentUrl,
      ...(props.value?.key ? { key: props.value.key } : {}),
      ...(props.value?.srcSet ? { srcSet: props.value.srcSet } : {}),
      ...(normalized ? { alt: normalized } : {}),
    });
  };

  const handleRemove = (): void => {
    setUploadError(null);
    setUploadNotice(null);
    props.onChange(undefined);
  };

  return (
    <div class="admin-image-field">
      <div class="admin-image-field__header">
        <div>
          <span class="admin-label">{props.label}</span>
          <Show when={props.description}>
            {(desc) => <p class="admin-hint admin-image-field__desc">{desc()}</p>}
          </Show>
        </div>
      </div>

      <div class="admin-image-field__body">
        <div class="admin-image-field__preview">
          <Show
            when={previewUrl()}
            fallback={
              <div class="admin-image-field__placeholder">
                <span>No image selected</span>
              </div>
            }
          >
            {(src) => (
              <img
                class="admin-image-field__thumb"
                src={src()}
                alt={props.value?.alt?.en || props.label}
                width={320}
                height={240}
                loading="lazy"
                decoding="async"
              />
            )}
          </Show>
          <Show when={isShowingFallback()}>
            <span class="admin-badge admin-badge--draft admin-image-field__fallback-badge">
              Default preview
            </span>
          </Show>
        </div>

        <div class="admin-image-field__controls">
          <div class="admin-image-field__actions">
            <input
              ref={(el) => {
                fileInputRef = el;
              }}
              id={`${fieldId}-file`}
              type="file"
              accept={ACCEPTED_IMAGE_TYPES}
              class="sr-only"
              aria-label={`Upload ${props.label}`}
              disabled={props.disabled || uploading()}
              onChange={(event) => void handleFileChange(event)}
            />
            <button
              type="button"
              class="admin-btn admin-btn--secondary admin-btn--sm"
              disabled={props.disabled || uploading()}
              onClick={() => fileInputRef?.click()}
            >
              {uploading() ? "Uploading…" : "Upload Image"}
            </button>

            <button
              type="button"
              class="admin-btn admin-btn--secondary admin-btn--sm"
              aria-expanded={libraryOpen() ? "true" : "false"}
              aria-controls={`${fieldId}-library`}
              disabled={props.disabled}
              onClick={handleToggleLibrary}
            >
              {libraryOpen() ? "Close Library" : "Choose from Library"}
            </button>

            <Show when={props.value?.url && !props.showReset}>
              <button
                type="button"
                class="admin-btn admin-btn--ghost admin-btn--sm"
                disabled={props.disabled || uploading()}
                onClick={handleRemove}
              >
                Remove
              </button>
            </Show>

            <Show when={props.showReset && props.onReset}>
              <button
                type="button"
                class="admin-btn admin-btn--ghost admin-btn--sm"
                disabled={props.disabled || uploading()}
                onClick={() => props.onReset?.()}
              >
                Reset to Default
              </button>
            </Show>
          </div>

          <label class="admin-field" for={`${fieldId}-url`}>
            <span class="admin-label">Image URL</span>
            <input
              id={`${fieldId}-url`}
              name={`${fieldId}-url`}
              type="url"
              inputmode="url"
              spellcheck={false}
              autocomplete="off"
              class="admin-input"
              placeholder="/images/… or https://…"
              disabled={props.disabled || uploading()}
              value={props.value?.url ?? ""}
              onInput={(event) => handleUrlInput(event.currentTarget.value)}
            />
          </label>

          <Show when={uploadError()}>
            {(message) => (
              <p class="admin-field-error" role="alert">
                {message()}
              </p>
            )}
          </Show>

          <Show when={uploadNotice()}>
            {(message) => (
              <output class="admin-hint" aria-live="polite">
                {message()}
              </output>
            )}
          </Show>
        </div>
      </div>

      <Show when={libraryOpen()}>
        <section
          id={`${fieldId}-library`}
          class="admin-image-library-picker"
          aria-label={`Media library for ${props.label}`}
        >
          <div class="admin-image-library-picker__header">
            <span class="admin-label">Select from Media Library</span>
            <button
              type="button"
              class="admin-btn admin-btn--ghost admin-btn--sm"
              disabled={libraryLoading()}
              onClick={() => void fetchLibrary()}
            >
              {libraryLoading() ? "Loading…" : "Refresh"}
            </button>
          </div>

          <Show when={libraryError()}>
            {(message) => (
              <p class="admin-field-error" role="alert">
                {message()}
              </p>
            )}
          </Show>

          <Show
            when={!libraryLoading()}
            fallback={<p class="admin-hint">Loading media library…</p>}
          >
            <Show
              when={libraryAssets().length > 0}
              fallback={
                <p class="admin-hint">
                  No uploaded images in the media library yet. Use &ldquo;Upload Image&rdquo; to add
                  one.
                </p>
              }
            >
              <div class="admin-image-library-picker__grid">
                <For each={libraryAssets()}>
                  {(asset) => {
                    const isSelected = () =>
                      props.value?.key === asset.key || props.value?.url === asset.url;
                    return (
                      <button
                        type="button"
                        class={
                          isSelected()
                            ? "admin-library-pick-card admin-library-pick-card--selected"
                            : "admin-library-pick-card"
                        }
                        aria-pressed={isSelected() ? "true" : "false"}
                        onClick={() => handleSelectAsset(asset)}
                      >
                        <img
                          class="admin-library-pick-card__img"
                          src={asset.url}
                          alt={asset.originalName ?? asset.key}
                          width={240}
                          height={180}
                          loading="lazy"
                          decoding="async"
                        />
                        <span class="admin-library-pick-card__name">
                          {asset.originalName ?? asset.key}
                        </span>
                        <span class="admin-library-pick-card__meta">
                          {formatFileSize(asset.size)}
                        </span>
                      </button>
                    );
                  }}
                </For>
              </div>
            </Show>
          </Show>
        </section>
      </Show>

      <Show when={props.allowAltText}>
        <details class="admin-advanced-panel admin-advanced-panel--compact">
          <summary class="admin-advanced-panel__summary">
            Alt Text (EN / 简体中文 / 繁體中文){hasAltText() ? " · Configured" : ""}
          </summary>
          <div class="admin-advanced-panel__body">
            <Show
              when={props.value?.url}
              fallback={
                <p class="admin-hint">
                  Upload or select an image first to configure localized alt text.
                </p>
              }
            >
              <div class="admin-form-grid">
                <For each={ALT_LOCALES}>
                  {(entry) => (
                    <div class="admin-field">
                      <label class="admin-label" for={`${fieldId}-alt-${entry.locale}`}>
                        Alt Text ({entry.label})
                      </label>
                      <input
                        id={`${fieldId}-alt-${entry.locale}`}
                        name={`${fieldId}-alt-${entry.locale}`}
                        type="text"
                        autocomplete="off"
                        class="admin-input"
                        disabled={props.disabled}
                        placeholder={`Describe ${props.label.toLowerCase()} in ${entry.label}…`}
                        value={props.value?.alt?.[entry.locale] ?? ""}
                        onInput={(event) => handleAltInput(entry.locale, event.currentTarget.value)}
                      />
                    </div>
                  )}
                </For>
              </div>
            </Show>
          </div>
        </details>
      </Show>
    </div>
  );
}

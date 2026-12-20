import { isServer } from "@solidjs/web";
import { For, Show, createEffect, createMemo, createSignal } from "solid-js";
import type { MediaImage, SiteMediaSlotGroup, SiteMediaSlotId } from "../../content/media";
import { ImageUploadField } from "./ImageUploadField";
import type { AdminMediaAssetDto, AdminSiteMediaSlotDto } from "./types";

const ACCEPTED_IMAGE_TYPES = "image/webp,image/jpeg,image/png,image/avif";

const SITE_MEDIA_GROUPS: readonly {
  readonly group: SiteMediaSlotGroup;
  readonly title: string;
  readonly subtitle: string;
}[] = [
  {
    group: "home",
    title: "Home",
    subtitle: "Hero banner, featured journey highlight, and four editorial pillars.",
  },
  {
    group: "experiences",
    title: "Experiences",
    subtitle: "Editorial imagery across the four Experiences page sections.",
  },
  {
    group: "about",
    title: "About",
    subtitle: "Editorial feature photography on the About page.",
  },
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

interface SiteMediaSlotCardProps {
  readonly slot: AdminSiteMediaSlotDto;
  readonly onUpdated: (slot: AdminSiteMediaSlotDto) => void;
  readonly onAssetUploaded: (asset: AdminMediaAssetDto) => void;
}

function SiteMediaSlotCard(props: SiteMediaSlotCardProps) {
  const [draft, setDraft] = createSignal<MediaImage | undefined>(undefined);
  const [saving, setSaving] = createSignal(false);
  const [resetting, setResetting] = createSignal(false);
  const [confirmReset, setConfirmReset] = createSignal(false);
  const [statusMessage, setStatusMessage] = createSignal<string | null>(null);
  const [errorMessage, setErrorMessage] = createSignal<string | null>(null);

  createEffect(
    () => props.slot,
    (slot) => {
      setDraft(slot.image);
    },
  );

  const handleSave = async (): Promise<void> => {
    const current = draft();
    const imageUrl = current?.url?.trim() ?? "";
    if (!imageUrl || saving() || resetting()) {
      return;
    }

    setSaving(true);
    setStatusMessage(null);
    setErrorMessage(null);

    try {
      const response = await fetch(`/api/admin/site-media/${encodeURIComponent(props.slot.slot)}`, {
        method: "PUT",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          imageUrl,
          imageKey: current?.key ?? null,
          alt: current?.alt ?? null,
        }),
      });

      if (!response.ok) {
        const message = await extractErrorMessage(
          response,
          `Failed to save slot (HTTP ${response.status}).`,
        );
        setErrorMessage(message);
        return;
      }

      const data = (await response.json()) as { slot?: AdminSiteMediaSlotDto };
      if (data.slot) {
        props.onUpdated(data.slot);
      }
      setStatusMessage("Slot image saved.");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Unable to save slot image.");
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async (): Promise<void> => {
    if (saving() || resetting()) {
      return;
    }

    setResetting(true);
    setStatusMessage(null);
    setErrorMessage(null);

    try {
      const response = await fetch(`/api/admin/site-media/${encodeURIComponent(props.slot.slot)}`, {
        method: "DELETE",
        credentials: "same-origin",
        headers: { Accept: "application/json" },
      });

      if (!response.ok) {
        const message = await extractErrorMessage(
          response,
          `Failed to reset slot (HTTP ${response.status}).`,
        );
        setErrorMessage(message);
        return;
      }

      const data = (await response.json()) as { slot?: AdminSiteMediaSlotDto };
      if (data.slot) {
        props.onUpdated(data.slot);
      }
      setConfirmReset(false);
      setStatusMessage("Slot reset to default image.");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Unable to reset slot image.");
    } finally {
      setResetting(false);
    }
  };

  return (
    <article class="admin-site-media-card">
      <div class="admin-site-media-card__header">
        <div>
          <h4 class="admin-site-media-card__title">{props.slot.label}</h4>
          <p class="admin-hint">{props.slot.description}</p>
        </div>
        <span
          class={
            props.slot.isCustomized
              ? "admin-badge admin-badge--published"
              : "admin-badge admin-badge--draft"
          }
        >
          {props.slot.isCustomized ? "Customized" : "Default"}
        </span>
      </div>

      <ImageUploadField
        label={props.slot.label}
        value={draft()}
        onChange={(next) => {
          setDraft(next);
          setStatusMessage(null);
          setErrorMessage(null);
        }}
        fallbackPreviewUrl={props.slot.defaultImage.url}
        allowAltText
        disabled={saving() || resetting()}
        onUploaded={props.onAssetUploaded}
      />

      <div class="admin-site-media-card__footer">
        <div class="admin-site-media-card__actions">
          <button
            type="button"
            class="admin-btn admin-btn--primary admin-btn--sm"
            disabled={saving() || resetting() || !draft()?.url?.trim()}
            onClick={() => void handleSave()}
          >
            {saving() ? "Saving…" : "Save Slot"}
          </button>

          <Show when={props.slot.isCustomized}>
            <Show
              when={confirmReset()}
              fallback={
                <button
                  type="button"
                  class="admin-btn admin-btn--secondary admin-btn--sm"
                  disabled={saving() || resetting()}
                  onClick={() => setConfirmReset(true)}
                >
                  Reset to Default
                </button>
              }
            >
              <fieldset
                class="admin-confirm"
                aria-label={`Confirm reset of ${props.slot.label} to default image`}
              >
                <span>Reset to default?</span>
                <button
                  type="button"
                  class="admin-btn admin-btn--danger admin-btn--sm"
                  disabled={resetting()}
                  onClick={() => void handleReset()}
                >
                  {resetting() ? "Resetting…" : "Confirm Reset"}
                </button>
                <button
                  type="button"
                  class="admin-btn admin-btn--secondary admin-btn--sm"
                  disabled={resetting()}
                  onClick={() => setConfirmReset(false)}
                >
                  Cancel
                </button>
              </fieldset>
            </Show>
          </Show>
        </div>

        <Show when={statusMessage()}>
          {(message) => (
            <output class="admin-slot-feedback admin-slot-feedback--success" aria-live="polite">
              {message()}
            </output>
          )}
        </Show>

        <Show when={errorMessage()}>
          {(message) => (
            <div class="admin-slot-feedback admin-slot-feedback--error" role="alert">
              {message()}
            </div>
          )}
        </Show>
      </div>
    </article>
  );
}

export function MediaManager() {
  let libraryFileInputRef: HTMLInputElement | undefined;

  // Site media state
  const [slots, setSlots] = createSignal<readonly AdminSiteMediaSlotDto[]>([]);
  const [slotsLoading, setSlotsLoading] = createSignal(true);
  const [slotsError, setSlotsError] = createSignal<string | null>(null);

  // Media library state
  const [assets, setAssets] = createSignal<readonly AdminMediaAssetDto[]>([]);
  const [libraryLoading, setLibraryLoading] = createSignal(true);
  const [libraryError, setLibraryError] = createSignal<string | null>(null);
  const [libraryStatus, setLibraryStatus] = createSignal<string | null>(null);
  const [uploadingAsset, setUploadingAsset] = createSignal(false);
  const [confirmDeleteKey, setConfirmDeleteKey] = createSignal<string | null>(null);
  const [deletingKey, setDeletingKey] = createSignal<string | null>(null);
  const [copiedKey, setCopiedKey] = createSignal<string | null>(null);

  const slotMap = createMemo(() => {
    const map = new Map<SiteMediaSlotId, AdminSiteMediaSlotDto>();
    for (const slot of slots()) {
      map.set(slot.slot, slot);
    }
    return map;
  });

  const slotIdsByGroup = createMemo(() => {
    const grouped: Record<SiteMediaSlotGroup, SiteMediaSlotId[]> = {
      home: [],
      experiences: [],
      about: [],
    };
    for (const slot of slots()) {
      grouped[slot.group].push(slot.slot);
    }
    return grouped;
  });

  const loadSiteMedia = async (): Promise<void> => {
    setSlotsLoading(true);
    setSlotsError(null);

    try {
      const response = await fetch("/api/admin/site-media", {
        credentials: "same-origin",
        headers: { Accept: "application/json" },
      });

      if (!response.ok) {
        const message = await extractErrorMessage(
          response,
          `Failed to load site images (HTTP ${response.status}).`,
        );
        setSlotsError(message);
        return;
      }

      const data = (await response.json()) as { slots?: AdminSiteMediaSlotDto[] };
      setSlots(data.slots ?? []);
    } catch (error) {
      setSlotsError(error instanceof Error ? error.message : "Unable to load site images.");
    } finally {
      setSlotsLoading(false);
    }
  };

  const loadMediaLibrary = async (): Promise<void> => {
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
      setAssets(data.assets ?? []);
    } catch (error) {
      setLibraryError(error instanceof Error ? error.message : "Unable to load media library.");
    } finally {
      setLibraryLoading(false);
    }
  };

  createEffect(
    () => !isServer,
    (isClient) => {
      if (!isClient || typeof window === "undefined") {
        return;
      }
      void loadSiteMedia();
      void loadMediaLibrary();
    },
  );

  const handleSlotUpdated = (updated: AdminSiteMediaSlotDto): void => {
    setSlots((prev) => prev.map((entry) => (entry.slot === updated.slot ? updated : entry)));
  };

  const handleAssetPrepend = (asset: AdminMediaAssetDto): void => {
    setAssets((prev) => [asset, ...prev.filter((entry) => entry.key !== asset.key)]);
  };

  const handleLibraryUpload = async (event: Event): Promise<void> => {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file || uploadingAsset()) {
      return;
    }

    setUploadingAsset(true);
    setLibraryError(null);
    setLibraryStatus(null);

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
        setLibraryError(message);
        return;
      }

      const data = (await response.json()) as { asset?: AdminMediaAssetDto };
      if (!data.asset) {
        setLibraryError("Upload succeeded but server returned no asset metadata.");
        return;
      }

      handleAssetPrepend(data.asset);
      setLibraryStatus(`Uploaded ${data.asset.originalName ?? data.asset.key} to media library.`);
    } catch (error) {
      setLibraryError(error instanceof Error ? error.message : "Unable to upload image.");
    } finally {
      input.value = "";
      setUploadingAsset(false);
    }
  };

  const handleDeleteAsset = async (key: string): Promise<void> => {
    if (deletingKey()) {
      return;
    }

    setDeletingKey(key);
    setLibraryError(null);
    setLibraryStatus(null);

    try {
      const response = await fetch(`/api/admin/media/${encodeURIComponent(key)}`, {
        method: "DELETE",
        credentials: "same-origin",
        headers: { Accept: "application/json" },
      });

      if (!response.ok) {
        const message = await extractErrorMessage(
          response,
          `Failed to delete asset (HTTP ${response.status}).`,
        );
        setLibraryError(message);
        return;
      }

      setAssets((prev) => prev.filter((entry) => entry.key !== key));
      setConfirmDeleteKey(null);
      setLibraryStatus(`Deleted ${key} from media library.`);
    } catch (error) {
      setLibraryError(error instanceof Error ? error.message : "Unable to delete asset.");
    } finally {
      setDeletingKey(null);
    }
  };

  const handleCopyUrl = async (asset: AdminMediaAssetDto): Promise<void> => {
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(asset.url);
      }
      setCopiedKey(asset.key);
      setTimeout(() => {
        setCopiedKey((current) => (current === asset.key ? null : current));
      }, 2000);
    } catch {
      setLibraryError("Unable to copy URL to clipboard.");
    }
  };

  return (
    <div class="admin-media-manager">
      {/* Section 1: Site Images */}
      <section class="admin-section" aria-labelledby="site-images-heading">
        <div class="admin-section__header">
          <div>
            <h2 id="site-images-heading" class="admin-section__title">
              Site Images
            </h2>
            <p class="admin-section__subtitle">
              Override default photography across Home, Experiences, and About pages.
            </p>
          </div>
          <button
            type="button"
            class="admin-btn admin-btn--secondary admin-btn--sm"
            disabled={slotsLoading()}
            onClick={() => void loadSiteMedia()}
          >
            {slotsLoading() ? "Refreshing…" : "Refresh Slots"}
          </button>
        </div>

        <Show when={slotsError()}>
          {(message) => (
            <div class="admin-alert admin-alert--error" role="alert">
              <span>{message()}</span>
            </div>
          )}
        </Show>

        <Show
          when={!slotsLoading()}
          fallback={<p class="admin-empty">Loading site image slots…</p>}
        >
          <Show
            when={slots().length > 0}
            fallback={<p class="admin-empty">No site image slots configured.</p>}
          >
            <div class="admin-media-groups">
              <For each={SITE_MEDIA_GROUPS}>
                {(groupDef) => {
                  const groupSlotIds = () => slotIdsByGroup()[groupDef.group];
                  return (
                    <Show when={groupSlotIds().length > 0}>
                      <div class="admin-media-group">
                        <div class="admin-media-group__header">
                          <h3 class="admin-media-group__title">{groupDef.title}</h3>
                          <p class="admin-hint">{groupDef.subtitle}</p>
                        </div>

                        <div class="admin-site-media-grid">
                          <For each={groupSlotIds()}>
                            {(slotId) => {
                              const currentSlot = () => slotMap().get(slotId);
                              return (
                                <Show when={currentSlot()}>
                                  {(slot) => (
                                    <SiteMediaSlotCard
                                      slot={slot()}
                                      onUpdated={handleSlotUpdated}
                                      onAssetUploaded={handleAssetPrepend}
                                    />
                                  )}
                                </Show>
                              );
                            }}
                          </For>
                        </div>
                      </div>
                    </Show>
                  );
                }}
              </For>
            </div>
          </Show>
        </Show>
      </section>

      {/* Section 2: Media Library */}
      <section class="admin-section" aria-labelledby="media-library-heading">
        <div class="admin-section__header">
          <div>
            <h2 id="media-library-heading" class="admin-section__title">
              Media Library ({assets().length})
            </h2>
            <p class="admin-section__subtitle">
              Upload new images to Cloudflare R2 (WebP, JPEG, PNG, or AVIF up to {"10\u00A0MB"}) or
              remove unused assets.
            </p>
          </div>

          <div class="admin-actions-bar__group">
            <input
              ref={(el) => {
                libraryFileInputRef = el;
              }}
              id="admin-media-library-upload"
              type="file"
              accept={ACCEPTED_IMAGE_TYPES}
              class="sr-only"
              aria-label="Upload image to media library"
              disabled={uploadingAsset()}
              onChange={(event) => void handleLibraryUpload(event)}
            />
            <button
              type="button"
              class="admin-btn admin-btn--primary admin-btn--sm"
              disabled={uploadingAsset()}
              onClick={() => libraryFileInputRef?.click()}
            >
              {uploadingAsset() ? "Uploading…" : "Upload Image"}
            </button>
            <button
              type="button"
              class="admin-btn admin-btn--secondary admin-btn--sm"
              disabled={libraryLoading()}
              onClick={() => void loadMediaLibrary()}
            >
              {libraryLoading() ? "Refreshing…" : "Refresh"}
            </button>
          </div>
        </div>

        <Show when={libraryError()}>
          {(message) => (
            <div class="admin-alert admin-alert--error" role="alert">
              <span>{message()}</span>
            </div>
          )}
        </Show>

        <Show when={libraryStatus()}>
          {(message) => (
            <output class="admin-alert admin-alert--success" aria-live="polite">
              <span>{message()}</span>
            </output>
          )}
        </Show>

        <Show when={!libraryLoading()} fallback={<p class="admin-empty">Loading media library…</p>}>
          <Show
            when={assets().length > 0}
            fallback={
              <p class="admin-empty">
                No images uploaded yet. Use &ldquo;Upload Image&rdquo; above to add assets to your
                R2 media library.
              </p>
            }
          >
            <div class="admin-media-library-grid">
              <For each={assets()}>
                {(asset) => {
                  const isConfirming = () => confirmDeleteKey() === asset.key;
                  const isDeleting = () => deletingKey() === asset.key;
                  const isCopied = () => copiedKey() === asset.key;

                  return (
                    <article class="admin-media-asset-card">
                      <div class="admin-media-asset-card__thumb-wrap">
                        <img
                          class="admin-media-asset-card__thumb"
                          src={asset.url}
                          alt={asset.originalName ?? asset.key}
                          width={480}
                          height={300}
                          loading="lazy"
                          decoding="async"
                        />
                      </div>

                      <div class="admin-media-asset-card__body">
                        <p class="admin-media-asset-card__name">
                          {asset.originalName ?? asset.key}
                        </p>
                        <code class="admin-media-asset-card__key" translate="no">
                          {asset.key}
                        </code>
                        <div class="admin-media-asset-card__meta">
                          <span>{formatFileSize(asset.size)}</span>
                          <span class="admin-badge admin-badge--draft">{asset.contentType}</span>
                        </div>
                      </div>

                      <div class="admin-media-asset-card__actions">
                        <Show
                          when={isConfirming()}
                          fallback={
                            <>
                              <button
                                type="button"
                                class="admin-btn admin-btn--secondary admin-btn--sm"
                                onClick={() => void handleCopyUrl(asset)}
                              >
                                {isCopied() ? "Copied!" : "Copy URL"}
                              </button>
                              <button
                                type="button"
                                class="admin-btn admin-btn--danger admin-btn--sm"
                                disabled={Boolean(deletingKey())}
                                onClick={() => setConfirmDeleteKey(asset.key)}
                              >
                                Delete
                              </button>
                            </>
                          }
                        >
                          <fieldset
                            class="admin-confirm admin-media-asset-card__confirm"
                            aria-label={`Confirm deletion of ${asset.originalName ?? asset.key}`}
                          >
                            <span>Delete?</span>
                            <button
                              type="button"
                              class="admin-btn admin-btn--danger admin-btn--sm"
                              disabled={isDeleting()}
                              onClick={() => void handleDeleteAsset(asset.key)}
                            >
                              {isDeleting() ? "Deleting…" : "Confirm Delete"}
                            </button>
                            <button
                              type="button"
                              class="admin-btn admin-btn--secondary admin-btn--sm"
                              disabled={isDeleting()}
                              onClick={() => setConfirmDeleteKey(null)}
                            >
                              Cancel
                            </button>
                          </fieldset>
                        </Show>
                      </div>
                    </article>
                  );
                }}
              </For>
            </div>
          </Show>
        </Show>
      </section>
    </div>
  );
}

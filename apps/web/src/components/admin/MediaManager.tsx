import { isServer } from "@solidjs/web";
import { For, Show, createEffect, createMemo, createSignal } from "solid-js";
import type { MediaImage, SiteMediaSlotGroup, SiteMediaSlotId } from "../../content/media";
import { describeAdminFailure } from "../../lib/api/admin-failure.ts";
import { adminApi } from "../../lib/api/admin.ts";
import { ImageUploadField } from "./ImageUploadField";
import type { MediaAsset, SiteMediaSlot } from "@albatross/contracts/schemas";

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
  readonly slot: SiteMediaSlot;
  readonly onUpdated: (slot: SiteMediaSlot) => void;
  readonly onAssetUploaded: (asset: MediaAsset) => void;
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

    const result = await adminApi.updateSiteMedia(props.slot.slot, {
      imageUrl,
      imageKey: current?.key ?? null,
      alt: current?.alt ?? null,
    });
    setSaving(false);
    if (!result.ok) {
      setErrorMessage(describeAdminFailure(result.failure, "save slot image"));
      return;
    }

    props.onUpdated(result.data.slot);
    setStatusMessage("Slot image saved.");
  };

  const handleReset = async (): Promise<void> => {
    if (saving() || resetting()) {
      return;
    }

    setResetting(true);
    setStatusMessage(null);
    setErrorMessage(null);

    const result = await adminApi.resetSiteMedia(props.slot.slot);
    setResetting(false);
    if (!result.ok) {
      setErrorMessage(describeAdminFailure(result.failure, "reset slot image"));
      return;
    }

    props.onUpdated(result.data.slot);
    setConfirmReset(false);
    setStatusMessage("Slot reset to default image.");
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
  const [slots, setSlots] = createSignal<readonly SiteMediaSlot[]>([]);
  const [slotsLoading, setSlotsLoading] = createSignal(true);
  const [slotsError, setSlotsError] = createSignal<string | null>(null);

  // Media library state
  const [assets, setAssets] = createSignal<readonly MediaAsset[]>([]);
  const [libraryLoading, setLibraryLoading] = createSignal(true);
  const [libraryError, setLibraryError] = createSignal<string | null>(null);
  const [libraryStatus, setLibraryStatus] = createSignal<string | null>(null);
  const [uploadingAsset, setUploadingAsset] = createSignal(false);
  const [confirmDeleteKey, setConfirmDeleteKey] = createSignal<string | null>(null);
  const [deletingKey, setDeletingKey] = createSignal<string | null>(null);
  const [copiedKey, setCopiedKey] = createSignal<string | null>(null);

  const slotMap = createMemo(() => {
    const map = new Map<SiteMediaSlotId, SiteMediaSlot>();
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

    const result = await adminApi.listSiteMedia();
    setSlotsLoading(false);
    if (result.ok) setSlots(result.data.slots);
    else setSlotsError(describeAdminFailure(result.failure, "load site images"));
  };

  const loadMediaLibrary = async (): Promise<void> => {
    setLibraryLoading(true);
    setLibraryError(null);

    const result = await adminApi.listMedia();
    setLibraryLoading(false);
    if (result.ok) setAssets(result.data.assets);
    else setLibraryError(describeAdminFailure(result.failure, "load media library"));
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

  const handleSlotUpdated = (updated: SiteMediaSlot): void => {
    setSlots((prev) => prev.map((entry) => (entry.slot === updated.slot ? updated : entry)));
  };

  const handleAssetPrepend = (asset: MediaAsset): void => {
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

    const result = await adminApi.uploadMedia(file);
    input.value = "";
    setUploadingAsset(false);
    if (!result.ok) {
      setLibraryError(describeAdminFailure(result.failure, "upload image"));
      return;
    }

    const { asset } = result.data;
    handleAssetPrepend(asset);
    setLibraryStatus(`Uploaded ${asset.originalName ?? asset.key} to media library.`);
  };

  const handleDeleteAsset = async (key: string): Promise<void> => {
    if (deletingKey()) {
      return;
    }

    setDeletingKey(key);
    setLibraryError(null);
    setLibraryStatus(null);

    const result = await adminApi.deleteMedia(key);
    setDeletingKey(null);
    if (!result.ok) {
      setLibraryError(describeAdminFailure(result.failure, "delete asset"));
      return;
    }

    setAssets((prev) => prev.filter((entry) => entry.key !== key));
    setConfirmDeleteKey(null);
    setLibraryStatus(`Deleted ${key} from media library.`);
  };

  const handleCopyUrl = async (asset: MediaAsset): Promise<void> => {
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

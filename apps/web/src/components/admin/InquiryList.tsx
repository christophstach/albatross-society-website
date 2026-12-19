import { isServer } from "@solidjs/web";
import { For, Show, createEffect, createMemo, createSignal } from "solid-js";
import type { AdminInquiryDto, AdminInquiryStatus } from "./types";

type InquiryFilter = "all" | AdminInquiryStatus;

const FILTER_TABS: readonly { readonly value: InquiryFilter; readonly label: string }[] = [
  { value: "all", label: "All" },
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "archived", label: "Archived" },
];

const STATUS_OPTIONS: readonly { readonly value: AdminInquiryStatus; readonly label: string }[] = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "archived", label: "Archived" },
];

function formatDate(iso: string): string {
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) {
    return iso;
  }
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(parsed));
}

async function extractErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string; message?: string };
    return body.error ?? body.message ?? fallback;
  } catch {
    return fallback;
  }
}

export function InquiryList() {
  const [filter, setFilter] = createSignal<InquiryFilter>("all");
  const [searchQuery, setSearchQuery] = createSignal("");
  const [inquiries, setInquiries] = createSignal<AdminInquiryDto[]>([]);
  const [loading, setLoading] = createSignal(true);
  const [errorMessage, setErrorMessage] = createSignal<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = createSignal<string | null>(null);
  const [refreshToken, setRefreshToken] = createSignal(0);

  // Selected inquiry editing state
  const [selectedId, setSelectedId] = createSignal<string | null>(null);
  const [draftStatus, setDraftStatus] = createSignal<AdminInquiryStatus>("new");
  const [draftNotes, setDraftNotes] = createSignal("");
  const [savingId, setSavingId] = createSignal<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = createSignal<string | null>(null);
  const [deletingId, setDeletingId] = createSignal<string | null>(null);

  createEffect(
    () => (isServer ? null : refreshToken()),
    (token) => {
      if (token === null || typeof window === "undefined") {
        return;
      }

      const controller = new AbortController();
      setLoading(true);
      setErrorMessage(null);

      void (async () => {
        try {
          const response = await fetch("/api/admin/inquiries", {
            credentials: "same-origin",
            headers: { Accept: "application/json" },
            signal: controller.signal,
          });

          if (controller.signal.aborted) {
            return;
          }

          if (!response.ok) {
            const message = await extractErrorMessage(
              response,
              `Failed to load inquiries (HTTP ${response.status}).`,
            );
            throw new Error(message);
          }

          const payload = (await response.json()) as { inquiries?: AdminInquiryDto[] };
          const items = payload.inquiries ?? [];
          setInquiries(items);

          const linkedId =
            token === 0 ? new URLSearchParams(window.location.search).get("inquiry") : null;
          const currentSelected = linkedId ?? selectedId();
          if (currentSelected) {
            const found = items.find((item) => item.id === currentSelected);
            if (found) {
              if (linkedId) {
                setSelectedId(found.id);
                requestAnimationFrame(() =>
                  document
                    .getElementById("inquiry-detail-" + found.id)
                    ?.scrollIntoView?.({ block: "center" }),
                );
              }
              setDraftStatus(found.status);
              setDraftNotes(found.adminNotes);
            } else {
              setSelectedId(null);
              setConfirmDeleteId(null);
            }
          }
        } catch (error) {
          if (controller.signal.aborted) {
            return;
          }
          setErrorMessage(error instanceof Error ? error.message : "Unable to load inquiries.");
        } finally {
          if (!controller.signal.aborted) {
            setLoading(false);
          }
        }
      })();

      return () => {
        controller.abort();
      };
    },
  );

  const statusCounts = createMemo<Record<InquiryFilter, number>>(() => {
    const items = inquiries();
    let newCount = 0;
    let contactedCount = 0;
    let archivedCount = 0;

    for (const item of items) {
      if (item.status === "new") {
        newCount += 1;
      } else if (item.status === "contacted") {
        contactedCount += 1;
      } else if (item.status === "archived") {
        archivedCount += 1;
      }
    }

    return {
      all: items.length,
      new: newCount,
      contacted: contactedCount,
      archived: archivedCount,
    };
  });

  const filteredInquiries = createMemo(() => {
    const activeFilter = filter();
    const query = searchQuery().trim().toLowerCase();

    return inquiries().filter((inquiry) => {
      if (activeFilter !== "all" && inquiry.status !== activeFilter) {
        return false;
      }

      if (!query) {
        return true;
      }

      const haystack = [
        inquiry.name,
        inquiry.email,
        inquiry.journeySlug ?? "bespoke",
        inquiry.message,
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(query);
    });
  });

  const handleToggleSelect = (inquiry: AdminInquiryDto) => {
    setFeedbackMessage(null);
    setConfirmDeleteId(null);

    if (selectedId() === inquiry.id) {
      setSelectedId(null);
      return;
    }

    setSelectedId(inquiry.id);
    setDraftStatus(inquiry.status);
    setDraftNotes(inquiry.adminNotes);
  };

  const handleSave = async (inquiryId: string) => {
    if (savingId() !== null) {
      return;
    }

    setSavingId(inquiryId);
    setErrorMessage(null);
    setFeedbackMessage(null);

    try {
      const response = await fetch(`/api/admin/inquiries/${encodeURIComponent(inquiryId)}`, {
        method: "PATCH",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          status: draftStatus(),
          adminNotes: draftNotes(),
        }),
      });

      if (!response.ok) {
        const message = await extractErrorMessage(
          response,
          `Failed to update inquiry (HTTP ${response.status}).`,
        );
        setErrorMessage(message);
        return;
      }

      const payload = (await response.json()) as { inquiry?: AdminInquiryDto };
      const updated = payload.inquiry;
      if (updated) {
        setInquiries((prev) => prev.map((item) => (item.id === inquiryId ? updated : item)));
        const activeFilter = filter();
        if (activeFilter !== "all" && updated.status !== activeFilter) {
          setSelectedId(null);
        } else {
          setDraftStatus(updated.status);
          setDraftNotes(updated.adminNotes);
        }
      }

      setFeedbackMessage("Inquiry updated.");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Unable to update inquiry.");
    } finally {
      setSavingId(null);
    }
  };

  const handleDelete = async (inquiryId: string) => {
    if (deletingId() !== null) {
      return;
    }

    setDeletingId(inquiryId);
    setErrorMessage(null);
    setFeedbackMessage(null);

    try {
      const response = await fetch(`/api/admin/inquiries/${encodeURIComponent(inquiryId)}`, {
        method: "DELETE",
        credentials: "same-origin",
        headers: { Accept: "application/json" },
      });

      if (!response.ok) {
        const message = await extractErrorMessage(
          response,
          `Failed to delete inquiry (HTTP ${response.status}).`,
        );
        setErrorMessage(message);
        return;
      }

      setInquiries((prev) => prev.filter((item) => item.id !== inquiryId));
      if (selectedId() === inquiryId) {
        setSelectedId(null);
      }
      setConfirmDeleteId(null);
      setFeedbackMessage("Inquiry deleted.");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Unable to delete inquiry.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div>
      <div class="admin-filters">
        <div class="admin-tabs" role="tablist" aria-label="Filter inquiries by status">
          <For each={FILTER_TABS}>
            {(tab) => (
              <button
                type="button"
                role="tab"
                aria-selected={filter() === tab.value ? "true" : "false"}
                class={filter() === tab.value ? "admin-tab admin-tab--active" : "admin-tab"}
                onClick={() => {
                  setFeedbackMessage(null);
                  setFilter(tab.value);
                }}
              >
                {tab.label}
                <span class="admin-tab__count">{statusCounts()[tab.value]}</span>
              </button>
            )}
          </For>
        </div>

        <div class="admin-filters__search">
          <input
            type="search"
            class="admin-input admin-filters__search-input"
            aria-label="Search inquiries"
            placeholder="Search name, email, journey…"
            value={searchQuery()}
            onInput={(event) => setSearchQuery(event.currentTarget.value)}
          />
          <Show when={searchQuery().length > 0}>
            <button
              type="button"
              class="admin-btn admin-btn--ghost admin-btn--sm"
              onClick={() => setSearchQuery("")}
            >
              Clear
            </button>
          </Show>
        </div>

        <button
          type="button"
          class="admin-btn admin-btn--secondary admin-btn--sm"
          disabled={loading()}
          onClick={() => setRefreshToken((count) => count + 1)}
        >
          Refresh
        </button>
      </div>

      <Show when={errorMessage()}>
        {(message) => (
          <div class="admin-alert admin-alert--error" role="alert">
            <span>{message()}</span>
          </div>
        )}
      </Show>

      <Show when={feedbackMessage()}>
        {(message) => (
          <output class="admin-alert admin-alert--success" aria-live="polite">
            <span>{message()}</span>
          </output>
        )}
      </Show>

      <Show
        when={!loading()}
        fallback={
          <output class="admin-loading" aria-live="polite">
            Loading inquiries…
          </output>
        }
      >
        <Show
          when={filteredInquiries().length > 0}
          fallback={
            <p class="admin-empty">
              {inquiries().length > 0
                ? "No inquiries match the current filter or search."
                : "No inquiries have been received yet."}
            </p>
          }
        >
          <div class="admin-inquiry-list">
            <For each={filteredInquiries()}>
              {(inquiry) => {
                const isExpanded = () => selectedId() === inquiry.id;
                const isConfirmingDelete = () => confirmDeleteId() === inquiry.id;
                const isSaving = () => savingId() === inquiry.id;
                const isDeleting = () => deletingId() === inquiry.id;

                return (
                  <article
                    class={
                      isExpanded()
                        ? "admin-inquiry-card admin-inquiry-card--selected"
                        : "admin-inquiry-card"
                    }
                  >
                    <button
                      type="button"
                      class="admin-inquiry-card__trigger"
                      aria-label={`Toggle inquiry from ${inquiry.name}`}
                      aria-expanded={isExpanded() ? "true" : "false"}
                      aria-controls={`inquiry-detail-${inquiry.id}`}
                      onClick={() => handleToggleSelect(inquiry)}
                    >
                      <div class="admin-inquiry-card__summary">
                        <span class="admin-inquiry-card__name">{inquiry.name}</span>
                        <div class="admin-inquiry-card__meta">
                          <span>{inquiry.email}</span>
                          <span>{inquiry.journeySlug ?? "Bespoke"}</span>
                          <span>{formatDate(inquiry.createdAt)}</span>
                        </div>
                      </div>

                      <div class="admin-inquiry-card__right">
                        <span class={`admin-badge admin-badge--${inquiry.status}`}>
                          {inquiry.status}
                        </span>
                      </div>
                    </button>

                    <Show when={isExpanded()}>
                      <div id={`inquiry-detail-${inquiry.id}`} class="admin-inquiry-card__detail">
                        <dl class="admin-inquiry-card__facts">
                          <div class="admin-inquiry-card__fact">
                            <dt>Email</dt>
                            <dd>
                              <a href={`mailto:${inquiry.email}`}>{inquiry.email}</a>
                            </dd>
                          </div>
                          <div class="admin-inquiry-card__fact">
                            <dt>Journey</dt>
                            <dd>{inquiry.journeySlug ?? "Bespoke Inquiry"}</dd>
                          </div>
                          <div class="admin-inquiry-card__fact">
                            <dt>Group Size</dt>
                            <dd>{inquiry.groupSize}</dd>
                          </div>
                          <div class="admin-inquiry-card__fact">
                            <dt>Preferred Season</dt>
                            <dd>{inquiry.preferredSeason}</dd>
                          </div>
                          <div class="admin-inquiry-card__fact">
                            <dt>Locale</dt>
                            <dd>{inquiry.locale}</dd>
                          </div>
                          <div class="admin-inquiry-card__fact">
                            <dt>Received</dt>
                            <dd>{formatDate(inquiry.createdAt)}</dd>
                          </div>
                        </dl>

                        <div class="admin-field">
                          <span class="admin-label">Message</span>
                          <p class="admin-inquiry-card__message">
                            {inquiry.message || "No additional message provided."}
                          </p>
                        </div>

                        <div class="admin-inquiry-card__controls">
                          <div class="admin-form-grid">
                            <label class="admin-field" for={`inquiry-status-${inquiry.id}`}>
                              <span class="admin-label">Status</span>
                              <select
                                id={`inquiry-status-${inquiry.id}`}
                                class="admin-select"
                                value={draftStatus()}
                                onChange={(event) =>
                                  setDraftStatus(event.currentTarget.value as AdminInquiryStatus)
                                }
                              >
                                <For each={STATUS_OPTIONS}>
                                  {(option) => <option value={option.value}>{option.label}</option>}
                                </For>
                              </select>
                            </label>

                            <label
                              class="admin-field admin-field--full"
                              for={`inquiry-notes-${inquiry.id}`}
                            >
                              <span class="admin-label">Admin Notes</span>
                              <textarea
                                id={`inquiry-notes-${inquiry.id}`}
                                class="admin-textarea"
                                rows={3}
                                placeholder="Internal follow-up notes…"
                                value={draftNotes()}
                                onInput={(event) => setDraftNotes(event.currentTarget.value)}
                              />
                            </label>
                          </div>

                          <div class="admin-actions-bar">
                            <div class="admin-actions-bar__group">
                              <Show
                                when={isConfirmingDelete()}
                                fallback={
                                  <button
                                    type="button"
                                    class="admin-btn admin-btn--danger admin-btn--sm"
                                    disabled={isDeleting() || isSaving()}
                                    onClick={() => setConfirmDeleteId(inquiry.id)}
                                  >
                                    Delete Inquiry
                                  </button>
                                }
                              >
                                <fieldset
                                  class="admin-confirm"
                                  aria-label="Confirm inquiry deletion"
                                >
                                  <span>Delete this inquiry permanently?</span>
                                  <button
                                    type="button"
                                    class="admin-btn admin-btn--danger admin-btn--sm"
                                    disabled={isDeleting()}
                                    onClick={() => void handleDelete(inquiry.id)}
                                  >
                                    {isDeleting() ? "Deleting…" : "Confirm Delete"}
                                  </button>
                                  <button
                                    type="button"
                                    class="admin-btn admin-btn--secondary admin-btn--sm"
                                    disabled={isDeleting()}
                                    onClick={() => setConfirmDeleteId(null)}
                                  >
                                    Cancel
                                  </button>
                                </fieldset>
                              </Show>
                            </div>

                            <div class="admin-actions-bar__group">
                              <button
                                type="button"
                                class="admin-btn admin-btn--primary admin-btn--sm"
                                disabled={isSaving() || isDeleting()}
                                onClick={() => void handleSave(inquiry.id)}
                              >
                                {isSaving() ? "Saving…" : "Save Changes"}
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </Show>
                  </article>
                );
              }}
            </For>
          </div>
        </Show>
      </Show>
    </div>
  );
}

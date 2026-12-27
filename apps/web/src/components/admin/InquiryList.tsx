import { isServer } from "@solidjs/web";
import { For, Show, createEffect, createMemo, createSignal } from "solid-js";
import { useI18n } from "../../i18n";
import { describeAdminFailure } from "../../lib/api/admin-failure.ts";
import { adminApi } from "../../lib/api/admin.ts";
import type { InquiryListItem, InquiryStatus } from "@albatross/contracts/schemas";

type InquiryFilter = "all" | InquiryStatus;

const FILTER_TABS: readonly { readonly value: InquiryFilter; readonly label: string }[] = [
  { value: "all", label: "All" },
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "archived", label: "Archived" },
];

const STATUS_OPTIONS: readonly { readonly value: InquiryStatus; readonly label: string }[] = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "archived", label: "Archived" },
];

/** Only outcomes that need a person. Everything else resolves itself. */
const NOTIFICATION_PROBLEMS = {
  uncertain: {
    label: "Notification unconfirmed",
    alert: "admin-alert admin-alert--warning",
    help: "The email about this inquiry may not have arrived, and it will not be sent again automatically. Check the mailbox, then follow up and update the status below.",
  },
  failed: {
    label: "Notification failed",
    alert: "admin-alert admin-alert--error",
    help: "The email about this inquiry was not sent, and no further attempts will be made. Follow up from here and update the status below.",
  },
} as const;

function findNotificationProblem({ notification }: InquiryListItem) {
  if (notification?.state !== "uncertain" && notification?.state !== "failed") return undefined;
  const { state, attempts, lastError } = notification;
  return { ...NOTIFICATION_PROBLEMS[state], state, attempts, code: lastError ?? "none" };
}

function handleBeforeUnload(event: BeforeUnloadEvent): void {
  event.preventDefault();
}

function isInquiryFilter(value: string | null): value is InquiryFilter {
  return value === "all" || value === "new" || value === "contacted" || value === "archived";
}

function formatDate(iso: string, locale: string): string {
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) {
    return iso;
  }
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(parsed));
}

export function InquiryList() {
  const { locale } = useI18n();
  const initialParams =
    !isServer && typeof window !== "undefined"
      ? new URLSearchParams(window.location.search)
      : undefined;
  const initialStatus = initialParams?.get("status") ?? null;
  const [filter, setFilter] = createSignal<InquiryFilter>(
    isInquiryFilter(initialStatus) ? initialStatus : "all",
  );
  const [searchQuery, setSearchQuery] = createSignal(initialParams?.get("q") ?? "");
  const [inquiries, setInquiries] = createSignal<readonly InquiryListItem[]>([]);
  const [loading, setLoading] = createSignal(true);
  const [errorMessage, setErrorMessage] = createSignal<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = createSignal<string | null>(null);
  const [refreshToken, setRefreshToken] = createSignal(0);
  const filterTabRefs = new Map<InquiryFilter, HTMLButtonElement>();

  // Selected inquiry editing state
  const [selectedId, setSelectedId] = createSignal<string | null>(null);
  const [draftStatus, setDraftStatus] = createSignal<InquiryStatus>("new");
  const [draftNotes, setDraftNotes] = createSignal("");
  const [savingId, setSavingId] = createSignal<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = createSignal<string | null>(null);
  const [deletingId, setDeletingId] = createSignal<string | null>(null);

  const selectedInquiry = createMemo(() => {
    const id = selectedId();
    return id ? inquiries().find((item) => item.id === id) : undefined;
  });

  const isDirty = createMemo(() => {
    const current = selectedInquiry();
    if (!current) {
      return false;
    }
    return draftStatus() !== current.status || draftNotes() !== current.adminNotes;
  });

  const syncUrlParams = (next: { status?: InquiryFilter; q?: string; inquiry?: string | null }) => {
    if (isServer || typeof window === "undefined") {
      return;
    }
    try {
      const url = new URL(window.location.href);
      if (next.status !== undefined) {
        if (next.status === "all") {
          url.searchParams.delete("status");
        } else {
          url.searchParams.set("status", next.status);
        }
      }
      if (next.q !== undefined) {
        const trimmed = next.q.trim();
        if (trimmed) {
          url.searchParams.set("q", trimmed);
        } else {
          url.searchParams.delete("q");
        }
      }
      if (next.inquiry !== undefined) {
        if (next.inquiry) {
          url.searchParams.set("inquiry", next.inquiry);
        } else {
          url.searchParams.delete("inquiry");
        }
      }
      window.history.replaceState(
        window.history.state,
        "",
        `${url.pathname}${url.search}${url.hash}`,
      );
    } catch {
      // Ignore history errors in restricted environments.
    }
  };

  createEffect(
    () => (isServer ? false : isDirty()),
    (dirty) => {
      if (!dirty || typeof window === "undefined") {
        return;
      }

      window.addEventListener("beforeunload", handleBeforeUnload);
      return () => {
        window.removeEventListener("beforeunload", handleBeforeUnload);
      };
    },
  );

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
        const result = await adminApi.listInquiries(controller.signal);
        if (controller.signal.aborted) {
          return;
        }
        setLoading(false);
        if (!result.ok) {
          setErrorMessage(describeAdminFailure(result.failure, "load inquiries"));
          return;
        }

        const items = result.data.inquiries;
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

  const handleToggleSelect = (inquiry: InquiryListItem) => {
    setFeedbackMessage(null);
    setConfirmDeleteId(null);

    if (selectedId() === inquiry.id) {
      setSelectedId(null);
      syncUrlParams({ inquiry: null });
      return;
    }

    setSelectedId(inquiry.id);
    setDraftStatus(inquiry.status);
    setDraftNotes(inquiry.adminNotes);
    syncUrlParams({ inquiry: inquiry.id });
  };

  const selectFilter = (value: InquiryFilter, focusTab = false) => {
    setFeedbackMessage(null);
    setFilter(value);
    syncUrlParams({ status: value });
    if (focusTab) {
      filterTabRefs.get(value)?.focus();
    }
  };

  const handleFilterTabKeyDown = (index: number, event: KeyboardEvent) => {
    let nextIndex: number | undefined;
    if (event.key === "ArrowRight") {
      nextIndex = (index + 1) % FILTER_TABS.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (index - 1 + FILTER_TABS.length) % FILTER_TABS.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = FILTER_TABS.length - 1;
    }

    if (nextIndex !== undefined) {
      event.preventDefault();
      const target = FILTER_TABS[nextIndex];
      if (target) {
        selectFilter(target.value, true);
      }
    }
  };

  const handleSave = async (inquiryId: string) => {
    if (savingId() !== null) {
      return;
    }

    setSavingId(inquiryId);
    setErrorMessage(null);
    setFeedbackMessage(null);

    const result = await adminApi.updateInquiry(inquiryId, {
      status: draftStatus(),
      adminNotes: draftNotes(),
    });
    setSavingId(null);
    if (!result.ok) {
      setErrorMessage(describeAdminFailure(result.failure, "update inquiry"));
      return;
    }

    const updated = result.data.inquiry;
    setInquiries((prev) =>
      prev.map((item) => (item.id === inquiryId ? { ...item, ...updated } : item)),
    );
    const activeFilter = filter();
    if (activeFilter !== "all" && updated.status !== activeFilter) {
      setSelectedId(null);
    } else {
      setDraftStatus(updated.status);
      setDraftNotes(updated.adminNotes);
    }
    setFeedbackMessage("Inquiry updated.");
  };

  const handleDelete = async (inquiryId: string) => {
    if (deletingId() !== null) {
      return;
    }

    setDeletingId(inquiryId);
    setErrorMessage(null);
    setFeedbackMessage(null);

    const result = await adminApi.deleteInquiry(inquiryId);
    setDeletingId(null);
    if (!result.ok) {
      setErrorMessage(describeAdminFailure(result.failure, "delete inquiry"));
      return;
    }

    setInquiries((prev) => prev.filter((item) => item.id !== inquiryId));
    if (selectedId() === inquiryId) {
      setSelectedId(null);
      syncUrlParams({ inquiry: null });
    }
    setConfirmDeleteId(null);
    setFeedbackMessage("Inquiry deleted.");
  };

  return (
    <div>
      <div class="admin-filters">
        <div class="admin-tabs" role="tablist" aria-label="Filter inquiries by status">
          <For each={FILTER_TABS}>
            {(tab, index) => (
              <button
                ref={(el) => {
                  filterTabRefs.set(tab.value, el);
                }}
                type="button"
                role="tab"
                id={`inquiry-filter-tab-${tab.value}`}
                aria-selected={filter() === tab.value ? "true" : "false"}
                aria-controls="admin-inquiry-list-panel"
                tabindex={filter() === tab.value ? 0 : -1}
                class={filter() === tab.value ? "admin-tab admin-tab--active" : "admin-tab"}
                onClick={() => selectFilter(tab.value)}
                onKeyDown={(event) => handleFilterTabKeyDown(index(), event)}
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
            name="inquirySearch"
            autocomplete="off"
            class="admin-input admin-filters__search-input"
            aria-label="Search inquiries"
            placeholder="Search name, email, journey…"
            value={searchQuery()}
            onInput={(event) => {
              const value = event.currentTarget.value;
              setSearchQuery(value);
              syncUrlParams({ q: value });
            }}
          />
          <Show when={searchQuery().length > 0}>
            <button
              type="button"
              class="admin-btn admin-btn--ghost admin-btn--sm"
              onClick={() => {
                setSearchQuery("");
                syncUrlParams({ q: "" });
              }}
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
          <div
            id="admin-inquiry-list-panel"
            role="tabpanel"
            aria-labelledby={`inquiry-filter-tab-${filter()}`}
            class="admin-inquiry-list"
          >
            <For each={filteredInquiries()}>
              {(inquiry) => {
                const isExpanded = () => selectedId() === inquiry.id;
                const isConfirmingDelete = () => confirmDeleteId() === inquiry.id;
                const isSaving = () => savingId() === inquiry.id;
                const isDeleting = () => deletingId() === inquiry.id;
                const problem = findNotificationProblem(inquiry);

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
                      aria-describedby={problem ? `inquiry-notification-${inquiry.id}` : undefined}
                      onClick={() => handleToggleSelect(inquiry)}
                    >
                      <div class="admin-inquiry-card__summary">
                        <span class="admin-inquiry-card__name">{inquiry.name}</span>
                        <div class="admin-inquiry-card__meta">
                          <span>{inquiry.email}</span>
                          <span>{inquiry.journeySlug ?? "Bespoke"}</span>
                          <span>{formatDate(inquiry.createdAt, locale())}</span>
                        </div>
                      </div>

                      <div class="admin-inquiry-card__right">
                        <Show when={problem}>
                          {(item) => (
                            <span
                              id={`inquiry-notification-${inquiry.id}`}
                              class={`admin-badge admin-badge--notification-${item().state}`}
                            >
                              {item().label}
                            </span>
                          )}
                        </Show>
                        <span class={`admin-badge admin-badge--${inquiry.status}`}>
                          {inquiry.status}
                        </span>
                      </div>
                    </button>

                    <Show when={isExpanded()}>
                      <div id={`inquiry-detail-${inquiry.id}`} class="admin-inquiry-card__detail">
                        <Show when={problem}>
                          {(item) => (
                            <div class={item().alert}>
                              <span>
                                <strong>{item().label}.</strong> {item().help} Attempts:{" "}
                                {item().attempts}. Code: {item().code}.
                              </span>
                            </div>
                          )}
                        </Show>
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
                            <dd>{formatDate(inquiry.createdAt, locale())}</dd>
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
                                name="status"
                                class="admin-select"
                                value={draftStatus()}
                                onChange={(event) => {
                                  const { value } = event.currentTarget;
                                  const option = STATUS_OPTIONS.find(
                                    (item) => item.value === value,
                                  );
                                  if (option) setDraftStatus(option.value);
                                }}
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
                                name="adminNotes"
                                autocomplete="off"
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
                                <Show when={isSaving()}>
                                  <span class="btn-spinner" aria-hidden="true" />
                                </Show>
                                <span>{isSaving() ? "Saving…" : "Save Changes"}</span>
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

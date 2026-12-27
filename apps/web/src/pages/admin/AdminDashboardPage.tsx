import { MAX_SLUG_LENGTH } from "@albatross/contracts/limits";
import type { AdminJourney, InquiryListItem } from "@albatross/contracts/schemas";
import { isServer } from "@solidjs/web";
import { For, Show, createEffect, createMemo, createSignal } from "solid-js";
import { AdminShell } from "../../components/admin/AdminShell";
import { useI18n } from "../../i18n";
import { describeAdminFailure } from "../../lib/api/admin-failure.ts";
import { adminApi } from "../../lib/api/admin.ts";
import { SeoHead } from "../../lib/SeoHead";

function formatStatusLabel(status: AdminJourney["status"]): string {
  if (status === "coming-soon") {
    return "Coming Soon";
  }
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function buildUniqueCopySlug(baseSlug: string, existingSlugs: ReadonlySet<string>): string {
  const buildCandidate = (suffix: string): string => {
    const maxBaseLength = Math.max(1, MAX_SLUG_LENGTH - suffix.length);
    const trimmedBase = baseSlug.slice(0, maxBaseLength).replace(/-+$/, "") || "journey";
    return `${trimmedBase}${suffix}`;
  };

  const first = buildCandidate("-copy");
  if (!existingSlugs.has(first)) {
    return first;
  }

  for (let index = 2; index < 1000; index += 1) {
    const candidate = buildCandidate(`-copy-${index}`);
    if (!existingSlugs.has(candidate)) {
      return candidate;
    }
  }

  return buildCandidate(`-copy-${Date.now().toString(36)}`);
}

export default function AdminDashboardPage() {
  const { formatNumber } = useI18n();
  const [journeys, setJourneys] = createSignal<readonly AdminJourney[]>([]);
  const [inquiries, setInquiries] = createSignal<readonly InquiryListItem[]>([]);
  const [loading, setLoading] = createSignal(true);
  const [errorMessage, setErrorMessage] = createSignal<string | null>(null);
  const [duplicatingSlug, setDuplicatingSlug] = createSignal<string | null>(null);
  const [duplicatedSlug, setDuplicatedSlug] = createSignal<string | null>(null);
  const [refreshToken, setRefreshToken] = createSignal(0);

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
        const [journeysResult, inquiriesResult] = await Promise.all([
          adminApi.listJourneys(controller.signal),
          adminApi.listInquiries(controller.signal),
        ]);
        if (controller.signal.aborted) {
          return;
        }

        if (!journeysResult.ok) {
          setErrorMessage(describeAdminFailure(journeysResult.failure, "load journeys"));
        } else if (!inquiriesResult.ok) {
          setErrorMessage(describeAdminFailure(inquiriesResult.failure, "load inquiries"));
        } else {
          setJourneys(journeysResult.data.journeys);
          setInquiries(inquiriesResult.data.inquiries);
        }
        setLoading(false);
      })();

      return () => {
        controller.abort();
      };
    },
  );

  const handleDuplicate = async (journey: AdminJourney) => {
    if (duplicatingSlug() !== null) {
      return;
    }

    const currentJourneys = journeys();
    const existingSlugs = new Set(currentJourneys.map((item) => item.slug));
    const nextSlug = buildUniqueCopySlug(journey.slug, existingSlugs);
    const nextSortOrder =
      currentJourneys.reduce((max, item) => Math.max(max, item.sortOrder), 0) + 1;

    setDuplicatingSlug(journey.slug);
    setErrorMessage(null);
    setDuplicatedSlug(null);

    const result = await adminApi.createJourney({
      slug: nextSlug,
      status: "draft",
      featured: false,
      sortOrder: nextSortOrder,
      title: {
        en: journey.title.en ? `${journey.title.en} (Copy)` : "",
        "zh-Hans": journey.title["zh-Hans"] ? `${journey.title["zh-Hans"]}（副本）` : "",
        "zh-Hant": journey.title["zh-Hant"] ? `${journey.title["zh-Hant"]}（副本）` : "",
      },
      subtitle: journey.subtitle,
      eyebrow: journey.eyebrow,
      region: journey.region,
      duration: journey.duration,
      season: journey.season,
      groupSize: journey.groupSize,
      summary: journey.summary,
      mapEyebrow: journey.mapEyebrow,
      mapHeading: journey.mapHeading,
      mapIntro: journey.mapIntro,
      metaTitle: journey.metaTitle,
      metaDescription: journey.metaDescription,
      touristTypes: journey.touristTypes,
      stops: journey.stops,
      inclusions: journey.inclusions,
      map: journey.map,
    });
    setDuplicatingSlug(null);
    if (!result.ok) {
      setErrorMessage(describeAdminFailure(result.failure, "duplicate journey"));
      return;
    }

    const created = result.data.journey;
    setJourneys((prev) => [...prev, created]);
    setDuplicatedSlug(created.slug);
  };

  const publishedCount = createMemo(
    () => journeys().filter((journey) => journey.status === "published").length,
  );
  const draftCount = createMemo(
    () => journeys().filter((journey) => journey.status === "draft").length,
  );
  const newInquiryCount = createMemo(
    () => inquiries().filter((inquiry) => inquiry.status === "new").length,
  );

  return (
    <>
      <SeoHead
        title="Admin Dashboard"
        description="Manage curated golf journeys and review private travel inquiries."
        noindex
      />

      <AdminShell activePath="/admin">
        <div class="admin-page-header">
          <div>
            <h1 class="admin-page-header__title">Dashboard &amp; Journeys</h1>
            <p class="admin-page-header__subtitle">
              Overview of curated golf journeys and incoming private inquiries.
            </p>
          </div>
          <a href="/admin/journeys/new" class="admin-btn admin-btn--primary">
            New Journey
          </a>
        </div>

        <Show when={errorMessage()}>
          {(message) => (
            <div class="admin-alert admin-alert--error" role="alert">
              <span>{message()}</span>
              <button
                type="button"
                class="admin-btn admin-btn--secondary admin-btn--sm"
                onClick={() => setRefreshToken((count) => count + 1)}
              >
                Retry
              </button>
            </div>
          )}
        </Show>

        <Show when={duplicatedSlug()}>
          {(slug) => (
            <output class="admin-alert admin-alert--success" aria-live="polite">
              <span>Created draft copy &ldquo;{slug()}&rdquo;.</span>
              <a
                href={`/admin/journeys/${encodeURIComponent(slug())}`}
                class="admin-btn admin-btn--secondary admin-btn--sm"
              >
                Edit Copy
              </a>
            </output>
          )}
        </Show>

        <section class="admin-stats" aria-label="Workspace summary">
          <div class="admin-stat-card">
            <span class="admin-stat-card__label">Total Journeys</span>
            <span class="admin-stat-card__value">{formatNumber(journeys().length)}</span>
            <span class="admin-stat-card__hint">All curated itineraries</span>
          </div>

          <div class="admin-stat-card">
            <span class="admin-stat-card__label">Published</span>
            <span class="admin-stat-card__value">{formatNumber(publishedCount())}</span>
            <span class="admin-stat-card__hint">Live on public site</span>
          </div>

          <div class="admin-stat-card">
            <span class="admin-stat-card__label">Drafts</span>
            <span class="admin-stat-card__value">{formatNumber(draftCount())}</span>
            <span class="admin-stat-card__hint">In editorial preparation</span>
          </div>

          <div class="admin-stat-card">
            <span class="admin-stat-card__label">New Inquiries</span>
            <span class="admin-stat-card__value">{formatNumber(newInquiryCount())}</span>
            <span class="admin-stat-card__hint">
              <a href="/admin/inquiries">
                Review all inquiries ({formatNumber(inquiries().length)})
              </a>
            </span>
          </div>
        </section>

        <section class="admin-card" aria-labelledby="admin-journeys-table-heading">
          <div class="admin-card__header">
            <h2 id="admin-journeys-table-heading" class="admin-card__title">
              Curated Journeys
            </h2>
            <button
              type="button"
              class="admin-btn admin-btn--secondary admin-btn--sm"
              disabled={loading()}
              onClick={() => setRefreshToken((count) => count + 1)}
            >
              Refresh
            </button>
          </div>

          <Show
            when={!loading()}
            fallback={
              <output class="admin-loading" aria-live="polite">
                Loading journeys…
              </output>
            }
          >
            <Show
              when={journeys().length > 0}
              fallback={<p class="admin-empty">No journeys have been created yet.</p>}
            >
              <div class="admin-table-wrap">
                <table class="admin-table admin-table--responsive">
                  <thead>
                    <tr>
                      <th scope="col">Title</th>
                      <th scope="col">Slug</th>
                      <th scope="col">Status</th>
                      <th scope="col">Featured</th>
                      <th scope="col">Order</th>
                      <th scope="col">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    <For each={journeys()}>
                      {(journey) => {
                        const isDuplicating = () => duplicatingSlug() === journey.slug;

                        return (
                          <tr>
                            <td data-label="Title">
                              <strong>{journey.title.en || journey.slug}</strong>
                            </td>
                            <td data-label="Slug">
                              <code translate="no">{journey.slug}</code>
                            </td>
                            <td data-label="Status">
                              <span class={`admin-badge admin-badge--${journey.status}`}>
                                {formatStatusLabel(journey.status)}
                              </span>
                            </td>
                            <td data-label="Featured">{journey.featured ? "Yes" : "No"}</td>
                            <td data-label="Order">{journey.sortOrder}</td>
                            <td
                              data-label="Actions"
                              aria-label={`Actions for ${journey.title.en || journey.slug}`}
                            >
                              <div class="admin-actions-bar__group">
                                <a
                                  href={`/admin/journeys/${encodeURIComponent(journey.slug)}`}
                                  class="admin-btn admin-btn--secondary admin-btn--sm"
                                >
                                  Edit
                                </a>
                                <button
                                  type="button"
                                  class="admin-btn admin-btn--ghost admin-btn--sm"
                                  disabled={duplicatingSlug() !== null}
                                  onClick={() => void handleDuplicate(journey)}
                                >
                                  {isDuplicating() ? "Duplicating…" : "Duplicate"}
                                </button>
                                <a
                                  href={`/journeys/${encodeURIComponent(journey.slug)}`}
                                  class="admin-btn admin-btn--ghost admin-btn--sm"
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  View
                                </a>
                              </div>
                            </td>
                          </tr>
                        );
                      }}
                    </For>
                  </tbody>
                </table>
              </div>
            </Show>
          </Show>
        </section>
      </AdminShell>
    </>
  );
}

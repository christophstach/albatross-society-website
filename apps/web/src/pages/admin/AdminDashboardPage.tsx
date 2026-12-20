import { isServer } from "@solidjs/web";
import { For, Show, createEffect, createMemo, createSignal } from "solid-js";
import { AdminShell } from "../../components/admin/AdminShell";
import type { AdminInquiryDto, AdminJourneyDto } from "../../components/admin/types";
import { useI18n } from "../../i18n";
import { SeoHead } from "../../lib/SeoHead";

const MAX_SLUG_LENGTH = 80;

function formatStatusLabel(status: AdminJourneyDto["status"]): string {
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

async function extractErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string; message?: string };
    return body.error ?? body.message ?? fallback;
  } catch {
    return fallback;
  }
}

export default function AdminDashboardPage() {
  const { formatNumber } = useI18n();
  const [journeys, setJourneys] = createSignal<AdminJourneyDto[]>([]);
  const [inquiries, setInquiries] = createSignal<AdminInquiryDto[]>([]);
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
        try {
          const [journeysRes, inquiriesRes] = await Promise.all([
            fetch("/api/admin/journeys", {
              credentials: "same-origin",
              headers: { Accept: "application/json" },
              signal: controller.signal,
            }),
            fetch("/api/admin/inquiries", {
              credentials: "same-origin",
              headers: { Accept: "application/json" },
              signal: controller.signal,
            }),
          ]);

          if (controller.signal.aborted) {
            return;
          }

          if (!journeysRes.ok) {
            throw new Error(`Failed to load journeys (HTTP ${journeysRes.status}).`);
          }
          if (!inquiriesRes.ok) {
            throw new Error(`Failed to load inquiries (HTTP ${inquiriesRes.status}).`);
          }

          const journeysData = (await journeysRes.json()) as { journeys?: AdminJourneyDto[] };
          const inquiriesData = (await inquiriesRes.json()) as { inquiries?: AdminInquiryDto[] };

          setJourneys(journeysData.journeys ?? []);
          setInquiries(inquiriesData.inquiries ?? []);
        } catch (error) {
          if (controller.signal.aborted) {
            return;
          }
          setErrorMessage(
            error instanceof Error ? error.message : "Unable to load admin dashboard data.",
          );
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

  const handleDuplicate = async (journey: AdminJourneyDto) => {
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

    try {
      const response = await fetch("/api/admin/journeys", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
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
        }),
      });

      if (!response.ok) {
        const message = await extractErrorMessage(
          response,
          `Failed to duplicate journey (HTTP ${response.status}).`,
        );
        setErrorMessage(message);
        return;
      }

      const payload = (await response.json()) as { journey?: AdminJourneyDto };
      if (payload.journey) {
        const created = payload.journey;
        setJourneys((prev) => [...prev, created]);
        setDuplicatedSlug(created.slug);
      } else {
        setDuplicatedSlug(nextSlug);
        setRefreshToken((count) => count + 1);
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Unable to duplicate journey.");
    } finally {
      setDuplicatingSlug(null);
    }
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

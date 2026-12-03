import { isServer } from "@solidjs/web";
import { For, Show, createEffect, createMemo, createSignal } from "solid-js";
import { AdminShell } from "../../components/admin/AdminShell";
import type { AdminInquiryDto, AdminJourneyDto } from "../../components/admin/types";
import { SeoHead } from "../../lib/SeoHead";

function formatStatusLabel(status: AdminJourneyDto["status"]): string {
  if (status === "coming-soon") {
    return "Coming Soon";
  }
  return status.charAt(0).toUpperCase() + status.slice(1);
}

export default function AdminDashboardPage() {
  const [journeys, setJourneys] = createSignal<AdminJourneyDto[]>([]);
  const [inquiries, setInquiries] = createSignal<AdminInquiryDto[]>([]);
  const [loading, setLoading] = createSignal(true);
  const [errorMessage, setErrorMessage] = createSignal<string | null>(null);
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

        <section class="admin-stats" aria-label="Workspace summary">
          <div class="admin-stat-card">
            <span class="admin-stat-card__label">Total Journeys</span>
            <span class="admin-stat-card__value">{journeys().length}</span>
            <span class="admin-stat-card__hint">All curated itineraries</span>
          </div>

          <div class="admin-stat-card">
            <span class="admin-stat-card__label">Published</span>
            <span class="admin-stat-card__value">{publishedCount()}</span>
            <span class="admin-stat-card__hint">Live on public site</span>
          </div>

          <div class="admin-stat-card">
            <span class="admin-stat-card__label">Drafts</span>
            <span class="admin-stat-card__value">{draftCount()}</span>
            <span class="admin-stat-card__hint">In editorial preparation</span>
          </div>

          <div class="admin-stat-card">
            <span class="admin-stat-card__label">New Inquiries</span>
            <span class="admin-stat-card__value">{newInquiryCount()}</span>
            <span class="admin-stat-card__hint">
              <a href="/admin/inquiries">Review all inquiries ({inquiries().length})</a>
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
                <table class="admin-table">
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
                      {(journey) => (
                        <tr>
                          <td>
                            <strong>{journey.title.en || journey.slug}</strong>
                          </td>
                          <td>
                            <code>{journey.slug}</code>
                          </td>
                          <td>
                            <span class={`admin-badge admin-badge--${journey.status}`}>
                              {formatStatusLabel(journey.status)}
                            </span>
                          </td>
                          <td>{journey.featured ? "Yes" : "No"}</td>
                          <td>{journey.sortOrder}</td>
                          <td aria-label={`Actions for ${journey.title.en || journey.slug}`}>
                            <div class="admin-actions-bar__group">
                              <a
                                href={`/admin/journeys/${encodeURIComponent(journey.slug)}`}
                                class="admin-btn admin-btn--secondary admin-btn--sm"
                              >
                                Edit
                              </a>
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
                      )}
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

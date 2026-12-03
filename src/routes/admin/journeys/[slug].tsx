import { useInRouter, useNavigate, useParams } from "@solidjs/router";
import { isServer } from "@solidjs/web";
import { Show, createEffect, createMemo, createSignal } from "solid-js";
import { AdminShell } from "../../../components/admin/AdminShell";
import { JourneyEditor } from "../../../components/admin/JourneyEditor";
import type { AdminJourneyDto } from "../../../components/admin/types";
import { SeoHead } from "../../../lib/SeoHead";

export interface AdminEditJourneyPageProps {
  readonly slug?: string;
}

export default function AdminEditJourneyPage(props: AdminEditJourneyPageProps) {
  const inRouter = useInRouter();
  const params = inRouter ? useParams<{ slug?: string }>() : undefined;
  const navigate = inRouter ? useNavigate() : undefined;

  const slug = createMemo(() => props.slug ?? params?.slug ?? "");

  const [journey, setJourney] = createSignal<AdminJourneyDto | undefined>(undefined);
  const [loading, setLoading] = createSignal(true);
  const [errorMessage, setErrorMessage] = createSignal<string | null>(null);
  const [refreshToken, setRefreshToken] = createSignal(0);

  createEffect(
    () => (isServer ? null : { currentSlug: slug(), token: refreshToken() }),
    (query) => {
      if (query === null || typeof window === "undefined") {
        return;
      }

      if (!query.currentSlug) {
        setJourney(undefined);
        setErrorMessage("Journey slug is missing.");
        setLoading(false);
        return;
      }

      const controller = new AbortController();
      setLoading(true);
      setErrorMessage(null);

      void (async () => {
        try {
          const response = await fetch(
            `/api/admin/journeys/${encodeURIComponent(query.currentSlug)}`,
            {
              credentials: "same-origin",
              headers: { Accept: "application/json" },
              signal: controller.signal,
            },
          );

          if (controller.signal.aborted) {
            return;
          }

          if (response.status === 404) {
            setJourney(undefined);
            setErrorMessage(`Journey "${query.currentSlug}" was not found.`);
            return;
          }

          if (!response.ok) {
            throw new Error(`Failed to load journey (HTTP ${response.status}).`);
          }

          const payload = (await response.json()) as { journey?: AdminJourneyDto };
          if (!payload.journey) {
            setJourney(undefined);
            setErrorMessage(`Journey "${query.currentSlug}" was not found.`);
            return;
          }

          setJourney(payload.journey);
        } catch (error) {
          if (controller.signal.aborted) {
            return;
          }
          setErrorMessage(error instanceof Error ? error.message : "Unable to load journey.");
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

  const handleDeleted = () => {
    if (navigate) {
      navigate("/admin");
    } else if (typeof window !== "undefined") {
      window.location.assign("/admin");
    }
  };

  return (
    <>
      <SeoHead
        title={journey() ? `Edit ${journey()?.title.en || slug()} | Admin` : "Edit Journey | Admin"}
        description="Edit a curated golf journey in the Albatross Society admin workspace."
        noindex
      />

      <AdminShell activePath="/admin">
        <div class="admin-page-header">
          <div>
            <h1 class="admin-page-header__title">Edit Journey</h1>
            <p class="admin-page-header__subtitle">
              {slug() ? `Slug: ${slug()}` : "Manage journey details, stops, and map configuration."}
            </p>
          </div>
          <div class="admin-actions-bar__group">
            <Show when={slug()}>
              {(currentSlug) => (
                <a
                  href={`/journeys/${encodeURIComponent(currentSlug())}`}
                  class="admin-btn admin-btn--secondary"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  View Public Page
                </a>
              )}
            </Show>
            <a href="/admin" class="admin-btn admin-btn--ghost">
              Back to Dashboard
            </a>
          </div>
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

        <Show
          when={!loading()}
          fallback={
            <output class="admin-loading" aria-live="polite">
              Loading journey…
            </output>
          }
        >
          <Show when={journey()}>
            {(loadedJourney) => (
              <JourneyEditor
                mode="edit"
                initialJourney={loadedJourney()}
                onDeleted={handleDeleted}
              />
            )}
          </Show>
        </Show>
      </AdminShell>
    </>
  );
}

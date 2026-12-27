import { isServer } from "@solidjs/web";
import { Link, useNavigate } from "@tanstack/solid-router";
import { Show, createEffect, createSignal } from "solid-js";
import { JourneyEditor } from "../../../components/admin/JourneyEditor";
import type { AdminJourney } from "@albatross/contracts/schemas";
import { describeAdminFailure } from "../../../lib/api/admin-failure.ts";
import { adminApi } from "../../../lib/api/admin.ts";
import { SeoHead } from "../../../lib/SeoHead";

export interface AdminEditJourneyPageProps {
  readonly slug: string;
}

/** Starts afresh for each journey, so nothing of one appears in another. */
export default function AdminEditJourneyPage(props: AdminEditJourneyPageProps) {
  return (
    <Show when={props.slug} keyed>
      {(slug) => <EditJourney slug={slug} />}
    </Show>
  );
}

function EditJourney(props: AdminEditJourneyPageProps) {
  const navigate = useNavigate();

  const [journey, setJourney] = createSignal<AdminJourney | undefined>(undefined);
  const [loading, setLoading] = createSignal(true);
  const [errorMessage, setErrorMessage] = createSignal<string | null>(null);
  const [refreshToken, setRefreshToken] = createSignal(0);

  createEffect(
    () => (isServer ? null : { currentSlug: props.slug, token: refreshToken() }),
    (query) => {
      if (query === null || typeof window === "undefined") {
        return;
      }

      const controller = new AbortController();
      setLoading(true);
      setErrorMessage(null);

      void (async () => {
        const result = await adminApi.getJourney(query.currentSlug, controller.signal);
        if (controller.signal.aborted) {
          return;
        }

        if (result.ok) {
          setJourney(result.data.journey);
        } else if (result.failure.name === "NotFound") {
          setJourney(undefined);
          setErrorMessage(`Journey "${query.currentSlug}" was not found.`);
        } else {
          setErrorMessage(describeAdminFailure(result.failure, "load journey"));
        }
        setLoading(false);
      })();

      return () => {
        controller.abort();
      };
    },
  );

  const handleDeleted = () => {
    void navigate({ to: "/admin" });
  };

  return (
    <>
      <SeoHead
        title={
          journey() ? `Edit ${journey()?.title.en || props.slug} | Admin` : "Edit Journey | Admin"
        }
        description="Edit a curated golf journey in the Albatross Society admin workspace."
        noindex
      />

      <div class="admin-page-header">
        <div>
          <h1 class="admin-page-header__title">Edit Journey</h1>
          <p class="admin-page-header__subtitle">Slug: {props.slug}</p>
        </div>
        <div class="admin-actions-bar__group">
          <a
            href={`/journeys/${encodeURIComponent(props.slug)}`}
            class="admin-btn admin-btn--secondary"
            target="_blank"
            rel="noopener noreferrer"
          >
            View Public Page
          </a>
          <Link to="/admin" activeOptions={{ exact: true }} class="admin-btn admin-btn--ghost">
            Back to Dashboard
          </Link>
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
            <JourneyEditor mode="edit" initialJourney={loadedJourney()} onDeleted={handleDeleted} />
          )}
        </Show>
      </Show>
    </>
  );
}

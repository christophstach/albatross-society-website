import { useInRouter, useLocation } from "@solidjs/router";
import { isServer } from "@solidjs/web";
import { Show, createMemo } from "solid-js";
import { BrandMark } from "../../components/BrandMark";
import { SeoHead } from "../../lib/SeoHead";

const ERROR_MESSAGES: Readonly<Record<string, string>> = {
  unauthorized:
    "Your Google account is not authorized to access the Albatross Society admin workspace.",
  not_configured: "Google sign-in is not yet configured for this environment.",
  invalid_state: "Your sign-in session expired or could not be verified. Please try again.",
  oauth_failed: "Google sign-in could not be completed. Please try again.",
  db_unavailable: "The admin database is currently unavailable. Please try again later.",
};

function resolveErrorMessage(code: string | null): string | null {
  if (!code) {
    return null;
  }
  return ERROR_MESSAGES[code] ?? "Unable to sign in. Please try again.";
}

export default function AdminLoginPage() {
  const inRouter = useInRouter();
  const location = inRouter ? useLocation() : undefined;

  const errorCode = createMemo<string | null>(() => {
    const search =
      location?.search ??
      (!isServer && typeof window !== "undefined" ? window.location.search : "");
    if (!search) {
      return null;
    }
    return new URLSearchParams(search).get("error");
  });

  const errorMessage = createMemo(() => resolveErrorMessage(errorCode()));

  return (
    <>
      <SeoHead
        title="Admin Sign In"
        description="Sign in to the Albatross Society editorial and inquiry workspace."
        noindex
      />

      <div class="admin-shell">
        <main
          id="main-content"
          class="admin-main"
          tabindex={-1}
          style={{
            display: "flex",
            "align-items": "center",
            "justify-content": "center",
            "min-block-size": "100dvh",
          }}
        >
          <section
            class="admin-card"
            aria-labelledby="admin-login-heading"
            style={{ "inline-size": "min(100%, 28rem)" }}
          >
            <div class="admin-card__header">
              <div style={{ display: "flex", "align-items": "center", gap: "var(--space-3)" }}>
                <BrandMark />
                <div>
                  <p class="admin-label" style={{ margin: "0" }}>
                    Albatross Society
                  </p>
                  <h1 id="admin-login-heading" class="admin-card__title">
                    Admin Sign In
                  </h1>
                </div>
              </div>
            </div>

            <div
              class="admin-card__body"
              style={{ display: "flex", "flex-direction": "column", gap: "var(--space-5)" }}
            >
              <p class="admin-hint" style={{ margin: "0", "font-size": "var(--text-sm)" }}>
                Sign in with an authorized Google account to manage curated golf journeys and
                private travel inquiries.
              </p>

              <Show when={errorMessage()}>
                {(message) => (
                  <div
                    class="admin-alert admin-alert--error"
                    role="alert"
                    style={{ "margin-block-end": "0" }}
                  >
                    <span>{message()}</span>
                  </div>
                )}
              </Show>

              <a href="/api/auth/google" class="admin-btn admin-btn--primary">
                Sign in with Google
              </a>

              <div style={{ "text-align": "center" }}>
                <a href="/" class="admin-btn admin-btn--ghost admin-btn--sm">
                  Return to Albatross Society
                </a>
              </div>
            </div>
          </section>
        </main>
      </div>
    </>
  );
}

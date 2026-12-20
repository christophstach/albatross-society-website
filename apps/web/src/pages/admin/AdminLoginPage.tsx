import { BrandMark } from "@albatross/ui";
import { isServer } from "@solidjs/web";
import { Show, createMemo, createSignal } from "solid-js";
import { useI18n } from "../../i18n";
import { SeoHead } from "../../lib/SeoHead";
import { inquiryQuery } from "../../lib/inquiry-link.ts";
import { useOptionalLocation } from "../../lib/router-hooks";

export default function AdminLoginPage() {
  const { t, localizePath } = useI18n();
  const location = useOptionalLocation();
  const [pending, setPending] = createSignal(false);
  const [error, setError] = createSignal<string>();
  const errorMessage = createMemo(() => {
    if (pending()) return null;
    const search = location?.().searchStr ?? (isServer ? "" : window.location.search);
    switch (error() ?? new URLSearchParams(search).get("error")) {
      case null:
        return null;
      case "unauthorized":
        return t("adminAuth.unauthorized");
      case "access_denied":
        return t("adminAuth.cancelled");
      case "not_configured":
        return t("adminAuth.unavailable");
      default:
        return t("adminAuth.failed");
    }
  });

  async function signIn() {
    if (pending()) return;
    setPending(true);
    try {
      const response = await fetch(
        "/api/auth/sign-in/google" + inquiryQuery(window.location.search),
        {
          method: "POST",
          credentials: "same-origin",
          redirect: "error",
          headers: { Accept: "application/json" },
        },
      );
      if (!response.ok) {
        setError(response.status === 503 || response.status === 429 ? "not_configured" : "failed");
        return;
      }
      const { url } = (await response.json()) as { url?: unknown };
      if (typeof url !== "string" || new URL(url).origin !== "https://accounts.google.com") {
        setError("failed");
        return;
      }
      window.location.replace(url);
    } catch {
      setError("failed");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <SeoHead
        title={t("adminAuth.title")}
        pathname="/admin/login"
        description={t("adminAuth.description")}
        noindex
      />
      <div class="admin-shell">
        <main id="main-content" class="admin-main admin-login" tabindex={-1}>
          <section class="admin-card" aria-labelledby="admin-login-heading">
            <div class="admin-card__header">
              <BrandMark />
              <div>
                <p class="admin-label" translate="no">
                  {t("meta.siteName")}
                </p>
                <h1 id="admin-login-heading" class="admin-card__title">
                  {t("adminAuth.title")}
                </h1>
              </div>
            </div>
            <div class="admin-card__body">
              <Show when={errorMessage()}>
                {(message) => (
                  <div class="admin-alert admin-alert--error" role="alert">
                    {message()}
                  </div>
                )}
              </Show>
              <button
                type="button"
                class="admin-btn admin-btn--primary"
                disabled={pending()}
                onClick={() => void signIn()}
              >
                <Show when={pending()}>
                  <span class="btn-spinner" aria-hidden="true" />
                </Show>
                <span>{pending() ? t("adminAuth.connecting") : t("adminAuth.signIn")}</span>
              </button>
              <a href={localizePath("/")} class="admin-btn admin-btn--ghost admin-btn--sm">
                {t("adminAuth.back")}
              </a>
            </div>
          </section>
        </main>
      </div>
    </>
  );
}

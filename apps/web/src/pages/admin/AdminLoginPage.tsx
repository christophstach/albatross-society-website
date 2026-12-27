import { BrandMark } from "@albatross/ui";
import { isServer } from "@solidjs/web";
import { Show, createMemo, createSignal } from "solid-js";
import { useI18n } from "../../i18n";
import { SeoHead } from "../../lib/SeoHead";
import { adminApi } from "../../lib/api/admin.ts";
import type { ApiFailure } from "../../lib/api/request.ts";
import { inquiryQuery } from "../../lib/inquiry-link.ts";
import { useOptionalLocation } from "../../lib/router-hooks";

function signInError({ name }: ApiFailure): string {
  if (name === "RateLimited") return "too_many";
  return name === "ServiceUnavailable" ? "not_configured" : "failed";
}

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
      case "too_many":
        return t("adminAuth.tooMany");
      default:
        return t("adminAuth.failed");
    }
  });

  async function signIn() {
    if (pending()) return;
    setPending(true);
    const result = await adminApi.signIn(inquiryQuery(window.location.search));
    if (result.ok) window.location.replace(result.data.url);
    else setError(signInError(result.failure));
    setPending(false);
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

import { useInRouter, useLocation } from "@solidjs/router";
import { isServer } from "@solidjs/web";
import { Show, createMemo, createSignal } from "solid-js";
import { BrandMark } from "../../components/BrandMark";
import { useI18n } from "../../i18n";
import { SeoHead } from "../../lib/SeoHead";

export default function AdminLoginPage() {
  const { t, localizePath } = useI18n();
  const inRouter = useInRouter();
  const location = inRouter ? useLocation() : undefined;
  const [status, setStatus] = createSignal<"idle" | "connecting" | "failed" | "unavailable">(
    "idle",
  );

  const errorMessage = createMemo(() => {
    switch (status()) {
      case "connecting":
        return null;
      case "failed":
        return t("adminAuth.failed");
      case "unavailable":
        return t("adminAuth.unavailable");
    }
    const search = location?.search ?? (isServer ? "" : window.location.search);
    switch (new URLSearchParams(search).get("error")) {
      case null:
        return null;
      case "not_configured":
      case "db_unavailable":
        return t("adminAuth.unavailable");
      default:
        return t("adminAuth.failed");
    }
  });

  async function signIn(form: HTMLFormElement) {
    if (status() === "connecting") return;
    setStatus("connecting");
    try {
      const fields = new FormData(form);
      const response = await fetch("/api/auth/sign-in/email", {
        method: "POST",
        credentials: "same-origin",
        redirect: "error",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: String(fields.get("email")).trim(),
          password: fields.get("password"),
        }),
      });
      if (!response.ok || (await response.json()).ok !== true) {
        setStatus(response.status === 503 || response.status === 429 ? "unavailable" : "failed");
        return;
      }
      window.location.replace("/admin");
    } catch {
      setStatus("failed");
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
                    {t("meta.siteName")}
                  </p>
                  <h1 id="admin-login-heading" class="admin-card__title">
                    {t("adminAuth.title")}
                  </h1>
                </div>
              </div>
            </div>

            <form
              method="post"
              onSubmit={(event) => {
                event.preventDefault();
                void signIn(event.currentTarget);
              }}
              class="admin-card__body"
              style={{ display: "flex", "flex-direction": "column", gap: "var(--space-5)" }}
            >
              <div class="admin-field">
                <label class="admin-label" for="admin-email">
                  {t("adminAuth.email")}
                </label>
                <input
                  class="admin-input"
                  type="email"
                  name="email"
                  id="admin-email"
                  autocomplete="username"
                  required
                />
              </div>
              <div class="admin-field">
                <label class="admin-label" for="admin-password">
                  {t("adminAuth.password")}
                </label>
                <input
                  class="admin-input"
                  type="password"
                  name="password"
                  id="admin-password"
                  autocomplete="current-password"
                  required
                />
              </div>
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

              <button
                type="submit"
                class="admin-btn admin-btn--primary"
                disabled={status() === "connecting"}
              >
                {status() === "connecting" ? t("adminAuth.connecting") : t("adminAuth.signIn")}
              </button>

              <div style={{ "text-align": "center" }}>
                <a href={localizePath("/")} class="admin-btn admin-btn--ghost admin-btn--sm">
                  {t("adminAuth.back")}
                </a>
              </div>
            </form>
          </section>
        </main>
      </div>
    </>
  );
}

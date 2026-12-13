import { useInRouter, useLocation } from "@solidjs/router";
import { isServer } from "@solidjs/web";
import { Show, createMemo, createSignal } from "solid-js";
import { BrandMark } from "../../components/BrandMark";
import { useI18n } from "../../i18n";
import { SeoHead } from "../../lib/SeoHead";

type AuthError =
  | "failed"
  | "notApproved"
  | "setupChangeFailed"
  | "unavailable"
  | "mismatch"
  | "invalidPassword"
  | "changeFailed"
  | "expired"
  | "signOutError";

async function post(path: string, data?: Record<string, string>) {
  return fetch(path, {
    method: "POST",
    credentials: "same-origin",
    redirect: "error",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

function hex(bytes: Uint8Array) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export default function AdminLoginPage() {
  const { t, localizePath } = useI18n();
  const inRouter = useInRouter();
  const location = inRouter ? useLocation() : undefined;
  const query = createMemo(
    () => new URLSearchParams(location?.search ?? (isServer ? "" : window.location.search)),
  );
  const [changeMode, setChangeMode] = createSignal<boolean | undefined>(undefined);
  const changing = createMemo(() => changeMode() ?? query().get("change") === "1");
  const [pending, setPending] = createSignal<"submit" | "logout" | null>(null);
  const [saved, setSaved] = createSignal(false);
  const [error, setError] = createSignal<AuthError | null>(null);
  // Only the digest is displayed. The credential lives in this page instance.
  let proof: string | undefined;
  const [setup, setSetup] = createSignal<{ email: string; code: string }>();
  const [copied, setCopied] = createSignal(false);
  const title = createMemo(() => {
    if (changing()) return t("adminAuth.changeTitle");
    return setup() ? t("adminAuth.approvalTitle") : t("adminAuth.title");
  });

  async function copyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      if (setup()?.code === code) setCopied(true);
    } catch {
      const field = document.getElementById("browser-code");
      if (field instanceof HTMLInputElement) {
        field.focus();
        field.select();
      }
    }
  }

  const errorMessage = createMemo(() => {
    if (pending()) return null;
    const key = error();
    if (key) return t(`adminAuth.${key}`);
    if (changeMode() !== undefined || changing()) return null;
    switch (query().get("error")) {
      case null:
        return null;
      case "not_configured":
      case "db_unavailable":
        return t("adminAuth.unavailable");
      default:
        return t("adminAuth.failed");
    }
  });

  function switchForm(form: HTMLFormElement, change: boolean) {
    form.reset();
    if (!change) {
      proof = undefined;
      setSetup(undefined);
      setCopied(false);
    }
    setChangeMode(change);
    window.history.replaceState(
      window.history.state,
      "",
      change ? "/admin/login?change=1" : "/admin/login",
    );
    document.getElementById("admin-login-heading")?.focus();
  }

  async function submit(form: HTMLFormElement) {
    if (pending()) return;
    setSaved(false);
    setError(null);
    const fields = new FormData(form);
    const email = setup()?.email ?? String(fields.get("email") ?? "").trim();
    const password = proof ?? String(fields.get("password") ?? "");
    const newPassword = String(fields.get("newPassword"));
    const change = changing();
    if (change) {
      if (
        newPassword.trim().length < 20 ||
        newPassword.trim().toLowerCase() === email.toLowerCase() ||
        newPassword.startsWith("setup-v1:") ||
        newPassword.length > 128 ||
        /[\r\n]/.test(newPassword) ||
        newPassword.normalize("NFKC") === password.normalize("NFKC")
      ) {
        setError("invalidPassword");
        return;
      }
      if (newPassword !== fields.get("confirmPassword")) {
        setError("mismatch");
        return;
      }
    }

    setPending("submit");
    try {
      if (!change && !setup() && email && email.toLowerCase() === password.trim().toLowerCase()) {
        const secret = `setup-v1:${hex(crypto.getRandomValues(new Uint8Array(32)))}`;
        const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret));
        proof = secret;
        setSetup({ email, code: hex(new Uint8Array(digest)) });
        form.reset();
        setChangeMode(false);
        document.getElementById("admin-login-heading")?.focus();
        return;
      }
      const response = change
        ? await post("/api/auth/change-password", { currentPassword: password, newPassword })
        : await post("/api/auth/sign-in/email", { email, password });
      if (change && (response.status === 401 || response.status === 403)) {
        switchForm(form, false);
        setError("expired");
        return;
      }
      if (response.status === 503 || response.status === 429) {
        setError("unavailable");
        return;
      }
      const result = response.ok && (await response.json());
      if (result?.ok !== true) {
        if (setup()) setError(change ? "setupChangeFailed" : "notApproved");
        else setError(change ? "changeFailed" : "failed");
        return;
      }
      if (change) {
        switchForm(form, false);
        setSaved(true);
      } else if (result.mustChangePassword === true) {
        switchForm(form, true);
      } else {
        window.location.replace("/admin");
      }
    } catch {
      setError(setup() ? "unavailable" : change ? "changeFailed" : "failed");
    } finally {
      setPending(null);
    }
  }

  async function signOut(form: HTMLFormElement) {
    if (pending()) return;
    setPending("logout");
    setError(null);
    try {
      const response = await post("/api/auth/logout");
      if (response.status === 401 || (response.ok && (await response.json()).ok === true)) {
        switchForm(form, false);
      } else {
        setError("signOutError");
      }
    } catch {
      setError("signOutError");
    } finally {
      setPending(null);
    }
  }

  return (
    <>
      <SeoHead
        title={title()}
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
                  <h1 id="admin-login-heading" tabindex={-1} class="admin-card__title">
                    {title()}
                  </h1>
                </div>
              </div>
            </div>

            <form
              method="post"
              onSubmit={(event) => {
                event.preventDefault();
                void submit(event.currentTarget);
              }}
              class="admin-card__body"
              style={{ display: "flex", "flex-direction": "column", gap: "var(--space-5)" }}
            >
              <Show when={saved()}>
                <output class="admin-alert admin-alert--success">{t("adminAuth.changed")}</output>
              </Show>
              <Show when={changing()}>
                <p id="password-hint" class="admin-hint">
                  {setup() ? t("adminAuth.setupHint") : t("adminAuth.passwordHint")}
                </p>
              </Show>
              <Show when={!changing() && setup()}>
                {(approval) => (
                  <>
                    <p class="admin-hint" id="approval-hint">
                      {t("adminAuth.approvalHint")}
                    </p>
                    <div class="admin-field">
                      <label class="admin-label" for="browser-code">
                        {t("adminAuth.browserCode")}
                      </label>
                      <input
                        class="admin-input"
                        id="browser-code"
                        type="text"
                        readonly
                        aria-describedby="approval-hint"
                        value={approval().code}
                        onFocus={(event) => event.currentTarget.select()}
                      />
                    </div>
                    <button
                      class="admin-btn admin-btn--secondary"
                      type="button"
                      onClick={() => void copyCode(approval().code)}
                    >
                      {copied() ? t("adminAuth.copied") : t("adminAuth.copyCode")}
                    </button>
                  </>
                )}
              </Show>
              <Show when={!changing() && !setup()}>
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
              </Show>
              <Show when={!setup()}>
                <div class="admin-field">
                  <label class="admin-label" for="admin-password">
                    {changing() ? t("adminAuth.temporaryPassword") : t("adminAuth.password")}
                  </label>
                  <input
                    class="admin-input"
                    type="password"
                    name="password"
                    id="admin-password"
                    autocomplete="current-password"
                    aria-describedby={changing() ? undefined : "first-login-hint"}
                    required
                  />
                  <Show when={!changing()}>
                    <p class="admin-hint" id="first-login-hint">
                      {t("adminAuth.firstLogin")}
                    </p>
                  </Show>
                </div>
              </Show>
              <Show when={changing()}>
                <div class="admin-field">
                  <label class="admin-label" for="admin-new-password">
                    {t("adminAuth.newPassword")}
                  </label>
                  <input
                    class="admin-input"
                    type="password"
                    name="newPassword"
                    id="admin-new-password"
                    autocomplete="new-password"
                    aria-describedby="password-hint"
                    required
                  />
                </div>
                <div class="admin-field">
                  <label class="admin-label" for="admin-confirm-password">
                    {t("adminAuth.confirmPassword")}
                  </label>
                  <input
                    class="admin-input"
                    type="password"
                    name="confirmPassword"
                    id="admin-confirm-password"
                    autocomplete="new-password"
                    required
                  />
                </div>
              </Show>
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

              <button type="submit" class="admin-btn admin-btn--primary" disabled={!!pending()}>
                {changing()
                  ? pending() === "submit"
                    ? t("adminAuth.savingPassword")
                    : t("adminAuth.savePassword")
                  : pending() === "submit"
                    ? t("adminAuth.connecting")
                    : setup()
                      ? t("adminAuth.approved")
                      : t("adminAuth.signIn")}
              </button>
              <Show when={!changing() && setup()}>
                <button
                  class="admin-btn admin-btn--secondary"
                  type="button"
                  disabled={!!pending()}
                  onClick={(event) => {
                    const form = event.currentTarget.form;
                    setError(null);
                    if (form) switchForm(form, false);
                  }}
                >
                  {t("adminAuth.cancelSetup")}
                </button>
              </Show>

              <Show when={changing()}>
                <button
                  class="admin-btn admin-btn--secondary"
                  type="button"
                  disabled={!!pending()}
                  onClick={(event) => {
                    const form = event.currentTarget.form;
                    if (form) void signOut(form);
                  }}
                >
                  {pending() === "logout" ? t("adminAuth.signingOut") : t("adminAuth.signOut")}
                </button>
              </Show>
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

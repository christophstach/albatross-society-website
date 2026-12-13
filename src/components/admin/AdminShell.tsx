import { useInRouter, useLocation } from "@solidjs/router";
import { isServer } from "@solidjs/web";
import { For, Show, createEffect, createMemo, createSignal, type ParentProps } from "solid-js";
import { useI18n } from "../../i18n";
import { BrandMark } from "../BrandMark";
import type { AdminUserDto } from "./types";

export interface AdminShellProps extends ParentProps {
  readonly activePath?: string;
}

const ADMIN_NAV_ITEMS = [
  { href: "/admin", label: "Dashboard & Journeys" },
  { href: "/admin/journeys/new", label: "New Journey" },
  { href: "/admin/media", label: "Media" },
  { href: "/admin/inquiries", label: "Inquiries" },
] as const;

type AuthState = "loading" | "authenticated" | "redirecting" | "error";

function getInitials(name: string, email: string): string {
  const source = name.trim() || email.trim();
  if (!source) {
    return "A";
  }
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

function redirectToLogin(changeRequired = false): void {
  if (typeof window !== "undefined") {
    window.location.replace(changeRequired ? "/admin/login?change=1" : "/admin/login");
  }
}

export function AdminShell(props: AdminShellProps) {
  const { t } = useI18n();
  const inRouter = useInRouter();
  const location = inRouter ? useLocation() : undefined;

  const [authState, setAuthState] = createSignal<AuthState>("loading");
  const [user, setUser] = createSignal<AdminUserDto | null>(null);
  const [signOutFailed, setSignOutFailed] = createSignal(false);
  const [signingOut, setSigningOut] = createSignal(false);
  const [retryToken, setRetryToken] = createSignal(0);

  const currentPath = createMemo(() => props.activePath ?? location?.pathname ?? "/admin");

  const isNavActive = (href: string): boolean => {
    const path = currentPath().replace(/\/+$/, "") || "/";
    if (href === "/admin") {
      return (
        path === "/admin" || (path.startsWith("/admin/journeys/") && path !== "/admin/journeys/new")
      );
    }
    return path === href || path.startsWith(`${href}/`);
  };

  createEffect(
    () => (isServer ? null : retryToken()),
    (token) => {
      if (token === null || typeof window === "undefined") {
        return;
      }

      const controller = new AbortController();
      setAuthState("loading");
      setSignOutFailed(false);

      void (async () => {
        try {
          const response = await fetch("/api/auth/me", {
            credentials: "same-origin",
            headers: { Accept: "application/json" },
            signal: controller.signal,
          });

          if (controller.signal.aborted) {
            return;
          }

          if (response.status === 401 || response.status === 403) {
            const changeRequired =
              response.status === 403 &&
              (await response.json().catch(() => null))?.code === "PASSWORD_CHANGE_REQUIRED";
            if (controller.signal.aborted) return;
            setUser(null);
            setAuthState("redirecting");
            redirectToLogin(changeRequired);
            return;
          }

          if (!response.ok) {
            throw new Error(`Unable to verify session (HTTP ${response.status}).`);
          }

          const payload = (await response.json()) as { user?: AdminUserDto };
          if (!payload.user) {
            setUser(null);
            setAuthState("redirecting");
            redirectToLogin();
            return;
          }

          setUser(payload.user);
          setAuthState("authenticated");
        } catch {
          if (controller.signal.aborted) {
            return;
          }
          setAuthState("error");
        }
      })();

      return () => {
        controller.abort();
      };
    },
  );

  const handleSignOut = async () => {
    if (signingOut()) {
      return;
    }

    setSigningOut(true);
    setSignOutFailed(false);
    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
        headers: { Accept: "application/json" },
      });
      if (!response.ok || (await response.json()).ok !== true) {
        setSignOutFailed(true);
        return;
      }
      setUser(null);
      setAuthState("redirecting");
      redirectToLogin();
    } catch {
      setSignOutFailed(true);
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div class="admin-shell">
      <Show
        when={authState() === "authenticated" && user()}
        fallback={
          <main id="main-content" class="admin-main" tabindex={-1}>
            <Show
              when={authState() === "error"}
              fallback={
                <output class="admin-loading" aria-live="polite">
                  {authState() === "redirecting"
                    ? t("adminAuth.redirecting")
                    : t("adminAuth.loading")}
                </output>
              }
            >
              <div class="admin-alert admin-alert--error" role="alert">
                <span>{t("adminAuth.sessionError")}</span>
                <button
                  type="button"
                  class="admin-btn admin-btn--secondary admin-btn--sm"
                  onClick={() => setRetryToken((count) => count + 1)}
                >
                  {t("adminAuth.retry")}
                </button>
              </div>
            </Show>
          </main>
        }
      >
        {(currentUser) => (
          <>
            <header class="admin-header">
              <div class="admin-header__inner">
                <a class="admin-brand" href="/admin">
                  <BrandMark />
                  <span class="admin-brand__text">
                    <span class="admin-brand__eyebrow">Albatross Society</span>
                    <span class="admin-brand__title">Admin</span>
                  </span>
                </a>

                <nav class="admin-nav" aria-label="Admin navigation">
                  <ul class="admin-nav__list">
                    <For each={ADMIN_NAV_ITEMS}>
                      {(item) => (
                        <li>
                          <a
                            href={item.href}
                            class={
                              isNavActive(item.href)
                                ? "admin-nav__link admin-nav__link--active"
                                : "admin-nav__link"
                            }
                            aria-current={isNavActive(item.href) ? "page" : undefined}
                          >
                            {item.label}
                          </a>
                        </li>
                      )}
                    </For>
                    <li>
                      <a href="/" class="admin-nav__link" target="_blank" rel="noopener noreferrer">
                        View Site
                      </a>
                    </li>
                  </ul>
                </nav>

                <div class="admin-header__user">
                  <div class="admin-user-pill">
                    <Show
                      when={currentUser().avatarUrl}
                      fallback={
                        <span class="admin-user-pill__avatar" aria-hidden="true">
                          {getInitials(currentUser().name, currentUser().email)}
                        </span>
                      }
                    >
                      {(avatarUrl) => (
                        <img
                          class="admin-user-pill__avatar"
                          src={avatarUrl()}
                          alt=""
                          width={32}
                          height={32}
                          referrerpolicy="no-referrer"
                        />
                      )}
                    </Show>
                    <div class="admin-user-pill__meta">
                      <span class="admin-user-pill__name">{currentUser().name}</span>
                      <span class="admin-user-pill__email">{currentUser().email}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    class="admin-logout-btn"
                    disabled={signingOut()}
                    onClick={() => void handleSignOut()}
                  >
                    {signingOut() ? t("adminAuth.signingOut") : t("adminAuth.signOut")}
                  </button>
                </div>
              </div>
            </header>

            <main id="main-content" class="admin-main" tabindex={-1}>
              <Show when={signOutFailed()}>
                <div class="admin-alert admin-alert--error" role="alert">
                  {t("adminAuth.signOutError")}
                </div>
              </Show>
              {props.children}
            </main>
          </>
        )}
      </Show>
    </div>
  );
}

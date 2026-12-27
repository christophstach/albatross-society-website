import { BrandMark } from "@albatross/ui";
import { Link, useLocation, useRouter } from "@tanstack/solid-router";
import {
  For,
  Show,
  createEffect,
  createMemo,
  createSignal,
  onSettled,
  type ParentProps,
} from "solid-js";
import { useI18n } from "../../i18n";
import { returnToSignIn } from "../../lib/api/admin-failure.ts";
import { adminApi } from "../../lib/api/admin.ts";
import { checkAdminSession, type AdminSession } from "../../lib/admin-session.ts";

export interface AdminShellProps extends ParentProps {
  readonly session: AdminSession;
}

const ADMIN_NAV_ITEMS = [
  { href: "/admin", label: "Dashboard & Journeys" },
  { href: "/admin/journeys/new", label: "New Journey" },
  { href: "/admin/media", label: "Media" },
  { href: "/admin/inquiries", label: "Inquiries" },
] as const;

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

export function AdminShell(props: AdminShellProps) {
  const { t } = useI18n();
  const router = useRouter();
  const location = useLocation();
  let mainRef: HTMLElement | undefined;

  const [session, setSession] = createSignal<AdminSession>(() => props.session);
  const [signOutFailed, setSignOutFailed] = createSignal(false);
  const [signingOut, setSigningOut] = createSignal(false);
  const [retrying, setRetrying] = createSignal(false);

  const user = createMemo(() => {
    const current = session();
    return typeof current === "string" ? undefined : current;
  });
  const currentPath = createMemo(() => location().pathname.replace(/\/+$/, ""));

  const isNavActive = (href: string): boolean => {
    const path = currentPath();
    if (href === "/admin") {
      return (
        path === "/admin" || (path.startsWith("/admin/journeys/") && path !== "/admin/journeys/new")
      );
    }
    return path === href || path.startsWith(`${href}/`);
  };

  // The server has just confirmed the session for the first page, so only moves ask again.
  createEffect(
    currentPath,
    () => {
      const controller = new AbortController();
      void (async () => {
        const result = await checkAdminSession(controller.signal);
        // A refusal is already on its way to sign-in. The page stays, because it may hold unsaved
        // work, and the API checks every request itself.
        if (!controller.signal.aborted && typeof result !== "string") setSession(result);
      })();
      return () => {
        controller.abort();
      };
    },
    { defer: true },
  );

  onSettled(() =>
    router.subscribe("onRendered", ({ fromLocation, pathChanged }) => {
      if (fromLocation && pathChanged) mainRef?.focus({ preventScroll: true });
    }),
  );

  const retry = async () => {
    if (retrying()) return;
    setRetrying(true);
    setSession(await checkAdminSession(new AbortController().signal));
    setRetrying(false);
  };

  const handleSignOut = async () => {
    if (signingOut()) {
      return;
    }

    setSigningOut(true);
    setSignOutFailed(false);
    const result = await adminApi.logout();
    if (result.ok) {
      setSession("refused");
      returnToSignIn();
    } else {
      setSignOutFailed(true);
    }
    setSigningOut(false);
  };

  return (
    <div class="admin-shell">
      <Show
        when={user()}
        fallback={
          <main id="main-content" class="admin-main" tabindex={-1}>
            <Show
              when={session() === "unavailable"}
              fallback={
                <output class="admin-loading" aria-live="polite">
                  {t("adminAuth.redirecting")}
                </output>
              }
            >
              <div class="admin-alert admin-alert--error" role="alert">
                <span>{t("adminAuth.sessionError")}</span>
                <button
                  type="button"
                  class="admin-btn admin-btn--secondary admin-btn--sm"
                  disabled={retrying()}
                  onClick={() => void retry()}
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
                <Link
                  class="admin-brand"
                  to="/admin"
                  activeProps={{}}
                  activeOptions={{ exact: true }}
                >
                  <BrandMark />
                  <span class="admin-brand__text">
                    <span class="admin-brand__eyebrow" translate="no">
                      Albatross Society
                    </span>
                    <span class="admin-brand__title">Admin</span>
                  </span>
                </Link>

                <nav class="admin-nav" aria-label="Admin navigation">
                  <ul class="admin-nav__list">
                    <For each={ADMIN_NAV_ITEMS}>
                      {(item) => (
                        <li>
                          <Link
                            to={item.href}
                            activeOptions={{ exact: true, includeSearch: false }}
                            activeProps={{}}
                            class={
                              isNavActive(item.href)
                                ? "admin-nav__link admin-nav__link--active"
                                : "admin-nav__link"
                            }
                            aria-current={isNavActive(item.href) ? "page" : undefined}
                          >
                            {item.label}
                          </Link>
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

            <main
              ref={(el) => {
                mainRef = el;
              }}
              id="main-content"
              class="admin-main"
              tabindex={-1}
            >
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

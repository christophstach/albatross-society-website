import { useLocation } from "@solidjs/router";
import { isServer } from "@solidjs/web";
import { For, createEffect, createMemo, createSignal } from "solid-js";
import { SUPPORTED_LOCALES, stripLocalePrefix, useI18n, type Locale } from "../i18n";
import { BrandMark } from "./BrandMark";

const NAV_ITEMS = [
  { path: "/journeys", labelKey: "nav.journeys" },
  { path: "/experiences", labelKey: "nav.experiences" },
  { path: "/about", labelKey: "nav.about" },
  { path: "/inquire", labelKey: "nav.inquire" },
] as const;

const LOCALE_SHORT_LABELS: Record<Locale, string> = {
  en: "EN",
  "zh-Hans": "简体",
  "zh-Hant": "繁體",
};

const DRAWER_ID = "mobile-navigation-drawer";

export function SiteHeader() {
  const { locale, t, localizePath } = useI18n();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = createSignal(false);
  const [scrolled, setScrolled] = createSignal(false);

  const canonicalPath = createMemo(() => stripLocalePrefix(location.pathname));

  const isNavActive = (path: string) => {
    const current = canonicalPath();
    if (path === "/") {
      return current === "/";
    }
    return current === path || current.startsWith(`${path}/`);
  };
  const closeMenu = () => setMenuOpen(false);

  createEffect(
    () => location.pathname,
    () => {
      setMenuOpen(false);
    },
  );

  const updateScroll = () => {
    setScrolled(window.scrollY > 16);
  };

  createEffect(
    () => !isServer,
    (isClient) => {
      if (!isClient || typeof window === "undefined") {
        return;
      }

      updateScroll();
      window.addEventListener("scroll", updateScroll, { passive: true });
      return () => {
        window.removeEventListener("scroll", updateScroll);
      };
    },
  );

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      setMenuOpen(false);
    }
  };

  createEffect(
    () => menuOpen(),
    (isOpen) => {
      if (isServer || !isOpen || typeof window === "undefined") {
        return;
      }

      window.addEventListener("keydown", handleKeyDown);
      return () => {
        window.removeEventListener("keydown", handleKeyDown);
      };
    },
  );

  return (
    <>
      <header class={scrolled() ? "site-header site-header--scrolled" : "site-header"}>
        <div class="container site-header__inner">
          <a class="site-header__brand" href={localizePath("/")}>
            <BrandMark />
            <span class="site-header__brand-name">{t("meta.siteName")}</span>
          </a>

          <nav class="site-header__nav" aria-label={t("a11y.primaryNav")}>
            <ul class="site-header__nav-list">
              <For each={NAV_ITEMS}>
                {(item) => (
                  <li>
                    <a
                      class={
                        isNavActive(item.path)
                          ? "site-header__nav-link site-header__nav-link--active"
                          : "site-header__nav-link"
                      }
                      href={localizePath(item.path)}
                      aria-current={isNavActive(item.path) ? "page" : undefined}
                    >
                      {t(item.labelKey)}
                    </a>
                  </li>
                )}
              </For>
            </ul>
          </nav>

          <div class="site-header__actions">
            <nav class="locale-switcher" aria-label={t("a11y.languageSwitcher")}>
              <For each={SUPPORTED_LOCALES}>
                {(targetLocale) => (
                  <a
                    class={
                      locale() === targetLocale
                        ? "locale-switcher__link locale-switcher__link--active"
                        : "locale-switcher__link"
                    }
                    href={localizePath(canonicalPath(), targetLocale)}
                    hreflang={targetLocale}
                    lang={targetLocale}
                    aria-current={locale() === targetLocale ? "true" : undefined}
                  >
                    {LOCALE_SHORT_LABELS[targetLocale]}
                  </a>
                )}
              </For>
            </nav>

            <a class="btn btn--primary" href={localizePath("/journeys")}>
              {t("nav.exploreCta")}
            </a>

            <button
              type="button"
              class="site-header__menu-btn"
              aria-label={t("a11y.openMenu")}
              aria-expanded={menuOpen() ? "true" : "false"}
              aria-controls={DRAWER_ID}
              onClick={() => setMenuOpen(true)}
            >
              <svg
                viewBox="0 0 24 24"
                width="20"
                height="20"
                fill="none"
                stroke="currentColor"
                stroke-width="1.75"
                stroke-linecap="round"
                aria-hidden="true"
              >
                <line x1="3" y1="7" x2="21" y2="7" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="17" x2="21" y2="17" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      <div
        id={DRAWER_ID}
        class={menuOpen() ? "mobile-drawer mobile-drawer--open" : "mobile-drawer"}
        aria-hidden={menuOpen() ? undefined : "true"}
      >
        <button
          type="button"
          class="mobile-drawer__backdrop"
          aria-label={t("a11y.closeMenu")}
          tabindex={menuOpen() ? 0 : -1}
          onClick={closeMenu}
        />

        <dialog
          class="mobile-drawer__panel"
          open={menuOpen()}
          aria-modal="true"
          aria-label={t("a11y.primaryNav")}
          style={{
            margin: "0",
            padding: "0",
            "inset-inline-start": "auto",
            "max-inline-size": "none",
            "max-block-size": "none",
            border: "0",
            "border-inline-start": "var(--border-width-default) solid var(--color-border)",
          }}
        >
          <div class="mobile-drawer__header">
            <a class="site-header__brand" href={localizePath("/")} onClick={closeMenu}>
              <BrandMark />
              <span class="site-header__brand-name">{t("meta.siteName")}</span>
            </a>

            <button
              type="button"
              class="mobile-drawer__close"
              aria-label={t("a11y.closeMenu")}
              onClick={closeMenu}
            >
              <svg
                viewBox="0 0 24 24"
                width="20"
                height="20"
                fill="none"
                stroke="currentColor"
                stroke-width="1.75"
                stroke-linecap="round"
                aria-hidden="true"
              >
                <line x1="6" y1="6" x2="18" y2="18" />
                <line x1="18" y1="6" x2="6" y2="18" />
              </svg>
            </button>
          </div>

          <nav class="mobile-drawer__nav" aria-label={t("a11y.primaryNav")}>
            <For each={NAV_ITEMS}>
              {(item) => (
                <a
                  class="mobile-drawer__link"
                  href={localizePath(item.path)}
                  aria-current={isNavActive(item.path) ? "page" : undefined}
                  onClick={closeMenu}
                >
                  {t(item.labelKey)}
                </a>
              )}
            </For>
          </nav>

          <div class="mobile-drawer__footer">
            <nav class="locale-switcher" aria-label={t("a11y.languageSwitcher")}>
              <For each={SUPPORTED_LOCALES}>
                {(targetLocale) => (
                  <a
                    class={
                      locale() === targetLocale
                        ? "locale-switcher__link locale-switcher__link--active"
                        : "locale-switcher__link"
                    }
                    href={localizePath(canonicalPath(), targetLocale)}
                    hreflang={targetLocale}
                    lang={targetLocale}
                    aria-current={locale() === targetLocale ? "true" : undefined}
                    onClick={closeMenu}
                  >
                    {LOCALE_SHORT_LABELS[targetLocale]}
                  </a>
                )}
              </For>
            </nav>

            <a class="btn btn--primary" href={localizePath("/journeys")} onClick={closeMenu}>
              {t("nav.exploreCta")}
            </a>
          </div>
        </dialog>
      </div>
    </>
  );
}

import { BrandMark } from "@albatross/ui";
import { isServer } from "@solidjs/web";
import { For, Match, Show, Switch, createEffect, createMemo, createSignal } from "solid-js";
import { getLocalizedText } from "../content/journeys";
import { resolveMediaSrcSet } from "../content/media";
import { SUPPORTED_LOCALES, stripLocalePrefix, useI18n, type Locale } from "../i18n";
import { usePublishedJourneys } from "../lib/journeysStore";
import { useOptionalLocation } from "../lib/router-hooks";
import { resolveMediaAlt, useSiteMedia } from "../lib/siteMediaStore";
import { useTheme } from "../lib/theme";

const NAV_ITEMS = [
  { number: "01", path: "/journeys", labelKey: "nav.journeys" },
  { number: "02", path: "/experiences", labelKey: "nav.experiences" },
  { number: "03", path: "/about", labelKey: "nav.about" },
] as const;

const LOCALE_SHORT_LABELS: Record<Locale, string> = {
  en: "EN",
  "zh-Hans": "简体",
  "zh-Hant": "繁體",
};

const DRAWER_ID = "mobile-navigation-drawer";

export function SiteHeader() {
  const { locale, t, localizePath } = useI18n();
  const { theme, cycleTheme } = useTheme();
  const location = useOptionalLocation();
  const publishedJourneys = usePublishedJourneys();
  const siteMedia = useSiteMedia();
  const [menuOpen, setMenuOpen] = createSignal(false);
  const [scrolled, setScrolled] = createSignal(false);

  const featuredJourney = createMemo(() => {
    const items = publishedJourneys();
    return items.find((item) => item.featured) ?? items[0];
  });

  const featuredCover = createMemo(() => {
    const journey = featuredJourney();
    if (!journey) return undefined;
    if (journey.coverImage?.url?.trim()) {
      return journey.coverImage;
    }
    if (journey.slug === "across-iberia") {
      return siteMedia()["home.featured"];
    }
    return undefined;
  });

  let menuBtnRef: HTMLButtonElement | undefined;
  let closeBtnRef: HTMLButtonElement | undefined;
  let drawerPanelRef: HTMLDialogElement | undefined;

  const pathname = createMemo(() => location?.().pathname ?? "/");
  const canonicalPath = createMemo(() => stripLocalePrefix(pathname()));
  const languagePath = () => location?.().href ?? "/";
  const isHomeRoute = createMemo(() => canonicalPath() === "/");
  const headerClass = createMemo(() => {
    const classes = ["site-header"];
    if (isHomeRoute()) {
      classes.push("site-header--home");
      if (!scrolled()) {
        classes.push("site-header--overlay");
      }
    }
    if (scrolled()) {
      classes.push("site-header--scrolled");
    }
    return classes.join(" ");
  });

  const themeLabel = createMemo(() => {
    const current = theme();
    if (current === "light") {
      return t("a11y.themeLight");
    }
    if (current === "dark") {
      return t("a11y.themeDark");
    }
    return t("a11y.themeSystem");
  });

  const themeAriaLabel = createMemo(() => `${t("a11y.themeToggle")}: ${themeLabel()}`);

  const isNavActive = (path: string) => {
    const current = canonicalPath();
    if (path === "/") {
      return current === "/";
    }
    return current === path || current.startsWith(`${path}/`);
  };
  const closeMenu = () => setMenuOpen(false);

  createEffect(
    () => pathname(),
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

  createEffect(
    () => menuOpen(),
    (isOpen) => {
      const dialog = drawerPanelRef;
      if (!isOpen || !dialog || isServer) return;

      dialog.showModal();
      closeBtnRef?.focus();
      const previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";

      return () => {
        dialog.close();
        document.body.style.overflow = previousOverflow;
        menuBtnRef?.focus();
      };
    },
  );

  return (
    <>
      <header class={headerClass()}>
        <div class="container site-header__inner">
          <a class="site-header__brand" href={localizePath("/")}>
            <BrandMark />
            <span class="site-header__brand-name" translate="no">
              {t("meta.siteName")}
            </span>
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
                      aria-current={canonicalPath() === item.path ? "page" : undefined}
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
                    href={localizePath(languagePath(), targetLocale)}
                    hreflang={targetLocale}
                    lang={targetLocale}
                    aria-current={locale() === targetLocale ? "true" : undefined}
                  >
                    {LOCALE_SHORT_LABELS[targetLocale]}
                  </a>
                )}
              </For>
            </nav>

            <a class="site-header__cta" href={localizePath("/inquire")}>
              {t("nav.exploreCta")}
            </a>

            <button
              ref={(el) => {
                menuBtnRef = el;
              }}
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
                stroke-width="1.5"
                stroke-linecap="round"
                aria-hidden="true"
              >
                <line x1="3" y1="8" x2="21" y2="8" />
                <line x1="3" y1="16" x2="21" y2="16" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      <dialog
        ref={(el) => {
          drawerPanelRef = el;
        }}
        id={DRAWER_ID}
        class="mobile-drawer"
        aria-label={t("a11y.primaryNav")}
        onCancel={closeMenu}
      >
        <button
          type="button"
          class="mobile-drawer__backdrop"
          aria-label={t("a11y.closeMenu")}
          tabindex={-1}
          onClick={closeMenu}
        />

        <div class="mobile-drawer__panel">
          <div class="mobile-drawer__header">
            <a class="site-header__brand" href={localizePath("/")} onClick={closeMenu}>
              <BrandMark />
              <span class="site-header__brand-name" translate="no">
                {t("meta.siteName")}
              </span>
            </a>

            <button
              ref={(el) => {
                closeBtnRef = el;
              }}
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
                stroke-width="1.5"
                stroke-linecap="round"
                aria-hidden="true"
              >
                <line x1="6" y1="6" x2="18" y2="18" />
                <line x1="18" y1="6" x2="6" y2="18" />
              </svg>
            </button>
          </div>

          <div class="mobile-drawer__body">
            <nav class="mobile-drawer__nav" aria-label={t("a11y.primaryNav")}>
              <For each={NAV_ITEMS}>
                {(item) => (
                  <a
                    class="mobile-drawer__link"
                    href={localizePath(item.path)}
                    aria-current={canonicalPath() === item.path ? "page" : undefined}
                    onClick={closeMenu}
                  >
                    <span class="mobile-drawer__link-number" aria-hidden="true">
                      {item.number}
                    </span>
                    <span class="mobile-drawer__link-label">{t(item.labelKey)}</span>
                  </a>
                )}
              </For>
            </nav>

            <Show when={featuredJourney()}>
              {(journey) => (
                <a
                  class="mobile-drawer__feature"
                  href={localizePath(`/journeys/${journey().slug}`)}
                  onClick={closeMenu}
                >
                  <span class="mobile-drawer__feature-eyebrow">
                    {getLocalizedText(journey().eyebrow, locale())}
                  </span>
                  <Show when={featuredCover()}>
                    {(image) => {
                      const srcSet = () => resolveMediaSrcSet(image());
                      return (
                        <div class="mobile-drawer__feature-media">
                          <img
                            class="mobile-drawer__feature-image"
                            src={image().url}
                            srcset={srcSet()}
                            sizes={srcSet() ? "320px" : undefined}
                            width={640}
                            height={360}
                            alt={resolveMediaAlt(
                              image(),
                              locale(),
                              getLocalizedText(journey().title, locale()),
                            )}
                            loading="lazy"
                            decoding="async"
                          />
                        </div>
                      );
                    }}
                  </Show>
                  <span class="mobile-drawer__feature-title">
                    {getLocalizedText(journey().title, locale())}
                  </span>
                  <span class="mobile-drawer__feature-meta">
                    {getLocalizedText(journey().region, locale())}
                  </span>
                </a>
              )}
            </Show>
          </div>

          <div class="mobile-drawer__footer">
            <a
              class="btn btn--primary mobile-drawer__cta-btn"
              href={localizePath("/inquire")}
              onClick={closeMenu}
            >
              {t("nav.exploreCta")}
            </a>

            <div class="mobile-drawer__controls">
              <nav class="locale-switcher" aria-label={t("a11y.languageSwitcher")}>
                <For each={SUPPORTED_LOCALES}>
                  {(targetLocale) => (
                    <a
                      class={
                        locale() === targetLocale
                          ? "locale-switcher__link locale-switcher__link--active"
                          : "locale-switcher__link"
                      }
                      href={localizePath(languagePath(), targetLocale)}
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

              <button
                type="button"
                class="theme-toggle theme-toggle--quiet"
                aria-label={themeAriaLabel()}
                title={themeAriaLabel()}
                onClick={cycleTheme}
              >
                <Switch>
                  <Match when={theme() === "light"}>
                    <svg
                      viewBox="0 0 24 24"
                      width="15"
                      height="15"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.6"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      aria-hidden="true"
                    >
                      <circle cx="12" cy="12" r="4" />
                      <line x1="12" y1="2" x2="12" y2="4.5" />
                      <line x1="12" y1="19.5" x2="12" y2="22" />
                      <line x1="4.93" y1="4.93" x2="6.7" y2="6.7" />
                      <line x1="17.3" y1="17.3" x2="19.07" y2="19.07" />
                      <line x1="2" y1="12" x2="4.5" y2="12" />
                      <line x1="19.5" y1="12" x2="22" y2="12" />
                      <line x1="4.93" y1="19.07" x2="6.7" y2="17.3" />
                      <line x1="17.3" y1="6.7" x2="19.07" y2="4.93" />
                    </svg>
                  </Match>
                  <Match when={theme() === "dark"}>
                    <svg
                      viewBox="0 0 24 24"
                      width="15"
                      height="15"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.6"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
                    </svg>
                  </Match>
                  <Match when={theme() === "system"}>
                    <svg
                      viewBox="0 0 24 24"
                      width="15"
                      height="15"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.6"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      aria-hidden="true"
                    >
                      <circle cx="12" cy="12" r="8.5" />
                      <path d="M12 3.5a8.5 8.5 0 0 1 0 17Z" fill="currentColor" stroke="none" />
                    </svg>
                  </Match>
                </Switch>
                <span>{themeLabel()}</span>
              </button>
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}

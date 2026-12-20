import { BrandMark } from "@albatross/ui";
import { For, Show, createMemo } from "solid-js";
import { LOCALE_METADATA, SUPPORTED_LOCALES, stripLocalePrefix, useI18n } from "../i18n";
import { usePublishedJourneys } from "../lib/journeysStore";
import { useOptionalLocation } from "../lib/router-hooks";
import { useTheme } from "../lib/theme";

export function SiteFooter() {
  const { locale, t, localizePath } = useI18n();
  const { theme, cycleTheme } = useTheme();
  const location = useOptionalLocation();

  const publishedJourneys = usePublishedJourneys();
  const canonicalPath = createMemo(() => stripLocalePrefix(location?.().href ?? "/"));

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

  return (
    <footer class="site-footer">
      <div class="container">
        <div class="site-footer__inner">
          <div class="site-footer__brand">
            <a class="site-footer__brand-link" href={localizePath("/")}>
              <BrandMark />
              <span class="site-header__brand-name" translate="no">
                {t("meta.siteName")}
              </span>
            </a>
            <p class="site-footer__tagline">{t("footer.tagline")}</p>
          </div>

          <nav class="site-footer__columns" aria-label={t("a11y.footerNav")}>
            <div class="site-footer__col">
              <h2 class="site-footer__heading">{t("footer.exploreHeading")}</h2>
              <ul class="site-footer__list">
                <li>
                  <a class="site-footer__link" href={localizePath("/journeys")}>
                    {t("nav.journeys")}
                  </a>
                </li>
                <li>
                  <a class="site-footer__link" href={localizePath("/experiences")}>
                    {t("nav.experiences")}
                  </a>
                </li>
                <Show
                  when={publishedJourneys().some((journey) => journey.slug === "across-iberia")}
                >
                  <li>
                    <a class="site-footer__link" href={localizePath("/journeys/across-iberia")}>
                      {t("footer.exploreJourney")}
                    </a>
                  </li>
                </Show>
              </ul>
            </div>

            <div class="site-footer__col">
              <h2 class="site-footer__heading">{t("footer.societyHeading")}</h2>
              <ul class="site-footer__list">
                <li>
                  <a class="site-footer__link" href={localizePath("/about")}>
                    {t("nav.about")}
                  </a>
                </li>
                <li>
                  <a class="site-footer__link" href={localizePath("/inquire")}>
                    {t("footer.contactUs")}
                  </a>
                </li>
                <li>
                  <a class="site-footer__link" href={localizePath("/privacy")}>
                    {t("footer.privacy")}
                  </a>
                </li>
              </ul>
            </div>
          </nav>
        </div>

        <div class="site-footer__bottom">
          <p class="site-footer__legal">{t("footer.copyright")}</p>

          <div class="site-footer__utilities">
            <nav class="site-footer__locales" aria-label={t("a11y.footerLanguageSwitcher")}>
              <For each={SUPPORTED_LOCALES}>
                {(targetLocale) => (
                  <a
                    class="site-footer__link"
                    href={localizePath(canonicalPath(), targetLocale)}
                    hreflang={targetLocale}
                    lang={targetLocale}
                    aria-current={locale() === targetLocale ? "true" : undefined}
                  >
                    {LOCALE_METADATA[targetLocale].nativeName}
                  </a>
                )}
              </For>
            </nav>

            <button
              type="button"
              class="site-footer__theme-btn"
              aria-label={themeAriaLabel()}
              onClick={cycleTheme}
            >
              {`${t("a11y.themeToggle")}: ${themeLabel()}`}
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}

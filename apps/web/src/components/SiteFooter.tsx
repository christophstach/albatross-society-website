import { BrandMark } from "@albatross/ui";
import { For, createMemo } from "solid-js";
import { LOCALE_METADATA, SUPPORTED_LOCALES, stripLocalePrefix, useI18n } from "../i18n";
import { useOptionalLocation } from "../lib/router-hooks";

export function SiteFooter() {
  const { locale, t, localizePath } = useI18n();
  const location = useOptionalLocation();

  const canonicalPath = createMemo(() => stripLocalePrefix(location?.().pathname ?? "/"));

  return (
    <footer class="site-footer">
      <div class="container">
        <div class="site-footer__inner">
          <div class="site-footer__brand">
            <a
              class="site-footer__link"
              href={localizePath("/")}
              style={{
                display: "inline-flex",
                "align-items": "center",
                gap: "var(--space-3)",
                color: "var(--color-text-on-dark)",
              }}
            >
              <BrandMark />
              <span class="site-header__brand-name">{t("meta.siteName")}</span>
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
                <li>
                  <a class="site-footer__link" href={localizePath("/journeys/across-iberia")}>
                    {t("footer.exploreJourney")}
                  </a>
                </li>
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

          <nav class="site-footer__locales" aria-label={t("a11y.languageSwitcher")}>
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
        </div>
      </div>
    </footer>
  );
}

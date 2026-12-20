import { For, Show } from "solid-js";
import { useI18n, type TranslationKey } from "../i18n";
import { SeoHead } from "../lib/SeoHead";

interface PrivacySectionData {
  readonly id: string;
  readonly titleKey: TranslationKey;
  readonly bodyKey: TranslationKey;
}

const PRIVACY_SECTIONS: readonly PrivacySectionData[] = [
  {
    id: "collection",
    titleKey: "privacyPage.sections.collection.title",
    bodyKey: "privacyPage.sections.collection.body",
  },
  {
    id: "use",
    titleKey: "privacyPage.sections.use.title",
    bodyKey: "privacyPage.sections.use.body",
  },
  {
    id: "retention",
    titleKey: "privacyPage.sections.retention.title",
    bodyKey: "privacyPage.sections.retention.body",
  },
  {
    id: "rights",
    titleKey: "privacyPage.sections.rights.title",
    bodyKey: "privacyPage.sections.rights.body",
  },
  {
    id: "contact",
    titleKey: "privacyPage.sections.contact.title",
    bodyKey: "privacyPage.sections.contact.body",
  },
];

const PRIVACY_UPDATED_ISO = "2026-04-01";
const PRIVACY_UPDATED_DATE = new Date(`${PRIVACY_UPDATED_ISO}T00:00:00Z`);

export default function PrivacyPage() {
  const { t, formatDate, localizePath } = useI18n();

  return (
    <>
      <SeoHead
        title={t("meta.privacyTitle")}
        description={t("meta.privacyDescription")}
        pathname="/privacy"
      />

      <section class="page-hero" aria-labelledby="privacy-page-heading">
        <div class="container">
          <span class="page-hero__eyebrow">{t("privacyPage.eyebrow")}</span>
          <h1 id="privacy-page-heading" class="page-hero__title">
            {t("privacyPage.heading")}
          </h1>
          <p class="page-hero__lead">{t("privacyPage.lead")}</p>
        </div>
      </section>

      <section class="section">
        <div class="container container--narrow">
          <div class="privacy-prose">
            <p class="privacy-prose__updated">
              <span>{t("privacyPage.updatedLabel")}</span>{" "}
              <time datetime={PRIVACY_UPDATED_ISO}>
                {formatDate(PRIVACY_UPDATED_DATE, {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                  timeZone: "UTC",
                })}
              </time>
            </p>

            <For each={PRIVACY_SECTIONS}>
              {(section) => (
                <article
                  class="privacy-prose__section"
                  aria-labelledby={`privacy-section-${section.id}`}
                >
                  <h2 id={`privacy-section-${section.id}`}>{t(section.titleKey)}</h2>
                  <p>{t(section.bodyKey)}</p>
                  <Show when={section.id === "contact"}>
                    <a href={localizePath("/inquire")}>{t("inquirePage.heading")}</a>
                  </Show>
                </article>
              )}
            </For>
          </div>
        </div>
      </section>
    </>
  );
}

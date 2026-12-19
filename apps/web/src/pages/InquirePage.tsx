import { ConciergeChannels } from "../components/ConciergeChannels";
import { FaqAccordion } from "../components/FaqAccordion";
import { InquiryForm } from "../components/InquiryForm";
import { useI18n } from "../i18n";
import { SeoHead } from "../lib/SeoHead";

export default function InquirePage() {
  const { t } = useI18n();

  return (
    <>
      <SeoHead
        title={t("meta.inquireTitle")}
        description={t("meta.inquireDescription")}
        pathname="/inquire"
      />

      <section class="page-hero" aria-labelledby="inquire-page-heading">
        <div class="container">
          <span class="page-hero__eyebrow">{t("inquirePage.eyebrow")}</span>
          <h1 id="inquire-page-heading" class="page-hero__title">
            {t("inquirePage.heading")}
          </h1>
          <p class="page-hero__lead">{t("inquirePage.lead")}</p>
        </div>
      </section>

      <section class="section" aria-labelledby="inquire-form-heading">
        <div class="container">
          <div class="inquiry-layout">
            <div class="inquiry-info">
              <div>
                <span class="eyebrow">{t("inquiry.eyebrow")}</span>
                <h2 id="inquire-form-heading" class="section-heading">
                  {t("inquiry.heading")}
                </h2>
                <p class="section-lead">{t("inquiry.lead")}</p>
              </div>

              <dl class="inquiry-info__list">
                <div class="inquiry-info__item">
                  <dt class="inquiry-info__label">{t("inquiry.detailGroupLabel")}</dt>
                  <dd class="inquiry-info__value">{t("inquiry.detailGroupValue")}</dd>
                </div>
                <div class="inquiry-info__item">
                  <dt class="inquiry-info__label">{t("inquiry.detailSeasonLabel")}</dt>
                  <dd class="inquiry-info__value">{t("inquiry.detailSeasonValue")}</dd>
                </div>
                <div class="inquiry-info__item">
                  <dt class="inquiry-info__label">{t("inquiry.detailConciergeLabel")}</dt>
                  <dd class="inquiry-info__value">{t("inquiry.detailConciergeValue")}</dd>
                </div>
              </dl>
            </div>

            <InquiryForm idPrefix="inquire-page" />
          </div>
        </div>
      </section>

      <section class="section section--subtle" aria-labelledby="inquire-concierge-heading">
        <div class="container">
          <div class="editorial-section-head">
            <div>
              <span class="eyebrow">{t("concierge.eyebrow")}</span>
              <h2 id="inquire-concierge-heading" class="section-heading">
                {t("concierge.heading")}
              </h2>
            </div>
            <p class="section-lead">{t("concierge.lead")}</p>
          </div>
          <ConciergeChannels />
        </div>
      </section>

      <section class="section section--ruled" aria-labelledby="inquire-faq-heading">
        <div class="container">
          <div class="editorial-section-head">
            <div>
              <span class="eyebrow">{t("faq.eyebrow")}</span>
              <h2 id="inquire-faq-heading" class="section-heading">
                {t("faq.heading")}
              </h2>
            </div>
            <p class="section-lead">{t("faq.lead")}</p>
          </div>
          <FaqAccordion idPrefix="inquire-faq" />
        </div>
      </section>
    </>
  );
}

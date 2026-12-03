import { httpStatus } from "@solidjs/web";
import { useI18n } from "../i18n";
import { SeoHead } from "../lib/SeoHead";

export default function NotFoundPage() {
  httpStatus(404);
  const { t, localizePath } = useI18n();

  return (
    <>
      <SeoHead title={t("meta.notFoundTitle")} noIndex />

      <section class="section" aria-labelledby="not-found-heading">
        <div class="container not-found">
          <span class="eyebrow">{t("meta.notFoundTitle")}</span>
          <h1 id="not-found-heading" class="page-hero__title">
            {t("notFound.heading")}
          </h1>
          <p class="section-lead">{t("notFound.description")}</p>
          <a class="btn btn--primary" href={localizePath("/")}>
            {t("notFound.backHome")}
          </a>
        </div>
      </section>
    </>
  );
}

import { httpStatus } from "@solidjs/web";
import { useI18n } from "../i18n";
import { SeoHead } from "../lib/SeoHead";

export default function NotFoundPage() {
  httpStatus(404);
  const { t } = useI18n();

  return (
    <>
      <SeoHead title={t("meta.notFoundTitle")} noIndex />
      <h1>{t("notFound.heading")}</h1>
    </>
  );
}

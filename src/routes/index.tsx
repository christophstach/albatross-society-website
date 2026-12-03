import { useI18n } from "../i18n";
import { SeoHead } from "../lib/SeoHead";

export default function HomePage() {
  const { t } = useI18n();

  return (
    <>
      <SeoHead title={t("meta.homeTitle")} pathname="/" />
      <h1>{t("home.greeting")}</h1>
    </>
  );
}

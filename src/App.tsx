import { useLocation } from "@solidjs/router";
import { Loading, createMemo, type ParentProps } from "solid-js";
import { SiteFooter } from "./components/SiteFooter";
import { SiteHeader } from "./components/SiteHeader";
import { I18nProvider, getLocaleFromPathname, useI18n } from "./i18n";
import { SeoHead } from "./lib/SeoHead";
import { Router } from "./router";
import "./styles/index.css";

function AppLayout(props: ParentProps) {
  const { t } = useI18n();

  return (
    <>
      <SeoHead />
      <a class="skip-link" href="#main-content">
        {t("a11y.skipToContent")}
      </a>
      <SiteHeader />
      <main id="main-content" tabindex={-1}>
        <Loading fallback={<output aria-live="polite">{t("a11y.loading")}</output>}>
          {props.children}
        </Loading>
      </main>
      <SiteFooter />
    </>
  );
}

function AppShell(props: ParentProps) {
  const location = useLocation();
  const locale = createMemo(() => getLocaleFromPathname(location.pathname));

  return (
    <I18nProvider locale={locale}>
      <AppLayout>{props.children}</AppLayout>
    </I18nProvider>
  );
}

export default function App() {
  return <Router>{(props) => <AppShell>{props.children}</AppShell>}</Router>;
}

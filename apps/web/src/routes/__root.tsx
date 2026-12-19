import { isServer } from "@solidjs/web";
import { Outlet, createRootRoute, useLocation } from "@tanstack/solid-router";
import { Loading, Show, createEffect, createMemo, type ParentProps } from "solid-js";
import { SiteFooter } from "../components/SiteFooter";
import { SiteHeader } from "../components/SiteHeader";
import { I18nProvider, getLocaleFromPathname, useI18n } from "../i18n";
import { SeoHead } from "../lib/SeoHead";
import NotFoundPage from "../pages/NotFoundPage";

function AppLayout(props: ParentProps) {
  const { t } = useI18n();
  const location = useLocation();
  const isAdminRoute = createMemo(
    () => location().pathname === "/admin" || location().pathname.startsWith("/admin/"),
  );

  createEffect(
    () => location().pathname,
    () => {
      if (isServer || typeof window === "undefined" || typeof document === "undefined") {
        return;
      }

      const nodes = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
      if (nodes.length === 0) {
        return;
      }

      if (
        typeof IntersectionObserver === "undefined" ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        for (const node of nodes) {
          node.classList.add("is-revealed");
        }
        return;
      }

      document.documentElement.classList.add("has-reveal");

      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-revealed");
              observer.unobserve(entry.target);
            }
          }
        },
        { threshold: 0.12, rootMargin: "0px 0px -32px 0px" },
      );

      for (const node of nodes) {
        if (!node.classList.contains("is-revealed")) {
          observer.observe(node);
        }
      }

      return () => {
        observer.disconnect();
      };
    },
  );

  return (
    <>
      <SeoHead />
      <a class="skip-link" href="#main-content">
        {t("a11y.skipToContent")}
      </a>
      <Show
        when={!isAdminRoute()}
        fallback={
          <Loading fallback={<output aria-live="polite">{t("a11y.loading")}</output>}>
            {props.children}
          </Loading>
        }
      >
        <SiteHeader />
        <main id="main-content" tabindex={-1}>
          <Loading fallback={<output aria-live="polite">{t("a11y.loading")}</output>}>
            {props.children}
          </Loading>
        </main>
        <SiteFooter />
      </Show>
    </>
  );
}

function RootComponent() {
  const location = useLocation();
  const locale = createMemo(() => getLocaleFromPathname(location().pathname));

  return (
    <I18nProvider locale={locale}>
      <AppLayout>
        <Outlet />
      </AppLayout>
    </I18nProvider>
  );
}

export const Route = createRootRoute({
  component: RootComponent,
  notFoundComponent: NotFoundPage,
});

import interLatinWoff2 from "@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url";
import newsreaderLatinWoff2 from "@fontsource-variable/newsreader/files/newsreader-latin-wght-normal.woff2?url";
import { HydrationScript, getRequestEvent, isServer } from "@solidjs/web";
import { Show, type ParentProps } from "solid-js";
import { DEFAULT_SITE_MEDIA } from "./content/media";
import { LOCALE_METADATA, getLocaleFromPathname } from "./i18n";

const HOME_PATHNAMES = new Set(["/", "/zh-hans", "/zh-hans/", "/zh-hant", "/zh-hant/"]);

function resolveDocumentPathname(): string {
  if (isServer) {
    const requestUrl = getRequestEvent()?.request.url;
    if (!requestUrl) {
      return "/";
    }

    try {
      return new URL(requestUrl).pathname;
    } catch {
      return "/";
    }
  }

  if (typeof window !== "undefined") {
    return window.location.pathname;
  }

  return "/";
}

const THEME_INIT_SCRIPT = `(()=>{try{var t=localStorage.getItem("albatross-theme");if(t==="light"||t==="dark"){document.documentElement.dataset.theme=t;var m=document.querySelector('meta[name="theme-color"][data-theme-override="true"]');if(!m){m=document.createElement("meta");m.name="theme-color";m.dataset.themeOverride="true";document.head.prepend(m);}m.content=t==="dark"?"#0d1612":"#f7f4ee";}}catch{}})();`;

/**
 * The text of a JSON script element. An escaped `<` can't close the element early. The browser
 * repeats the text it received, because it hydrates the whole document.
 */
function resolveEmbeddedJson(id: string, value: unknown): string | undefined {
  if (!isServer) return document.getElementById(id)?.textContent;
  return value === undefined ? undefined : JSON.stringify(value).replaceAll("<", "\\u003c");
}

export default function Document(props: ParentProps) {
  const pathname = resolveDocumentPathname();
  const requestEvent = isServer ? getRequestEvent() : undefined;
  const journeys = resolveEmbeddedJson("public-journeys", requestEvent?.locals.publicJourneys);
  const adminUser = resolveEmbeddedJson("admin-user", requestEvent?.locals.adminUser);
  const cspNonce = requestEvent?.locals.cspNonce;
  const meta = LOCALE_METADATA[getLocaleFromPathname(pathname)];
  const isHomeRoute = HOME_PATHNAMES.has(pathname);

  return (
    <html lang={meta.locale} dir={meta.dir}>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="color-scheme" content="light dark" />
        <meta name="theme-color" content="#f7f4ee" media="(prefers-color-scheme: light)" />
        <meta name="theme-color" content="#0d1612" media="(prefers-color-scheme: dark)" />
        <link rel="manifest" href="/manifest.webmanifest" />
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link rel="icon" type="image/png" sizes="512x512" href="/icon-512.png" />
        <link rel="preload" as="font" type="font/woff2" href={interLatinWoff2} crossorigin="" />
        <link
          rel="preload"
          as="font"
          type="font/woff2"
          href={newsreaderLatinWoff2}
          crossorigin=""
        />
        <script nonce={cspNonce}>{THEME_INIT_SCRIPT}</script>
        <Show when={isHomeRoute}>
          <link
            rel="preload"
            as="image"
            href={DEFAULT_SITE_MEDIA["home.hero"].url}
            imagesrcset={DEFAULT_SITE_MEDIA["home.hero"].srcSet}
            imagesizes="100vw"
            fetchpriority="high"
          />
        </Show>
        <HydrationScript />
      </head>
      <body>
        {props.children}{" "}
        <Show when={journeys}>
          {(value) => (
            <script type="application/json" id="public-journeys">
              {value()}
            </script>
          )}
        </Show>
        <Show when={adminUser}>
          {(value) => (
            <script type="application/json" id="admin-user">
              {value()}
            </script>
          )}
        </Show>
      </body>
    </html>
  );
}

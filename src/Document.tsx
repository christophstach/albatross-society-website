import { HydrationScript, getRequestEvent, isServer } from "@solidjs/web";
import { Show, type ParentProps } from "solid-js";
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

const GOOGLE_FONTS_URL =
  "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Plus+Jakarta+Sans:wght@400;500;600&display=swap";

const THEME_INIT_SCRIPT = `(()=>{try{var t=localStorage.getItem("albatross-theme");if(t==="light"||t==="dark"){document.documentElement.dataset.theme=t;}}catch{}})();`;

export default function Document(props: ParentProps) {
  const pathname = resolveDocumentPathname();
  const journeys = isServer ? getRequestEvent()?.locals.publicJourneys : undefined;
  const meta = LOCALE_METADATA[getLocaleFromPathname(pathname)];
  const isHomeRoute = HOME_PATHNAMES.has(pathname);

  return (
    <html lang={meta.locale} dir={meta.dir}>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="color-scheme" content="light dark" />
        <meta name="theme-color" content="#f9f7f2" media="(prefers-color-scheme: light)" />
        <meta name="theme-color" content="#0e1714" media="(prefers-color-scheme: dark)" />
        <link rel="apple-touch-icon" sizes="180x180" href="/icon-180.png" />
        <link rel="icon" type="image/png" sizes="512x512" href="/icon-512.png" />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <script>{THEME_INIT_SCRIPT}</script>
        <Show when={isHomeRoute}>
          <link
            rel="preload"
            as="image"
            href="/images/hero-iberia-golf-mobile.webp"
            media="(max-width: 768px)"
            fetchpriority="high"
          />
          <link
            rel="preload"
            as="image"
            href="/images/hero-iberia-golf.webp"
            media="(min-width: 769px)"
            fetchpriority="high"
          />
        </Show>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="" />
        <link rel="preload" as="style" href={GOOGLE_FONTS_URL} />
        <link id="google-fonts-css" rel="stylesheet" href={GOOGLE_FONTS_URL} media="print" />
        <script>{`(()=>{var l=document.getElementById("google-fonts-css");if(!l)return;if(l.sheet){l.media="all";}else{l.addEventListener("load",function(){l.media="all";});}})();`}</script>
        <noscript>
          <link rel="stylesheet" href={GOOGLE_FONTS_URL} />
        </noscript>
        <HydrationScript />
      </head>
      <body>
        {props.children}{" "}
        <Show when={journeys}>
          {(value) => (
            <script type="application/json" id="public-journeys">
              {JSON.stringify(value()).replaceAll("<", "\\u003c")}
            </script>
          )}
        </Show>
      </body>
    </html>
  );
}

import { HydrationScript, getRequestEvent, isServer } from "@solidjs/web";
import type { ParentProps } from "solid-js";
import { DEFAULT_LOCALE, LOCALE_METADATA, getLocaleFromPathname, type Locale } from "./i18n";

function resolveDocumentLocale(): Locale {
  if (isServer) {
    const requestUrl = getRequestEvent()?.request.url;
    if (!requestUrl) {
      return DEFAULT_LOCALE;
    }

    try {
      return getLocaleFromPathname(new URL(requestUrl).pathname);
    } catch {
      return DEFAULT_LOCALE;
    }
  }

  if (typeof window !== "undefined") {
    return getLocaleFromPathname(window.location.pathname);
  }

  return DEFAULT_LOCALE;
}

export default function Document(props: ParentProps) {
  const meta = LOCALE_METADATA[resolveDocumentLocale()];

  return (
    <html lang={meta.locale} dir={meta.dir}>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="color-scheme" content="light dark" />
        <meta name="theme-color" content="#f9f7f2" media="(prefers-color-scheme: light)" />
        <meta name="theme-color" content="#0e1714" media="(prefers-color-scheme: dark)" />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Plus+Jakarta+Sans:wght@400;500;600&display=swap"
        />
        <HydrationScript />
      </head>
      <body>{props.children}</body>
    </html>
  );
}

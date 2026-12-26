// Reads the `hreflang` alternate links that the page wrote into `<head>`.
export function readHeadAlternates(): Array<{ hreflang: string | null; href: string | null }> {
  return Array.from(document.head.querySelectorAll('link[rel="alternate"][hreflang]')).map(
    (link) => ({
      hreflang: link.getAttribute("hreflang"),
      href: link.getAttribute("href"),
    }),
  );
}

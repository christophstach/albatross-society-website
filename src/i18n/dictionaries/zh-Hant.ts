import type { Dictionary } from "./en";

export const zhHant = {
  a11y: {
    skipToContent: "跳至主要內容",
    loading: "載入中…",
  },
  meta: {
    siteName: "Albatross Society",
    homeTitle: "首頁",
    notFoundTitle: "找不到頁面",
  },
  home: {
    greeting: "你好，世界",
  },
  notFound: {
    heading: "404",
  },
} as const satisfies Dictionary;

import type { Dictionary } from "./en";

export const zhHans = {
  a11y: {
    skipToContent: "跳至主要内容",
    loading: "加载中…",
  },
  meta: {
    siteName: "Albatross Society",
    homeTitle: "首页",
    notFoundTitle: "页面未找到",
  },
  home: {
    greeting: "你好，世界",
  },
  notFound: {
    heading: "404",
  },
} as const satisfies Dictionary;

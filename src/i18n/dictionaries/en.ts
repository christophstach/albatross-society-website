export const en = {
  a11y: {
    skipToContent: "Skip to main content",
    loading: "Loading…",
  },
  meta: {
    siteName: "Albatross Society",
    homeTitle: "Home",
    notFoundTitle: "Page Not Found",
  },
  home: {
    greeting: "Hallo World",
  },
  notFound: {
    heading: "404",
  },
} as const;

type DeepStringRecord<T> = {
  readonly [K in keyof T]: T[K] extends string ? string : DeepStringRecord<T[K]>;
};

export type Dictionary = DeepStringRecord<typeof en>;

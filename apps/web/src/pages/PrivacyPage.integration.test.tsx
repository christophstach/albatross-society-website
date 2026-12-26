import { render, waitFor } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { I18nProvider, type Locale } from "../i18n";
import PrivacyPage from "./PrivacyPage";

describe("PrivacyPage", () => {
  it.each<{
    locale: Locale;
    heading: string;
    title: string;
    canonical: string;
  }>([
    {
      locale: "en",
      heading: "Privacy & Confidentiality",
      title: "Privacy & Confidentiality | Albatross Society",
      canonical: "https://albatross-society.com/privacy",
    },
    {
      locale: "zh-Hans",
      heading: "隐私与保密承诺",
      title: "隐私与保密承诺 | Albatross Society",
      canonical: "https://albatross-society.com/zh-hans/privacy",
    },
    {
      locale: "zh-Hant",
      heading: "隱私與保密承諾",
      title: "隱私與保密承諾 | Albatross Society",
      canonical: "https://albatross-society.com/zh-hant/privacy",
    },
  ])(
    "renders localized heading, all five policy sections, and SEO metadata for $locale",
    async ({ locale, heading, title, canonical }) => {
      const { getAllByRole, getByRole } = render(() => (
        <I18nProvider locale={locale}>
          <PrivacyPage />
        </I18nProvider>
      ));

      expect(getAllByRole("heading", { level: 1 })).toHaveLength(1);
      expect(getByRole("heading", { level: 1, name: heading })).toBeTruthy();
      expect(getAllByRole("heading", { level: 2 })).toHaveLength(5);

      await waitFor(() => {
        expect(document.title).toBe(title);
        const canonicalEl = document.head.querySelector('link[rel="canonical"]');
        expect(canonicalEl?.getAttribute("href")).toBe(canonical);
      });
    },
  );
});

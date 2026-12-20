import { cleanup, render } from "@solidjs/testing-library";
import axe from "axe-core";
import { flush, type Component } from "solid-js";
import { afterEach, describe, expect, it } from "vitest";
import { SiteHeader } from "../components/SiteHeader";
import { SiteFooter } from "../components/SiteFooter";
import { I18nProvider, type Locale } from "../i18n";
import AboutPage from "./AboutPage";
import ExperiencesPage from "./ExperiencesPage";
import HomePage from "./HomePage";
import InquirePage from "./InquirePage";
import NotFoundPage from "./NotFoundPage";
import PrivacyPage from "./PrivacyPage";
import JourneyDetailPage from "./journeys/JourneyDetailPage";
import JourneysPage from "./journeys/JourneysPage";

afterEach(() => {
  cleanup();
  flush();
});

async function expectNoAxeViolations(Page: Component, locale: Locale = "en") {
  const { container } = render(() => (
    <I18nProvider locale={() => locale}>
      <main id="main-content" tabindex={-1}>
        <Page />
      </main>
    </I18nProvider>
  ));
  flush();

  const results = await axe.run(container, {
    rules: {
      // jsdom does not compute CSS paint / canvas for contrast checks.
      "color-contrast": { enabled: false },
    },
  });

  expect(results.violations).toEqual([]);
}

describe("Automated WCAG accessibility checks (axe-core)", () => {
  it("uses distinguishable navigation landmarks in the public layout", async () => {
    const { container } = render(() => (
      <>
        <SiteHeader />
        <main>
          <HomePage />
        </main>
        <SiteFooter />
      </>
    ));
    flush();
    const results = await axe.run(container, { runOnly: ["landmark-unique"] });
    expect(results.violations).toEqual([]);
  });

  it("HomePage has zero axe violations", async () => {
    await expectNoAxeViolations(HomePage);
  });

  it("HomePage (zh-Hans) has zero axe violations", async () => {
    await expectNoAxeViolations(HomePage, "zh-Hans");
  });

  it("JourneysPage has zero axe violations", async () => {
    await expectNoAxeViolations(JourneysPage);
  });

  it("JourneyDetailPage has zero axe violations", async () => {
    await expectNoAxeViolations(() => <JourneyDetailPage slug="across-iberia" />);
  });

  it("ExperiencesPage has zero axe violations", async () => {
    await expectNoAxeViolations(ExperiencesPage);
  });

  it("AboutPage has zero axe violations", async () => {
    await expectNoAxeViolations(AboutPage);
  });

  it("InquirePage has zero axe violations", async () => {
    await expectNoAxeViolations(InquirePage);
  });

  it("PrivacyPage has zero axe violations", async () => {
    await expectNoAxeViolations(PrivacyPage);
  });

  it("NotFoundPage has zero axe violations", async () => {
    await expectNoAxeViolations(NotFoundPage);
  });
});

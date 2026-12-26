import { render, waitFor } from "@solidjs/testing-library";
import type { Component } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import { I18nProvider } from "../../i18n";
import HomePage from "../HomePage";
import JourneysPage from "./JourneysPage";

describe("Dedicated subpages and localized re-exports", () => {
  it.each<{
    name: string;
    Component: Component;
    heading: string;
    title: string;
    canonical: string;
  }>([
    {
      name: "JourneysPage",
      Component: JourneysPage,
      heading: "Private Golf Journeys",
      title: "Private Golf Journeys | Albatross Society",
      canonical: "https://albatross-society.com/journeys",
    },
  ])(
    "renders $name with single h1 and unique SEO metadata",
    async ({ Component, heading, title, canonical }) => {
      const { getAllByRole, getByRole } = render(() => (
        <I18nProvider locale="en">
          <Component />
        </I18nProvider>
      ));

      expect(getAllByRole("heading", { level: 1 })).toHaveLength(1);
      expect(getByRole("heading", { level: 1, name: heading })).toBeTruthy();

      await waitFor(() => {
        expect(document.title).toBe(title);
        const canonicalEl = document.head.querySelector('link[rel="canonical"]');
        expect(canonicalEl?.getAttribute("href")).toBe(canonical);
      });
    },
  );

  it("respects an empty published catalog without advertising a fallback trip", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async () => Response.json({ journeys: [] }));
    const { container } = render(() => (
      <>
        <HomePage />
        <JourneysPage />
      </>
    ));
    await waitFor(() => {
      expect(container.querySelector(".journey-card")).toBeNull();
      expect(container.querySelector("#home-route-heading")).toBeNull();
      expect(container.textContent).toContain("No journeys are available");
    });
  });

  it("renders JourneysPage catalog with single-tour modifier, card links, and bespoke section", () => {
    const { container, getByRole } = render(() => (
      <I18nProvider locale="en">
        <JourneysPage />
      </I18nProvider>
    ));

    expect(container.querySelector(".journey-catalog.journey-catalog--single")).toBeTruthy();
    expect(container.querySelector("h2.journey-card__title")).toBeTruthy();
    expect(container.querySelector(".journey-card__image")?.getAttribute("fetchpriority")).toBe(
      "high",
    );
    expect(container.querySelector(".journey-card__kicker")?.textContent).toBe(
      "Portugal & Spain · 10–14 Days",
    );
    expect(getByRole("link", { name: "Explore Journey" }).getAttribute("href")).toBe(
      "/journeys/across-iberia",
    );
    expect(getByRole("link", { name: "Plan a Bespoke Journey" }).getAttribute("href")).toBe(
      "/inquire?journey=bespoke",
    );
  });
});

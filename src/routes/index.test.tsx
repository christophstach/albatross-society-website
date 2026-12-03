import { cleanup, render, waitFor } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach, describe, expect, it } from "vitest";
import NotFoundPage from "./[...404]";
import HomePage from "./index";
import { GET as getSitemap } from "./sitemap.xml";

afterEach(() => {
  cleanup();
  flush();
});

describe("HomePage", () => {
  it("renders an accessible level-1 heading and page title", async () => {
    const { getByRole } = render(() => <HomePage />);
    const heading = getByRole("heading", { level: 1, name: "Albatross Society" });

    expect(heading).toBeTruthy();
    expect(heading.classList.contains("sr-only")).toBe(true);
    await waitFor(() => {
      expect(document.title).toBe("Home | Albatross Society");
    });
  });
});

describe("NotFoundPage", () => {
  it("renders a 404 heading and sets noindex metadata", async () => {
    const { getByRole } = render(() => <NotFoundPage />);
    const heading = getByRole("heading", { level: 1, name: "404" });

    expect(heading).toBeTruthy();
    await waitFor(() => {
      expect(document.title).toBe("Page Not Found | Albatross Society");
      const robots = document.head.querySelector('meta[name="robots"]');
      expect(robots?.getAttribute("content")).toBe("noindex, follow");
    });
  });
});

describe("sitemap.xml route", () => {
  it("returns valid XML sitemap for root URL", async () => {
    const result = await getSitemap({
      request: new Request("https://albatross-society.org/sitemap.xml"),
    });

    expect(result).toBeInstanceOf(Response);
    const response = result as Response;
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("application/xml; charset=utf-8");

    const xml = await response.text();
    expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    expect(xml).toContain("<loc>https://albatross-society.org/</loc>");
  });
});

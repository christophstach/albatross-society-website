import { fireEvent, render, waitFor } from "@solidjs/testing-library";
import { describe, expect, it, vi } from "vitest";
import {
  jsonResponse,
  SAMPLE_INQUIRIES,
  SAMPLE_JOURNEY,
  SAMPLE_USER,
} from "../../components/admin/admin-test-fixtures";
import type { AdminJourneyDto } from "../../components/admin/types";
import AdminDashboardPage from "./AdminDashboardPage";

describe("AdminDashboardPage", () => {
  it("renders journeys, duplicates a journey as a draft copy, and shows an Edit Copy link", async () => {
    const duplicatedJourney: AdminJourneyDto = {
      ...SAMPLE_JOURNEY,
      id: "journey-2",
      slug: "across-iberia-copy",
      status: "draft",
      featured: false,
      sortOrder: 2,
      title: {
        en: `${SAMPLE_JOURNEY.title.en} (Copy)`,
        "zh-Hans": `${SAMPLE_JOURNEY.title["zh-Hans"]}（副本）`,
        "zh-Hant": `${SAMPLE_JOURNEY.title["zh-Hant"]}（副本）`,
      },
    };

    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      const method = init?.method ?? "GET";

      if (url === "/api/auth/me") {
        return jsonResponse({ user: SAMPLE_USER });
      }
      if (url === "/api/admin/journeys" && method === "GET") {
        return jsonResponse({ journeys: [SAMPLE_JOURNEY] });
      }
      if (url === "/api/admin/inquiries" && method === "GET") {
        return jsonResponse({ inquiries: SAMPLE_INQUIRIES });
      }
      if (url === "/api/admin/journeys" && method === "POST") {
        return jsonResponse({ journey: duplicatedJourney }, 201);
      }
      return new Response(null, { status: 404 });
    });

    const { getByRole, getByText } = render(() => <AdminDashboardPage />);

    await waitFor(() => {
      expect(getByText(SAMPLE_JOURNEY.title.en)).toBeTruthy();
    });

    fireEvent.click(getByRole("button", { name: "Duplicate" }));

    await waitFor(() => {
      expect(getByText(/Created draft copy “across-iberia-copy”\./)).toBeTruthy();
    });

    const postCall = fetchMock.mock.calls.find(
      ([url, init]) => url === "/api/admin/journeys" && init?.method === "POST",
    );
    expect(postCall).toBeDefined();

    const parsedBody = JSON.parse(String(postCall?.[1]?.body)) as {
      slug: string;
      status: string;
      featured: boolean;
      sortOrder: number;
      title: Record<string, string>;
    };
    expect(parsedBody.slug).toBe("across-iberia-copy");
    expect(parsedBody.status).toBe("draft");
    expect(parsedBody.featured).toBe(false);
    expect(parsedBody.sortOrder).toBe(2);
    expect(parsedBody.title.en).toBe(`${SAMPLE_JOURNEY.title.en} (Copy)`);
    expect(parsedBody.title["zh-Hans"]).toBe(`${SAMPLE_JOURNEY.title["zh-Hans"]}（副本）`);
    expect(parsedBody.title["zh-Hant"]).toBe(`${SAMPLE_JOURNEY.title["zh-Hant"]}（副本）`);

    const editCopyLink = getByRole("link", { name: "Edit Copy" });
    expect(editCopyLink.getAttribute("href")).toBe("/admin/journeys/across-iberia-copy");
    expect(getByText("across-iberia-copy")).toBeTruthy();
  });
});

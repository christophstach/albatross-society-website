import { fireEvent, render, waitFor } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import type { MediaImage } from "../../content/media";
import { jsonResponse, SAMPLE_JOURNEY } from "./admin-test-fixtures";
import { JourneyEditor } from "./JourneyEditor";
import { getMapPresetById } from "./mapPresets";

describe("JourneyEditor", () => {
  it("auto-generates slug from EN title and allows creating a draft with only EN title filled", async () => {
    const onSaved = vi.fn();
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        jsonResponse({ journey: { ...SAMPLE_JOURNEY, slug: "scotland-links" } }, 201),
      );

    const { getByLabelText, getByRole } = render(() => (
      <JourneyEditor mode="create" onSaved={onSaved} />
    ));

    const titleEn = getByLabelText("Title (EN)") as HTMLInputElement;
    fireEvent.input(titleEn, { target: { value: "Scotland Links" } });
    flush();

    const slugInput = getByLabelText("Slug") as HTMLInputElement;
    expect(slugInput.disabled).toBe(false);
    expect(slugInput.value).toBe("scotland-links");

    // Draft submission succeeds with only EN title filled (no ZH titles required)
    fireEvent.click(getByRole("button", { name: "Create Journey" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/admin/journeys",
        expect.objectContaining({ method: "POST" }),
      );
      expect(onSaved).toHaveBeenCalledWith("scotland-links");
    });

    const requestInit = fetchMock.mock.calls[0]?.[1];
    const parsedBody = JSON.parse(String(requestInit?.body)) as {
      slug: string;
      status: string;
      title: Record<string, string>;
    };
    expect(parsedBody.slug).toBe("scotland-links");
    expect(parsedBody.status).toBe("draft");
    expect(parsedBody.title.en).toBe("Scotland Links");
    expect(parsedBody.title["zh-Hans"]).toBe("");
  });

  it("navigates 4 steps, syncs stops & map presets, validates JSON, and shows sticky locale completeness", async () => {
    const onSaved = vi.fn();
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        jsonResponse({ journey: { ...SAMPLE_JOURNEY, slug: "highland-links" } }, 201),
      );

    const { getByLabelText, getByRole, getByText } = render(() => (
      <JourneyEditor mode="create" onSaved={onSaved} />
    ));

    // Step 1: Basics — fill EN and ZH-Hans titles, check completeness badge updates
    const enTab = getByRole("tab", { name: /EN/ });
    expect(enTab.textContent).toContain("0%");

    fireEvent.input(getByLabelText("Title (EN)"), { target: { value: "Highland Links" } });
    flush();
    expect(enTab.textContent).not.toContain("0%");

    fireEvent.click(getByRole("tab", { name: /简体中文/ }));
    flush();
    const titleZhHans = getByLabelText("Title (简体中文)") as HTMLInputElement;
    expect(titleZhHans.value).toBe("");
    fireEvent.input(titleZhHans, { target: { value: "苏格兰高地" } });
    flush();

    // Navigate to Step 2: Route & Map via Next button
    fireEvent.click(getByRole("button", { name: "Next: Route & Map" }));
    flush();

    // Switch map preset to Scotland & Northern Isles
    fireEvent.click(getByRole("button", { name: "Scotland & Northern Isles" }));
    flush();

    // Add two stops and confirm map.stops & routeCurvePath sync automatically
    fireEvent.click(getByRole("button", { name: "Add Stop" }));
    fireEvent.click(getByRole("button", { name: "Add Stop" }));
    flush();

    expect(getByText("Route Stops (2)")).toBeTruthy();

    const mapTextarea = getByLabelText("JourneyMapConfig JSON") as HTMLTextAreaElement;
    const syncedMap = JSON.parse(mapTextarea.value) as {
      landmassPath: string;
      routeCurvePath: string;
      stops: { stopId: string; progress: number }[];
    };
    expect(syncedMap.landmassPath).toBe(getMapPresetById("scotland").landmassPath);
    expect(syncedMap.stops).toHaveLength(2);
    expect(syncedMap.stops[0]?.progress).toBe(0);
    expect(syncedMap.stops[1]?.progress).toBe(100);
    expect(syncedMap.routeCurvePath).toContain("M ");

    // Validate invalid JSON in Advanced panel
    const validJson = mapTextarea.value;
    fireEvent.input(mapTextarea, { target: { value: "{invalid json" } });
    flush();
    expect(getByRole("alert").textContent).toContain("Invalid JSON");

    // Restore valid JSON
    fireEvent.input(mapTextarea, { target: { value: validJson } });
    flush();

    // Navigate to Step 3: Inclusions and use quick-add starter
    fireEvent.click(getByRole("tab", { name: /Inclusions/ }));
    flush();
    fireEvent.click(getByRole("button", { name: "+ Preferred Golf Access" }));
    flush();
    expect(getByText("Step 3: Inclusions (1)")).toBeTruthy();

    // Navigate to Step 4: SEO & Publish and verify checklist + live preview render
    fireEvent.click(getByRole("button", { name: "Next: SEO & Publish" }));
    flush();
    expect(getByText("Translation Readiness")).toBeTruthy();
    expect(getByText(/Live Route Preview/)).toBeTruthy();

    // Submit draft journey
    fireEvent.click(getByRole("button", { name: "Create Journey" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/admin/journeys",
        expect.objectContaining({ method: "POST" }),
      );
      expect(onSaved).toHaveBeenCalledWith("highland-links");
    });

    const requestInit = fetchMock.mock.calls[0]?.[1];
    const parsedBody = JSON.parse(String(requestInit?.body)) as {
      slug: string;
      stops: unknown[];
      inclusions: unknown[];
      map: { landmassPath: string; stops: unknown[] };
    };
    expect(parsedBody.slug).toBe("highland-links");
    expect(parsedBody.stops).toHaveLength(2);
    expect(parsedBody.inclusions).toHaveLength(1);
    expect(parsedBody.map.landmassPath).toBe(getMapPresetById("scotland").landmassPath);
    expect(parsedBody.map.stops).toHaveLength(2);
  });

  it("blocks publishing when any locale title is missing", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");

    const { getByLabelText, getByRole } = render(() => <JourneyEditor mode="create" />);

    fireEvent.input(getByLabelText("Title (EN)"), { target: { value: "Italian Lakes" } });
    fireEvent.change(getByLabelText("Status"), { target: { value: "published" } });
    flush();

    fireEvent.click(getByRole("button", { name: "Create Journey" }));
    flush();

    expect(getByRole("alert").textContent).toContain("简体中文");
    expect(getByRole("alert").textContent).toContain("繁體中文");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("disables slug in edit mode and supports inline delete confirmation", async () => {
    const onDeleted = vi.fn();
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(jsonResponse({ ok: true }));

    const { getByLabelText, getByRole } = render(() => (
      <JourneyEditor mode="edit" initialJourney={SAMPLE_JOURNEY} onDeleted={onDeleted} />
    ));

    await waitFor(() => {
      const slugInput = getByLabelText("Slug") as HTMLInputElement;
      expect(slugInput.value).toBe("across-iberia");
      expect(slugInput.disabled).toBe(true);
    });

    fireEvent.click(getByRole("button", { name: "Delete Journey" }));
    flush();

    fireEvent.click(getByRole("button", { name: "Confirm Delete" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/admin/journeys/across-iberia",
        expect.objectContaining({ method: "DELETE" }),
      );
      expect(onDeleted).toHaveBeenCalledTimes(1);
    });
  });

  it("submits coverImage and per-stop images in journey creation payload", async () => {
    const onSaved = vi.fn();
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        jsonResponse({ journey: { ...SAMPLE_JOURNEY, slug: "algarve-retreat" } }, 201),
      );

    const { getByLabelText, getByRole } = render(() => (
      <JourneyEditor mode="create" onSaved={onSaved} />
    ));

    fireEvent.input(getByLabelText("Title (EN)"), { target: { value: "Algarve Retreat" } });
    fireEvent.input(getByLabelText("Image URL"), {
      target: { value: "/api/media/algarve-cover.webp" },
    });
    flush();

    // Navigate to Step 2 and add a stop with an image
    fireEvent.click(getByRole("button", { name: "Next: Route & Map" }));
    flush();

    fireEvent.click(getByRole("button", { name: "Add Stop" }));
    flush();

    fireEvent.input(getByLabelText("Image URL"), {
      target: { value: "/api/media/algarve-stop-1.webp" },
    });
    flush();

    fireEvent.click(getByRole("button", { name: "Create Journey" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/admin/journeys",
        expect.objectContaining({ method: "POST" }),
      );
      expect(onSaved).toHaveBeenCalledWith("algarve-retreat");
    });

    const requestInit = fetchMock.mock.calls[0]?.[1];
    const parsedBody = JSON.parse(String(requestInit?.body)) as {
      coverImage?: MediaImage | null;
      stops: { image?: MediaImage }[];
    };
    expect(parsedBody.coverImage).toEqual({ url: "/api/media/algarve-cover.webp" });
    expect(parsedBody.stops[0]?.image).toEqual({ url: "/api/media/algarve-stop-1.webp" });
  });
});

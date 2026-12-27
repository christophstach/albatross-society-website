import { fireEvent, waitFor } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import { expectElement, sentJson } from "../../dom-test-utils";
import { renderWithRouter } from "../../router-test-utils";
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

    const { getByLabelText, getByRole } = renderWithRouter(() => (
      <JourneyEditor mode="create" onSaved={onSaved} />
    ));

    const titleEn = expectElement(getByLabelText("Title (EN)"), HTMLInputElement);
    fireEvent.input(titleEn, { target: { value: "Scotland Links" } });
    flush();

    const slugInput = expectElement(getByLabelText("Slug"), HTMLInputElement);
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
    const parsedBody = sentJson(requestInit);
    expect(parsedBody).toHaveProperty("slug", "scotland-links");
    expect(parsedBody).toHaveProperty("status", "draft");
    expect(parsedBody).toHaveProperty("title.en", "Scotland Links");
    expect(parsedBody).toHaveProperty("title.zh-Hans", "");
  });

  it("navigates 4 steps, syncs stops & map presets, validates JSON, and shows sticky locale completeness", async () => {
    const onSaved = vi.fn();
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        jsonResponse({ journey: { ...SAMPLE_JOURNEY, slug: "highland-links" } }, 201),
      );

    const { getByLabelText, getByRole, getByText } = renderWithRouter(() => (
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
    const titleZhHans = expectElement(getByLabelText("Title (简体中文)"), HTMLInputElement);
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

    const mapTextarea = expectElement(getByLabelText("JourneyMapConfig JSON"), HTMLTextAreaElement);
    const syncedMap: unknown = JSON.parse(mapTextarea.value);
    const curve: unknown = expect.stringContaining("M ");
    expect(syncedMap).toHaveProperty("landmassPath", getMapPresetById("scotland").landmassPath);
    expect(syncedMap).toHaveProperty("stops.length", 2);
    expect(syncedMap).toHaveProperty("stops.0.progress", 0);
    expect(syncedMap).toHaveProperty("stops.1.progress", 100);
    expect(syncedMap).toHaveProperty("routeCurvePath", curve);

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
    const parsedBody = sentJson(requestInit);
    expect(parsedBody).toHaveProperty("slug", "highland-links");
    expect(parsedBody).toHaveProperty("stops.length", 2);
    expect(parsedBody).toHaveProperty("inclusions.length", 1);
    expect(parsedBody).toHaveProperty(
      "map.landmassPath",
      getMapPresetById("scotland").landmassPath,
    );
    expect(parsedBody).toHaveProperty("map.stops.length", 2);
  });

  it("blocks publishing when any locale title is missing", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");

    const { getByLabelText, getByRole } = renderWithRouter(() => <JourneyEditor mode="create" />);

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

    const { getByLabelText, getByRole } = renderWithRouter(() => (
      <JourneyEditor mode="edit" initialJourney={SAMPLE_JOURNEY} onDeleted={onDeleted} />
    ));

    await waitFor(() => {
      const slugInput = expectElement(getByLabelText("Slug"), HTMLInputElement);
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

    const { getByLabelText, getByRole } = renderWithRouter(() => (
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
    const parsedBody = sentJson(requestInit);
    expect(parsedBody).toHaveProperty("coverImage", { url: "/api/media/algarve-cover.webp" });
    expect(parsedBody).toHaveProperty("stops.0.image", { url: "/api/media/algarve-stop-1.webp" });
  });

  it("starts at the step and language in the address, and becomes usable", () => {
    const { getByRole, container } = renderWithRouter(
      () => <JourneyEditor mode="create" />,
      "/admin/journeys/new?step=route&lang=zh-Hans",
    );
    flush();
    expect(getByRole("tab", { name: /Route & Map/ }).getAttribute("aria-selected")).toBe("true");
    expect(getByRole("tab", { name: /简体中文/ }).getAttribute("aria-selected")).toBe("true");
    expect(container.querySelector("form")?.hasAttribute("inert")).toBe(false);
  });

  it("asks before unsaved changes are lost, but not after saving", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      jsonResponse({ journey: { ...SAMPLE_JOURNEY, slug: "scotland-links" } }, 201),
    );
    const { getByLabelText, getByRole, router } = renderWithRouter(
      () => (
        <JourneyEditor
          mode="create"
          onSaved={(slug) => {
            void router.navigate({ to: "/admin/journeys/$slug", params: { slug } });
          }}
        />
      ),
      "/admin/journeys/new",
    );
    fireEvent.input(getByLabelText("Title (EN)"), { target: { value: "Scotland Links" } });
    flush();
    void router.navigate({ to: "/admin/media" });
    await waitFor(() => expect(confirm).toHaveBeenCalledTimes(1));
    expect(router.history.location.pathname).toBe("/admin/journeys/new");

    fireEvent.click(getByRole("button", { name: "Create Journey" }));
    await waitFor(() =>
      expect(router.history.location.pathname).toBe("/admin/journeys/scotland-links"),
    );
    expect(confirm).toHaveBeenCalledTimes(1);
  });

  it("does not ask after deleting a journey with unsaved changes", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(jsonResponse({ ok: true }));
    const { getByLabelText, getByRole, router } = renderWithRouter(
      () => (
        <JourneyEditor
          mode="edit"
          initialJourney={SAMPLE_JOURNEY}
          onDeleted={() => {
            void router.navigate({ to: "/admin" });
          }}
        />
      ),
      "/admin/journeys/across-iberia",
    );
    flush();
    fireEvent.input(getByLabelText("Title (EN)"), { target: { value: "Changed" } });
    flush();
    fireEvent.click(getByRole("button", { name: "Delete Journey" }));
    flush();
    fireEvent.click(getByRole("button", { name: "Confirm Delete" }));
    await waitFor(() => expect(router.history.location.pathname).toBe("/admin"));
    expect(confirm).not.toHaveBeenCalled();
  });
});

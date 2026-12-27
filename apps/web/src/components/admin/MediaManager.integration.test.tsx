import { fireEvent, render, waitFor } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import { expectElement } from "../../dom-test-utils";
import {
  jsonResponse,
  SAMPLE_ASSET_1,
  SAMPLE_ASSET_2,
  SAMPLE_SITE_SLOTS,
} from "./admin-test-fixtures";
import { MediaManager } from "./MediaManager";

describe("MediaManager", () => {
  it("loads site media slots and R2 library, saves/resets slots, and uploads/deletes library assets", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      const method = init?.method ?? "GET";

      if (url === "/api/admin/site-media" && method === "GET") {
        return jsonResponse({ slots: SAMPLE_SITE_SLOTS });
      }
      if (url === "/api/admin/media" && method === "GET") {
        return jsonResponse({ assets: [SAMPLE_ASSET_1] });
      }
      if (url === "/api/admin/site-media/home.hero" && method === "PUT") {
        return jsonResponse({
          slot: {
            ...SAMPLE_SITE_SLOTS[0],
            image: { url: "/api/media/valencia-club-2.jpg" },
            isCustomized: true,
          },
        });
      }
      if (url === "/api/admin/site-media/about.editorial" && method === "DELETE") {
        return jsonResponse({
          slot: {
            ...SAMPLE_SITE_SLOTS[1],
            image: SAMPLE_SITE_SLOTS[1].defaultImage,
            isCustomized: false,
          },
        });
      }
      if (url === "/api/admin/media" && method === "POST") {
        return jsonResponse({ asset: SAMPLE_ASSET_2 }, 201);
      }
      if (url === "/api/admin/media/comporta-dunes-1.webp" && method === "DELETE") {
        return jsonResponse({ deleted: true, key: "comporta-dunes-1.webp" });
      }
      return new Response(null, { status: 404 });
    });

    const { getAllByRole, getByLabelText, getByRole, getByText, queryByText } = render(() => (
      <MediaManager />
    ));

    await waitFor(() => {
      expect(getByRole("heading", { level: 4, name: "Home Hero" })).toBeTruthy();
      expect(getByText("comporta-dunes.webp")).toBeTruthy();
    });

    // Save Home Hero slot
    const saveButtons = getAllByRole("button", { name: "Save Slot" });
    fireEvent.click(expectElement(saveButtons[0], HTMLButtonElement));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/admin/site-media/home.hero",
        expect.objectContaining({ method: "PUT" }),
      );
      expect(getByText("Slot image saved.")).toBeTruthy();
    });

    // Reset About Editorial slot (both Home Hero and About Editorial are now customized)
    const resetButtons = getAllByRole("button", { name: "Reset to Default" });
    expect(resetButtons).toHaveLength(2);
    fireEvent.click(expectElement(resetButtons[1], HTMLButtonElement));
    flush();

    fireEvent.click(getByRole("button", { name: "Confirm Reset" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/admin/site-media/about.editorial",
        expect.objectContaining({ method: "DELETE" }),
      );
      expect(getByText("Slot reset to default image.")).toBeTruthy();
    });

    // Upload new asset to Media Library
    const libraryInput = expectElement(
      getByLabelText("Upload image to media library"),
      HTMLInputElement,
    );
    const file = new File(["binary"], "valencia-club.jpg", { type: "image/jpeg" });
    Object.defineProperty(libraryInput, "files", { value: [file], configurable: true });
    fireEvent.change(libraryInput);

    await waitFor(() => {
      expect(getByText("valencia-club.jpg")).toBeTruthy();
    });

    // Delete original asset with inline confirmation
    const deleteButtons = getAllByRole("button", { name: "Delete" });
    fireEvent.click(expectElement(deleteButtons[1], HTMLButtonElement));
    flush();

    fireEvent.click(getByRole("button", { name: "Confirm Delete" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/admin/media/comporta-dunes-1.webp",
        expect.objectContaining({ method: "DELETE" }),
      );
      expect(queryByText("comporta-dunes.webp")).toBeNull();
    });
  });
});

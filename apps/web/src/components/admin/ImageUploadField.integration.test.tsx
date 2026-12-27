import { fireEvent, render, waitFor } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import { expectElement } from "../../dom-test-utils";
import type { MediaImage } from "../../content/media";
import { jsonResponse, SAMPLE_ASSET_1, SAMPLE_ASSET_2 } from "./admin-test-fixtures";
import { ImageUploadField } from "./ImageUploadField";

describe("ImageUploadField", () => {
  it("uploads an image, picks from library, and removes the selected image", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      const method = init?.method ?? "GET";

      if (url === "/api/admin/media" && method === "POST") {
        return jsonResponse({ asset: SAMPLE_ASSET_1 }, 201);
      }
      if (url === "/api/admin/media" && method === "GET") {
        return jsonResponse({ assets: [SAMPLE_ASSET_1, SAMPLE_ASSET_2] });
      }
      return new Response(null, { status: 404 });
    });

    const [image, setImage] = createSignal<MediaImage | undefined>(undefined);

    const { getByLabelText, getByRole, getByText } = render(() => (
      <ImageUploadField
        label="Cover Image"
        value={image()}
        onChange={setImage}
        fallbackPreviewUrl="/images/hero-iberia-golf.webp"
        allowAltText
      />
    ));

    expect(getByText("Default preview")).toBeTruthy();

    // Direct upload
    const fileInput = expectElement(getByLabelText("Upload Cover Image"), HTMLInputElement);
    const file = new File(["binary"], "comporta-dunes.webp", { type: "image/webp" });
    Object.defineProperty(fileInput, "files", { value: [file], configurable: true });
    fireEvent.change(fileInput);

    await waitFor(() => {
      expect(image()).toEqual({
        url: "/api/media/comporta-dunes-1.webp",
        key: "comporta-dunes-1.webp",
      });
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/admin/media",
      expect.objectContaining({ method: "POST" }),
    );

    // Choose from Library
    fireEvent.click(getByRole("button", { name: "Choose from Library" }));

    await waitFor(() => {
      expect(getByText("valencia-club.jpg")).toBeTruthy();
    });

    fireEvent.click(getByRole("button", { name: /valencia-club\.jpg/i }));
    flush();

    expect(image()).toEqual({
      url: "/api/media/valencia-club-2.jpg",
      key: "valencia-club-2.jpg",
    });

    // Remove image
    fireEvent.click(getByRole("button", { name: "Remove" }));
    flush();

    expect(image()).toBeUndefined();
    expect(getByText("Default preview")).toBeTruthy();
  });
});

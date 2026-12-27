import { expect, it, vi } from "vitest";
import worker from "./worker.ts";

const context = { waitUntil: vi.fn() };
const get = (path: string) => worker.fetch(new Request("https://example.com" + path), {}, context);

it("answers unknown addresses with 404", async () => {
  const responses = await Promise.all(["/", "/api/unknown", "/journeys"].map(get));
  for (const response of responses) {
    expect(response.status).toBe(404);
    // oxlint-disable-next-line no-await-in-loop -- The answer has already arrived.
    expect(await response.json()).toEqual({ error: "Not found" });
  }
});

it("answers the API and the preview images", async () => {
  expect((await get("/api/journeys")).status).toBe(200);
  const preview = await get("/images/og/covers/journeys-v1/coast.webp.jpg");
  expect(preview.status).toBe(404);
  expect(preview.headers.get("Cache-Control")).toBe("no-store");
});

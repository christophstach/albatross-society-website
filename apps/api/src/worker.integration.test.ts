import { expect, it } from "vitest";
import worker from "./worker.ts";

it("answers unknown addresses with 404", async () => {
  const response = worker.fetch(new Request("https://example.com/api/unknown"));
  expect(response.status).toBe(404);
  expect(await response.json()).toEqual({ error: "Not found" });
});

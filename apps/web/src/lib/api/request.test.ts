import { isInquiryCreatedResponse } from "@albatross/contracts/guards";
import { expect, it, vi } from "vitest";
import { callApi } from "./request.ts";

function answer(body: string, status: number) {
  return vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(body, { status }));
}

const createInquiry = async () => callApi("createInquiry", isInquiryCreatedResponse);

it("returns a success that matches the contract", async () => {
  answer(`{"ok":true,"id":"1","addedLater":1}`, 201);
  expect(await createInquiry()).toMatchObject({ ok: true, data: { ok: true, id: "1" } });
});

it.each([
  ["a typed failure", 409, `{"error":"Taken."}`, { name: "Conflict", message: "Taken." }],
  ["the plain text of Cloudflare", 429, "error code: 1015", { name: "RateLimited" }],
  ["another body of a known status", 429, `{"message":"Slow down"}`, { name: "RateLimited" }],
  ["a status outside of the contract", 500, `{"error":"Stack trace"}`, { name: "Unexpected" }],
  ["a success that breaks the contract", 201, `{"ok":true}`, { name: "Malformed" }],
  ["a success that is not JSON", 200, "<html>", { name: "Malformed" }],
])("names %s", async (_case, status, body, failure) => {
  answer(body, status);
  expect(await createInquiry()).toEqual({ ok: false, failure: { status, ...failure } });
});

it("reports a request without an answer", async () => {
  vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("Private details"));
  expect(await createInquiry()).toEqual({ ok: false, failure: { name: "Unreachable" } });
});

it("builds the address, and lets the browser describe a form", async () => {
  const fetchMock = answer("{}", 200);
  const params = { id: "a/b?c" };
  await callApi("updateInquiry", isInquiryCreatedResponse, { params, payload: { status: "new" } });
  expect(fetchMock).toHaveBeenLastCalledWith("/api/admin/inquiries/a%2Fb%3Fc", {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: `{"status":"new"}`,
  });

  const form = new FormData();
  await callApi("uploadMedia", isInquiryCreatedResponse, { payload: form });
  expect(fetchMock).toHaveBeenLastCalledWith("/api/admin/media", {
    method: "POST",
    headers: { Accept: "application/json" },
    body: form,
  });
});

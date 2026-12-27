import { InquiryCreatedResponseSchema } from "@albatross/contracts/schemas";
import { expect, it } from "vitest";
import { readJson } from "./response.mock.ts";

it("reads an answer and names the field that breaks the contract", async () => {
  const answer = { ok: true, id: "inq-1" };
  expect(await readJson(Response.json(answer), InquiryCreatedResponseSchema)).toEqual(answer);
  await expect(readJson(Response.json({ ok: true }), InquiryCreatedResponseSchema)).rejects.toThrow(
    /id/,
  );
});

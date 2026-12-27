import { expect, it } from "vitest";
import { expectElement, sentJson } from "./dom-test-utils";

it("names the element it expected and what it found", () => {
  const input = document.createElement("input");
  expect(expectElement(input, HTMLInputElement)).toBe(input);
  expect(() => expectElement(input, HTMLSelectElement)).toThrow(
    "Expected HTMLSelectElement, but found HTMLInputElement.",
  );
  expect(() => expectElement(null, HTMLInputElement)).toThrow(
    "Expected HTMLInputElement, but found nothing.",
  );
});

it("reads sent JSON and rejects a request without it", () => {
  expect(sentJson({ body: '{"slug":"a"}' })).toEqual({ slug: "a" });
  expect(() => sentJson({ body: new FormData() })).toThrow("without JSON text");
  expect(() => sentJson(undefined)).toThrow("without JSON text");
});

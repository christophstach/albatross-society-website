/** Narrows the result of a query. Fails when it found nothing or another kind of element. */
export function expectElement<T extends Element>(
  element: Element | null | undefined,
  type: abstract new () => T,
): T {
  if (element instanceof type) return element;
  throw new Error(`Expected ${type.name}, but found ${element?.constructor.name ?? "nothing"}.`);
}

/** The JSON that a mocked `fetch` call sent. */
export function sentJson(init: RequestInit | undefined): unknown {
  if (typeof init?.body !== "string")
    throw new TypeError("The request was sent without JSON text.");
  return JSON.parse(init.body);
}

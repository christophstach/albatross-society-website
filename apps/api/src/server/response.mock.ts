import * as Schema from "effect/Schema";

/** Reads a JSON answer with its contract. Fails with the field that does not match. */
export async function readJson<S extends Schema.ConstraintDecoder<unknown>>(
  response: Response,
  schema: S,
): Promise<S["Type"]> {
  const body: unknown = await response.json();
  return Schema.decodeUnknownSync(schema)(body);
}

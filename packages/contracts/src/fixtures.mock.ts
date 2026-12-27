/** Test data only: responses recorded by `contract.integration.test.ts` in `apps/web`. */
import * as Schema from "effect/Schema";
import recorded from "../fixtures/responses.json" with { type: "json" };

const FixtureSchema = Schema.Struct({
  operation: Schema.String,
  name: Schema.String,
  request: Schema.Struct({
    method: Schema.String,
    path: Schema.String,
    body: Schema.optionalKey(Schema.String),
  }),
  response: Schema.Struct({
    status: Schema.Int,
    headers: Schema.Record(Schema.String, Schema.String),
    json: Schema.optionalKey(Schema.Unknown),
  }),
});
export type Fixture = typeof FixtureSchema.Type;

export const FIXTURES = Schema.decodeUnknownSync(Schema.Array(FixtureSchema))(recorded);

export function fixture(operation: string, name: string): Fixture {
  const found = FIXTURES.find((entry) => entry.operation === operation && entry.name === name);
  if (!found) throw new Error(`No fixture for ${operation}, ${name}.`);
  return found;
}

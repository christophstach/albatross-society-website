import * as Schema from "effect/Schema";
import * as SchemaTransformation from "effect/SchemaTransformation";
import { HttpApiSchema } from "effect/http-api";
import { FAILURE_STATUS } from "../operations.ts";

export const FailureBodySchema = Schema.Struct({ error: Schema.String });

const message = { message: Schema.String };

export class InvalidInput extends Schema.TaggedError<InvalidInput>()("InvalidInput", message) {}
export class Unauthorized extends Schema.TaggedError<Unauthorized>()("Unauthorized", message) {}
export class Forbidden extends Schema.TaggedError<Forbidden>()("Forbidden", message) {}
export class NotFound extends Schema.TaggedError<NotFound>()("NotFound", message) {}
export class Conflict extends Schema.TaggedError<Conflict>()("Conflict", message) {}
export class PayloadTooLarge extends Schema.TaggedError<PayloadTooLarge>()(
  "PayloadTooLarge",
  message,
) {}
export class ServiceUnavailable extends Schema.TaggedError<ServiceUnavailable>()(
  "ServiceUnavailable",
  message,
) {}
export class RateLimited extends Schema.TaggedError<RateLimited>()("RateLimited", {
  ...message,
  /** Seconds until the next attempt, as text like every header. */
  retryAfter: Schema.optionalKey(Schema.String),
}) {}

type MessageFailure = { readonly message: string };

/** Sends a failure as `{ error }`. Its class travels as the status, never in the body. */
const asErrorBody =
  <S extends Schema.Top & { readonly Type: MessageFailure }>(
    status: number,
    make: (fields: MessageFailure) => S["Type"],
  ) =>
  (self: S) =>
    FailureBodySchema.pipe(
      Schema.decodeTo(
        Schema.toType(self),
        SchemaTransformation.transform({
          decode: ({ error }) => make({ message: error }),
          encode: (failure: S["Type"]) => ({ error: failure.message }),
        }),
      ),
      HttpApiSchema.status(status),
    );

export const InvalidInputResponse = InvalidInput.pipe(
  asErrorBody(FAILURE_STATUS.InvalidInput, (fields) => new InvalidInput(fields)),
);
export const UnauthorizedResponse = Unauthorized.pipe(
  asErrorBody(FAILURE_STATUS.Unauthorized, (fields) => new Unauthorized(fields)),
);
export const ForbiddenResponse = Forbidden.pipe(
  asErrorBody(FAILURE_STATUS.Forbidden, (fields) => new Forbidden(fields)),
);
export const NotFoundResponse = NotFound.pipe(
  asErrorBody(FAILURE_STATUS.NotFound, (fields) => new NotFound(fields)),
);
export const ConflictResponse = Conflict.pipe(
  asErrorBody(FAILURE_STATUS.Conflict, (fields) => new Conflict(fields)),
);
export const PayloadTooLargeResponse = PayloadTooLarge.pipe(
  asErrorBody(FAILURE_STATUS.PayloadTooLarge, (fields) => new PayloadTooLarge(fields)),
);
export const ServiceUnavailableResponse = ServiceUnavailable.pipe(
  asErrorBody(FAILURE_STATUS.ServiceUnavailable, (fields) => new ServiceUnavailable(fields)),
);
export const RateLimitedResponse = RateLimited.pipe(
  HttpApiSchema.encodeToWithHeaders(
    {
      body: FailureBodySchema.pipe(HttpApiSchema.status(FAILURE_STATUS.RateLimited)),
      headers: { "retry-after": Schema.optionalKey(Schema.String) },
    },
    {
      decode: ({ body, headers }) => {
        const retryAfter = headers["retry-after"];
        return new RateLimited({
          message: body.error,
          ...(retryAfter === undefined ? {} : { retryAfter }),
        });
      },
      encode: (failure) => ({
        body: { error: failure.message },
        headers: failure.retryAfter === undefined ? {} : { "retry-after": failure.retryAfter },
      }),
    },
  ),
);

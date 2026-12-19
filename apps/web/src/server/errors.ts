import * as Data from "effect/Data";
import type * as Schema from "effect/Schema";

export class ValidationError extends Data.TaggedError("ValidationError")<{
  readonly message: string;
}> {}

export class NotFoundError extends Data.TaggedError("NotFoundError")<{
  readonly message: string;
}> {}

export class ConflictError extends Data.TaggedError("ConflictError")<{
  readonly message: string;
}> {}

export class StorageUnavailableError extends Data.TaggedError("StorageUnavailableError")<{
  readonly message: string;
}> {}

export class UnauthorizedError extends Data.TaggedError("UnauthorizedError")<{
  readonly message: string;
}> {}

export class ForbiddenError extends Data.TaggedError("ForbiddenError")<{
  readonly message: string;
}> {}

export class MediaTooLargeError extends Data.TaggedError("MediaTooLargeError")<{
  readonly message: string;
}> {}

export type AppDomainError =
  | ValidationError
  | NotFoundError
  | ConflictError
  | StorageUnavailableError
  | UnauthorizedError
  | ForbiddenError
  | MediaTooLargeError;

export function formatSchemaError(error: Schema.SchemaError): string {
  const message = error.message.trim();
  return message.length > 0 ? message : "Invalid request payload.";
}

export function validationErrorFromSchema(error: Schema.SchemaError): ValidationError {
  return new ValidationError({ message: formatSchemaError(error) });
}

export function domainErrorToResponse(error: AppDomainError): Response {
  switch (error._tag) {
    case "ValidationError":
      return Response.json({ error: error.message }, { status: 400 });
    case "UnauthorizedError":
      return Response.json({ error: error.message }, { status: 401 });
    case "ForbiddenError":
      return Response.json({ error: error.message }, { status: 403 });
    case "NotFoundError":
      return Response.json({ error: error.message }, { status: 404 });
    case "ConflictError":
      return Response.json({ error: error.message }, { status: 409 });
    case "MediaTooLargeError":
      return Response.json({ error: error.message }, { status: 413 });
    case "StorageUnavailableError":
      return Response.json({ error: error.message }, { status: 503 });
  }
}

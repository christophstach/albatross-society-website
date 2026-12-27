import { AdminApi, AuthApi, PublicApi } from "@albatross/contracts/api";
import { OPERATIONS, type OperationName } from "@albatross/contracts/operations";
import type { AdminUser } from "@albatross/contracts/schemas";
import * as Context from "effect/Context";
import { HttpApi, HttpApiMiddleware } from "effect/http-api";
import type { AppDb } from "../../db/client.ts";
import type { RuntimeEnvInput } from "../env.ts";

export type WaitUntil = (task: Promise<unknown>) => void;

export interface ApiRequestShape {
  /** The forwarded request. For writes, its body is already read and within its budget. */
  readonly request: Request;
  readonly env: RuntimeEnvInput;
  /** Keeps background work alive after the response. Without it, the work is awaited. */
  readonly waitUntil: WaitUntil | undefined;
}

/** What the Worker received. Handlers use `ApiRequest`, which exists only after admission. */
export const IncomingRequest = Context.Reference<ApiRequestShape>("@albatross/IncomingRequest", {
  defaultValue: () => {
    throw new Error("Handle requests with handleApi, which passes on their bindings.");
  },
});

/** The current request with its bindings. D1 handles must not outlive a request. */
export class ApiRequest extends Context.Service<ApiRequest, ApiRequestShape>()(
  "@albatross/ApiRequest",
) {}

/** The administrator that `AdminSession` confirmed for this request. */
export class CurrentAdmin extends Context.Service<
  CurrentAdmin,
  { readonly user: AdminUser; readonly db: AppDb }
>()("@albatross/CurrentAdmin") {}

/** Checks every write before anything else. See `admission.ts`. */
export class Admission extends HttpApiMiddleware.Service<Admission, { provides: ApiRequest }>()(
  "@albatross/Admission",
) {}

/** Refuses everyone without an administrator session, before any other input is read. */
export class AdminSession extends HttpApiMiddleware.Service<
  AdminSession,
  { requires: ApiRequest; provides: CurrentAdmin }
>()("@albatross/AdminSession") {}

type Operations = typeof OPERATIONS;
export type WriteOperation = {
  [Name in OperationName]: Operations[Name]["method"] extends "GET" ? never : Name;
}[OperationName];

export function isWriteOperation(name: string): name is WriteOperation {
  return Object.entries(OPERATIONS).some(([key, { method }]) => key === name && method !== "GET");
}

/** The shared contract with the checks that only the server knows. */
export const ServerApi = HttpApi.make("albatross-society")
  .add(PublicApi, AuthApi, AdminApi.middleware(AdminSession))
  // Added last, so it runs first.
  .middleware(Admission);

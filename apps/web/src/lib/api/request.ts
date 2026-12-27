import {
  failureNameForStatus,
  OPERATIONS,
  type FailureName,
  type OperationName,
} from "@albatross/contracts/operations";
import { isFailureBody } from "@albatross/contracts/guards";

export interface ApiFailure {
  /**
   * `Malformed` is a success that breaks the contract, `Unexpected` a status outside of it, and
   * `Unreachable` a request without an answer.
   */
  readonly name: FailureName | "Malformed" | "Unexpected" | "Unreachable";
  readonly status?: number;
  /** The site's own explanation. Missing when something else answered. */
  readonly message?: string;
}

export type ApiResult<T> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly failure: ApiFailure };

export interface ApiRequest extends Pick<RequestInit, "credentials" | "redirect" | "signal"> {
  readonly params?: Readonly<Record<string, string>>;
  readonly search?: string;
  /** Sent as JSON, except for a form. */
  readonly payload?: object;
}

function buildAddress(name: OperationName, { params = {}, search = "" }: ApiRequest): string {
  const path = OPERATIONS[name].path.replaceAll(/:(\w+)/g, (_match, key: string) =>
    encodeURIComponent(params[key] ?? ""),
  );
  return path + search;
}

function buildInit(name: OperationName, request: ApiRequest): RequestInit {
  const { method } = OPERATIONS[name];
  const { payload, credentials, redirect, signal } = request;
  const isJson = payload !== undefined && !(payload instanceof FormData);
  return {
    ...(method === "GET" ? {} : { method }),
    ...(credentials ? { credentials } : {}),
    ...(redirect ? { redirect } : {}),
    ...(signal ? { signal } : {}),
    headers: {
      ...(isJson ? { "Content-Type": "application/json" } : {}),
      Accept: "application/json",
    },
    ...(payload === undefined
      ? {}
      : { body: payload instanceof FormData ? payload : JSON.stringify(payload) }),
  };
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return undefined;
  }
}

/**
 * Calls one operation and never throws. The status alone decides which failure it is, because
 * Cloudflare can answer before the site does, in plain text.
 */
export async function callApi<T>(
  name: OperationName,
  isExpected: (body: unknown) => body is T,
  request: ApiRequest = {},
): Promise<ApiResult<T>> {
  let response: Response;
  try {
    // oxlint-disable-next-line no-restricted-globals -- The only place that may call fetch.
    response = await fetch(buildAddress(name, request), buildInit(name, request));
  } catch {
    return { ok: false, failure: { name: "Unreachable" } };
  }

  const { status } = response;
  const body = await readJson(response);
  if (response.ok) {
    return isExpected(body)
      ? { ok: true, data: body }
      : { ok: false, failure: { name: "Malformed", status } };
  }

  const known = failureNameForStatus(status);
  if (!known) return { ok: false, failure: { name: "Unexpected", status } };
  return {
    ok: false,
    failure: { name: known, status, ...(isFailureBody(body) ? { message: body.error } : {}) },
  };
}

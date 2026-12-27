import { extractRateLimitBinding, extractRuntimeEnv, getAuthConfig } from "../env.ts";
import { MAX_MEDIA_FILE_SIZE } from "../media.ts";
import { RATE_LIMIT_PERIOD_SECONDS, RATE_LIMITS, type QuotaGroup } from "../rate-limits.ts";
import type { APIEvent, APIHandler } from "./types.ts";

const KIB = 1024;

export interface WritePolicy {
  readonly group: QuotaGroup;
  readonly maxBytes: number;
}

/** A mutation cannot enter the route table without a quota group and a byte budget. */
export interface WriteRoute {
  readonly handler: APIHandler;
  readonly policy: WritePolicy;
}

export const WRITE_POLICIES = {
  // Fits the longest valid inquiry with every character escaped.
  inquiry: { group: "inquiry", maxBytes: 32 * KIB },
  auth: { group: "auth", maxBytes: 4 * KIB },
  admin: { group: "admin", maxBytes: 512 * KIB },
  // Leaves room for the multipart wrapper around the largest allowed file.
  upload: { group: "upload", maxBytes: MAX_MEDIA_FILE_SIZE + 64 * KIB },
} satisfies Record<QuotaGroup, WritePolicy>;

export function isAllowedOrigin(origin: string | null, siteOrigin: string): boolean {
  return siteOrigin !== "" && origin === siteOrigin;
}

/** Bodies without a usable Content-Length are counted while they are read. */
export function declaresTooManyBytes(contentLength: string | null, maxBytes: number): boolean {
  return contentLength !== null && Number(contentLength) > maxBytes;
}

/** Only local development may run without Cloudflare's client IP header. */
export function getQuotaKey(clientIp: string | null, isLocal: boolean): string | undefined {
  return clientIp?.trim() || (isLocal ? "local" : undefined);
}

/** Stops reading and returns undefined once the body passes the budget. */
export async function readBoundedBody(
  body: ReadableStream<Uint8Array<ArrayBuffer>>,
  maxBytes: number,
): Promise<Blob | undefined> {
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let size = 0;
  // Leaving the loop early cancels the stream.
  for await (const chunk of body) {
    size += chunk.byteLength;
    if (size > maxBytes) return undefined;
    chunks.push(chunk);
  }
  return new Blob(chunks);
}

function reject(status: number, error: string, headers: Record<string, string> = {}): Response {
  return Response.json({ error }, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

function hasWaitUntil(
  request: Request,
): request is Request & { waitUntil: (task: Promise<unknown>) => void } {
  return "waitUntil" in request && typeof request.waitUntil === "function";
}

/** Checks origin, declared size, quota and actual size before running a mutation's handler. */
export async function handleWrite(
  event: APIEvent,
  { handler, policy }: WriteRoute,
): Promise<Response> {
  const { request } = event;
  const env = extractRuntimeEnv(event);

  // BETTER_AUTH_URL is the origin of the running site. SITE_URL names production in local dev.
  if (!isAllowedOrigin(request.headers.get("origin"), getAuthConfig(env).betterAuthUrl)) {
    return reject(403, "Forbidden: invalid request origin");
  }
  if (declaresTooManyBytes(request.headers.get("content-length"), policy.maxBytes)) {
    return reject(413, "Request body is too large.");
  }

  const limiter = extractRateLimitBinding(env, RATE_LIMITS[policy.group].binding);
  const key = getQuotaKey(
    request.headers.get("cf-connecting-ip"),
    env?.VITE_DEPLOY_STAGE === "dev",
  );
  if (!limiter || !key) return reject(503, "Request protection unavailable.");
  try {
    const { success } = await limiter.limit({ key });
    if (!success) {
      return reject(429, "Too many requests. Please try again in a minute.", {
        "Retry-After": String(RATE_LIMIT_PERIOD_SECONDS),
      });
    }
  } catch {
    return reject(503, "Request protection unavailable.");
  }

  if (!request.body) return handler(event);
  let body: Blob | undefined;
  try {
    body = await readBoundedBody(request.body, policy.maxBytes);
  } catch {
    return reject(400, "Could not read the request body.");
  }
  if (!body) return reject(413, "Request body is too large.");

  // A new Request loses the runtime properties of the original, so pass them alongside.
  return handler({
    ...event,
    request: new Request(request.url, { method: request.method, headers: request.headers, body }),
    env,
    context: {
      cloudflare: {
        env,
        context: hasWaitUntil(request)
          ? { waitUntil: (task: Promise<unknown>) => request.waitUntil(task) }
          : undefined,
      },
    },
  });
}

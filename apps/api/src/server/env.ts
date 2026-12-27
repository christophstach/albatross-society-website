import type {
  D1Database,
  ImageOutputOptions,
  ImageTransform,
  R2ListOptions,
  R2Object,
  R2ObjectBody,
  R2PutOptions,
  RateLimit,
  SendEmail,
} from "@cloudflare/workers-types";
import { Config, ConfigProvider, Effect } from "effect";

export const DEFAULT_SITE_URL = "https://albatross-society.com";
export interface AuthEnvConfig {
  readonly betterAuthUrl: string;
  readonly betterAuthSecret: string;
  readonly googleClientId: string;
  readonly googleClientSecret: string;
  readonly adminEmails: readonly string[];
}

export type RuntimeEnvInput = Readonly<Record<string, unknown>>;

/**
 * What the API uses of the R2 and Images bindings. The runtime has one `ReadableStream` and one
 * `Response`, but Cloudflare's package and the DOM library declare them differently. These types
 * name the DOM ones, which the code works with. `env.test.ts` compares the rest with Cloudflare's.
 */
export interface MediaBucket<Body = ReadableStream<Uint8Array>> {
  get(key: string): Promise<
    | (Pick<R2ObjectBody, "key" | "size" | "etag" | "httpEtag" | "httpMetadata"> & {
        readonly body: Body;
      })
    | null
  >;
  head?(key: string): Promise<Pick<R2Object, "key"> | null>;
  put(key: string, bytes: ArrayBuffer, options?: R2PutOptions): Promise<unknown>;
  delete(key: string): Promise<void>;
  list(options?: R2ListOptions): Promise<{
    readonly objects: readonly Pick<
      R2Object,
      "key" | "size" | "uploaded" | "httpMetadata" | "customMetadata"
    >[];
    readonly truncated: boolean;
    readonly cursor?: string;
  }>;
}

export interface ImagePipeline<Result = Response> {
  transform(options: ImageTransform): ImagePipeline<Result>;
  output(options: ImageOutputOptions): Promise<{
    contentType(): string;
    response(options?: { readonly headers?: Headers }): Result;
  }>;
}

export interface ImageService<Stream = ReadableStream<Uint8Array>, Result = Response> {
  input(stream: Stream): ImagePipeline<Result>;
}

const normalizeSiteUrl = (url: string): string => url.trim().replace(/\/+$/, "");

const normalizeAuthOrigin = (value: string): string => {
  const url = URL.parse(value);
  if (!url || url.username || url.password || url.pathname !== "/" || url.search || url.hash) {
    return "";
  }
  const localHttp =
    url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  return url.protocol === "https:" || localHttp ? url.origin : "";
};

const extractStringEnv = (env: RuntimeEnvInput): Record<string, string | undefined> => {
  const record: Record<string, string | undefined> = {};

  for (const [key, value] of Object.entries(env)) {
    if (typeof value === "string") {
      record[key] = value;
    }
  }

  return record;
};

const readAuthString = (key: string) => Config.String(key).pipe(Config.withDefault(""));

const authConfigProgram: Effect.Effect<AuthEnvConfig, Config.ConfigError> = Effect.gen(
  function* () {
    const betterAuthUrl = yield* readAuthString("BETTER_AUTH_URL");
    const betterAuthSecret = yield* readAuthString("BETTER_AUTH_SECRET");
    const googleClientId = yield* readAuthString("GOOGLE_CLIENT_ID");
    const googleClientSecret = yield* readAuthString("GOOGLE_CLIENT_SECRET");
    const adminEmails = yield* readAuthString("ADMIN_EMAILS");

    return {
      betterAuthUrl: normalizeAuthOrigin(betterAuthUrl),
      betterAuthSecret: betterAuthSecret.trim(),
      googleClientId: googleClientId.trim(),
      googleClientSecret: googleClientSecret.trim(),
      adminEmails: [
        ...new Set(
          adminEmails
            .split(",")
            .map((email) => email.trim().toLowerCase())
            .filter(Boolean),
        ),
      ],
    };
  },
);

const getAuthConfigEffect = (
  env: RuntimeEnvInput,
): Effect.Effect<AuthEnvConfig, Config.ConfigError> => {
  const provider = ConfigProvider.fromEnvRecord(extractStringEnv(env));
  return authConfigProgram.pipe(Effect.provide(ConfigProvider.layer(provider)));
};

/** The public website address, for links in mails. */
export function getSiteUrl(env: RuntimeEnvInput): string {
  const configured = typeof env.SITE_URL === "string" ? normalizeSiteUrl(env.SITE_URL) : "";
  return configured || DEFAULT_SITE_URL;
}

/** Bindings come from the runtime, so each one is recognized by the methods the API calls. */
const hasMethods = (value: unknown, ...names: readonly string[]): boolean =>
  isObj(value) && names.every((name) => typeof value[name] === "function");

const isObj = (value: unknown): value is RuntimeEnvInput =>
  typeof value === "object" && value !== null;

const isSendEmail = (value: unknown): value is SendEmail => hasMethods(value, "send");
const isD1Database = (value: unknown): value is D1Database => hasMethods(value, "prepare");
const isMediaBucket = (value: unknown): value is MediaBucket =>
  hasMethods(value, "get", "put", "delete", "list");
const isImageService = (value: unknown): value is ImageService => hasMethods(value, "input");
const isRateLimit = (value: unknown): value is RateLimit => hasMethods(value, "limit");

export function extractEmailBinding({ INQUIRY_EMAIL }: RuntimeEnvInput): SendEmail | undefined {
  return isSendEmail(INQUIRY_EMAIL) ? INQUIRY_EMAIL : undefined;
}

export function extractD1Binding({ DB }: RuntimeEnvInput): D1Database | undefined {
  return isD1Database(DB) ? DB : undefined;
}

export function extractR2Binding({ MEDIA }: RuntimeEnvInput): MediaBucket | undefined {
  return isMediaBucket(MEDIA) ? MEDIA : undefined;
}

export function extractImagesBinding({ IMAGES }: RuntimeEnvInput): ImageService | undefined {
  return isImageService(IMAGES) ? IMAGES : undefined;
}

export function extractRateLimitBinding(env: RuntimeEnvInput, name: string): RateLimit | undefined {
  const binding = env[name];
  return isRateLimit(binding) ? binding : undefined;
}

export function getAuthConfig(env: RuntimeEnvInput): AuthEnvConfig {
  return Effect.runSync(
    getAuthConfigEffect(env).pipe(
      Effect.orElseSucceed((): AuthEnvConfig => ({
        betterAuthUrl: "",
        betterAuthSecret: "",
        googleClientId: "",
        googleClientSecret: "",
        adminEmails: [],
      })),
    ),
  );
}

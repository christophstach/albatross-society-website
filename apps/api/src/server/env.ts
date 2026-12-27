import type {
  D1Database,
  ImagesBinding,
  R2Bucket,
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

export function extractEmailBinding(env: RuntimeEnvInput): SendEmail | undefined {
  const binding = env.INQUIRY_EMAIL;
  if (isObj(binding) && typeof binding.send === "function") return binding as unknown as SendEmail;
  return undefined;
}

export function extractD1Binding(env: RuntimeEnvInput): D1Database | undefined {
  const candidate = env.DB;
  if (
    typeof candidate === "object" &&
    candidate !== null &&
    "prepare" in candidate &&
    typeof candidate.prepare === "function"
  ) {
    return candidate as D1Database;
  }

  return undefined;
}

export function extractR2Binding(env: RuntimeEnvInput): R2Bucket | undefined {
  const candidate = env.MEDIA;
  if (
    typeof candidate === "object" &&
    candidate !== null &&
    "get" in candidate &&
    typeof candidate.get === "function" &&
    "put" in candidate &&
    typeof candidate.put === "function" &&
    "delete" in candidate &&
    typeof candidate.delete === "function" &&
    "list" in candidate &&
    typeof candidate.list === "function"
  ) {
    return candidate as R2Bucket;
  }

  return undefined;
}

export function extractImagesBinding(env: RuntimeEnvInput): ImagesBinding | undefined {
  const candidate = env.IMAGES;
  if (
    typeof candidate === "object" &&
    candidate !== null &&
    "input" in candidate &&
    typeof candidate.input === "function"
  ) {
    return candidate as ImagesBinding;
  }

  return undefined;
}

const isRateLimit = (value: unknown): value is RateLimit =>
  isObj(value) && typeof value.limit === "function";

export function extractRateLimitBinding(env: RuntimeEnvInput, name: string): RateLimit | undefined {
  const binding = env[name];
  return isRateLimit(binding) ? binding : undefined;
}

const isObj = (value: unknown): value is RuntimeEnvInput =>
  typeof value === "object" && value !== null;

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

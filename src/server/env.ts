import type { D1Database, ImagesBinding, R2Bucket, SendEmail } from "@cloudflare/workers-types";
import { Config, ConfigProvider, Context, Effect, Layer, Option } from "effect";

export const DEFAULT_SITE_URL = "https://albatross-society.com";
export const DEFAULT_STAGE = "dev";

export interface SiteConfigShape {
  readonly siteUrl: string;
  readonly stage: string;
  readonly customDomain: string | undefined;
}

export interface AuthEnvConfig {
  readonly betterAuthUrl: string;
  readonly betterAuthSecret: string;
  readonly googleClientId: string;
  readonly googleClientSecret: string;
  readonly adminEmails: readonly string[];
}

export class SiteConfig extends Context.Service<SiteConfig, SiteConfigShape>()(
  "@albatross/SiteConfig",
) {}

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

const siteConfigProgram: Effect.Effect<SiteConfigShape, Config.ConfigError> = Effect.gen(
  function* () {
    const rawSiteUrl = yield* Config.option(Config.NonEmptyString("SITE_URL"));
    const rawViteSiteUrl = yield* Config.option(Config.NonEmptyString("VITE_SITE_URL"));
    const rawCustomDomain = yield* Config.option(Config.NonEmptyString("CUSTOM_DOMAIN"));
    const stage = yield* Config.NonEmptyString("ALCHEMY_STAGE").pipe(
      Config.withDefault(DEFAULT_STAGE),
    );

    const customDomain = Option.getOrUndefined(rawCustomDomain)?.trim() || undefined;
    const configuredSiteUrl =
      Option.getOrUndefined(rawSiteUrl)?.trim() ||
      Option.getOrUndefined(rawViteSiteUrl)?.trim() ||
      undefined;
    const siteUrl = normalizeSiteUrl(
      configuredSiteUrl ?? (customDomain ? `https://${customDomain}` : DEFAULT_SITE_URL),
    );

    return {
      siteUrl,
      stage: stage.trim() || DEFAULT_STAGE,
      customDomain,
    };
  },
);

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

export const getSiteConfigEffect = (
  env?: RuntimeEnvInput,
): Effect.Effect<SiteConfigShape, Config.ConfigError> => {
  if (!env) {
    return siteConfigProgram;
  }

  const provider = ConfigProvider.fromEnvRecord(extractStringEnv(env));
  return siteConfigProgram.pipe(Effect.provide(ConfigProvider.layer(provider)));
};

export const getAuthConfigEffect = (
  env?: RuntimeEnvInput,
): Effect.Effect<AuthEnvConfig, Config.ConfigError> => {
  if (!env) {
    return authConfigProgram;
  }

  const provider = ConfigProvider.fromEnvRecord(extractStringEnv(env));
  return authConfigProgram.pipe(Effect.provide(ConfigProvider.layer(provider)));
};

export const SiteConfigLive = (
  env?: RuntimeEnvInput,
): Layer.Layer<SiteConfig, Config.ConfigError> =>
  Layer.effect(SiteConfig, getSiteConfigEffect(env));

export const getSiteUrl = (env?: RuntimeEnvInput): string =>
  Effect.runSync(
    getSiteConfigEffect(env).pipe(
      Effect.map((config) => config.siteUrl),
      Effect.orElseSucceed(() => DEFAULT_SITE_URL),
    ),
  );

export function extractEmailBinding(env?: RuntimeEnvInput): SendEmail | undefined {
  const binding = env?.INQUIRY_EMAIL;
  if (isObj(binding) && typeof binding.send === "function") return binding as unknown as SendEmail;
  return undefined;
}

export function extractD1Binding(env?: RuntimeEnvInput): D1Database | undefined {
  if (!env) {
    return undefined;
  }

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

export function extractR2Binding(env?: RuntimeEnvInput): R2Bucket | undefined {
  if (!env) {
    return undefined;
  }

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

export function extractImagesBinding(env?: RuntimeEnvInput): ImagesBinding | undefined {
  if (!env) {
    return undefined;
  }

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

const isObj = (value: unknown): value is RuntimeEnvInput =>
  typeof value === "object" && value !== null;

export function extractRuntimeEnv(event: {
  readonly env?: unknown;
  readonly context?: unknown;
  readonly request?: unknown;
}): RuntimeEnvInput | undefined {
  if (isObj(event.env)) {
    return event.env;
  }

  if (
    isObj(event.context) &&
    isObj(event.context.cloudflare) &&
    isObj(event.context.cloudflare.env)
  ) {
    return event.context.cloudflare.env;
  }

  if (
    isObj(event.request) &&
    isObj(event.request.runtime) &&
    isObj(event.request.runtime.cloudflare) &&
    isObj(event.request.runtime.cloudflare.env)
  ) {
    return event.request.runtime.cloudflare.env;
  }

  // Nitro also exposes the bindings here when a framework clones the request.
  const globalEnv: unknown = Reflect.get(globalThis, "__env__");
  if (isObj(globalEnv)) {
    return globalEnv;
  }

  return undefined;
}

export function getAuthConfig(env?: RuntimeEnvInput): AuthEnvConfig {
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

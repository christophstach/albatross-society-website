import type { D1Database, ImagesBinding, R2Bucket } from "@cloudflare/workers-types";
import { Config, ConfigProvider, Context, Effect, Layer, Option } from "effect";

export const DEFAULT_SITE_URL = "https://albatross-society.org";
export const DEFAULT_STAGE = "dev";

export interface SiteConfigShape {
  readonly siteUrl: string;
  readonly stage: string;
  readonly customDomain: string | undefined;
}

export interface AuthEnvConfig {
  readonly cfAccessTeamDomain: string | undefined;
  readonly cfAccessAud: string | undefined;
  readonly devAdminEmail: string | undefined;
}

export class SiteConfig extends Context.Service<SiteConfig, SiteConfigShape>()(
  "@albatross/SiteConfig",
) {}

export type RuntimeEnvInput = Readonly<Record<string, unknown>>;

const normalizeSiteUrl = (url: string): string => url.trim().replace(/\/+$/, "");

const normalizeTeamDomain = (raw: string | undefined): string | undefined => {
  if (!raw) {
    return undefined;
  }

  const normalized = raw
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/\/+$/, "");

  return normalized.length > 0 ? normalized : undefined;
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

const authConfigProgram: Effect.Effect<AuthEnvConfig, Config.ConfigError> = Effect.gen(
  function* () {
    const rawTeamDomain = yield* Config.option(Config.NonEmptyString("CF_ACCESS_TEAM_DOMAIN"));
    const rawAud = yield* Config.option(Config.NonEmptyString("CF_ACCESS_AUD"));
    const rawDevAdminEmail = yield* Config.option(Config.NonEmptyString("DEV_ADMIN_EMAIL"));

    return {
      cfAccessTeamDomain: normalizeTeamDomain(Option.getOrUndefined(rawTeamDomain)),
      cfAccessAud: Option.getOrUndefined(rawAud)?.trim() || undefined,
      devAdminEmail: Option.getOrUndefined(rawDevAdminEmail)?.trim() || undefined,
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

export function extractRuntimeEnv(event: {
  readonly env?: unknown;
  readonly context?: unknown;
  readonly request?: unknown;
}): RuntimeEnvInput | undefined {
  const isObj = (value: unknown): value is RuntimeEnvInput =>
    typeof value === "object" && value !== null;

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

  const globalEnv = (globalThis as { readonly __env__?: unknown }).__env__;
  if (isObj(globalEnv)) {
    return globalEnv;
  }

  return undefined;
}

export function getAuthConfig(env?: RuntimeEnvInput): AuthEnvConfig {
  return Effect.runSync(
    getAuthConfigEffect(env).pipe(
      Effect.orElseSucceed((): AuthEnvConfig => ({
        cfAccessTeamDomain: undefined,
        cfAccessAud: undefined,
        devAdminEmail: undefined,
      })),
    ),
  );
}

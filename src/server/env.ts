import type { D1Database } from "@cloudflare/workers-types";
import { Config, ConfigProvider, Context, Effect, Layer, Option } from "effect";

export const DEFAULT_SITE_URL = "https://albatross-society.org";
export const DEFAULT_STAGE = "dev";

export interface SiteConfigShape {
  readonly siteUrl: string;
  readonly stage: string;
  readonly customDomain: string | undefined;
}

export interface AuthEnvConfig {
  readonly googleClientId: string | undefined;
  readonly googleClientSecret: string | undefined;
  readonly adminEmails: readonly string[];
}

export class SiteConfig extends Context.Service<SiteConfig, SiteConfigShape>()(
  "@albatross/SiteConfig",
) {}

export type RuntimeEnvInput = Readonly<Record<string, unknown>>;

const normalizeSiteUrl = (url: string): string => url.trim().replace(/\/+$/, "");

const parseAdminEmails = (raw: string | undefined): readonly string[] => {
  if (!raw) {
    return [];
  }

  const normalized = raw
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter((entry) => entry.length > 0);

  return Array.from(new Set(normalized));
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
    const rawClientId = yield* Config.option(Config.NonEmptyString("GOOGLE_CLIENT_ID"));
    const rawClientSecret = yield* Config.option(Config.NonEmptyString("GOOGLE_CLIENT_SECRET"));
    const rawAdminEmails = yield* Config.option(Config.NonEmptyString("ADMIN_EMAILS"));

    return {
      googleClientId: Option.getOrUndefined(rawClientId)?.trim() || undefined,
      googleClientSecret: Option.getOrUndefined(rawClientSecret)?.trim() || undefined,
      adminEmails: parseAdminEmails(Option.getOrUndefined(rawAdminEmails)),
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

export function getAuthConfig(env?: RuntimeEnvInput): AuthEnvConfig {
  return Effect.runSync(
    getAuthConfigEffect(env).pipe(
      Effect.orElseSucceed((): AuthEnvConfig => ({
        googleClientId: undefined,
        googleClientSecret: undefined,
        adminEmails: [],
      })),
    ),
  );
}

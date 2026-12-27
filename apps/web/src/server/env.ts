import { Config, ConfigProvider, Context, Effect, Layer, Option } from "effect";

export const DEFAULT_SITE_URL = "https://albatross-society.com";
export const DEFAULT_STAGE = "dev";

export interface SiteConfigShape {
  readonly siteUrl: string;
  readonly stage: string;
  readonly customDomain: string | undefined;
}

export class SiteConfig extends Context.Service<SiteConfig, SiteConfigShape>()(
  "@albatross/SiteConfig",
) {}

export type RuntimeEnvInput = Readonly<Record<string, unknown>>;

const normalizeSiteUrl = (url: string): string => url.trim().replace(/\/+$/, "");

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

export const getSiteConfigEffect = (
  env?: RuntimeEnvInput,
): Effect.Effect<SiteConfigShape, Config.ConfigError> => {
  if (!env) {
    return siteConfigProgram;
  }

  const provider = ConfigProvider.fromEnvRecord(extractStringEnv(env));
  return siteConfigProgram.pipe(Effect.provide(ConfigProvider.layer(provider)));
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

export function isNonProductionRequest(request: Request, env?: RuntimeEnvInput): boolean {
  const configuredStage =
    (typeof env?.ALCHEMY_STAGE === "string" && env.ALCHEMY_STAGE.trim()) ||
    (typeof env?.VITE_DEPLOY_STAGE === "string" && env.VITE_DEPLOY_STAGE.trim()) ||
    import.meta.env.VITE_DEPLOY_STAGE?.trim();

  if (configuredStage && configuredStage.toLowerCase() !== "production") {
    return true;
  }

  const hostname = URL.parse(request.url)?.hostname.toLowerCase();
  if (!hostname) {
    return false;
  }

  return (
    hostname.endsWith(".workers.dev") ||
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "[::1]" ||
    hostname.startsWith("staging.") ||
    hostname.startsWith("preview.")
  );
}

const isObj = (value: unknown): value is RuntimeEnvInput =>
  typeof value === "object" && value !== null;

export function extractRuntimeEnv(event?: {
  readonly env?: unknown;
  readonly context?: unknown;
  readonly request?: unknown;
}): RuntimeEnvInput | undefined {
  if (event && isObj(event.env)) {
    return event.env;
  }

  if (
    event &&
    isObj(event.context) &&
    isObj(event.context.cloudflare) &&
    isObj(event.context.cloudflare.env)
  ) {
    return event.context.cloudflare.env;
  }

  if (
    event &&
    isObj(event.request) &&
    isObj(event.request.runtime) &&
    isObj(event.request.runtime.cloudflare) &&
    isObj(event.request.runtime.cloudflare.env)
  ) {
    return event.request.runtime.cloudflare.env;
  }

  return undefined;
}

/** The private API Worker. The static files answer requests in the same way. */
export interface ApiBinding {
  readonly fetch: (request: Request) => Promise<Response>;
}

const isApiBinding = (value: unknown): value is ApiBinding =>
  isObj(value) && typeof value.fetch === "function";

export function extractApiBinding(env?: RuntimeEnvInput): ApiBinding | undefined {
  return isApiBinding(env?.API) ? env.API : undefined;
}

export function extractAssetsBinding(env?: RuntimeEnvInput): ApiBinding | undefined {
  return isApiBinding(env?.ASSETS) ? env.ASSETS : undefined;
}

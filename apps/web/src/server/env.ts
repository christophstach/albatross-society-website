import { env as cloudflareWorkerEnv } from "cloudflare:workers";
import type {
  D1Database,
  ImagesBinding,
  R2Bucket,
  RateLimit,
  SendEmail,
} from "@cloudflare/workers-types";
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

export class CloudflareBindings extends Context.Service<CloudflareBindings, RuntimeEnvInput>()(
  "@albatross/CloudflareBindings",
) {}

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

export const CloudflareBindingsLive = (env?: RuntimeEnvInput): Layer.Layer<CloudflareBindings> =>
  Layer.succeed(CloudflareBindings, env ?? cloudflareWorkerEnv);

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

const isRateLimit = (value: unknown): value is RateLimit =>
  isObj(value) && typeof value.limit === "function";

export function extractRateLimitBinding(
  env: RuntimeEnvInput | undefined,
  name: string,
): RateLimit | undefined {
  const binding = env?.[name];
  return isRateLimit(binding) ? binding : undefined;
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

  if (isObj(cloudflareWorkerEnv) && Object.keys(cloudflareWorkerEnv).length > 0) {
    return cloudflareWorkerEnv;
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

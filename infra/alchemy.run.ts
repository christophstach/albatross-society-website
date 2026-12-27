import * as Cloudflare from "@alchemy.run/cloudflare";
import * as Alchemy from "alchemy";
import * as State from "alchemy/State";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import { approvedAdminEmails, inquiryRecipient } from "../apps/api/src/server/approved-admins.ts";
import { resolveDeployment } from "../apps/api/src/server/deployment.ts";
import {
  RATE_LIMIT_PERIOD_SECONDS,
  RATE_LIMITS,
  type QuotaGroup,
} from "../apps/api/src/server/rate-limits.ts";

const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim() || "";
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim() || "";
const adminEmails = process.env.ADMIN_EMAILS?.trim() || "";

const deployment = Effect.gen(function* () {
  const context = yield* Alchemy.AlchemyContext;
  const stage = yield* Alchemy.Stage;
  if (!context.dev) {
    if (!googleClientId || !googleClientSecret) {
      return yield* Effect.die(
        new Error("Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET before deploying."),
      );
    }
    if (
      !adminEmails
        .split(",")
        .some((email) => approvedAdminEmails.includes(email.trim().toLowerCase()))
    ) {
      return yield* Effect.die(
        new Error("Enable an approved admin in ADMIN_EMAILS before deploying."),
      );
    }
  }
  return resolveDeployment(stage, context.dev, process.env);
});

export const Database = Cloudflare.D1.Database(
  "Database",
  Effect.map(deployment, ({ databaseName }) => ({
    name: databaseName,
    migrations: {
      dir: "../apps/api/drizzle",
      table: "drizzle_migrations",
    },
  })),
);

export const MediaBucket = Cloudflare.R2.Bucket(
  "MediaBucket",
  Effect.map(deployment, ({ bucketName }) => ({ name: bucketName })),
);

const compatibility = { date: "2026-11-24", flags: ["nodejs_compat"] };

/**
 * Both Workers write their own records. Cloudflare's invocation logs and traces stay off, because
 * they add addresses, locations, browsers and file names of visitors, and the address of the Google
 * callback holds an authorization code.
 */
const observability = {
  enabled: true,
  redactQueryString: true,
  logs: { enabled: true, headSamplingRate: 1, invocationLogs: false },
  traces: { enabled: false },
};

/**
 * The private API. It alone can reach stored data, mail and sign-in secrets. It has no public
 * address, because `workersDev` turns off both its workers.dev URL and its preview URLs.
 */
export const Api = Cloudflare.Worker(
  "Api",
  Effect.gen(function* () {
    const context = yield* Alchemy.AlchemyContext;
    const { stage, apiWorkerName, siteUrl, rateLimitNamespaces } = yield* deployment;
    const rateLimit = (group: QuotaGroup) =>
      Cloudflare.RateLimit(RATE_LIMITS[group].binding, {
        namespaceId: rateLimitNamespaces[group],
        simple: { limit: RATE_LIMITS[group].limit, period: RATE_LIMIT_PERIOD_SECONDS },
      });
    // The ID alone identifies the secret. Renaming it would sign out every administrator.
    const authSecret = yield* Alchemy.makeRandom("BetterAuthSecret");
    return {
      name: apiWorkerName,
      main: "../apps/api/src/worker.ts",
      crons: ["*/5 * * * *"],
      workersDev: false,
      compatibility,
      observability,
      env: {
        DB: Database,
        INQUIRY_EMAIL: Cloudflare.Email.SendEmail("INQUIRY_EMAIL", {
          destinationAddress: inquiryRecipient,
        }),
        MEDIA: MediaBucket,
        IMAGES: Cloudflare.Images.Images("IMAGES"),
        [RATE_LIMITS.inquiry.binding]: rateLimit("inquiry"),
        [RATE_LIMITS.auth.binding]: rateLimit("auth"),
        [RATE_LIMITS.admin.binding]: rateLimit("admin"),
        [RATE_LIMITS.upload.binding]: rateLimit("upload"),
        VITE_DEPLOY_STAGE: stage,
        SITE_URL: siteUrl,
        BETTER_AUTH_URL: context.dev ? "http://localhost:8787" : siteUrl,
        BETTER_AUTH_SECRET: authSecret,
        GOOGLE_CLIENT_ID: Redacted.make(googleClientId),
        GOOGLE_CLIENT_SECRET: Redacted.make(googleClientSecret),
        ADMIN_EMAILS: adminEmails,
      },
    };
  }),
);

export type ApiEnv = Cloudflare.InferEnv<typeof Api>;

export const Website = Cloudflare.Website.Vite(
  "Website",
  Effect.gen(function* () {
    const { stage, workerName, customDomain, siteUrl } = yield* deployment;
    return {
      name: workerName,
      rootDir: "../apps/web",
      main: "src/worker.ts",
      memo: {
        include: [
          "**/*",
          "../../packages/contracts/src/**",
          "../../packages/observability/src/**",
          "../../packages/ui/src/**",
        ],
        lockfile: true,
      },
      ...(stage === "staging" ? { workersDev: !customDomain } : {}),
      compatibility,
      observability,
      assets: {
        runWorkerFirst: [
          "/robots.txt",
          "/sitemap.xml",
          "/api/*",
          "/admin",
          "/admin/*",
          "/images/og/covers/*",
        ],
      },
      env: {
        API: Api,
        VITE_DEPLOY_STAGE: stage,
        SITE_URL: siteUrl,
        VITE_SITE_URL: siteUrl,
      },
      ...(customDomain ? { domain: customDomain } : {}),
      dev: {
        port: 8787,
        strictPort: true,
      },
    };
  }),
);

export type WebsiteEnv = Cloudflare.InferEnv<typeof Website>;

const state = Layer.unwrap(
  Effect.map(deployment, ({ stage }) =>
    stage === "dev" ? State.localState() : Cloudflare.state(),
  ),
);

export default Alchemy.Stack(
  "albatross-society-website",
  {
    providers: Cloudflare.providers(),
    state,
  },
  Effect.gen(function* () {
    const database = yield* Database;
    const mediaBucket = yield* MediaBucket;
    yield* Api;
    const website = yield* Website;

    return {
      url: website.url,
      databaseId: database.databaseId,
      mediaBucketName: mediaBucket.bucketName,
    };
  }),
);

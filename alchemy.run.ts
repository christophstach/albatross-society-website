import * as Cloudflare from "@alchemy.run/cloudflare";
import * as Alchemy from "alchemy";
import * as State from "alchemy/State";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";

const customDomain = process.env.CUSTOM_DOMAIN?.trim() || undefined;
const siteUrl = (
  process.env.SITE_URL?.trim() ||
  process.env.VITE_SITE_URL?.trim() ||
  (customDomain ? `https://${customDomain}` : "https://albatross-society.com")
).replace(/\/+$/, "");

const adminEmails = process.env.ADMIN_EMAILS?.trim() || "";

export const Database = Cloudflare.D1.Database("Database", {
  name: "albatross-society-db",
  migrations: {
    dir: "./drizzle",
    table: "drizzle_migrations",
  },
});

export const MediaBucket = Cloudflare.R2.Bucket("MediaBucket", {
  name: "albatross-society-media",
});

export const Website = Cloudflare.Website.StaticSite(
  "Website",
  Effect.gen(function* () {
    const context = yield* Alchemy.AlchemyContext;
    const authSecret = yield* Alchemy.makeRandom("BetterAuthSecret");
    if (!context.dev && !adminEmails.split(",").some((email) => email.trim())) {
      return yield* Effect.die(new Error("Set ADMIN_EMAILS before deploying."));
    }
    return {
      name: "albatross-society",
      command: "pnpm build",
      outdir: ".output/public",
      main: ".output/server/index.mjs",
      bundle: false,
      compatibility: {
        date: "2026-12-01",
        flags: ["nodejs_compat"],
      },
      assets: {
        runWorkerFirst: false,
      },
      env: {
        DB: Database,
        MEDIA: MediaBucket,
        IMAGES: Cloudflare.Images.Images("IMAGES"),
        SITE_URL: siteUrl,
        VITE_SITE_URL: siteUrl,
        BETTER_AUTH_URL: context.dev ? "http://localhost:8787" : siteUrl,
        BETTER_AUTH_SECRET: authSecret,
        ADMIN_EMAILS: adminEmails,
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
  Effect.gen(function* () {
    const context = yield* Alchemy.AlchemyContext;
    const stage = yield* Alchemy.Stage;
    const useLocalState =
      process.env.ALCHEMY_STATE === "local" ||
      (process.env.ALCHEMY_STATE !== "cloudflare" && (context.dev || stage === "local"));

    return useLocalState ? State.localState() : Cloudflare.state();
  }),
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
    const website = yield* Website;

    return {
      url: website.url,
      databaseId: database.databaseId,
      mediaBucketName: mediaBucket.bucketName,
    };
  }),
);

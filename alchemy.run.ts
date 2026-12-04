import * as Cloudflare from "@alchemy.run/cloudflare";
import * as Alchemy from "alchemy";
import * as State from "alchemy/State";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";

const customDomain = process.env.CUSTOM_DOMAIN?.trim() || undefined;
const siteUrl = (
  process.env.SITE_URL?.trim() ||
  process.env.VITE_SITE_URL?.trim() ||
  (customDomain ? `https://${customDomain}` : "https://albatross-society.org")
).replace(/\/+$/, "");

const cfAccessTeamDomain = process.env.CF_ACCESS_TEAM_DOMAIN?.trim() || "";
const cfAccessAud = process.env.CF_ACCESS_AUD?.trim() || "";
const adminEmails = process.env.ADMIN_EMAILS?.trim() || "";

export const Database = Cloudflare.D1.Database("Database", {
  name: "albatross-society-db",
  migrations: {
    dir: "./drizzle",
    table: "drizzle_migrations",
  },
});

export const Website = Cloudflare.Website.StaticSite("Website", {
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
    SITE_URL: siteUrl,
    VITE_SITE_URL: siteUrl,
    CF_ACCESS_TEAM_DOMAIN: cfAccessTeamDomain,
    CF_ACCESS_AUD: cfAccessAud,
    ADMIN_EMAILS: adminEmails,
  },
  ...(customDomain ? { domain: customDomain } : {}),
  dev: {
    command: "pnpm dev",
  },
});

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
    const website = yield* Website;

    return {
      url: website.url,
      databaseId: database.databaseId,
    };
  }),
);

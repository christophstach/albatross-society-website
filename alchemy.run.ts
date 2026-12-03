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
    SITE_URL: siteUrl,
    VITE_SITE_URL: siteUrl,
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
    const website = yield* Website;

    return {
      url: website.url,
    };
  }),
);

// @vitest-environment node
import { expect, it } from "vitest";
import {
  checkGoogleDeployment,
  checkPlan,
  productionRecoveryPoint,
  resolveOrigin,
  summarizePlan,
  verifyStaging,
} from "./cloudflare-deploy.mjs";

const production = {
  ALCHEMY_STAGE: "production",
  SITE_URL: "https://albatross-society.com",
  CUSTOM_DOMAIN: "albatross-society.com",
};
const staging = { ...production, ALCHEMY_STAGE: "staging" };
const site = "https://albatross-society-website-staging.example.workers.dev";

it("discovers staging separately from production and binds only the opted-in domain", async () => {
  expect(await resolveOrigin(production)).toEqual({
    site: production.SITE_URL,
    domain: production.CUSTOM_DOMAIN,
  });
  expect(
    await resolveOrigin(staging, async (path) => {
      expect(path).toBe("/workers/subdomain");
      return { subdomain: "example" };
    }),
  ).toEqual({ site, domain: "" });
  const domain = "staging.albatross-society.com";
  expect(await resolveOrigin({ ...staging, STAGING_CUSTOM_DOMAIN: domain })).toEqual({
    site: "https://" + domain,
    domain,
  });
  await expect(
    resolveOrigin({ ...staging, STAGING_CUSTOM_DOMAIN: production.CUSTOM_DOMAIN }),
  ).rejects.toThrow();
  await expect(
    resolveOrigin(staging, async () => ({ subdomain: "other.example" })),
  ).rejects.toThrow();
  await expect(resolveOrigin({ ...production, ALCHEMY_STAGE: "prod" })).rejects.toThrow();
});

function snapshot(stage, action) {
  return {
    stack: { name: "albatross-society-website", stage },
    resources: ["Database", "MediaBucket", "Website", "BetterAuthSecret"].map((logicalId) => ({
      logicalId,
      action,
      bindings: [],
    })),
    actions: [{ action: "run" }],
  };
}

it("checks plan identity, required resources and destructive changes before apply", () => {
  expect(() => checkPlan(snapshot("production", "update"), "production")).not.toThrow();
  expect(() => checkPlan(snapshot("staging", "create"), "staging")).not.toThrow();
  expect(() => checkPlan(snapshot("staging", "noop"), "production")).toThrow();
  expect(() => checkPlan(snapshot("production", "create"), "production")).toThrow();
  for (const action of ["replace", "delete", "orphaned", "adopted"]) {
    expect(() => checkPlan(snapshot("staging", action), "staging")).toThrow();
  }
  const plan = snapshot("production", "noop");
  plan.resources[0].bindings.push({ action: "delete" });
  expect(() => checkPlan(plan, "production")).toThrow();
  plan.resources.shift();
  expect(() => checkPlan(plan, "production")).toThrow();
});

const googleBindings = ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"].map((name) => ({
  type: "secret_text",
  name,
}));

const existing = async () => ({ bindings: googleBindings });
const legacy = async () => ({ bindings: [] });

it("requires both Google secrets and checks production readiness before the first cutover", async () => {
  const config = { GOOGLE_CLIENT_ID: "test-id", GOOGLE_CLIENT_SECRET: "test-secret" };
  await expect(
    checkGoogleDeployment({ ...staging, ...config, GOOGLE_CLIENT_ID: "" }, legacy),
  ).rejects.toThrow("GOOGLE_CLIENT_ID");
  await expect(
    checkGoogleDeployment({ ...production, ...config, GOOGLE_CLIENT_SECRET: " " }, existing),
  ).rejects.toThrow("GOOGLE_CLIENT_SECRET");
  await expect(checkGoogleDeployment({ ...production, ...config }, legacy)).rejects.toThrow(
    "backup",
  );
  await checkGoogleDeployment({ ...staging, ...config }, legacy);
  await checkGoogleDeployment({ ...production, ...config, GOOGLE_CUTOVER_READY: "true" }, legacy);
  await checkGoogleDeployment({ ...production, ...config }, existing);
});

it("checks that the staging Worker uses its own live database, media and auth origin", async () => {
  const bindings = [
    { type: "d1", name: "DB", id: "stage-id" },
    { type: "r2_bucket", name: "MEDIA", bucket_name: "albatross-society-media-staging" },
    { type: "secret_text", name: "BETTER_AUTH_SECRET" },
    ...googleBindings,
    { type: "plain_text", name: "ALCHEMY_STAGE", text: "staging" },
    ...["SITE_URL", "BETTER_AUTH_URL", "VITE_SITE_URL"].map((name) => ({
      type: "plain_text",
      name,
      text: site,
    })),
  ];
  const request = async (path) =>
    path.startsWith("/d1/")
      ? [{ name: "albatross-society-db-staging", uuid: "stage-id" }]
      : { bindings };
  await verifyStaging(site, request);
  await expect(verifyStaging(production.SITE_URL, request)).rejects.toThrow();
  bindings[0].id = "prod-id";
  await expect(verifyStaging(site, request)).rejects.toThrow();
});

it("outputs only expected resource IDs and fixed action counts", () => {
  const plan = snapshot("production", "replace");
  plan.resources[0].logicalId = "sensitive";
  const summary = summarizePlan(plan);
  expect(summary).toContain("Missing IDs — Database");
  expect(summary).toContain("replace 4");
  expect(summary).not.toContain("sensitive");
});

it("checks a production-only recovery point without disclosing private identifiers", async () => {
  let bookmark = "private-bookmark";
  let uuid = "private-id";
  let percentage = 100;
  const request = async (path) => {
    if (path.endsWith("/settings"))
      return { bindings: [{ type: "d1", name: "DB", id: "private-id" }] };
    if (path.endsWith("/deployments"))
      return {
        deployments: [
          {
            created_on: "2026-01-01T00:00:00Z",
            versions: [{ version_id: "private-version", percentage }],
          },
        ],
      };
    if (path.startsWith("/d1/database?")) return [{ name: "albatross-society-db", uuid }];
    expect(path).toMatch(/^\/d1\/database\/private-id\/time_travel\/bookmark\?timestamp=/);
    return { bookmark };
  };
  const summary = await productionRecoveryPoint(request);
  expect(summary).toContain("2026-01-01T00:00:00.000Z");
  expect(summary).not.toContain("private");
  bookmark = "";
  await expect(productionRecoveryPoint(request)).rejects.toThrow("recovery point");
  percentage = 50;
  await expect(productionRecoveryPoint(request)).rejects.toThrow("version");
  uuid = "staging";
  await expect(productionRecoveryPoint(request)).rejects.toThrow("mismatch");
});

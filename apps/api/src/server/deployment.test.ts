import { describe, expect, it } from "vitest";
import { resolveDeployment } from "./deployment.ts";

const production = {
  CUSTOM_DOMAIN: "albatross-society.com",
  SITE_URL: "https://albatross-society.com",
};
const stagingUrl = "https://albatross-society-website-staging.example.workers.dev";

describe("Cloudflare deployment settings", () => {
  it("renames the production Worker while keeping the existing database and bucket", () => {
    expect(resolveDeployment("production", false, production)).toMatchObject({
      workerName: "albatross-society-website",
      apiWorkerName: "albatross-society-api",
      databaseName: "albatross-society-db",
      bucketName: "albatross-society-media",
      siteUrl: production.SITE_URL,
      customDomain: production.CUSTOM_DOMAIN,
    });
  });

  it("keeps all staging resources separate on workers.dev", () => {
    expect(resolveDeployment("staging", false, { SITE_URL: stagingUrl + "/" })).toEqual({
      stage: "staging",
      workerName: "albatross-society-website-staging",
      apiWorkerName: "albatross-society-api-staging",
      databaseName: "albatross-society-db-staging",
      bucketName: "albatross-society-media-staging",
      siteUrl: stagingUrl,
      customDomain: undefined,
      rateLimitNamespaces: {
        inquiry: 748210201,
        auth: 748210202,
        admin: 748210203,
        upload: 748210204,
      },
    });
  });

  it("supports the explicit staging domain", () => {
    const domain = "staging.albatross-society.com";
    expect(resolveDeployment("staging", false, { CUSTOM_DOMAIN: domain })).toMatchObject({
      customDomain: domain,
      siteUrl: `https://${domain}`,
    });
  });

  it("gives every stage and quota group its own rate-limit namespace", () => {
    const ids = [
      resolveDeployment("production", false, production),
      resolveDeployment("staging", false, { SITE_URL: stagingUrl }),
      resolveDeployment("developer", true, {}),
    ].flatMap(({ rateLimitNamespaces }) => Object.values(rateLimitNamespaces));
    expect(new Set(ids).size).toBe(12);
    // Low numbers such as 1001 are taken by other projects in the same Cloudflare account.
    expect(ids.every((id) => String(id).startsWith("748210"))).toBe(true);
  });

  it.each(["prod", "preview", "dev", "local", ""])("blocks a cloud deploy to %s", (stage) => {
    expect(() => resolveDeployment(stage, false, production)).toThrow(/--stage/);
  });

  it("prevents staging and production origins or state from being crossed", () => {
    expect(() => resolveDeployment("staging", false, production)).toThrow();
    expect(() => resolveDeployment("staging", false, {})).toThrow();
    expect(() => resolveDeployment("staging", false, { SITE_URL: production.SITE_URL })).toThrow();
    expect(() =>
      resolveDeployment("production", false, { ...production, SITE_URL: stagingUrl }),
    ).toThrow();
    expect(() =>
      resolveDeployment("production", false, { ...production, ALCHEMY_STATE: "local" }),
    ).toThrow();
    expect(() => resolveDeployment("dev", true, { ALCHEMY_STATE: "cloudflare" })).toThrow();
  });

  it("preserves local development with arbitrary personal stage names", () => {
    expect(resolveDeployment("developer", true, {})).toMatchObject({
      stage: "dev",
      workerName: "albatross-society",
    });
  });
});

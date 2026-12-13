const productionDomain = "albatross-society.com";
const worker = "albatross-society-website";

export function resolveDeployment(
  stage: string,
  dev: boolean,
  env: Readonly<Record<string, string | undefined>>,
) {
  if (!dev && stage !== "production" && stage !== "staging") {
    throw new Error("Cloudflare deployments require --stage production or --stage staging.");
  }
  if ((dev && env.ALCHEMY_STATE === "cloudflare") || (!dev && env.ALCHEMY_STATE === "local")) {
    throw new Error("Use local state for development and Cloudflare state for deployments.");
  }

  const staging = !dev && stage === "staging";
  const suffix = staging ? "-staging" : "";
  const workerName = dev ? "albatross-society" : worker + suffix;
  const customDomain = env.CUSTOM_DOMAIN?.trim() || undefined;
  const siteUrl = (
    env.SITE_URL?.trim() ||
    env.VITE_SITE_URL?.trim() ||
    `https://${customDomain || productionDomain}`
  ).replace(/\/+$/, "");

  if (staging && !customDomain) {
    if (!/^https:\/\/albatross-society-website-staging\.[a-z0-9-]+\.workers\.dev$/.test(siteUrl)) {
      throw new Error("Set SITE_URL to the staging Worker's workers.dev origin.");
    }
  } else if (!dev) {
    const expected = staging ? `staging.${productionDomain}` : productionDomain;
    if (customDomain !== expected || siteUrl !== `https://${expected}`) {
      throw new Error(`Expected CUSTOM_DOMAIN and SITE_URL to use ${expected}.`);
    }
  }

  return {
    stage: dev ? "dev" : stage,
    workerName,
    databaseName: "albatross-society-db" + suffix,
    bucketName: "albatross-society-media" + suffix,
    siteUrl,
    customDomain,
  };
}

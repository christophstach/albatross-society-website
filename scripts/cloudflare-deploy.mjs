import { appendFileSync } from "node:fs";

const stackName = "albatross-society-website";
const stagingWorker = stackName + "-staging";

async function cloudflare(path) {
  const { CLOUDFLARE_API_TOKEN: token, CLOUDFLARE_ACCOUNT_ID: account } = process.env;
  if (!token || !account) throw new Error("Missing Cloudflare credentials");
  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(account)}${path}`,
    { headers: { Authorization: `Bearer ${token}` }, redirect: "error" },
  );
  if (!response.ok) throw new Error("Cloudflare request failed");
  const { result, success } = await response.json();
  if (!success || !result) throw new Error("Unexpected Cloudflare response");
  return result;
}

export async function resolveOrigin(env, request = cloudflare) {
  if (env.ALCHEMY_STAGE === "production") {
    if (
      env.SITE_URL !== "https://albatross-society.com" ||
      env.CUSTOM_DOMAIN !== "albatross-society.com"
    )
      throw new Error("Invalid production domain");
    return { site: env.SITE_URL, domain: env.CUSTOM_DOMAIN };
  }
  if (env.ALCHEMY_STAGE !== "staging") throw new Error("Unknown environment");
  if (env.STAGING_CUSTOM_DOMAIN) {
    if (env.STAGING_CUSTOM_DOMAIN !== "staging.albatross-society.com")
      throw new Error("Invalid staging domain");
    return { site: `https://${env.STAGING_CUSTOM_DOMAIN}`, domain: env.STAGING_CUSTOM_DOMAIN };
  }
  const { subdomain } = await request("/workers/subdomain");
  if (typeof subdomain !== "string" || !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(subdomain))
    throw new Error("No usable workers.dev subdomain");
  return { site: `https://${stagingWorker}.${subdomain}.workers.dev`, domain: "" };
}

const requiredIds = ["Database", "MediaBucket", "Website", "BetterAuthSecret"];
const missingIds = (plan) =>
  requiredIds.filter((id) => !plan.resources.some((row) => row.logicalId === id));

export function summarizePlan(plan) {
  // Only print known names and counts, never provider diagnostics or properties.
  const counts = ["create", "noop", "update", "adopted", "delete", "replace", "orphaned"].map(
    (action) => `${action} ${plan.resources.filter((row) => row.action === action).length}`,
  );
  const unbinds = plan.resources.reduce(
    (count, row) => count + row.bindings.filter((binding) => binding.action === "delete").length,
    0,
  );
  return [
    "Alchemy resources — " + counts.join(", "),
    "Required IDs — " + requiredIds.join(", "),
    "Missing IDs — " + (missingIds(plan).join(", ") || "none"),
    "Binding removals — " + unbinds,
    "Task deletions — " + plan.actions.filter((row) => row.action === "delete").length,
  ].join("\n\n");
}

export function checkPlan(plan, stage) {
  const allowed = ["noop", "update"];
  if (stage === "staging") allowed.push("create");
  else if (stage !== "production") throw new Error("Unknown stage");
  if (
    plan.stack.name !== stackName ||
    plan.stack.stage !== stage ||
    missingIds(plan).length > 0 ||
    plan.resources.some(
      (row) =>
        !allowed.includes(row.action) ||
        row.bindings.some((binding) => binding.action === "delete"),
    ) ||
    plan.actions.some((row) => !["noop", "run"].includes(row.action))
  )
    throw new Error("Unexpected Alchemy plan");
}

const googleKeys = ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"];
const hasGoogleBindings = (bindings) =>
  googleKeys.every((key) => bindings.some((row) => row.name === key && row.type === "secret_text"));

async function productionGoogleConfigured(request) {
  const { bindings } = await request(`/workers/scripts/${stackName}/settings`);
  return hasGoogleBindings(bindings);
}

class GoogleConfigError extends Error {}

export async function checkGoogleDeployment(env, request = cloudflare) {
  if (googleKeys.some((key) => !env[key]?.trim()))
    throw new GoogleConfigError(
      "Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in GitHub Actions secrets.",
    );
  if (
    env.ALCHEMY_STAGE === "production" &&
    env.GOOGLE_CUTOVER_READY !== "true" &&
    !(await productionGoogleConfigured(request).catch(() => false))
  )
    throw new GoogleConfigError(
      "Confirm staging Google sign-in and the production D1 backup before the first production migration.",
    );
}

// Keep the backup inside D1. Only timestamps go into the public Actions summary.
export async function productionRecoveryPoint(request = cloudflare) {
  const script = "/workers/scripts/" + stackName;
  const { bindings } = await request(script + "/settings");
  const db = bindings.find((row) => row.type === "d1" && row.name === "DB");
  const id = db?.id ?? db?.database_id;
  const databases = await request("/d1/database?name=albatross-society-db");
  if (!id || !databases.some((row) => row.name === "albatross-society-db" && row.uuid === id))
    throw new Error("Production database mismatch");
  const result = await request(script + "/deployments");
  const latest = (result.deployments ?? result).toSorted(
    (a, b) => Date.parse(b.created_on) - Date.parse(a.created_on),
  )[0];
  const version = latest?.versions?.[0];
  if (!version?.version_id || version.percentage !== 100 || latest.versions.length !== 1)
    throw new Error("Cannot identify active production version");
  const deployed = new Date(latest.created_on).toISOString();
  const timestamp = new Date().toISOString();
  const { bookmark } = await request(
    "/d1/database/" +
      encodeURIComponent(id) +
      "/time_travel/bookmark?timestamp=" +
      encodeURIComponent(timestamp),
  );
  if (typeof bookmark !== "string" || !bookmark.trim())
    throw new Error("Missing D1 recovery point");
  return (
    "Verified D1 Time Travel at " + timestamp + ". Previous Worker deployment at " + deployed + "."
  );
}

async function deploy(stage) {
  const Alchemist = await import("alchemy/Alchemist");
  const Effect = await import("effect/Effect");
  const { default: stack } = await import("../infra/alchemy.run.ts");
  // Retain the state lease and apply the exact snapshot inspected here.
  const program = Effect.gen(function* () {
    const plan = yield* Alchemist.plan({ stack, stage, operation: "deploy" });
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, summarizePlan(plan) + "\n\n");
    checkPlan(plan, stage);
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, "Plan checks passed. Applying changes.\n\n");
    if (stage === "production" && process.env.GOOGLE_CUTOVER_READY === "true") {
      const recovery = yield* Effect.promise(() => productionRecoveryPoint());
      appendFileSync(process.env.GITHUB_STEP_SUMMARY, recovery + "\n\n");
    }
    yield* Alchemist.apply(plan);
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, "Alchemy deployment complete.\n\n");
  });
  await Effect.runPromise(program.pipe(Effect.provide(Alchemist.layer()), Effect.scoped));
}

export async function verifyStaging(site, request = cloudflare) {
  const database = "albatross-society-db-staging";
  const { bindings } = await request(`/workers/scripts/${stagingWorker}/settings`);
  const databases = await request(`/d1/database?name=${database}`);
  const matches = databases.filter((db) => db.name === database);
  const binding = (name, type) => bindings.find((row) => row.name === name && row.type === type);
  const db = binding("DB", "d1");
  if (
    !site ||
    matches.length !== 1 ||
    !matches[0].uuid ||
    (db?.id ?? db?.database_id) !== matches[0].uuid ||
    binding("MEDIA", "r2_bucket")?.bucket_name !== "albatross-society-media-staging" ||
    !binding("BETTER_AUTH_SECRET", "secret_text") ||
    !hasGoogleBindings(bindings) ||
    binding("ALCHEMY_STAGE", "plain_text")?.text !== "staging" ||
    ["SITE_URL", "VITE_SITE_URL", "BETTER_AUTH_URL"].some(
      (key) => binding(key, "plain_text")?.text !== site,
    )
  )
    throw new Error("Unexpected staging resources");
}

if (import.meta.main) {
  try {
    const env = process.env;
    const stage = env.ALCHEMY_STAGE;
    if (env.ALCHEMY_STATE !== "cloudflare" || !["production", "staging"].includes(stage))
      throw new Error("Invalid configuration");
    switch (process.argv[2]) {
      case "configure": {
        const { site, domain } = await resolveOrigin(env);
        appendFileSync(
          env.GITHUB_ENV,
          `SITE_URL=${site}\nVITE_SITE_URL=${site}\nCUSTOM_DOMAIN=${domain}\nVITE_DEPLOY_STAGE=${stage}\n`,
        );
        break;
      }
      case "deploy":
        await checkGoogleDeployment(env).catch((error) => {
          if (error instanceof GoogleConfigError)
            appendFileSync(env.GITHUB_STEP_SUMMARY, error.message + "\n");
          throw error;
        });
        await deploy(stage);
        break;
      case "verify":
        if (stage === "production") {
          if (!(await productionGoogleConfigured(cloudflare)))
            throw new Error("Missing Google bindings");
          break;
        }
        await verifyStaging(env.SITE_URL);
        appendFileSync(
          env.GITHUB_STEP_SUMMARY,
          `Staging bindings verified. [Open staging](${env.SITE_URL})\n`,
        );
        console.log("Verified staging bindings for", env.SITE_URL);
        break;
      default:
        throw new Error("Unknown operation");
    }
  } catch {
    // Provider errors can contain private resource properties.
    console.error(
      "Cloudflare deployment step failed. Check stage configuration, permissions and state.",
    );
    process.exitCode = 1;
  }
}

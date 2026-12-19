// One-time, serialized main-branch operation. Read the old stage as a frozen
// snapshot. Never destroy it or sync whole stores (other stacks share this store).
import { fileURLToPath } from "node:url";
import type { PersistedState, StateService } from "alchemy/State";
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import * as Redacted from "effect/Redacted";

const stack = "albatross-society-website";
const oldName = "albatross-society";
const domain = "albatross-society.com";
const bucket = "albatross-society-media";
const source = { stack, stage: "prod" };
const target = { stack, stage: "production" };
const oldTag = "alchemy:stage:prod";
const newTag = "alchemy:stage:production";
type Mode = "inspect" | "migrate" | "verify";
type Output = { url: string; databaseId: string; mediaBucketName: string };
type Snapshot = { rows: Map<string, PersistedState>; output?: Output | undefined };

function check(condition: unknown, message: string): asserts condition {
  if (!condition) {
    // Only checks written here may log a diagnostic. Never print an upstream exception.
    if (import.meta.main) console.error("Preflight check failed. " + message);
    throw new Error(message);
  }
}

const snapshot = Effect.fn(function* (store: StateService, scope: typeof source) {
  const rows = new Map<string, PersistedState>();
  for (const fqn of yield* store.list(scope)) {
    const row = yield* store.get({ ...scope, fqn });
    check(row?.fqn === fqn && ["created", "updated", "ran"].includes(row.status), "Unstable state");
    rows.set(fqn, row);
  }
  return { rows, output: (yield* store.getOutput(scope)) as Output | undefined };
});

function resource(state: Snapshot, fqn: string, type: string) {
  const row = state.rows.get(fqn);
  check(
    row &&
      (row.status === "created" || row.status === "updated") &&
      row.resourceType === type &&
      row.instanceId,
    "Missing or unexpected state resource " + fqn,
  );
  return row;
}

function ownership(tags: string[], stageTag: string) {
  check(
    Array.isArray(tags) &&
      tags.includes("alchemy:stack:" + stack) &&
      tags.includes("alchemy:id:Website") &&
      tags.includes(stageTag) &&
      tags.filter((tag) => tag.startsWith("alchemy:stage:")).length === 1,
    "Unexpected Worker ownership",
  );
}

function identities(state: Snapshot, account: string, name: string) {
  const site = resource(state, "Website", "Cloudflare.Worker");
  const database = resource(state, "Database", "Cloudflare.D1Database");
  const media = resource(state, "MediaBucket", "Cloudflare.R2.Bucket");
  const auth = resource(state, "BetterAuthSecret", "Alchemy.Random");
  const siteAttr = site.attr as {
    workerId?: unknown;
    workerName?: unknown;
    tags?: unknown;
    domain?: { name?: unknown };
    url?: unknown;
  };
  const { workerId, workerName, tags } = siteAttr;
  const { databaseId } = database.attr as { databaseId?: unknown };
  check(
    [site, database, media].every((row) => row.attr.accountId === account),
    "Wrong account",
  );
  check(
    site.props.name === name &&
      workerName === name &&
      typeof workerId === "string" &&
      /^[a-f0-9]{32}$/i.test(workerId) &&
      siteAttr.domain?.name === domain &&
      siteAttr.url === "https://" + domain &&
      state.output &&
      state.output.url === siteAttr.url,
    "Unexpected Worker identity or domain",
  );
  check(Array.isArray(tags), "Unexpected Worker ownership");
  ownership(tags as string[], name === oldName ? oldTag : newTag);
  check(
    databaseId &&
      database.attr.databaseName === "albatross-society-db" &&
      databaseId === state.output.databaseId &&
      media.attr.bucketName === bucket &&
      state.output.mediaBucketName === bucket,
    "Unexpected D1 or R2 identity",
  );
  check(
    Redacted.isRedacted(auth.attr.text) && !!Redacted.value(auth.attr.text),
    "Missing auth secret",
  );
  return {
    site,
    auth,
    database,
    media,
    workerId,
    databaseId,
  };
}

function renamedUrl(url: string) {
  const parsed = new URL(url);
  if (!parsed.hostname.endsWith(".workers.dev")) return url;
  const [label, ...rest] = parsed.hostname.split(".");
  check(
    label && (label === oldName || label.endsWith("-" + oldName)),
    "Unexpected workers.dev URL",
  );
  parsed.hostname = [label.slice(0, -oldName.length) + stack, ...rest].join(".");
  return parsed.origin;
}

function renamed(tags: string[]) {
  return tags.map((tag) => (tag === oldTag ? newTag : tag));
}

function expectedState(original: Snapshot, site: ReturnType<typeof resource>) {
  const siteAttr = site.attr as { tags: string[]; urls: string[]; [key: string]: unknown };
  const rows = new Map<string, PersistedState>([
    ...original.rows,
    [
      "Website",
      {
        ...site,
        props: { ...site.props, name: stack },
        attr: {
          ...siteAttr,
          workerName: stack,
          tags: renamed(siteAttr.tags),
          urls: siteAttr.urls.map(renamedUrl),
        },
      },
    ],
  ]);
  // The canonical custom domain and stack output do not change.
  return { rows, output: original.output };
}

function checkCopy(expected: Snapshot, actual: Snapshot, complete: boolean) {
  // Effect equality compares nested Redacted values without printing them.
  for (const [fqn, value] of actual.rows) {
    check(Equal.equals(value, expected.rows.get(fqn)), "Conflicting production row");
  }
  if (complete) check(actual.rows.size === expected.rows.size, "Incomplete production state");
  if (complete || actual.output !== undefined) {
    check(Equal.equals(actual.output, expected.output), "Conflicting production output");
  }
}

type Worker = {
  name: string;
  id: string;
  tags: string[];
  subdomain: { enabled: boolean; previews_enabled: boolean };
};
type Binding = {
  type: string;
  name: string;
  database_id?: string;
  id?: string;
  bucket_name?: string;
};
type Api = <T>(path: string, patch?: { name: string; tags: string[] }) => Promise<T>;

async function live(api: Api, id: string, databaseId: string) {
  const worker = await api<Worker>("/workers/workers/" + id);
  check(worker.id === id && (worker.name === oldName || worker.name === stack), "Wrong Worker");
  ownership(worker.tags, worker.name === oldName ? oldTag : newTag);
  check(
    worker.subdomain.enabled && worker.subdomain.previews_enabled,
    "workers.dev settings changed",
  );
  const domains = await api<{ hostname: string; service: string }[]>(
    "/workers/domains?hostname=" + domain,
  );
  check(
    domains.length === 1 && domains[0]?.hostname === domain && domains[0].service === worker.name,
    "Domain assignment changed",
  );
  const { bindings } = await api<{ bindings: Binding[] }>(
    "/workers/scripts/" + worker.name + "/settings",
  );
  const db = bindings.find((b) => b.type === "d1" && b.name === "DB");
  check(
    (db?.database_id ?? db?.id) === databaseId &&
      bindings.some(
        (b) => b.type === "r2_bucket" && b.name === "MEDIA" && b.bucket_name === bucket,
      ) &&
      bindings.some((b) => b.type === "secret_text" && b.name === "BETTER_AUTH_SECRET"),
    "Worker binding mismatch",
  );
  const database = await api<{ uuid: string; name: string }>(
    "/d1/database/" + encodeURIComponent(databaseId),
  );
  const media = await api<{ name: string }>("/r2/buckets/" + bucket);
  check(
    database.uuid === databaseId &&
      database.name === "albatross-society-db" &&
      media.name === bucket,
    "Live data resource mismatch",
  );
  return worker;
}

export const runMigration = Effect.fn(function* (
  mode: Mode,
  store: StateService,
  account: string,
  api: Api,
  report: (message: string) => void,
) {
  report("Checking the frozen prod state and production destination.");
  const original = yield* snapshot(store, source);
  const old = identities(original, account, oldName);
  const current = yield* snapshot(store, target);
  report("Checking Worker ownership, domain, workers.dev settings, D1, R2 and auth binding.");
  const worker = yield* Effect.promise(() => live(api, old.workerId, old.databaseId));
  if (worker.name === stack) {
    const next = identities(current, account, stack);
    for (const key of ["site", "auth", "database", "media"] as const) {
      check(old[key].instanceId === next[key].instanceId, "Replacement detected");
    }
    check(
      next.workerId === old.workerId &&
        next.databaseId === old.databaseId &&
        Equal.equals(old.auth.attr.text, next.auth.attr.text),
      "Production identity changed",
    );
    report("Verified production with original Worker, database, media and auth identities.");
    return;
  }
  check(mode !== "verify", "Worker not yet migrated");
  const scripts = yield* Effect.promise(() => api<{ id: string }[]>("/workers/scripts"));
  check(!scripts.some((script) => script.id === stack), "Target name occupied");
  const expected = expectedState(original, old.site);
  checkCopy(expected, current, false);
  report("Original Worker verified. Production destination is available or resumable.");
  if (mode === "inspect") return;

  // Persist and verify the full destination before renaming. A retry can fill
  // missing entries but must never overwrite a conflicting destination.
  report("Copying and verifying production state.");
  for (const [fqn, value] of expected.rows) {
    if (!current.rows.has(fqn)) yield* store.set({ ...target, fqn, value });
  }
  if (current.output === undefined) yield* store.setOutput({ ...target, value: expected.output });
  checkCopy(expected, yield* snapshot(store, target), true);
  checkCopy(original, yield* snapshot(store, source), true);

  report("Renaming the existing Worker by ID and updating the Alchemy stage tag.");
  const tags = renamed(worker.tags);
  yield* Effect.promise(() => api("/workers/workers/" + old.workerId, { name: stack, tags }));
  report("Checking the renamed Worker and its bindings.");
  const updated = yield* Effect.promise(() => live(api, old.workerId, old.databaseId));
  check(
    updated.name === stack && Equal.equals(updated.tags.toSorted(), tags.toSorted()),
    "Worker update incomplete",
  );
  report("Production migration verified. The prod snapshot is unchanged.");
});

async function main(mode: string | undefined) {
  const { CLOUDFLARE_ACCOUNT_ID: account, CLOUDFLARE_API_TOKEN: token } = process.env;
  check(
    account &&
      token &&
      process.env.CI === "true" &&
      process.env.CUSTOM_DOMAIN === domain &&
      (mode === "inspect" || mode === "migrate" || mode === "verify"),
    "Invalid inputs",
  );
  const api: Api = async <T>(
    path: string,
    patch?: { name: string; tags: string[] },
  ): Promise<T> => {
    const response = await fetch(
      "https://api.cloudflare.com/client/v4/accounts/" + encodeURIComponent(account) + path,
      {
        method: patch ? "PATCH" : "GET",
        redirect: "error",
        signal: AbortSignal.timeout(30000),
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        ...(patch ? { body: JSON.stringify(patch) } : {}),
      },
    );
    const operation = path.startsWith("/d1/")
      ? "D1"
      : path.startsWith("/r2/")
        ? "R2"
        : path.startsWith("/workers/domains")
          ? "Worker hostname"
          : path.endsWith("/settings")
            ? "Worker bindings"
            : patch
              ? "Worker rename"
              : "Worker identity";
    check(response.ok, operation + " request returned HTTP " + response.status);
    const result = (await response.json()) as { success?: unknown; result?: T };
    check(result.success && result.result !== undefined, "Invalid response");
    return result.result;
  };
  console.log("Opening the configured Cloudflare state store for production.");
  const Alchemist = await import("alchemy/Alchemist");
  const entrypoint = fileURLToPath(new URL("../infra/alchemy.run.ts", import.meta.url));
  const program = Effect.gen(function* () {
    const configured = yield* Alchemist.importStack(entrypoint);
    check(configured.stackName === stack, "Unexpected Alchemy stack");
    const store = yield* Alchemist.State.store({
      type: "configured",
      stage: "production",
      entrypoint,
    });
    check(store.id === "cloudflare-http", "Expected Cloudflare state");
    yield* runMigration(mode, store, account, api, console.log);
  });
  await Effect.runPromise(program.pipe(Effect.provide(Alchemist.layer()), Effect.scoped));
}

if (import.meta.main) {
  try {
    await main(process.argv[2]);
  } catch {
    // Upstream errors can include the response or serialized state.
    console.error("Production migration stopped. Check the last reported step before retrying.");
    process.exitCode = 1;
  }
}

// @vitest-environment node
import { InMemoryService, type ResourceState } from "alchemy/State";
import * as Effect from "effect/Effect";
import * as Redacted from "effect/Redacted";
import { expect, it, vi } from "vitest";
import { runMigration } from "./migrate-production.ts";

const stack = "albatross-society-website";
const oldName = "albatross-society";
const domain = "albatross-society.com";
const database = "albatross-society-db";
const bucket = "albatross-society-media";

const state = (fqn: string, resourceType: string, attr: Record<string, unknown>, props = {}) => ({
  fqn,
  logicalId: fqn,
  resourceType,
  instanceId: fqn,
  status: "created" as const,
  namespace: undefined,
  downstream: [],
  bindings: [],
  providerVersion: 1,
  attr,
  props,
});

function fixture() {
  const accountId = "test";
  const worker = {
    id: "a".repeat(32),
    name: oldName,
    tags: ["alchemy:stack:" + stack, "alchemy:stage:prod", "alchemy:id:Website", "custom"],
    subdomain: { enabled: true, previews_enabled: true },
  };
  const output = { url: "https://" + domain, databaseId: "db", mediaBucketName: bucket };
  const prod = {
    Website: state(
      "Website",
      "Cloudflare.Worker",
      {
        accountId,
        workerId: worker.id,
        workerName: oldName,
        tags: worker.tags,
        domain: { name: domain },
        url: output.url,
        urls: [output.url, "https://albatross-society.example.workers.dev"],
      },
      { name: oldName },
    ),
    Database: state("Database", "Cloudflare.D1Database", {
      accountId,
      databaseId: "db",
      databaseName: database,
    }),
    MediaBucket: state("MediaBucket", "Cloudflare.R2.Bucket", { accountId, bucketName: bucket }),
    BetterAuthSecret: state("BetterAuthSecret", "Alchemy.Random", {
      text: Redacted.make(crypto.randomUUID()),
    }),
    "Website/Build": state("Website/Build", "Command.Build", {}),
  };
  const production: Record<string, ResourceState> = {};
  const store = Effect.runSync(
    InMemoryService({ [stack]: { prod, production } }, { [stack]: { prod: output } }),
  );
  const patch = vi.fn((changes: Partial<typeof worker>) => Object.assign(worker, changes));
  const report = vi.fn();
  const scripts: { id: string }[] = [];
  const assignment = { hostname: domain, service: "" };
  const bindings = [
    { type: "d1", name: "DB", database_id: "db" },
    { type: "r2_bucket", name: "MEDIA", bucket_name: bucket },
    { type: "secret_text", name: "BETTER_AUTH_SECRET" },
  ];
  const api: Parameters<typeof runMigration>[3] = async <T>(
    path: string,
    changes?: { name: string; tags: string[] },
  ) => {
    if (changes) {
      expect(path).toBe("/workers/workers/" + worker.id);
      patch(changes);
    }
    const responses: Record<string, unknown> = {
      ["/workers/workers/" + worker.id]: worker,
      ["/workers/domains?hostname=" + domain]: [
        { ...assignment, service: assignment.service || worker.name },
      ],
      ["/workers/scripts/" + worker.name + "/settings"]: { bindings },
      "/workers/scripts": scripts,
      "/d1/database/db": { name: database, uuid: "db" },
      ["/r2/buckets/" + bucket]: { name: bucket },
    };
    return responses[path] as T;
  };
  const run = (mode: "inspect" | "migrate" | "verify") =>
    Effect.runPromise(runMigration(mode, store, accountId, api, report));
  return { prod, production, worker, run, patch, assignment, bindings, scripts, report };
}

it("inspects read-only, resumes a partial copy and preserves identities through retries", async () => {
  const { prod, production, worker, run, patch, report } = fixture();
  await run("inspect");
  expect(production).toEqual({});
  expect(patch).not.toHaveBeenCalled();
  production.Database = prod.Database;
  await run("migrate");
  expect(prod.Website.attr.workerName).toBe(oldName);
  expect(production.Website?.attr?.urls).toContain(
    "https://albatross-society-website.example.workers.dev",
  );
  expect(Object.keys(production).toSorted()).toEqual(Object.keys(prod).toSorted());
  expect(worker.name).toBe(stack);
  expect(worker.tags).toContain("custom");
  expect(worker.tags).toContain("alchemy:stage:production");
  await run("verify");
  await run("inspect");
  await run("migrate");
  expect(patch).toHaveBeenCalledOnce();
  expect(report.mock.calls.every((args) => args.length === 1 && typeof args[0] === "string")).toBe(
    true,
  );
});

it.each([
  "domain",
  "workers.dev",
  "name",
  "binding",
  "ownership",
  "identity",
  "secret",
  "state",
] as const)("halts before writing if %s conflicts", async (conflict) => {
  const f = fixture();
  switch (conflict) {
    case "domain":
      f.assignment.service = "other";
      break;
    case "workers.dev":
      f.worker.subdomain.enabled = false;
      break;
    case "name":
      f.scripts.push({ id: stack });
      break;
    case "binding":
      f.bindings.pop();
      break;
    case "ownership":
      f.worker.tags = [];
      break;
    case "identity":
      f.prod.Database.attr.databaseId = "other";
      break;
    case "secret":
      f.production.BetterAuthSecret = {
        ...f.prod.BetterAuthSecret,
        attr: { text: Redacted.make(crypto.randomUUID()) },
      };
      break;
    case "state":
      f.production.Unrelated = f.prod.MediaBucket;
      break;
  }
  const before = { ...f.production };
  await expect(f.run("migrate")).rejects.toThrow();
  expect(f.production).toEqual(before);
  expect(f.patch).not.toHaveBeenCalled();
});

it("detects post-deployment auth rotation even with an unchanged resource ID", async () => {
  const f = fixture();
  await f.run("migrate");
  f.production.BetterAuthSecret = {
    ...f.prod.BetterAuthSecret,
    attr: { text: Redacted.make(crypto.randomUUID()) },
  };
  await expect(f.run("verify")).rejects.toThrow("Production identity changed");
});

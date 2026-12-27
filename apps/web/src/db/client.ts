import type { D1Database } from "@cloudflare/workers-types";
import { drizzle, type DrizzleD1Database } from "drizzle-orm/d1";

export function createDb(d1: D1Database): DrizzleD1Database {
  return drizzle(d1);
}

export type AppDb = ReturnType<typeof createDb>;

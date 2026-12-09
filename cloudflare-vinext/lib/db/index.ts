/**
 * Drizzle client bound to the Worker D1 binding (harness-style lazy access).
 * Prefer `cloudflare:workers` over getPlatformProxy — vinext runs RSC in workerd.
 */
import { drizzle } from "drizzle-orm/d1";
import { env } from "cloudflare:workers";
import * as schema from "./schema";

export type Db = ReturnType<typeof getDb>;

export function getDb() {
  const db = (env as { DB: D1Database }).DB;
  if (!db) {
    throw new Error("D1 binding DB is missing. Check cloudflare.config.ts / wrangler.jsonc.");
  }
  return drizzle(db, { schema });
}

export { schema };

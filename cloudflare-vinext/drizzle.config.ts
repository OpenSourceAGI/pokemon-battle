import { defineConfig } from "drizzle-kit";

/**
 * Drizzle Kit config for schema generation.
 * Local/remote apply uses Wrangler D1 migrations (`migrations/`), matching
 * the harness + Cloudflare Workers workflow — not drizzle-kit push to a file DB.
 */
export default defineConfig({
  dialect: "sqlite",
  schema: "./lib/db/schema.ts",
  out: "./migrations",
});

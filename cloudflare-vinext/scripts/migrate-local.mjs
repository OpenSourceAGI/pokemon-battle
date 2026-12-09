/**
 * Apply D1 migrations to the Miniflare DB used by vinext (`vite dev`).
 * Wrangler alone may write `.wrangler/state` or a different D1 object id than
 * the Cloudflare Vite plugin under `.cloudflare/state`.
 */
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const persist = join(root, ".cloudflare", "state");
const migration = join(root, "migrations", "0001_initial.sql");

const wrangler = spawnSync(
  "npx",
  [
    "wrangler",
    "d1",
    "migrations",
    "apply",
    "pokemon-showdown-vinext",
    "--local",
    "--config",
    "wrangler.jsonc",
    "--persist-to",
    persist,
  ],
  { stdio: "inherit", shell: true },
);

if (!existsSync(persist)) {
  console.log("No .cloudflare/state yet — start `npm run dev` once, then re-run migrate:local.");
  process.exit(wrangler.status ?? 0);
}

const d1Dir = join(persist, "v3", "d1", "miniflare-D1DatabaseObject");
if (!existsSync(d1Dir) || !existsSync(migration)) process.exit(wrangler.status ?? 0);

const sql = readFileSync(migration, "utf8");
for (const name of readdirSync(d1Dir)) {
  if (!name.endsWith(".sqlite") || name === "metadata.sqlite") continue;
  const dbPath = join(d1Dir, name);
  const check = spawnSync("sqlite3", [dbPath, "SELECT name FROM sqlite_master WHERE type='table' AND name='user';"], {
    encoding: "utf8",
  });
  if ((check.stdout || "").includes("user")) continue;
  console.log(`Seeding schema into ${name} (vinext local D1)`);
  const apply = spawnSync("sqlite3", [dbPath], { input: sql, encoding: "utf8" });
  if (apply.status !== 0) {
    console.error(apply.stderr || apply.stdout);
    process.exit(apply.status ?? 1);
  }
}

process.exit(wrangler.status ?? 0);

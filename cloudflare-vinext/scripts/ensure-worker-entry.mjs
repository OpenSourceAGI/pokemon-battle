/**
 * The harness generates worker/index.ts via `vinext deploy --dry-run` when
 * wrangler.jsonc points at it. Modern vinext uses cloudflare.config.ts with
 * entrypoint `vinext/server/fetch-handler`, so this file is optional.
 * Kept for harness compatibility if someone points wrangler main at worker/.
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";

const target = "worker/index.ts";
if (!existsSync(target)) {
  mkdirSync("worker", { recursive: true });
  writeFileSync(
    target,
    `/** Re-export vinext's fetch handler (harness-compatible worker entry). */\nexport { default } from "vinext/server/fetch-handler";\n`,
  );
  console.log(`created ${target}`);
}

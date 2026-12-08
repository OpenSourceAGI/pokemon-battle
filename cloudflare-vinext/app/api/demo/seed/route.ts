import { adminSecretAuthorized, isAdminViewer } from "@/lib/auth/admin";
import { getViewer } from "@/lib/auth/session";
import { error, json, readJson } from "@/lib/api";
import { demoModeEnabled } from "@/lib/env";
import { seedDemoData } from "@/lib/demo/seed";

/**
 * Seed or re-seed demo personas / ladder / battles.
 *
 * Auth:
 * - Admin session → seed or reset
 * - `x-admin-secret` matching ADMIN_SECRET → seed or reset
 * - DEMO_MODE + non-reset → allow first-run seed from /demo without admin
 */
export async function POST(request: Request) {
  let body: Record<string, unknown> = {};
  try {
    if (request.headers.get("content-type")?.includes("application/json")) {
      body = await readJson(request);
    }
  } catch (err) {
    if (err instanceof Response) return err;
  }

  const reset = body.reset === true;
  const secretOk = adminSecretAuthorized(request);
  const viewer = await getViewer();
  const adminOk = isAdminViewer(viewer);

  if (secretOk || adminOk) {
    // full access
  } else if (demoModeEnabled() && !reset) {
    // public first-run seed for /demo
  } else {
    return error("Admin session or x-admin-secret required.", 403);
  }

  try {
    const result = await seedDemoData({ reset });
    return json({ ok: true, ...result });
  } catch (err) {
    return error(err instanceof Error ? err.message : String(err), 500);
  }
}

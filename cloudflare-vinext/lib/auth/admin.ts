import { getViewer, type Viewer } from "@/lib/auth/session";
import { DEMO_ADMIN_EMAIL } from "@/lib/demo/accounts";
import { workerEnv } from "@/lib/env";

export function adminEmailAllowlist(): string[] {
  const raw = workerEnv().ADMIN_EMAILS || "";
  return raw
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const normalized = email.toLowerCase();
  const allow = adminEmailAllowlist();
  if (allow.includes(normalized)) return true;

  // Demo bootstrap: when DEMO_MODE is on, the seeded admin persona is allowed
  // even if ADMIN_EMAILS was left empty (local / preview convenience).
  const demoMode = workerEnv().DEMO_MODE === "true";
  if (demoMode && normalized === DEMO_ADMIN_EMAIL) return true;
  return false;
}

export function isAdminViewer(viewer: Viewer | null): boolean {
  if (!viewer || viewer.isGuest) return false;
  return isAdminEmail(viewer.email);
}

export async function requireAdmin(): Promise<Viewer | Response> {
  const viewer = await getViewer();
  if (!viewer) {
    return Response.json({ error: "Sign in required." }, { status: 401 });
  }
  if (!isAdminViewer(viewer)) {
    return Response.json({ error: "Admin access required." }, { status: 403 });
  }
  return viewer;
}

/**
 * Optional bootstrap for seed/reset before any admin session exists.
 * Header: `x-admin-secret: <ADMIN_SECRET>`
 */
export function adminSecretAuthorized(request: Request): boolean {
  const expected = workerEnv().ADMIN_SECRET;
  if (!expected) return false;
  const got = request.headers.get("x-admin-secret");
  return !!got && got === expected;
}

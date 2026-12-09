/**
 * Runtime env helpers. Secrets come from Worker bindings / .dev.vars;
 * NEXT_PUBLIC_* are available in the client bundle when set at build/dev time.
 */
import { env as cfEnv } from "cloudflare:workers";

type WorkerEnv = {
  DB: D1Database;
  BETTER_AUTH_SECRET?: string;
  BETTER_AUTH_URL?: string;
  TRUSTED_ORIGINS?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  EMAIL_PASSWORD_LOGIN?: string;
  /** When "true", enable /demo UX + seeded admin bootstrap */
  DEMO_MODE?: string;
  /** Comma-separated emails allowed into /admin */
  ADMIN_EMAILS?: string;
  /** Optional bootstrap secret for admin seed API (header x-admin-secret) */
  ADMIN_SECRET?: string;
  /** Optional service binding to ../cloudflare battle Worker */
  BATTLE_WORKER?: Fetcher;
};

export function workerEnv(): WorkerEnv {
  return cfEnv as unknown as WorkerEnv;
}

export function appBaseUrl(request?: Request): string {
  const fromEnv = workerEnv().BETTER_AUTH_URL || process.env.BETTER_AUTH_URL || process.env.NEXT_PUBLIC_APP_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, "");
  if (request) {
    const url = new URL(request.url);
    return `${url.protocol}//${url.host}`;
  }
  return "http://localhost:3000";
}

export function enabledProviders() {
  const e = workerEnv();
  return {
    google: !!(e.GOOGLE_CLIENT_ID && e.GOOGLE_CLIENT_SECRET),
    guest: true,
    // Demo personas use email/password; treat DEMO_MODE as enabling it for UX.
    emailPassword: e.EMAIL_PASSWORD_LOGIN === "true" || e.DEMO_MODE === "true",
  };
}

export function demoModeEnabled() {
  return workerEnv().DEMO_MODE === "true";
}

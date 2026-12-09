/**
 * Better Auth — harness-style drizzle adapter on D1, lazy init for Workers.
 */
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { anonymous, bearer } from "better-auth/plugins";
import { getDb, schema } from "@/lib/db";
import { appBaseUrl, workerEnv } from "@/lib/env";

async function authBuilder(baseURL?: string) {
  const e = workerEnv();
  const secret = e.BETTER_AUTH_SECRET || process.env.BETTER_AUTH_SECRET;
  if (!secret) {
    throw new Error("BETTER_AUTH_SECRET is required (set in .dev.vars or via wrangler secret put).");
  }

  const google =
    e.GOOGLE_CLIENT_ID && e.GOOGLE_CLIENT_SECRET
      ? {
          google: {
            clientId: e.GOOGLE_CLIENT_ID,
            clientSecret: e.GOOGLE_CLIENT_SECRET,
            prompt: "select_account" as const,
          },
        }
      : undefined;

  return betterAuth({
    appName: "Pokémon Showdown",
    baseURL: baseURL || appBaseUrl(),
    basePath: "/api/auth",
    secret,
    database: drizzleAdapter(getDb(), {
      provider: "sqlite",
      schema: {
        user: schema.user,
        session: schema.session,
        account: schema.account,
        verification: schema.verification,
      },
    }),
    socialProviders: google,
    emailAndPassword: {
      enabled: e.EMAIL_PASSWORD_LOGIN === "true" || e.DEMO_MODE === "true",
    },
    trustedOrigins: e.TRUSTED_ORIGINS?.split(",").map((o) => o.trim()).filter(Boolean),
    plugins: [anonymous(), bearer()],
    telemetry: { enabled: false },
  });
}

type AuthInstance = Awaited<ReturnType<typeof authBuilder>>;

let authInstance: AuthInstance | null = null;
let authBase: string | null = null;

export async function initAuth(request?: Request): Promise<AuthInstance> {
  const base = appBaseUrl(request);
  if (!authInstance || authBase !== base) {
    authInstance = await authBuilder(base);
    authBase = base;
  }
  return authInstance;
}

/** Lazy proxy — safe under Cloudflare Workers module init (harness pattern). */
export const auth: AuthInstance = new Proxy({} as AuthInstance, {
  has() {
    return true;
  },
  get(_, prop) {
    const key = prop as string;
    return new Proxy(
      async (...args: unknown[]) => {
        const instance = await initAuth();
        return (instance as any)[key](...args);
      },
      {
        has() {
          return true;
        },
        get(_, subProp) {
          const sub = subProp as string;
          if (sub === "then" || sub === "catch" || sub === "finally") return undefined;
          return async (...args: unknown[]) => {
            const instance = await initAuth();
            return (instance as any)[key][sub](...args);
          };
        },
      },
    );
  },
});

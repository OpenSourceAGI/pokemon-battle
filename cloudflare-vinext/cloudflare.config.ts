import { bindings, defineConfig, defineWorker } from "cf/config";

/**
 * Vinext / Cloudflare Workers config (deployment source of truth).
 * Secrets must be declared with bindings.secret() so .dev.vars populates them
 * in local vinext/workerd (see vinext Cloudflare env docs).
 */
export default defineConfig({
  worker: defineWorker({
    name: "pokemon-showdown-vinext",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-07",
    compatibilityFlags: ["nodejs_compat"],
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      DB: bindings.d1({ name: "pokemon-showdown-vinext" }),

      // Secrets / vars — values from .dev.vars locally; wrangler/cf secrets in prod
      BETTER_AUTH_SECRET: bindings.secret(),
      BETTER_AUTH_URL: bindings.secret(),
      GOOGLE_CLIENT_ID: bindings.secret(),
      GOOGLE_CLIENT_SECRET: bindings.secret(),
      EMAIL_PASSWORD_LOGIN: bindings.secret(),
      TRUSTED_ORIGINS: bindings.secret(),
      DEMO_MODE: bindings.secret(),
      ADMIN_EMAILS: bindings.secret(),
      ADMIN_SECRET: bindings.secret(),

      // Optional: service-bind the battle simulator Worker from ../cloudflare
      // BATTLE_WORKER: bindings.service({ service: "pokemon-showdown" }),
    },
  }),
});

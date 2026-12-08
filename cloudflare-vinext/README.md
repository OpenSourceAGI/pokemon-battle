# Pokémon Showdown — vinext on Cloudflare Workers

Next.js (App Router) UI for the Cloudflare Pokémon Showdown port, running on
**vinext** with **Better Auth** + **Drizzle** on **D1** — structured like the
[harness template](https://github.com/OpenSourceAGI/dev-tools-starter-agent/tree/master/starter-templates/template-nextjs-harness-cloudflare).

The battle simulator and Durable Object rooms still live in [`../cloudflare`](../cloudflare).
Bind that Worker as `BATTLE_WORKER` to proxy formats/teams/live battles.

## Stack

| Piece | Role |
| --- | --- |
| vinext + `@cloudflare/vite-plugin` | Next.js on Workers (dev in workerd) |
| `cloudflare.config.ts` | Deploy config + D1 binding |
| `wrangler.jsonc` | Harness-style D1 migrations |
| Better Auth | Google / guest / optional email-password |
| Drizzle ORM | Typed D1 schema (`lib/db/schema.ts`) |

## Quick start

```sh
cd cloudflare-vinext
npm install
cp .dev.vars.example .dev.vars   # fill every key (see cloudflare.config.ts secrets)
# Generate a secret: openssl rand -base64 32
npm run dev                      # http://localhost:3000  (creates .cloudflare/state)
# In another terminal after first successful boot:
npm run db:migrate:local         # applies SQL to vinext's local D1 (needs sqlite3)
```

If guest sign-in returns 500 with `no such table: user`, re-run `npm run db:migrate:local`.

Without Google credentials, use **Play as guest**. Set `EMAIL_PASSWORD_LOGIN=true`
in `.dev.vars` for email/password (local/tests only).

### Demo + admin

With `DEMO_MODE=true` (default in `.dev.vars.example`):

1. Open http://localhost:3000/demo — seed D1, then click a persona (Zarel, Chili, …).
2. Open http://localhost:3000/admin as `admin@demo.showdown` / `DemoAdmin123!` to inspect users, sessions, battles, and ladder.

See project docs `docs/vinext-cf-setup.md` (Context store) for demo passwords and admin APIs.

## Deploy

```sh
npx cf auth login   # or CLOUDFLARE_API_TOKEN + CLOUDFLARE_ACCOUNT_ID
npx wrangler secret put BETTER_AUTH_SECRET --config wrangler.jsonc
npx wrangler secret put BETTER_AUTH_URL --config wrangler.jsonc
npx wrangler secret put DEMO_MODE --config wrangler.jsonc
npx wrangler secret put ADMIN_EMAILS --config wrangler.jsonc
npx wrangler secret put EMAIL_PASSWORD_LOGIN --config wrangler.jsonc
npx wrangler secret put TRUSTED_ORIGINS --config wrangler.jsonc
# optional:
npx wrangler secret put ADMIN_SECRET --config wrangler.jsonc
npx wrangler secret put GOOGLE_CLIENT_ID --config wrangler.jsonc
npx wrangler secret put GOOGLE_CLIENT_SECRET --config wrangler.jsonc

npm run db:migrate:remote
npm run deploy
```

After the first deploy, set `BETTER_AUTH_URL` to the Worker URL and add the
Google redirect URI `https://<worker>/api/auth/callback/google`. Seed remote D1 via `/demo` or `POST /api/demo/seed`.

## Battle Worker binding

1. Deploy [`../cloudflare`](../cloudflare) (Worker name `pokemon-showdown`).
2. In `cloudflare.config.ts`, uncomment:

```ts
BATTLE_WORKER: bindings.service({ service: "pokemon-showdown" }),
```

3. Redeploy this app. `/api/formats`, `/api/teams/*`, and `/api/battles/*`
   will proxy to the simulator Worker when bound.

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | vinext + workerd local server |
| `npm run build` | Production Worker build |
| `npm run deploy` | `vinext-cloudflare deploy` |
| `npm run db:generate` | Drizzle Kit → SQL under `migrations/` |
| `npm run db:migrate:local` / `:remote` | Apply D1 migrations via Wrangler |

Full setup notes: project docs `docs/vinext-cf-setup.md` (Context store).

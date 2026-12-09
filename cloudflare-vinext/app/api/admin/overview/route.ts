import { count, desc, like, sql } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth/admin";
import { error, json } from "@/lib/api";
import { getDb, schema } from "@/lib/db";
import { demoDataStats } from "@/lib/demo/seed";
import { demoModeEnabled, enabledProviders } from "@/lib/env";
import { battleWorker } from "@/lib/pokemon/battle-proxy";

export async function GET() {
  const gate = await requireAdmin();
  if (gate instanceof Response) return gate;

  try {
    const db = getDb();
    const [users] = await db.select({ n: count() }).from(schema.user);
    const [sessions] = await db.select({ n: count() }).from(schema.session);
    const [showdown] = await db.select({ n: count() }).from(schema.showdownUsers);
    const [battles] = await db.select({ n: count() }).from(schema.battles);
    const [ladder] = await db.select({ n: count() }).from(schema.ladder);
    const waiting = await db
      .select({ n: count() })
      .from(schema.battles)
      .where(sql`${schema.battles.status} = 'waiting'`);
    const demoBattles = await db
      .select({ n: count() })
      .from(schema.battles)
      .where(like(schema.battles.id, "demo-%"));

    const recentBattles = await db
      .select({
        id: schema.battles.id,
        format: schema.battles.format,
        status: schema.battles.status,
        p1: schema.battles.p1,
        p2: schema.battles.p2,
        createdAt: schema.battles.createdAt,
      })
      .from(schema.battles)
      .orderBy(desc(schema.battles.createdAt))
      .limit(8);

    return json({
      viewer: {
        email: gate.email,
        name: gate.profile?.name ?? null,
      },
      counts: {
        authUsers: users?.n ?? 0,
        sessions: sessions?.n ?? 0,
        showdownUsers: showdown?.n ?? 0,
        battles: battles?.n ?? 0,
        waitingChallenges: waiting[0]?.n ?? 0,
        ladderRows: ladder?.n ?? 0,
        demoBattles: demoBattles[0]?.n ?? 0,
      },
      demo: {
        enabled: demoModeEnabled(),
        ...(await demoDataStats()),
      },
      providers: enabledProviders(),
      battleWorkerBound: !!battleWorker(),
      recentBattles,
    });
  } catch (err) {
    return error(err instanceof Error ? err.message : String(err), 500);
  }
}

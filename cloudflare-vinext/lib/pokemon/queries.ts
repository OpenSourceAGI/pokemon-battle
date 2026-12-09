import { and, desc, eq, or, sql } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { calculateElo } from "./elo";

export async function createShowdownUser(userid: string, name: string, authUserId: string) {
  const db = getDb();
  try {
    await db.insert(schema.showdownUsers).values({
      userid,
      name,
      authUserId,
      createdAt: Date.now(),
    });
    return true;
  } catch {
    return false;
  }
}

export async function listBattles(filter: {
  status?: string;
  format?: string;
  userid?: string;
  limit: number;
}) {
  const db = getDb();
  const conditions = [];
  if (filter.status) conditions.push(eq(schema.battles.status, filter.status));
  if (filter.format) conditions.push(eq(schema.battles.format, filter.format));
  if (filter.userid) {
    conditions.push(
      or(eq(schema.battles.p1, filter.userid), eq(schema.battles.p2, filter.userid)),
    );
  }

  const rows = await db
    .select({
      id: schema.battles.id,
      format: schema.battles.format,
      rated: schema.battles.rated,
      status: schema.battles.status,
      p1: schema.battles.p1,
      p2: schema.battles.p2,
      winner: schema.battles.winner,
      turns: schema.battles.turns,
      created_at: schema.battles.createdAt,
      ended_at: schema.battles.endedAt,
    })
    .from(schema.battles)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(schema.battles.createdAt))
    .limit(filter.limit);

  return rows;
}

export async function insertWaitingBattle(battle: {
  id: string;
  format: string;
  rated: boolean;
  p1: string;
}) {
  const db = getDb();
  await db.insert(schema.battles).values({
    id: battle.id,
    format: battle.format,
    rated: battle.rated ? 1 : 0,
    status: "waiting",
    p1: battle.p1,
    createdAt: Date.now(),
  });
}

export async function getBattle(id: string) {
  const db = getDb();
  const rows = await db.select().from(schema.battles).where(eq(schema.battles.id, id)).limit(1);
  return rows[0] ?? null;
}

export async function getLadder(format: string, limit: number) {
  const db = getDb();
  const rows = await db
    .select({
      userid: schema.ladder.userid,
      name: schema.showdownUsers.name,
      elo: schema.ladder.elo,
      w: schema.ladder.w,
      l: schema.ladder.l,
      t: schema.ladder.t,
      updated_at: schema.ladder.updatedAt,
    })
    .from(schema.ladder)
    .leftJoin(schema.showdownUsers, eq(schema.showdownUsers.userid, schema.ladder.userid))
    .where(eq(schema.ladder.format, format))
    .orderBy(desc(schema.ladder.elo))
    .limit(limit);
  return rows;
}

export async function updateLadder(
  format: string,
  p1: string,
  p2: string,
  p1score: number,
) {
  const db = getDb();
  const existing = await db
    .select({ userid: schema.ladder.userid, elo: schema.ladder.elo })
    .from(schema.ladder)
    .where(and(eq(schema.ladder.format, format), or(eq(schema.ladder.userid, p1), eq(schema.ladder.userid, p2))));

  const oldElo = (userid: string) => existing.find((r) => r.userid === userid)?.elo ?? 1000;
  const p1old = oldElo(p1);
  const p2old = oldElo(p2);
  const changes = [
    { userid: p1, oldElo: p1old, newElo: calculateElo(p1old, p1score, p2old), score: p1score },
    { userid: p2, oldElo: p2old, newElo: calculateElo(p2old, 1 - p1score, p1old), score: 1 - p1score },
  ];

  const now = Date.now();
  for (const { userid, newElo, score } of changes) {
    const w = score > 0.6 ? 1 : 0;
    const l = score < 0.4 ? 1 : 0;
    const t = w || l ? 0 : 1;
    await db
      .insert(schema.ladder)
      .values({ userid, format, elo: newElo, w, l, t, updatedAt: now })
      .onConflictDoUpdate({
        target: [schema.ladder.userid, schema.ladder.format],
        set: {
          elo: newElo,
          w: sql`${schema.ladder.w} + ${w}`,
          l: sql`${schema.ladder.l} + ${l}`,
          t: sql`${schema.ladder.t} + ${t}`,
          updatedAt: now,
        },
      });
  }
  return changes;
}

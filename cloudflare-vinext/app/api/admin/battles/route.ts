import { desc, eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth/admin";
import { clampLimit, error, json, readJson } from "@/lib/api";
import { getDb, schema } from "@/lib/db";

export async function GET(request: Request) {
  const gate = await requireAdmin();
  if (gate instanceof Response) return gate;

  const url = new URL(request.url);
  const status = url.searchParams.get("status") || undefined;
  const limit = clampLimit(url.searchParams.get("limit"), 50, 200);

  try {
    const db = getDb();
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
        createdAt: schema.battles.createdAt,
        endedAt: schema.battles.endedAt,
      })
      .from(schema.battles)
      .where(status ? eq(schema.battles.status, status) : undefined)
      .orderBy(desc(schema.battles.createdAt))
      .limit(limit);

    return json({ battles: rows });
  } catch (err) {
    return error(err instanceof Error ? err.message : String(err), 500);
  }
}

export async function DELETE(request: Request) {
  const gate = await requireAdmin();
  if (gate instanceof Response) return gate;

  let body: Record<string, unknown>;
  try {
    body = await readJson(request);
  } catch (err) {
    if (err instanceof Response) return err;
    throw err;
  }

  const battleId = typeof body.battleId === "string" ? body.battleId : "";
  if (!battleId) return error("battleId required");

  const db = getDb();
  await db.delete(schema.battles).where(eq(schema.battles.id, battleId));
  return json({ ok: true, deleted: battleId });
}

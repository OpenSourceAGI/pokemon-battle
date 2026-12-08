import { and, desc, eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth/admin";
import { error, json, readJson } from "@/lib/api";
import { getDb, schema } from "@/lib/db";

export async function GET(request: Request) {
  const gate = await requireAdmin();
  if (gate instanceof Response) return gate;

  const format = new URL(request.url).searchParams.get("format") || undefined;

  try {
    const db = getDb();
    const rows = await db
      .select({
        userid: schema.ladder.userid,
        format: schema.ladder.format,
        elo: schema.ladder.elo,
        w: schema.ladder.w,
        l: schema.ladder.l,
        t: schema.ladder.t,
        name: schema.showdownUsers.name,
        updatedAt: schema.ladder.updatedAt,
      })
      .from(schema.ladder)
      .leftJoin(schema.showdownUsers, eq(schema.showdownUsers.userid, schema.ladder.userid))
      .where(format ? eq(schema.ladder.format, format) : undefined)
      .orderBy(desc(schema.ladder.elo))
      .limit(200);

    return json({ ladder: rows });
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

  const userid = typeof body.userid === "string" ? body.userid : "";
  const format = typeof body.format === "string" ? body.format : "";
  if (!userid || !format) return error("userid and format required");

  const db = getDb();
  await db
    .delete(schema.ladder)
    .where(and(eq(schema.ladder.userid, userid), eq(schema.ladder.format, format)));
  return json({ ok: true, deleted: { userid, format } });
}

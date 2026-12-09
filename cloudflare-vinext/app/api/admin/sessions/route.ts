import { desc, eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth/admin";
import { error, json, readJson } from "@/lib/api";
import { getDb, schema } from "@/lib/db";

function stamp(value: unknown) {
  if (value instanceof Date) return value.getTime();
  return Number(value) || null;
}

export async function GET() {
  const gate = await requireAdmin();
  if (gate instanceof Response) return gate;

  try {
    const db = getDb();
    const rows = await db
      .select({
        id: schema.session.id,
        userId: schema.session.userId,
        email: schema.user.email,
        name: schema.user.name,
        expiresAt: schema.session.expiresAt,
        createdAt: schema.session.createdAt,
        ipAddress: schema.session.ipAddress,
        userAgent: schema.session.userAgent,
        token: schema.session.token,
      })
      .from(schema.session)
      .leftJoin(schema.user, eq(schema.user.id, schema.session.userId))
      .orderBy(desc(schema.session.createdAt))
      .limit(100);

    return json({
      sessions: rows.map((r) => ({
        id: r.id,
        userId: r.userId,
        email: r.email,
        name: r.name,
        expiresAt: stamp(r.expiresAt),
        createdAt: stamp(r.createdAt),
        ipAddress: r.ipAddress,
        userAgent: r.userAgent,
        // Never expose full session tokens in the admin UI
        tokenPreview: r.token ? `${r.token.slice(0, 8)}…` : null,
      })),
    });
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

  const sessionId = typeof body.sessionId === "string" ? body.sessionId : "";
  if (!sessionId) return error("sessionId required");

  const db = getDb();
  await db.delete(schema.session).where(eq(schema.session.id, sessionId));
  return json({ ok: true, deleted: sessionId });
}

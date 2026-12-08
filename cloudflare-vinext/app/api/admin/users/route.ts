import { desc, eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth/admin";
import { error, json, readJson } from "@/lib/api";
import { getDb, schema } from "@/lib/db";
import { isDemoEmail } from "@/lib/demo/seed";

export async function GET() {
  const gate = await requireAdmin();
  if (gate instanceof Response) return gate;

  try {
    const db = getDb();
    const rows = await db
      .select({
        id: schema.user.id,
        name: schema.user.name,
        email: schema.user.email,
        isAnonymous: schema.user.isAnonymous,
        createdAt: schema.user.createdAt,
        showdownUserid: schema.showdownUsers.userid,
        showdownName: schema.showdownUsers.name,
      })
      .from(schema.user)
      .leftJoin(schema.showdownUsers, eq(schema.showdownUsers.authUserId, schema.user.id))
      .orderBy(desc(schema.user.createdAt))
      .limit(200);

    return json({
      users: rows.map((r) => ({
        ...r,
        demo: isDemoEmail(r.email),
        createdAt:
          r.createdAt instanceof Date ? r.createdAt.getTime() : Number(r.createdAt) || null,
      })),
    });
  } catch (err) {
    return error(err instanceof Error ? err.message : String(err), 500);
  }
}

/** Delete a non-self auth user (cascades sessions/accounts/showdown name). */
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

  const userId = typeof body.userId === "string" ? body.userId : "";
  if (!userId) return error("userId required");
  if (userId === gate.authUserId) return error("Cannot delete your own admin account.", 400);

  const db = getDb();
  await db.delete(schema.session).where(eq(schema.session.userId, userId));
  await db.delete(schema.account).where(eq(schema.account.userId, userId));
  await db.delete(schema.showdownUsers).where(eq(schema.showdownUsers.authUserId, userId));
  await db.delete(schema.user).where(eq(schema.user.id, userId));
  return json({ ok: true, deleted: userId });
}

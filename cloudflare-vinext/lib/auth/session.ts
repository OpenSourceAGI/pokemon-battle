import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import { initAuth } from "@/lib/auth";
import { getDb, schema } from "@/lib/db";

export type Viewer = {
  authUserId: string;
  email: string | null;
  isGuest: boolean;
  profile: { userid: string; name: string; createdAt: number } | null;
};

export async function getViewer(): Promise<Viewer | null> {
  const auth = await initAuth();
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;

  const isGuest = !!(session.user as { isAnonymous?: boolean | null }).isAnonymous;
  const db = getDb();
  const rows = await db
    .select()
    .from(schema.showdownUsers)
    .where(eq(schema.showdownUsers.authUserId, session.user.id))
    .limit(1);
  const row = rows[0];

  return {
    authUserId: session.user.id,
    email: isGuest ? null : session.user.email,
    isGuest,
    profile: row
      ? { userid: row.userid, name: row.name, createdAt: row.createdAt }
      : null,
  };
}

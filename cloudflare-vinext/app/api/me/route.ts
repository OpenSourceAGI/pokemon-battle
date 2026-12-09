import { isAdminViewer } from "@/lib/auth/admin";
import { getViewer } from "@/lib/auth/session";
import { error, json } from "@/lib/api";

export async function GET() {
  const viewer = await getViewer();
  if (!viewer) return error("You must be signed in.", 401);
  return json({
    ...viewer.profile,
    email: viewer.email,
    guest: viewer.isGuest,
    hasName: !!viewer.profile,
    admin: isAdminViewer(viewer),
  });
}

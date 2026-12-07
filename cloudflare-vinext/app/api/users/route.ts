import { getViewer } from "@/lib/auth/session";
import { error, json, readJson } from "@/lib/api";
import { toID, validateName } from "@/lib/pokemon/names";
import { createShowdownUser } from "@/lib/pokemon/queries";

export async function POST(request: Request) {
  const viewer = await getViewer();
  if (!viewer) return error("You must be signed in.", 401);
  if (viewer.profile) {
    return error(`You already have the name "${viewer.profile.name}".`, 409);
  }

  let body: Record<string, unknown>;
  try {
    body = await readJson(request);
  } catch (err) {
    if (err instanceof Response) return err;
    throw err;
  }

  const name = validateName(body.name);
  if (!name) {
    return error("Names must be 1-18 characters and contain a letter or number.");
  }
  const userid = toID(name);
  if (!(await createShowdownUser(userid, name, viewer.authUserId))) {
    return error(`The name "${name}" is already taken.`, 409);
  }
  return json({ userid, name }, 201);
}

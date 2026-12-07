import { getViewer } from "@/lib/auth/session";
import { clampLimit, error, json, randomId, readJson } from "@/lib/api";
import { toID } from "@/lib/pokemon/names";
import { BUILTIN_FORMATS } from "@/lib/pokemon/formats";
import { getBattle, insertWaitingBattle, listBattles } from "@/lib/pokemon/queries";
import { proxyToBattleWorker } from "@/lib/pokemon/battle-proxy";

async function requirePlayer() {
  const viewer = await getViewer();
  if (!viewer) throw error("You must be signed in.", 401);
  if (!viewer.profile) throw error("Choose a name first (POST /api/users).", 403);
  return { ...viewer.profile, guest: viewer.isGuest };
}

export async function GET(
  request: Request,
  context: { params: Promise<{ path?: string[] }> },
) {
  const proxied = await proxyToBattleWorker(request);
  if (proxied) return proxied;

  const { path = [] } = await context.params;
  const url = new URL(request.url);

  if (path.length === 0) {
    const rows = await listBattles({
      status: url.searchParams.get("status") || undefined,
      format: toID(url.searchParams.get("format") || "") || undefined,
      userid: toID(url.searchParams.get("user") || "") || undefined,
      limit: clampLimit(url.searchParams.get("limit")),
    });
    return json(rows);
  }

  if (path.length === 1) {
    const row = await getBattle(path[0]);
    if (!row) return error("Battle not found.", 404);
    return json({
      id: row.id,
      format: row.format,
      rated: row.rated,
      status: row.status,
      p1: row.p1,
      p2: row.p2,
      winner: row.winner,
      turns: row.turns,
      log: row.log,
      input_log: row.inputLog,
      created_at: row.createdAt,
      ended_at: row.endedAt,
    });
  }

  if (path[1] === "ws") {
    return error(
      "Live WebSocket battles require the battle Worker service binding (BATTLE_WORKER → pokemon-showdown). See README.",
      503,
    );
  }

  return error("Not found.", 404);
}

export async function POST(
  request: Request,
  context: { params: Promise<{ path?: string[] }> },
) {
  const proxied = await proxyToBattleWorker(request);
  if (proxied) return proxied;

  const { path = [] } = await context.params;

  try {
    if (path.length === 0) {
      const user = await requirePlayer();
      const body = await readJson(request);
      const formatid = typeof body.format === "string" ? toID(body.format) : "";
      const format = BUILTIN_FORMATS.find((f) => f.id === formatid);
      if (!format) return error(`Unknown format "${body.format}".`);

      const rated = body.rated !== false && !user.guest;
      if (!format.team && !(typeof body.team === "string" && body.team.trim())) {
        return error(
          `${format.name} requires a team. Bind BATTLE_WORKER for full team validation, or use a Random Battle format.`,
        );
      }

      const battleId = `${formatid.slice(0, 48)}${randomId(12)}`;
      await insertWaitingBattle({
        id: battleId,
        format: formatid,
        rated,
        p1: user.userid,
      });

      return json(
        {
          id: battleId,
          players: { p1: { userid: user.userid, name: user.name } },
          note: "Challenge created in D1. Bind BATTLE_WORKER (../cloudflare) for live simulator battles.",
        },
        201,
      );
    }

    if (path.length === 2 && path[1] === "join") {
      const user = await requirePlayer();
      const battle = await getBattle(path[0]);
      if (!battle) return error("Battle not found.", 404);
      if (battle.status !== "waiting") return error("This battle is not open to join.");
      if (battle.p1 === user.userid) return error("You cannot join your own challenge.");
      if (battle.rated && user.guest) return error("Guests cannot join rated battles.");

      return error(
        "Joining a live battle requires the battle Worker (BATTLE_WORKER). The challenge exists in D1; deploy ../cloudflare and bind it.",
        503,
      );
    }

    return error("Not found.", 404);
  } catch (err) {
    if (err instanceof Response) return err;
    throw err;
  }
}

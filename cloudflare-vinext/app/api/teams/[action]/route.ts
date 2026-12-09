import { error, json } from "@/lib/api";
import { proxyToBattleWorker } from "@/lib/pokemon/battle-proxy";

export async function POST(
  request: Request,
  context: { params: Promise<{ action: string }> },
) {
  const proxied = await proxyToBattleWorker(request);
  if (proxied) return proxied;

  const { action } = await context.params;
  if (action === "validate" || action === "generate") {
    return error(
      "Team validate/generate requires the battle Worker service binding (BATTLE_WORKER). See README.",
      503,
    );
  }
  return json({ error: "Not found." }, 404);
}

import { clampLimit, json } from "@/lib/api";
import { toID } from "@/lib/pokemon/names";
import { getLadder } from "@/lib/pokemon/queries";
import { proxyToBattleWorker } from "@/lib/pokemon/battle-proxy";

export async function GET(
  request: Request,
  context: { params: Promise<{ format: string }> },
) {
  const proxied = await proxyToBattleWorker(request);
  if (proxied) return proxied;

  const { format } = await context.params;
  const url = new URL(request.url);
  const rows = await getLadder(toID(format), clampLimit(url.searchParams.get("limit"), 100));
  return json(rows);
}

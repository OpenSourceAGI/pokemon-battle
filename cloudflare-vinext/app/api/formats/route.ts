import { json } from "@/lib/api";
import { BUILTIN_FORMATS } from "@/lib/pokemon/formats";
import { proxyToBattleWorker } from "@/lib/pokemon/battle-proxy";

export async function GET(request: Request) {
  const proxied = await proxyToBattleWorker(request);
  if (proxied) return proxied;
  return json(BUILTIN_FORMATS);
}

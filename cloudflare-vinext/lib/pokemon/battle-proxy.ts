/**
 * When BATTLE_WORKER is bound (service binding to ../cloudflare Worker),
 * forward simulator-backed requests there. Otherwise callers use local D1 /
 * builtin formats.
 */
import { workerEnv } from "@/lib/env";

export function battleWorker(): Fetcher | null {
  return workerEnv().BATTLE_WORKER ?? null;
}

export async function proxyToBattleWorker(request: Request): Promise<Response | null> {
  const worker = battleWorker();
  if (!worker) return null;
  return worker.fetch(request);
}

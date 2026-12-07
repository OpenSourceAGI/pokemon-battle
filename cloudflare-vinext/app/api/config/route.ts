import { enabledProviders } from "@/lib/env";
import { json } from "@/lib/api";
import { battleWorker } from "@/lib/pokemon/battle-proxy";

export async function GET() {
  return json({
    providers: enabledProviders(),
    battleWorkerBound: !!battleWorker(),
  });
}

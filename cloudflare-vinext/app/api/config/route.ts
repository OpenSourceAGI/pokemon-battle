import { enabledProviders, demoModeEnabled } from "@/lib/env";
import { json } from "@/lib/api";
import { battleWorker } from "@/lib/pokemon/battle-proxy";
import { demoDataStats } from "@/lib/demo/seed";
import { DEMO_PERSONAS } from "@/lib/demo/accounts";

export async function GET() {
  let demo: { enabled: boolean; seeded?: boolean; personas?: number } = {
    enabled: demoModeEnabled(),
  };
  if (demo.enabled) {
    try {
      const stats = await demoDataStats();
      demo = {
        enabled: true,
        seeded: stats.seeded,
        personas: DEMO_PERSONAS.length,
      };
    } catch {
      demo = { enabled: true, seeded: false, personas: DEMO_PERSONAS.length };
    }
  }
  return json({
    providers: enabledProviders(),
    battleWorkerBound: !!battleWorker(),
    demo,
  });
}

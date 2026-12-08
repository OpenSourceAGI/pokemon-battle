import { json } from "@/lib/api";
import { DEMO_PERSONAS, DEMO_PASSWORD_HINT } from "@/lib/demo/accounts";
import { demoModeEnabled } from "@/lib/env";
import { demoDataStats } from "@/lib/demo/seed";

/** Public list of demo personas (no secrets beyond documented demo passwords). */
export async function GET() {
  if (!demoModeEnabled()) {
    return json({ enabled: false, personas: [], seeded: false });
  }
  let seeded = false;
  try {
    seeded = (await demoDataStats()).seeded;
  } catch {
    seeded = false;
  }
  return json({
    enabled: true,
    seeded,
    passwordHint: DEMO_PASSWORD_HINT,
    personas: DEMO_PERSONAS.map((p) => ({
      email: p.email,
      password: p.password,
      name: p.name,
      showdownName: p.showdownName,
      blurb: p.blurb,
      admin: !!p.admin,
    })),
  });
}

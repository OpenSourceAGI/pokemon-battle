/**
 * Seed rich demo users / ladder / battles into D1 so the app feels populated
 * without live Pokémon Showdown traffic.
 */
import { eq, like } from "drizzle-orm";
import { hashPassword } from "better-auth/crypto";
import { getDb, schema } from "@/lib/db";
import { toID } from "@/lib/pokemon/names";
import { DEMO_PERSONAS } from "./accounts";

const DEMO_MARKER = "@demo.showdown";

function hoursAgo(h: number) {
  return Date.now() - h * 60 * 60 * 1000;
}

function daysAgo(d: number) {
  return Date.now() - d * 24 * 60 * 60 * 1000;
}

export type SeedResult = {
  users: number;
  showdownUsers: number;
  ladder: number;
  battles: number;
  reset: boolean;
};

async function ensureAuthUser(persona: (typeof DEMO_PERSONAS)[number]) {
  const db = getDb();
  const existing = await db
    .select()
    .from(schema.user)
    .where(eq(schema.user.email, persona.email))
    .limit(1);

  const now = new Date();
  let userId = existing[0]?.id;

  if (!userId) {
    userId = crypto.randomUUID();
    await db.insert(schema.user).values({
      id: userId,
      name: persona.name,
      email: persona.email,
      emailVerified: true,
      createdAt: now,
      updatedAt: now,
      isAnonymous: false,
    });
  } else {
    await db
      .update(schema.user)
      .set({ name: persona.name, emailVerified: true, updatedAt: now, isAnonymous: false })
      .where(eq(schema.user.id, userId));
  }

  const accounts = await db
    .select()
    .from(schema.account)
    .where(eq(schema.account.userId, userId));

  const credential = accounts.find((a) => a.providerId === "credential");
  const passwordHash = await hashPassword(persona.password);

  if (credential) {
    await db
      .update(schema.account)
      .set({ password: passwordHash, updatedAt: now })
      .where(eq(schema.account.id, credential.id));
  } else {
    await db.insert(schema.account).values({
      id: crypto.randomUUID(),
      accountId: userId,
      providerId: "credential",
      userId,
      password: passwordHash,
      createdAt: now,
      updatedAt: now,
    });
  }

  const userid = toID(persona.showdownName);
  const showdown = await db
    .select()
    .from(schema.showdownUsers)
    .where(eq(schema.showdownUsers.authUserId, userId))
    .limit(1);

  if (!showdown[0]) {
    // Clear any leftover row that owns this userid from a prior seed
    await db.delete(schema.showdownUsers).where(eq(schema.showdownUsers.userid, userid));
    await db.insert(schema.showdownUsers).values({
      userid,
      name: persona.showdownName,
      authUserId: userId,
      createdAt: Date.now(),
    });
  } else if (showdown[0].userid !== userid) {
    await db
      .update(schema.showdownUsers)
      .set({ userid, name: persona.showdownName })
      .where(eq(schema.showdownUsers.authUserId, userId));
  }

  return { userId, userid };
}

async function clearDemoDomain() {
  const db = getDb();
  // Remove battles tagged as demo (id prefix) and ladder rows for demo userids
  const demoUserids = DEMO_PERSONAS.map((p) => toID(p.showdownName));
  for (const userid of demoUserids) {
    await db.delete(schema.ladder).where(eq(schema.ladder.userid, userid));
  }
  await db.delete(schema.battles).where(like(schema.battles.id, "demo-%"));

  // Demo auth users (cascade clears sessions/accounts/showdown users)
  const demoUsers = await db
    .select({ id: schema.user.id })
    .from(schema.user)
    .where(like(schema.user.email, `%${DEMO_MARKER}`));
  for (const u of demoUsers) {
    await db.delete(schema.session).where(eq(schema.session.userId, u.id));
    await db.delete(schema.account).where(eq(schema.account.userId, u.id));
    await db.delete(schema.showdownUsers).where(eq(schema.showdownUsers.authUserId, u.id));
    await db.delete(schema.user).where(eq(schema.user.id, u.id));
  }
}

type LadderSeed = { userid: string; format: string; elo: number; w: number; l: number; t: number };

function ladderRows(): LadderSeed[] {
  const rows: LadderSeed[] = [
    { userid: "zarel", format: "gen9randombattle", elo: 1820, w: 64, l: 18, t: 2 },
    { userid: "cynthia", format: "gen9randombattle", elo: 1745, w: 51, l: 22, t: 1 },
    { userid: "chili", format: "gen9randombattle", elo: 1610, w: 38, l: 29, t: 0 },
    { userid: "blue", format: "gen9randombattle", elo: 1488, w: 27, l: 24, t: 3 },
    { userid: "red", format: "gen9randombattle", elo: 1395, w: 19, l: 21, t: 1 },
    { userid: "leaf", format: "gen9randombattle", elo: 1280, w: 14, l: 16, t: 0 },
    { userid: "demoguest", format: "gen9randombattle", elo: 1055, w: 3, l: 4, t: 0 },
    { userid: "demoadmin", format: "gen9randombattle", elo: 1120, w: 5, l: 5, t: 1 },

    { userid: "chili", format: "gen9ou", elo: 1688, w: 42, l: 20, t: 2 },
    { userid: "cynthia", format: "gen9ou", elo: 1650, w: 36, l: 18, t: 0 },
    { userid: "zarel", format: "gen9ou", elo: 1520, w: 22, l: 15, t: 1 },
    { userid: "blue", format: "gen9ou", elo: 1410, w: 18, l: 17, t: 0 },
    { userid: "red", format: "gen9ou", elo: 1335, w: 12, l: 14, t: 1 },

    { userid: "leaf", format: "gen9randomdoublesbattle", elo: 1590, w: 33, l: 19, t: 2 },
    { userid: "cynthia", format: "gen9randomdoublesbattle", elo: 1505, w: 28, l: 21, t: 0 },
    { userid: "chili", format: "gen9randomdoublesbattle", elo: 1422, w: 20, l: 18, t: 1 },
    { userid: "zarel", format: "gen9doublesou", elo: 1475, w: 16, l: 12, t: 0 },
    { userid: "leaf", format: "gen9doublesou", elo: 1540, w: 24, l: 14, t: 1 },
  ];
  return rows;
}

type BattleSeed = {
  id: string;
  format: string;
  rated: number;
  status: string;
  p1: string;
  p2?: string | null;
  winner?: string | null;
  turns?: number | null;
  createdAt: number;
  endedAt?: number | null;
  log?: string | null;
};

function battleRows(): BattleSeed[] {
  return [
    {
      id: "demo-wait-rand-zarel",
      format: "gen9randombattle",
      rated: 1,
      status: "waiting",
      p1: "zarel",
      createdAt: hoursAgo(0.5),
    },
    {
      id: "demo-wait-ou-chili",
      format: "gen9ou",
      rated: 1,
      status: "waiting",
      p1: "chili",
      createdAt: hoursAgo(1.2),
    },
    {
      id: "demo-wait-rand-red",
      format: "gen9randombattle",
      rated: 0,
      status: "waiting",
      p1: "red",
      createdAt: hoursAgo(2),
    },
    {
      id: "demo-wait-doubles-leaf",
      format: "gen9randomdoublesbattle",
      rated: 1,
      status: "waiting",
      p1: "leaf",
      createdAt: hoursAgo(3),
    },
    {
      id: "demo-active-blue-cynthia",
      format: "gen9randombattle",
      rated: 1,
      status: "active",
      p1: "blue",
      p2: "cynthia",
      turns: 8,
      createdAt: hoursAgo(0.25),
      log: "|j|p1|Blue\n|j|p2|Cynthia\n|turn|8",
    },
    {
      id: "demo-ended-zarel-chili",
      format: "gen9randombattle",
      rated: 1,
      status: "ended",
      p1: "zarel",
      p2: "chili",
      winner: "zarel",
      turns: 17,
      createdAt: daysAgo(1),
      endedAt: daysAgo(1) + 12 * 60 * 1000,
      log: "|win|Zarel",
    },
    {
      id: "demo-ended-cynthia-red",
      format: "gen9ou",
      rated: 1,
      status: "ended",
      p1: "cynthia",
      p2: "red",
      winner: "cynthia",
      turns: 24,
      createdAt: daysAgo(2),
      endedAt: daysAgo(2) + 18 * 60 * 1000,
      log: "|win|Cynthia",
    },
    {
      id: "demo-ended-leaf-blue",
      format: "gen9randomdoublesbattle",
      rated: 1,
      status: "ended",
      p1: "leaf",
      p2: "blue",
      winner: "leaf",
      turns: 11,
      createdAt: daysAgo(3),
      endedAt: daysAgo(3) + 9 * 60 * 1000,
      log: "|win|Leaf",
    },
    {
      id: "demo-ended-chili-zarel",
      format: "gen9ou",
      rated: 1,
      status: "ended",
      p1: "chili",
      p2: "zarel",
      winner: "chili",
      turns: 31,
      createdAt: daysAgo(4),
      endedAt: daysAgo(4) + 22 * 60 * 1000,
      log: "|win|Chili",
    },
    {
      id: "demo-ended-tie-red-blue",
      format: "gen9randombattle",
      rated: 0,
      status: "ended",
      p1: "red",
      p2: "blue",
      winner: null,
      turns: 6,
      createdAt: hoursAgo(8),
      endedAt: hoursAgo(7.8),
      log: "|tie",
    },
    {
      id: "demo-ended-guest-leaf",
      format: "gen9randombattle",
      rated: 0,
      status: "ended",
      p1: "demoguest",
      p2: "leaf",
      winner: "leaf",
      turns: 9,
      createdAt: hoursAgo(12),
      endedAt: hoursAgo(11.7),
      log: "|win|Leaf",
    },
    {
      id: "demo-active-admin-guest",
      format: "gen9uu",
      rated: 0,
      status: "active",
      p1: "demoadmin",
      p2: "demoguest",
      turns: 3,
      createdAt: hoursAgo(0.1),
      log: "|turn|3",
    },
  ];
}

/**
 * Idempotent-ish seed: optionally wipe prior demo rows, then upsert personas,
 * ladder, and battles.
 */
export async function seedDemoData(opts: { reset?: boolean } = {}): Promise<SeedResult> {
  const reset = !!opts.reset;
  if (reset) await clearDemoDomain();

  let users = 0;
  let showdownUsers = 0;
  for (const persona of DEMO_PERSONAS) {
    await ensureAuthUser(persona);
    users += 1;
    showdownUsers += 1;
  }

  const db = getDb();
  const now = Date.now();
  const ladder = ladderRows();
  for (const row of ladder) {
    await db
      .insert(schema.ladder)
      .values({ ...row, updatedAt: now })
      .onConflictDoUpdate({
        target: [schema.ladder.userid, schema.ladder.format],
        set: {
          elo: row.elo,
          w: row.w,
          l: row.l,
          t: row.t,
          updatedAt: now,
        },
      });
  }

  const battles = battleRows();
  for (const b of battles) {
    await db
      .insert(schema.battles)
      .values({
        id: b.id,
        format: b.format,
        rated: b.rated,
        status: b.status,
        p1: b.p1,
        p2: b.p2 ?? null,
        winner: b.winner ?? null,
        turns: b.turns ?? null,
        log: b.log ?? null,
        inputLog: null,
        createdAt: b.createdAt,
        endedAt: b.endedAt ?? null,
      })
      .onConflictDoUpdate({
        target: schema.battles.id,
        set: {
          format: b.format,
          rated: b.rated,
          status: b.status,
          p1: b.p1,
          p2: b.p2 ?? null,
          winner: b.winner ?? null,
          turns: b.turns ?? null,
          log: b.log ?? null,
          createdAt: b.createdAt,
          endedAt: b.endedAt ?? null,
        },
      });
  }

  return {
    users,
    showdownUsers,
    ladder: ladder.length,
    battles: battles.length,
    reset,
  };
}

export async function demoDataStats() {
  const db = getDb();
  const demoUsers = await db
    .select({ id: schema.user.id })
    .from(schema.user)
    .where(like(schema.user.email, `%${DEMO_MARKER}`));
  const demoBattles = await db
    .select({ id: schema.battles.id })
    .from(schema.battles)
    .where(like(schema.battles.id, "demo-%"));
  const demoUserids = DEMO_PERSONAS.map((p) => toID(p.showdownName));
  const ladder = await db.select().from(schema.ladder);
  const ladderCount = ladder.filter((r) => demoUserids.includes(r.userid)).length;

  return {
    demoUsers: demoUsers.length,
    demoBattles: demoBattles.length,
    demoLadderRows: ladderCount,
    seeded: demoUsers.length >= DEMO_PERSONAS.length,
  };
}

/** Used by admin listing filters. */
export function isDemoEmail(email: string | null | undefined) {
  return !!email && email.toLowerCase().endsWith(DEMO_MARKER);
}

export { DEMO_MARKER };

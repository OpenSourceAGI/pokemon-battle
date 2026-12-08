/**
 * Public demo personas — passwords are intentional placeholders for local /
 * demo environments only. Never use these values as real secrets.
 */

export type DemoPersona = {
  /** Better Auth email */
  email: string;
  /** Plaintext password for demo sign-in (documented placeholder) */
  password: string;
  /** Display name in Better Auth */
  name: string;
  /** Claimed Showdown trainer name */
  showdownName: string;
  /** Short blurb shown on /demo */
  blurb: string;
  /** Admin panel access when DEMO_MODE or listed in ADMIN_EMAILS */
  admin?: boolean;
};

export const DEMO_PASSWORD_HINT = "DemoPlay123!";

/** Canonical demo accounts seeded into D1. */
export const DEMO_PERSONAS: DemoPersona[] = [
  {
    email: "admin@demo.showdown",
    password: "DemoAdmin123!",
    name: "Demo Admin",
    showdownName: "DemoAdmin",
    blurb: "Admin inspector — manage seeded users, battles, and ladder.",
    admin: true,
  },
  {
    email: "zarel@demo.showdown",
    password: DEMO_PASSWORD_HINT,
    name: "Zarel",
    showdownName: "Zarel",
    blurb: "Top of the Random Battle ladder. Open challenges waiting.",
  },
  {
    email: "chili@demo.showdown",
    password: DEMO_PASSWORD_HINT,
    name: "Chili",
    showdownName: "Chili",
    blurb: "OU specialist with a busy recent battle history.",
  },
  {
    email: "cynthia@demo.showdown",
    password: DEMO_PASSWORD_HINT,
    name: "Cynthia",
    showdownName: "Cynthia",
    blurb: "Champion-tier ladder climber across multiple formats.",
  },
  {
    email: "red@demo.showdown",
    password: DEMO_PASSWORD_HINT,
    name: "Red",
    showdownName: "Red",
    blurb: "Classic rival — waiting for a Random Battle challenger.",
  },
  {
    email: "blue@demo.showdown",
    password: DEMO_PASSWORD_HINT,
    name: "Blue",
    showdownName: "Blue",
    blurb: "Mid-ladder grinder with wins, losses, and open challenges.",
  },
  {
    email: "leaf@demo.showdown",
    password: DEMO_PASSWORD_HINT,
    name: "Leaf",
    showdownName: "Leaf",
    blurb: "Doubles specialist — check Random Doubles ladder.",
  },
  {
    email: "guest@demo.showdown",
    password: DEMO_PASSWORD_HINT,
    name: "Demo Guest",
    showdownName: "DemoGuest",
    blurb: "Quick start trainer — jump straight into the populated lobby.",
  },
];

export const DEMO_ADMIN_EMAIL = "admin@demo.showdown";

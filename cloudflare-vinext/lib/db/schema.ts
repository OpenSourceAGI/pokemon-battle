/**
 * Drizzle schema for D1 — Better Auth tables (harness style) plus
 * Showdown users, battles index, and ladder.
 */
import { sqliteTable, text, integer, real, index, primaryKey } from "drizzle-orm/sqlite-core";

// ---------------------------------------------------------------------------
// Better Auth (drizzle adapter, provider: sqlite)
// ---------------------------------------------------------------------------

export const user = sqliteTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: integer("email_verified", { mode: "boolean" }).notNull().default(false),
  image: text("image"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  isAnonymous: integer("is_anonymous", { mode: "boolean" }),
});

export const session = sqliteTable("session", {
  id: text("id").primaryKey(),
  expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
  token: text("token").notNull().unique(),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
});

export const account = sqliteTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: integer("access_token_expires_at", { mode: "timestamp" }),
  refreshTokenExpiresAt: integer("refresh_token_expires_at", { mode: "timestamp" }),
  scope: text("scope"),
  password: text("password"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
});

export const verification = sqliteTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }),
  updatedAt: integer("updated_at", { mode: "timestamp" }),
});

// ---------------------------------------------------------------------------
// Showdown domain
// ---------------------------------------------------------------------------

/** Claimed Showdown name, linked to a Better Auth user (once per account). */
export const showdownUsers = sqliteTable("users", {
  userid: text("userid").primaryKey(),
  name: text("name").notNull(),
  authUserId: text("auth_user_id")
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  createdAt: integer("created_at").notNull(),
});

export const battles = sqliteTable(
  "battles",
  {
    id: text("id").primaryKey(),
    format: text("format").notNull(),
    rated: integer("rated").notNull().default(0),
    status: text("status").notNull(), // waiting | active | ended
    p1: text("p1").notNull(),
    p2: text("p2"),
    winner: text("winner"),
    turns: integer("turns"),
    log: text("log"),
    inputLog: text("input_log"),
    createdAt: integer("created_at").notNull(),
    endedAt: integer("ended_at"),
  },
  (t) => [
    index("battles_status_created").on(t.status, t.createdAt),
    index("battles_format_created").on(t.format, t.createdAt),
    index("battles_p1").on(t.p1, t.createdAt),
    index("battles_p2").on(t.p2, t.createdAt),
  ],
);

export const ladder = sqliteTable(
  "ladder",
  {
    userid: text("userid").notNull(),
    format: text("format").notNull(),
    elo: real("elo").notNull().default(1000),
    w: integer("w").notNull().default(0),
    l: integer("l").notNull().default(0),
    t: integer("t").notNull().default(0),
    updatedAt: integer("updated_at").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.userid, t.format] }),
    index("ladder_format_elo").on(t.format, t.elo),
  ],
);

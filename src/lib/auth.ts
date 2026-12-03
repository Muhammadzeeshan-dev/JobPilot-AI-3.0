import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, isNull, ne, lt } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";

export const SESSION_COOKIE = "jobpilot_session";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const VERIFY_TTL_MS = 24 * 60 * 60 * 1000;
const RESET_TTL_MS = 60 * 60 * 1000;

export type SafeUser = {
  id: string;
  email: string;
  name: string;
  role: "candidate" | "admin";
  status: "active" | "suspended";
  emailVerified: boolean;
  avatarUrl: string | null;
  createdAt: Date;
};

export type Session = { sessionId: string; user: SafeUser };

export type UserRow = typeof schema.users.$inferSelect;

export function toSafeUser(user: UserRow): SafeUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    status: user.status,
    emailVerified: Boolean(user.emailVerifiedAt),
    avatarUrl: user.avatarUrl,
    createdAt: user.createdAt,
  };
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}

/* ───────────────────────── sessions ───────────────────────── */

export async function createSession(
  userId: string,
  meta: { userAgent?: string | null; ip?: string | null } = {}
): Promise<{ token: string; sessionId: string; expiresAt: Date }> {
  const db = await getDb();
  const token = randomToken(32);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  const [row] = await db
    .insert(schema.sessions)
    .values({
      userId,
      tokenHash: hashToken(token),
      expiresAt,
      userAgent: meta.userAgent?.slice(0, 512) ?? null,
      ip: meta.ip ?? null,
    })
    .returning({ id: schema.sessions.id });
  return { token, sessionId: row.id, expiresAt };
}

export type SessionWithToken = Session & { token: string; expiresAt: Date };

export async function validateSessionToken(token: string): Promise<SessionWithToken | null> {
  const db = await getDb();
  const rows = await db
    .select({ session: schema.sessions, user: schema.users })
    .from(schema.sessions)
    .innerJoin(schema.users, eq(schema.sessions.userId, schema.users.id))
    .where(eq(schema.sessions.tokenHash, hashToken(token)))
    .limit(1);
  const row = rows[0];
  if (!row) return null;
  if (row.session.expiresAt.getTime() <= Date.now()) {
    await db.delete(schema.sessions).where(eq(schema.sessions.id, row.session.id));
    return null;
  }
  if (row.user.status !== "active") return null;
  return {
    sessionId: row.session.id,
    token,
    expiresAt: row.session.expiresAt,
    user: toSafeUser(row.user),
  };
}

/** Reads the session from the request cookies. Must be called inside a request context. */
export async function getSession(): Promise<SessionWithToken | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return validateSessionToken(token);
}

export async function touchSession(sessionId: string) {
  const db = await getDb();
  await db.update(schema.sessions).set({ lastSeenAt: new Date() }).where(eq(schema.sessions.id, sessionId));
}

export async function setSessionCookie(token: string, expiresAt: Date) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(0),
  });
}

export async function destroySession(sessionId: string, userId: string) {
  const db = await getDb();
  await db.delete(schema.sessions).where(and(eq(schema.sessions.id, sessionId), eq(schema.sessions.userId, userId)));
}

/** Revokes every session for a user, optionally keeping the current one alive. */
export async function destroyAllUserSessions(userId: string, exceptSessionId?: string) {
  const db = await getDb();
  await db
    .delete(schema.sessions)
    .where(
      exceptSessionId
        ? and(eq(schema.sessions.userId, userId), ne(schema.sessions.id, exceptSessionId))
        : eq(schema.sessions.userId, userId)
    );
}

/* ───────────────────────── route guards ───────────────────────── */

export async function requireUser(next?: string): Promise<SessionWithToken> {
  const session = await getSession();
  if (!session) {
    redirect(`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`);
  }
  return session;
}

export async function requireAdmin(): Promise<SessionWithToken> {
  const session = await getSession();
  if (!session) {
    redirect("/login?next=%2Fadmin");
  }
  if (session.user.role !== "admin") {
    redirect("/dashboard?denied=admin");
  }
  return session;
}

export function isPathAllowed(path: string): boolean {
  return path.startsWith("/") && !path.startsWith("//") && !path.includes("\\") && !path.startsWith("/api/");
}

/* ───────────────────────── verification tokens ───────────────────────── */

export async function createVerificationToken(
  userId: string,
  purpose: "verify_email" | "reset_password"
): Promise<string> {
  const db = await getDb();
  const token = randomToken(32);
  const ttl = purpose === "verify_email" ? VERIFY_TTL_MS : RESET_TTL_MS;
  await db
    .insert(schema.verificationTokens)
    .values({ userId, tokenHash: hashToken(token), purpose, expiresAt: new Date(Date.now() + ttl) });
  return token;
}

/** Returns the user id if the token is valid and unused, and marks it used. */
export async function consumeVerificationToken(
  token: string,
  purpose: "verify_email" | "reset_password"
): Promise<string | null> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(schema.verificationTokens)
    .where(and(eq(schema.verificationTokens.tokenHash, hashToken(token)), eq(schema.verificationTokens.purpose, purpose)))
    .limit(1);
  const row = rows[0];
  if (!row || row.usedAt || row.expiresAt.getTime() <= Date.now()) return null;
  const updated = await db
    .update(schema.verificationTokens)
    .set({ usedAt: new Date() })
    .where(and(eq(schema.verificationTokens.id, row.id), isNull(schema.verificationTokens.usedAt)))
    .returning({ id: schema.verificationTokens.id });
  if (updated.length === 0) return null;
  return row.userId;
}

/** Deletes expired sessions and tokens. Called opportunistically from auth endpoints. */
export async function cleanupAuthTables() {
  const db = await getDb();
  const now = new Date();
  await db.delete(schema.sessions).where(lt(schema.sessions.expiresAt, now));
  await db.delete(schema.verificationTokens).where(lt(schema.verificationTokens.expiresAt, new Date(Date.now() - 7 * 86400_000)));
}

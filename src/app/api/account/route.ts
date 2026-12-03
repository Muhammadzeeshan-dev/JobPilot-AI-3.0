import { and, desc, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/lib/db";
import { getSession, destroyAllUserSessions, destroySession, touchSession } from "@/lib/auth";
import { hashPassword, verifyPassword } from "@/lib/password";
import { emailTemplates, deliver } from "@/lib/email";
import { fail, ok, parseJson, rejectCrossSite } from "@/lib/api";
import { accountSchema, changePasswordSchema, privacySchema, settingsSchema } from "@/lib/validation";

/** GET: return account state (profile bits, settings, sessions). */
export async function GET() {
  const session = await getSession();
  if (!session) return fail("Unauthorized", 401);
  const db = await getDb();
  const [settings] = await db.select().from(schema.userSettings).where(eq(schema.userSettings.userId, session.user.id)).limit(1);
  const [profile] = await db.select({ aiConsent: schema.candidateProfiles.aiConsent, jobAlertsEnabled: schema.candidateProfiles.jobAlertsEnabled }).from(schema.candidateProfiles).where(eq(schema.candidateProfiles.userId, session.user.id)).limit(1);
  const sessions = await db
    .select({ id: schema.sessions.id, userAgent: schema.sessions.userAgent, lastSeenAt: schema.sessions.lastSeenAt, createdAt: schema.sessions.createdAt })
    .from(schema.sessions)
    .where(eq(schema.sessions.userId, session.user.id))
    .orderBy(desc(schema.sessions.lastSeenAt))
    .limit(20);
  return ok({
    name: session.user.name,
    email: session.user.email,
    avatarUrl: session.user.avatarUrl,
    emailVerified: session.user.emailVerified,
    settings: settings ?? null,
    privacy: profile ?? null,
    sessions: sessions.map((s) => ({ ...s, current: s.id === session.sessionId })),
  });
}

/** PATCH: update profile name / avatar. */
export async function PATCH(req: Request) {
  const cross = rejectCrossSite(req);
  if (cross) return cross;
  const session = await getSession();
  if (!session) return fail("Unauthorized", 401);
  const parsed = await parseJson(req, accountSchema);
  if (parsed.error) return parsed.error;
  const db = await getDb();
  await db
    .update(schema.users)
    .set({ name: parsed.data.name, avatarUrl: parsed.data.avatarUrl || null, updatedAt: new Date() })
    .where(eq(schema.users.id, session.user.id));
  return ok({ updated: true });
}

/** PUT: update notification settings or privacy toggles. Body: { type: "settings"|"privacy", ...} */
const putSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("settings") }).merge(settingsSchema.partial()),
  z.object({ type: z.literal("privacy"), aiConsent: z.boolean().optional(), jobAlertsEnabled: z.boolean().optional() }),
]);

export async function PUT(req: Request) {
  const cross = rejectCrossSite(req);
  if (cross) return cross;
  const session = await getSession();
  if (!session) return fail("Unauthorized", 401);
  const parsed = await parseJson(req, putSchema);
  if (parsed.error) return parsed.error;
  const db = await getDb();

  if (parsed.data.type === "settings") {
    await db.insert(schema.userSettings).values({ userId: session.user.id }).onConflictDoNothing();
    const { type: _t, ...updates } = parsed.data;
    if (Object.keys(updates).length) {
      await db.update(schema.userSettings).set({ ...updates, updatedAt: new Date() }).where(eq(schema.userSettings.userId, session.user.id));
    }
    return ok({ updated: true });
  }

  if (session.user.role !== "candidate") return fail("Only candidates have privacy settings.", 403);
  const { type: _t, ...privacy } = parsed.data;
  await db
    .update(schema.candidateProfiles)
    .set({ ...(privacy.aiConsent !== undefined ? { aiConsent: privacy.aiConsent } : {}), ...(privacy.jobAlertsEnabled !== undefined ? { jobAlertsEnabled: privacy.jobAlertsEnabled } : {}), updatedAt: new Date() })
    .where(eq(schema.candidateProfiles.userId, session.user.id));
  return ok({ updated: true });
}

/** POST: change password. */
const passwordBody = changePasswordSchema;
export async function POST(req: Request) {
  const cross = rejectCrossSite(req);
  if (cross) return cross;
  const session = await getSession();
  if (!session) return fail("Unauthorized", 401);
  const parsed = await parseJson(req, passwordBody);
  if (parsed.error) return parsed.error;

  const db = await getDb();
  const [user] = await db.select().from(schema.users).where(eq(schema.users.id, session.user.id)).limit(1);
  if (!user) return fail("Account not found.", 404);

  const valid = await verifyPassword(parsed.data.currentPassword, user.passwordHash);
  if (!valid) return fail("Your current password is incorrect.", 400);

  await db.update(schema.users).set({ passwordHash: await hashPassword(parsed.data.newPassword), updatedAt: new Date() }).where(eq(schema.users.id, user.id));
  await destroyAllUserSessions(user.id, session.sessionId);
  await deliver(emailTemplates.passwordChanged(user.name), user.email).catch(() => {});
  return ok({ message: "Password changed. Other sessions were logged out." });
}

/** DELETE: delete account (?confirm=DELETE) — cascades all personal data. */
export async function DELETE(req: Request) {
  const cross = rejectCrossSite(req);
  if (cross) return cross;
  const session = await getSession();
  if (!session) return fail("Unauthorized", 401);
  const url = new URL(req.url);
  if (url.searchParams.get("confirm") !== "DELETE") {
    return fail("Type DELETE to confirm account deletion.", 422);
  }
  if (session.user.role === "admin") {
    return fail("Admin accounts must be managed from the admin panel.", 403);
  }
  const db = await getDb();
  await destroyAllUserSessions(session.user.id);
  await db.delete(schema.users).where(and(eq(schema.users.id, session.user.id)));
  return ok({ deleted: true });
}

void touchSession;
void ne;

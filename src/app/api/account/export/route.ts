import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/lib/db";
import { getSession, destroySession, destroyAllUserSessions } from "@/lib/auth";
import { fail, parseJson, rejectCrossSite } from "@/lib/api";

/** GET /api/account/export — full personal-data export as a JSON download. */
export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  const db = await getDb();
  const uid = session.user.id;

  const [user] = await db
    .select({ id: schema.users.id, email: schema.users.email, name: schema.users.name, role: schema.users.role, createdAt: schema.users.createdAt })
    .from(schema.users)
    .where(eq(schema.users.id, uid))
    .limit(1);
  const [profile] = await db.select().from(schema.candidateProfiles).where(eq(schema.candidateProfiles.userId, uid)).limit(1);
  const [education, experience, projects, certifications, languages, applications, saved, notifications] = await Promise.all([
    db.select().from(schema.education).where(eq(schema.education.userId, uid)),
    db.select().from(schema.experience).where(eq(schema.experience.userId, uid)),
    db.select().from(schema.projects).where(eq(schema.projects.userId, uid)),
    db.select().from(schema.certifications).where(eq(schema.certifications.userId, uid)),
    db.select().from(schema.languages).where(eq(schema.languages.userId, uid)),
    db.select().from(schema.applications).where(eq(schema.applications.userId, uid)),
    db.select().from(schema.savedJobs).where(eq(schema.savedJobs.userId, uid)),
    db.select().from(schema.notifications).where(eq(schema.notifications.userId, uid)),
  ]);
  const skills = await db
    .select({ name: schema.skills.name, level: schema.candidateSkills.level })
    .from(schema.candidateSkills)
    .innerJoin(schema.skills, eq(schema.candidateSkills.skillId, schema.skills.id))
    .where(eq(schema.candidateSkills.userId, uid));

  const payload = { exportedAt: new Date().toISOString(), account: user, profile, education, experience, skills, projects, certifications, languages, applications, savedJobs: saved, notifications };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="jobpilot-data-export-${new Date().toISOString().slice(0, 10)}.json"`,
    },
  });
}

/** POST /api/account/export — session management actions. */
export async function POST(req: Request) {
  const cross = rejectCrossSite(req);
  if (cross) return cross;
  const session = await getSession();
  if (!session) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  const schema = z.discriminatedUnion("action", [
    z.object({ action: z.literal("revoke-others") }),
    z.object({ action: z.literal("revoke"), sessionId: z.string().uuid() }),
  ]);
  const parsed = await parseJson(req, schema);
  if (parsed.error) return parsed.error;
  const body = parsed.data;
  if (body.action === "revoke-others") {
    await destroyAllUserSessions(session.user.id, session.sessionId);
    return NextResponse.json({ ok: true, data: { revoked: true } });
  }
  if (body.action === "revoke") {
    await destroySession(body.sessionId, session.user.id);
    return NextResponse.json({ ok: true, data: { revoked: true } });
  }
  return fail("Unknown action", 422);
}

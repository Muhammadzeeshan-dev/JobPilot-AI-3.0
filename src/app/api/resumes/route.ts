import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { fail, ok, parseJson, rejectCrossSite } from "@/lib/api";
import { getDb, schema } from "@/lib/db";
import { buildResumeContent } from "@/lib/resume";
import { getProfileBundle } from "@/lib/profile";

const contentSchema = z.object({
  template: z.enum(["classic", "modern", "minimal", "compact"]),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  sections: z.array(z.object({ id: z.string().max(80), type: z.enum(["summary", "experience", "education", "skills", "projects", "certifications", "languages"]), visible: z.boolean() })).max(10),
  summary: z.string().max(2000),
  profile: z.object({ name: z.string().max(80), email: z.string().email().max(254), phone: z.string().max(40), city: z.string().max(80), headline: z.string().max(160) }).optional(),
  education: z.array(z.object({ degree: z.string().max(120), field: z.string().max(120), institution: z.string().max(200), years: z.string().max(50) })).max(20).optional(),
  experience: z.array(z.object({ title: z.string().max(160), company: z.string().max(160), dates: z.string().max(80), description: z.string().max(3000) })).max(30).optional(),
  skills: z.array(z.string().max(80)).max(100).optional(),
  projects: z.array(z.object({ title: z.string().max(160), description: z.string().max(2000), technologies: z.array(z.string().max(60)).max(30), link: z.string().max(500) })).max(30).optional(),
  certifications: z.array(z.object({ name: z.string().max(160), issuer: z.string().max(160), date: z.string().max(50) })).max(30).optional(),
  languages: z.array(z.object({ name: z.string().max(80), proficiency: z.string().max(40) })).max(20).optional(),
});
const saveSchema = z.object({ id: z.string().uuid().optional(), title: z.string().trim().min(2).max(100).default("My resume"), content: contentSchema.optional() });

export async function GET() {
  const session = await getSession();
  if (!session) return fail("Sign in required.", 401);
  if (session.user.role !== "candidate") return fail("Candidate account required.", 403);
  const db = await getDb();
  const resumes = await db.select().from(schema.resumes).where(eq(schema.resumes.userId, session.user.id)).orderBy(desc(schema.resumes.updatedAt));
  const result = await Promise.all(resumes.map(async (resume) => {
    const [version] = await db.select().from(schema.resumeVersions).where(eq(schema.resumeVersions.resumeId, resume.id)).orderBy(desc(schema.resumeVersions.versionNumber)).limit(1);
    return { ...resume, latestVersion: version ?? null };
  }));
  return ok(result);
}

export async function POST(req: Request) {
  const cross = rejectCrossSite(req);
  if (cross) return cross;
  const session = await getSession();
  if (!session) return fail("Sign in required.", 401);
  if (session.user.role !== "candidate") return fail("Candidate account required.", 403);
  const parsed = await parseJson(req, saveSchema);
  if (parsed.error) return parsed.error;
  const db = await getDb();
  const content = parsed.data.content ?? buildResumeContent(await getProfileBundle(db, session.user.id));
  const [existing] = await db.select({ id: schema.resumes.id }).from(schema.resumes).where(eq(schema.resumes.userId, session.user.id)).limit(1);
  const [resume] = await db.insert(schema.resumes).values({ userId: session.user.id, title: parsed.data.title, kind: "builder", status: "ready", isDefault: !existing }).returning();
  const [version] = await db.insert(schema.resumeVersions).values({ resumeId: resume.id, versionNumber: 1, content, plainText: resumePlainText(content) }).returning();
  return ok({ ...resume, latestVersion: version }, 201);
}

export async function PUT(req: Request) {
  const cross = rejectCrossSite(req);
  if (cross) return cross;
  const session = await getSession();
  if (!session) return fail("Sign in required.", 401);
  if (session.user.role !== "candidate") return fail("Candidate account required.", 403);
  const parsed = await parseJson(req, saveSchema.extend({ id: z.string().uuid(), content: contentSchema }));
  if (parsed.error) return parsed.error;
  const db = await getDb();
  const [resume] = await db.select({ id: schema.resumes.id }).from(schema.resumes).where(and(eq(schema.resumes.id, parsed.data.id), eq(schema.resumes.userId, session.user.id))).limit(1);
  if (!resume) return fail("Resume not found.", 404);
  const [latest] = await db.select({ versionNumber: schema.resumeVersions.versionNumber }).from(schema.resumeVersions).where(eq(schema.resumeVersions.resumeId, resume.id)).orderBy(desc(schema.resumeVersions.versionNumber)).limit(1);
  await db.update(schema.resumes).set({ title: parsed.data.title, updatedAt: new Date() }).where(eq(schema.resumes.id, resume.id));
  const [version] = await db.insert(schema.resumeVersions).values({ resumeId: resume.id, versionNumber: (latest?.versionNumber ?? 0) + 1, content: parsed.data.content, plainText: resumePlainText(parsed.data.content) }).returning();
  return ok({ id: resume.id, title: parsed.data.title, latestVersion: version });
}

export async function DELETE(req: Request) {
  const cross = rejectCrossSite(req);
  if (cross) return cross;
  const session = await getSession();
  if (!session) return fail("Sign in required.", 401);
  const id = new URL(req.url).searchParams.get("id");
  if (!id || !z.string().uuid().safeParse(id).success) return fail("A valid resume id is required.", 422);
  const db = await getDb();
  const [deleted] = await db.delete(schema.resumes).where(and(eq(schema.resumes.id, id), eq(schema.resumes.userId, session.user.id))).returning({ id: schema.resumes.id });
  if (!deleted) return fail("Resume not found.", 404);
  return ok({ deleted: true });
}

function resumePlainText(content: z.infer<typeof contentSchema>): string {
  return [content.profile?.name, content.profile?.headline, content.summary, ...(content.skills ?? []), ...(content.experience ?? []).flatMap((e) => [e.title, e.company, e.description]), ...(content.education ?? []).flatMap((e) => [e.degree, e.field, e.institution]), ...(content.projects ?? []).flatMap((p) => [p.title, p.description, ...p.technologies])].filter(Boolean).join("\n");
}

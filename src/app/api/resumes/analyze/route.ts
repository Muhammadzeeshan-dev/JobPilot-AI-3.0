import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { fail, ok, parseJson, rejectCrossSite } from "@/lib/api";
import { getDb, schema } from "@/lib/db";
import { analyzeResume } from "@/lib/resume";

const requestSchema = z.object({ resumeId: z.string().uuid(), jobId: z.string().uuid().optional() });

export async function POST(req: Request) {
  const cross = rejectCrossSite(req);
  if (cross) return cross;
  const session = await getSession();
  if (!session) return fail("Sign in required.", 401);
  if (session.user.role !== "candidate") return fail("Candidate account required.", 403);
  const parsed = await parseJson(req, requestSchema);
  if (parsed.error) return parsed.error;
  const db = await getDb();
  const [resume] = await db.select({ id: schema.resumes.id }).from(schema.resumes).where(and(eq(schema.resumes.id, parsed.data.resumeId), eq(schema.resumes.userId, session.user.id))).limit(1);
  if (!resume) return fail("Resume not found.", 404);
  const [version] = await db.select().from(schema.resumeVersions).where(eq(schema.resumeVersions.resumeId, resume.id)).orderBy(desc(schema.resumeVersions.versionNumber)).limit(1);
  if (!version) return fail("Save a resume version before analyzing it.", 409);
  let job: typeof schema.jobs.$inferSelect | undefined;
  if (parsed.data.jobId) {
    [job] = await db.select().from(schema.jobs).where(eq(schema.jobs.id, parsed.data.jobId)).limit(1);
    if (!job) return fail("Job not found.", 404);
  }
  const report = analyzeResume(version.content, job?.requiredSkills ?? []);
  const [saved] = await db.insert(schema.resumeAnalyses).values({
    userId: session.user.id,
    resumeId: resume.id,
    resumeVersionId: version.id,
    jobId: job?.id ?? null,
    overallScore: report.overallScore,
    breakdown: report.breakdown,
    missingKeywords: report.missingKeywords,
    matchedKeywords: report.matchedKeywords,
    suggestions: report.suggestions,
  }).returning();
  return ok({ ...report, id: saved.id, createdAt: saved.createdAt, jobTitle: job?.title ?? null });
}

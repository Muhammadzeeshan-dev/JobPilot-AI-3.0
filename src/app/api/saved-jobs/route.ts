import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { fail, ok, parseJson, rejectCrossSite } from "@/lib/api";
import { notify } from "@/lib/notifications";

/** Toggle a saved job for the logged-in candidate. Body: { jobId: uuid } */
export async function POST(req: Request) {
  const cross = rejectCrossSite(req);
  if (cross) return cross;
  const session = await getSession();
  if (!session) return fail("Log in to save jobs.", 401);
  if (session.user.role === "admin") return fail("Admin accounts cannot save jobs.", 403);

  const parsed = await parseJson(req, z.object({ jobId: z.string().uuid() }));
  if (parsed.error) return parsed.error;
  const { jobId } = parsed.data;

  const db = await getDb();
  const [job] = await db.select({ id: schema.jobs.id, title: schema.jobs.title }).from(schema.jobs).where(eq(schema.jobs.id, jobId)).limit(1);
  if (!job) return fail("Job not found.", 404);

  const existing = await db
    .select({ id: schema.savedJobs.id })
    .from(schema.savedJobs)
    .where(and(eq(schema.savedJobs.userId, session.user.id), eq(schema.savedJobs.jobId, job.id)))
    .limit(1);

  if (existing[0]) {
    await db.delete(schema.savedJobs).where(eq(schema.savedJobs.id, existing[0].id));
    return ok({ saved: false });
  }
  await db.insert(schema.savedJobs).values({ userId: session.user.id, jobId: job.id });
  await notify(session.user.id, {
    type: "saved_job_update",
    title: "Job saved",
    body: job.title,
    link: "/jobs/saved",
  });
  return ok({ saved: true });
}

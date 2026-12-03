import { eq } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { clientIp, fail, ok, parseJson, rejectCrossSite } from "@/lib/api";
import { rateLimit } from "@/lib/security";
import { reportSchema } from "@/lib/validation";

export async function POST(req: Request) {
  const cross = rejectCrossSite(req);
  if (cross) return cross;

  const limit = await rateLimit(`report:${clientIp(req)}`, 10, 60 * 60 * 1000);
  if (!limit.ok) return fail("Too many reports. Try again later.", 429);

  const parsed = await parseJson(req, reportSchema);
  if (parsed.error) return parsed.error;

  const session = await getSession();
  const db = await getDb();
  const [job] = await db.select({ id: schema.jobs.id }).from(schema.jobs).where(eq(schema.jobs.id, parsed.data.jobId)).limit(1);
  if (!job) return fail("Job not found.", 404);

  await db.insert(schema.reports).values({
    userId: session?.user.id ?? null,
    jobId: parsed.data.jobId,
    type: parsed.data.type,
    details: parsed.data.details,
  });
  return ok({ message: "Report submitted." }, 201);
}

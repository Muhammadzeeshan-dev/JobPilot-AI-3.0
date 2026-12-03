import { desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { ok } from "@/lib/api";

/** Small public lookup used by job-specific resume analysis. */
export async function GET() {
  const db = await getDb();
  const jobs = await db.select({ id: schema.jobs.id, title: schema.jobs.title, company: { name: schema.companies.name } })
    .from(schema.jobs)
    .innerJoin(schema.companies, eq(schema.jobs.companyId, schema.companies.id))
    .where(eq(schema.jobs.status, "published"))
    .orderBy(desc(schema.jobs.postedAt))
    .limit(50);
  return ok(jobs);
}

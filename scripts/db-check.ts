/**
 * Developer helper: boots the database (migrate + seed) and prints a quick health summary.
 *   npx tsx scripts/db-check.ts
 */
import { count, eq } from "drizzle-orm";
import { getDb, schema } from "../src/lib/db";

async function main() {
  const db = await getDb();

  const jobs = await db
    .select({
      title: schema.jobs.title,
      pak: schema.jobs.pakEligibility,
      city: schema.jobs.locationCity,
      salaryMin: schema.jobs.salaryMin,
      postedAt: schema.jobs.postedAt,
    })
    .from(schema.jobs);
  console.log(`jobs: ${jobs.length}`);
  console.log("sample:", jobs[0]);
  const byEligibility = jobs.reduce<Record<string, number>>((acc, j) => {
    const status = j.pak ?? "unknown";
    acc[status] = (acc[status] ?? 0) + 1;
    return acc;
  }, {});
  console.log("eligibility breakdown:", byEligibility);

  const users = await db.select({ id: schema.users.id, email: schema.users.email, role: schema.users.role, name: schema.users.name }).from(schema.users);
  console.log("users:", users);

  const [skills] = await db.select({ value: count() }).from(schema.skills);
  console.log("skills:", skills.value);
  const [jobSkills] = await db.select({ value: count() }).from(schema.jobSkills);
  console.log("job_skills:", jobSkills.value);

  const search = await db.execute<{ title: string }>(`select title from jobs where title ilike '%react%' limit 3`);
  console.log("ilike search:", search.rows ?? search);

  const apps = await db.select({ status: schema.applications.status, jobTitle: schema.applications.jobTitle }).from(schema.applications);
  console.log("applications:", apps);

  const candidate = users.find((u) => u.role === "candidate");
  const [saved] = await db.select({ value: count() }).from(schema.savedJobs).where(eq(schema.savedJobs.userId, candidate?.id ?? ""));
  console.log("saved:", saved.value);

  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

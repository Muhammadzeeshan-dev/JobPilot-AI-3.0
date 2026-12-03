import { asc, eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { getDb, schema } from "@/lib/db";
import { PageHeader } from "@/components/page-header";
import { InterviewsClient } from "@/components/app/interviews-client";

export const metadata = { title: "Interviews" };

export default async function InterviewsPage() {
  const session = await requireUser("/interviews");
  const db = await getDb();

  const rows = await db
    .select()
    .from(schema.interviews)
    .where(eq(schema.interviews.userId, session.user.id))
    .orderBy(asc(schema.interviews.scheduledAt));

  const applications = await db
    .select({ id: schema.applications.id, jobTitle: schema.applications.jobTitle, companyName: schema.applications.companyName })
    .from(schema.applications)
    .where(eq(schema.applications.userId, session.user.id))
    .orderBy(asc(schema.applications.companyName));

  const now = Date.now();
  const upcoming = rows
    .filter((r) => r.status === "scheduled")
    .map((r) => ({ ...r, scheduledAt: r.scheduledAt.toISOString() }));
  const past = rows
    .filter((r) => r.status !== "scheduled" || r.scheduledAt.getTime() < now)
    .filter((r) => !upcoming.some((u) => u.id === r.id))
    .map((r) => ({ ...r, scheduledAt: r.scheduledAt.toISOString() }))
    .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime());

  return (
    <div className="space-y-6">
      <PageHeader title="Interview schedule" description="Every scheduled interview with prep notes, reminders and outcomes." />
      <InterviewsClient
        upcoming={upcoming}
        past={past}
        applications={applications}
      />
    </div>
  );
}

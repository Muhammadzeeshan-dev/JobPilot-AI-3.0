import { and, desc, eq, gt, gte, ilike, or } from "drizzle-orm";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { fail, ok, parseJson, rejectCrossSite } from "@/lib/api";
import { getDb, schema } from "@/lib/db";
import { jobAlertSchema } from "@/lib/validation";
import { notify } from "@/lib/notifications";

const toggleSchema = z.object({ id: z.string().uuid(), isActive: z.boolean() });

export async function GET() {
  const session = await getSession();
  if (!session) return fail("Sign in required.", 401);
  const db = await getDb();
  const alerts = await db.select().from(schema.jobAlerts).where(eq(schema.jobAlerts.userId, session.user.id)).orderBy(desc(schema.jobAlerts.createdAt));
  return ok(alerts);
}

export async function POST(req: Request) {
  const cross = rejectCrossSite(req);
  if (cross) return cross;
  const session = await getSession();
  if (!session) return fail("Sign in required.", 401);
  if (session.user.role !== "candidate") return fail("Candidate account required.", 403);
  const parsed = await parseJson(req, jobAlertSchema);
  if (parsed.error) return parsed.error;
  const db = await getDb();
  const [alert] = await db.insert(schema.jobAlerts).values({ userId: session.user.id, ...parsed.data, lastNotifiedAt: new Date() }).returning();
  return ok(alert, 201);
}

export async function PATCH(req: Request) {
  const cross = rejectCrossSite(req);
  if (cross) return cross;
  const session = await getSession();
  if (!session) return fail("Sign in required.", 401);
  const parsed = await parseJson(req, toggleSchema);
  if (parsed.error) return parsed.error;
  const db = await getDb();
  const [alert] = await db.update(schema.jobAlerts).set({ isActive: parsed.data.isActive }).where(and(eq(schema.jobAlerts.id, parsed.data.id), eq(schema.jobAlerts.userId, session.user.id))).returning();
  if (!alert) return fail("Alert not found.", 404);
  return ok(alert);
}

export async function DELETE(req: Request) {
  const cross = rejectCrossSite(req);
  if (cross) return cross;
  const session = await getSession();
  if (!session) return fail("Sign in required.", 401);
  const id = new URL(req.url).searchParams.get("id");
  if (!id || !z.string().uuid().safeParse(id).success) return fail("A valid alert id is required.", 422);
  const db = await getDb();
  const [deleted] = await db.delete(schema.jobAlerts).where(and(eq(schema.jobAlerts.id, id), eq(schema.jobAlerts.userId, session.user.id))).returning({ id: schema.jobAlerts.id });
  if (!deleted) return fail("Alert not found.", 404);
  return ok({ deleted: true });
}

export async function PUT(req: Request) {
  const cross = rejectCrossSite(req);
  if (cross) return cross;
  const session = await getSession();
  if (!session) return fail("Sign in required.", 401);
  const parsed = await parseJson(req, z.object({ id: z.string().uuid() }));
  if (parsed.error) return parsed.error;
  const db = await getDb();
  const [alert] = await db.select().from(schema.jobAlerts).where(and(eq(schema.jobAlerts.id, parsed.data.id), eq(schema.jobAlerts.userId, session.user.id), eq(schema.jobAlerts.isActive, true))).limit(1);
  if (!alert) return fail("Active alert not found.", 404);
  const filters = [eq(schema.jobs.status, "published")];
  if (alert.category) filters.push(eq(schema.jobs.category, alert.category));
  if (alert.workplace && alert.workplace !== "any") filters.push(eq(schema.jobs.workplace, alert.workplace));
  if (alert.locations.length) filters.push(or(...alert.locations.map((city) => ilike(schema.jobs.locationCity, `%${city}%`)))!);
  if (alert.minSalary) filters.push(gte(schema.jobs.salaryMin, alert.minSalary));
  if (alert.keywords.length) filters.push(or(...alert.keywords.flatMap((word) => [ilike(schema.jobs.title, `%${word}%`), ilike(schema.jobs.description, `%${word}%`)]))!);
  if (alert.lastNotifiedAt) filters.push(gt(schema.jobs.postedAt, alert.lastNotifiedAt));
  const matches = await db.select({ id: schema.jobs.id, title: schema.jobs.title, slug: schema.jobs.slug, postedAt: schema.jobs.postedAt }).from(schema.jobs).where(and(...filters)).orderBy(desc(schema.jobs.postedAt)).limit(10);
  if (matches.length) {
    const newest = matches.reduce((latest, item) => item.postedAt > latest ? item.postedAt : latest, matches[0].postedAt);
    await notify(session.user.id, { type: "job_alert", title: `${matches.length} new job${matches.length === 1 ? "" : "s"} for “${alert.title}”`, body: matches.slice(0, 4).map((item) => item.title).join(" · "), link: `/jobs/${matches[0].slug}` });
    await db.update(schema.jobAlerts).set({ lastNotifiedAt: new Date(newest.getTime() + 1) }).where(eq(schema.jobAlerts.id, alert.id));
  }
  return ok({ checked: true, count: matches.length, matches });
}

import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { fail, ok, parseJson, rejectCrossSite } from "@/lib/api";
import { getDb, schema } from "@/lib/db";

const kinds = ["cover_letter", "recruiter_email", "follow_up", "linkedin", "intro"] as const;
const createSchema = z.object({ jobId: z.string().uuid().optional(), jobTitle: z.string().trim().max(160).optional(), companyName: z.string().trim().max(160).optional(), kind: z.enum(kinds).default("cover_letter") });
const updateSchema = z.object({ id: z.string().uuid(), content: z.string().trim().min(20).max(10000) });

export async function GET() {
  const session = await getSession();
  if (!session) return fail("Sign in required.", 401);
  const db = await getDb();
  const drafts = await db.select().from(schema.coverLetters).where(eq(schema.coverLetters.userId, session.user.id)).orderBy(desc(schema.coverLetters.createdAt)).limit(50);
  return ok(drafts);
}

export async function POST(req: Request) {
  const cross = rejectCrossSite(req);
  if (cross) return cross;
  const session = await getSession();
  if (!session) return fail("Sign in required.", 401);
  if (session.user.role !== "candidate") return fail("Candidate account required.", 403);
  const parsed = await parseJson(req, createSchema);
  if (parsed.error) return parsed.error;
  const db = await getDb();
  let jobTitle = parsed.data.jobTitle || "[Target role]";
  let companyName = parsed.data.companyName || "[Company]";
  if (parsed.data.jobId) {
    const [job] = await db.select({ title: schema.jobs.title, companyName: schema.companies.name }).from(schema.jobs).innerJoin(schema.companies, eq(schema.jobs.companyId, schema.companies.id)).where(eq(schema.jobs.id, parsed.data.jobId)).limit(1);
    if (!job) return fail("Job not found.", 404);
    jobTitle = job.title;
    companyName = job.companyName;
  }
  if (jobTitle === "[Target role]" || companyName === "[Company]") return fail("Select a job or enter both role and company.", 422);
  const [user] = await db.select({ name: schema.users.name }).from(schema.users).where(eq(schema.users.id, session.user.id)).limit(1);
  const content = draftFor(parsed.data.kind, user?.name ?? "[Your name]", jobTitle, companyName);
  const [draft] = await db.insert(schema.coverLetters).values({ userId: session.user.id, jobId: parsed.data.jobId ?? null, companyName, jobTitle, kind: parsed.data.kind, content }).returning();
  return ok(draft, 201);
}

export async function PUT(req: Request) {
  const cross = rejectCrossSite(req);
  if (cross) return cross;
  const session = await getSession();
  if (!session) return fail("Sign in required.", 401);
  const parsed = await parseJson(req, updateSchema);
  if (parsed.error) return parsed.error;
  const db = await getDb();
  const [draft] = await db.update(schema.coverLetters).set({ content: parsed.data.content }).where(and(eq(schema.coverLetters.id, parsed.data.id), eq(schema.coverLetters.userId, session.user.id))).returning();
  if (!draft) return fail("Draft not found.", 404);
  return ok(draft);
}

export async function DELETE(req: Request) {
  const cross = rejectCrossSite(req);
  if (cross) return cross;
  const session = await getSession();
  if (!session) return fail("Sign in required.", 401);
  const id = new URL(req.url).searchParams.get("id");
  if (!id || !z.string().uuid().safeParse(id).success) return fail("A valid draft id is required.", 422);
  const db = await getDb();
  const [deleted] = await db.delete(schema.coverLetters).where(and(eq(schema.coverLetters.id, id), eq(schema.coverLetters.userId, session.user.id))).returning({ id: schema.coverLetters.id });
  if (!deleted) return fail("Draft not found.", 404);
  return ok({ deleted: true });
}

function draftFor(kind: (typeof kinds)[number], name: string, title: string, company: string) {
  if (kind === "follow_up") return `Subject: Following up on my ${title} application\n\nHello [Hiring contact],\n\nI’m following up on my application for the ${title} role at ${company}. I remain interested in the opportunity.\n\n[Add a brief, accurate update or one relevant example.]\n\nThank you for your time,\n${name}`;
  if (kind === "linkedin") return `Hello [Name], I’m interested in the ${title} role at ${company}. My background includes [one verified skill or project relevant to the role]. If you’re open to it, I’d appreciate a brief conversation about the team’s work. Thank you, ${name}`;
  if (kind === "recruiter_email") return `Subject: ${title} — ${name}\n\nHello [Recruiter name],\n\nI’m reaching out about the ${title} position at ${company}. [Add two accurate sentences about your relevant experience and why the role interests you.]\n\nMy resume is attached for your review. Thank you for your time.\n\nRegards,\n${name}`;
  if (kind === "intro") return `Hello, I’m ${name}, and I’m interested in the ${title} opportunity at ${company}. [Add one factual sentence about your background and one reason this role interests you.] I’d be glad to share more about my work. Thank you.`;
  return `${name}\n[City] · [Email] · [Phone]\n\n[Date]\n\nHiring Team\n${company}\n\nRe: ${title}\n\nDear Hiring Team,\n\nI’m applying for the ${title} role at ${company}. [In one sentence, explain what specifically interests you about this role or company.]\n\n[Describe one real project, internship or role that shows a skill the posting asks for. State your own contribution and a verifiable outcome; remove this placeholder when you have added your details.]\n\nI would welcome the opportunity to discuss how my experience could support the team. Thank you for considering my application.\n\nSincerely,\n${name}`;
}

import { and, desc, eq, ilike } from "drizzle-orm";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { fail, ok, parseJson, rejectCrossSite } from "@/lib/api";
import { getDb, schema } from "@/lib/db";
import { canonicalSkill } from "@/lib/skills-taxonomy";

const createSchema = z.object({ targetRole: z.string().trim().min(2).max(120), weeklyTargetHours: z.number().int().min(1).max(40).default(6) });
const resourceFor = (skill: string): { name: string; url: string } => {
  const value = skill.toLowerCase();
  if (value.includes("react")) return { name: "React Learn", url: "https://react.dev/learn" };
  if (value.includes("typescript")) return { name: "TypeScript Handbook", url: "https://www.typescriptlang.org/docs/" };
  if (value.includes("node")) return { name: "Node.js Learn", url: "https://nodejs.org/en/learn" };
  if (value.includes("python")) return { name: "Python Tutorial", url: "https://docs.python.org/3/tutorial/" };
  if (value.includes("sql") || value.includes("postgres")) return { name: "PostgreSQL Tutorial", url: "https://www.postgresql.org/docs/current/tutorial.html" };
  if (value.includes("aws")) return { name: "AWS Documentation", url: "https://docs.aws.amazon.com/" };
  return { name: "MDN Web Docs", url: "https://developer.mozilla.org/en-US/docs/Learn" };
};

export async function GET() {
  const session = await getSession();
  if (!session) return fail("Sign in required.", 401);
  const db = await getDb();
  const [roadmap] = await db.select().from(schema.careerRoadmaps).where(and(eq(schema.careerRoadmaps.userId, session.user.id), eq(schema.careerRoadmaps.isActive, true))).orderBy(desc(schema.careerRoadmaps.updatedAt)).limit(1);
  if (!roadmap) return ok(null);
  const tasks = await db.select().from(schema.roadmapTasks).where(eq(schema.roadmapTasks.roadmapId, roadmap.id)).orderBy(schema.roadmapTasks.phase, schema.roadmapTasks.createdAt);
  return ok({ ...roadmap, tasks });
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
  const [profile] = await db.select().from(schema.candidateProfiles).where(eq(schema.candidateProfiles.userId, session.user.id)).limit(1);
  const currentSkills = await db.select({ name: schema.skills.name, level: schema.candidateSkills.level })
    .from(schema.candidateSkills).innerJoin(schema.skills, eq(schema.candidateSkills.skillId, schema.skills.id)).where(eq(schema.candidateSkills.userId, session.user.id));
  const jobs = await db.select({ skills: schema.jobs.requiredSkills }).from(schema.jobs).where(and(eq(schema.jobs.status, "published"), ilike(schema.jobs.title, `%${parsed.data.targetRole}%`))).orderBy(desc(schema.jobs.postedAt)).limit(10);
  const fallbackJobs = jobs.length ? jobs : await db.select({ skills: schema.jobs.requiredSkills }).from(schema.jobs).where(eq(schema.jobs.status, "published")).orderBy(desc(schema.jobs.postedAt)).limit(10);
  const required = [...new Set(fallbackJobs.flatMap((job) => job.skills).map(canonicalSkill))];
  const known = new Set(currentSkills.map((item) => canonicalSkill(item.name).toLowerCase()));
  const gaps = required.filter((skill) => !known.has(skill.toLowerCase())).slice(0, 12);
  const [old] = await db.update(schema.careerRoadmaps).set({ isActive: false, updatedAt: new Date() }).where(and(eq(schema.careerRoadmaps.userId, session.user.id), eq(schema.careerRoadmaps.isActive, true))).returning({ id: schema.careerRoadmaps.id });
  void old;
  const [roadmap] = await db.insert(schema.careerRoadmaps).values({
    userId: session.user.id,
    targetRole: parsed.data.targetRole,
    weeklyTargetHours: parsed.data.weeklyTargetHours,
    currentSkills: currentSkills.map((item) => ({ skill: item.name, level: item.level })),
    targetSkills: gaps.map((skill, index) => ({ skill, level: "beginner", priority: index + 1 })),
  }).returning();
  const tasksToInsert = gaps.map((skill, index) => {
    const resource = resourceFor(skill);
    return { roadmapId: roadmap.id, title: `Learn ${skill} fundamentals`, description: `Study the core concepts for ${skill}, then build or extend a small project that demonstrates your understanding.`, skill, phase: Math.floor(index / 3) + 1, estimatedHours: 4, resourceUrl: resource.url, resourceName: resource.name };
  });
  const tasks = tasksToInsert.length ? await db.insert(schema.roadmapTasks).values(tasksToInsert).returning() : [];
  return ok({ ...roadmap, tasks, note: jobs.length ? "Skill gaps are based on listed requirements for similar sample roles." : "No profile or matching job evidence was found; add skills and target roles to improve this plan." }, 201);
}

const updateSchema = z.object({ taskId: z.string().uuid(), status: z.enum(["todo", "in_progress", "done"]) });
export async function PATCH(req: Request) {
  const cross = rejectCrossSite(req);
  if (cross) return cross;
  const session = await getSession();
  if (!session) return fail("Sign in required.", 401);
  const parsed = await parseJson(req, updateSchema);
  if (parsed.error) return parsed.error;
  const db = await getDb();
  const [owned] = await db.select({ id: schema.roadmapTasks.id }).from(schema.roadmapTasks).innerJoin(schema.careerRoadmaps, eq(schema.roadmapTasks.roadmapId, schema.careerRoadmaps.id)).where(and(eq(schema.roadmapTasks.id, parsed.data.taskId), eq(schema.careerRoadmaps.userId, session.user.id))).limit(1);
  if (!owned) return fail("Roadmap task not found.", 404);
  const [task] = await db.update(schema.roadmapTasks).set({ status: parsed.data.status, completedAt: parsed.data.status === "done" ? new Date() : null }).where(eq(schema.roadmapTasks.id, owned.id)).returning();
  return ok(task);
}

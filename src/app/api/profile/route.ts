import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { fail, ok, parseJson, rejectCrossSite } from "@/lib/api";
import {
  personalSchema,
  educationSchema,
  experienceSchema,
  skillsSchema,
  projectSchema,
  preferencesSchema,
} from "@/lib/validation";
import { resolveSkillIds } from "@/lib/db/bootstrap";

const stepSchema = z.object({
  step: z.number().int().min(1).max(6),
  data: z.unknown(),
});

/**
 * Saves one onboarding/profile step (POST) or marks onboarding complete (PUT).
 * Each step is validated server-side with the same schema the client uses.
 */
export async function POST(req: Request) {
  const cross = rejectCrossSite(req);
  if (cross) return cross;
  const session = await getSession();
  if (!session) return fail("Unauthorized", 401);
  if (session.user.role !== "candidate") return fail("Only candidate accounts have profiles.", 403);

  const parsed = await parseJson(req, stepSchema);
  if (parsed.error) return parsed.error;
  const { step, data } = parsed.data;

  const db = await getDb();
  const userId = session.user.id;
  const now = new Date();

  const ensureProfile = async () => {
    const existing = await db.select({ id: schema.candidateProfiles.id }).from(schema.candidateProfiles).where(eq(schema.candidateProfiles.userId, userId)).limit(1);
    if (!existing[0]) await db.insert(schema.candidateProfiles).values({ userId });
  };

  if (step === 1) {
    const s = personalSchema.safeParse(data);
    if (!s.success) return fail(s.error.issues[0]?.message ?? "Invalid personal details", 422);
    await ensureProfile();
    await db.update(schema.users).set({ name: s.data.name, updatedAt: now }).where(eq(schema.users.id, userId));
    await db
      .update(schema.candidateProfiles)
      .set({
        headline: s.data.headline || null,
        phone: s.data.phone || null,
        city: s.data.city || null,
        province: s.data.province || null,
        bio: s.data.bio || null,
        githubUrl: s.data.githubUrl || null,
        linkedinUrl: s.data.linkedinUrl || null,
        portfolioUrl: s.data.portfolioUrl || null,
        updatedAt: now,
      })
      .where(eq(schema.candidateProfiles.userId, userId));
  }

  if (step === 2) {
    const s = z.array(educationSchema).max(10).safeParse(data);
    if (!s.success) return fail(s.error.issues[0]?.message ?? "Invalid education entries", 422);
    await db.delete(schema.education).where(eq(schema.education.userId, userId));
    if (s.data.length) {
      await db.insert(schema.education).values(
        s.data.map((e) => ({
          userId,
          degree: e.degree,
          fieldOfStudy: e.fieldOfStudy || null,
          institution: e.institution,
          startYear: e.startYear ?? null,
          endYear: e.endYear ?? null,
          grade: e.grade || null,
          isCurrent: e.isCurrent ?? false,
        }))
      );
    }
  }

  if (step === 3) {
    const s = z.array(experienceSchema).max(20).safeParse(data);
    if (!s.success) return fail(s.error.issues[0]?.message ?? "Invalid experience entries", 422);
    await db.delete(schema.experience).where(eq(schema.experience.userId, userId));
    if (s.data.length) {
      await db.insert(schema.experience).values(
        s.data.map((e) => ({
          userId,
          title: e.title,
          company: e.company,
          employmentType: e.employmentType,
          location: e.location || null,
          startDate: e.startDate,
          endDate: e.endDate || null,
          isCurrent: e.isCurrent ?? false,
          description: e.description || null,
        }))
      );
    }
  }

  if (step === 4) {
    const s = skillsSchema.safeParse({ skills: data });
    if (!s.success) return fail(s.error.issues[0]?.message ?? "Invalid skills", 422);
    const names = s.data.skills.map((k) => k.name);
    const ids = await resolveSkillIds(db, names);
    await db.delete(schema.candidateSkills).where(eq(schema.candidateSkills.userId, userId));
    const rows = s.data.skills
      .map((k) => ({ userId, skillId: ids.get(k.name)!, level: k.level, yearsOfExperience: k.yearsOfExperience ?? null }))
      .filter((r) => r.skillId);
    if (rows.length) await db.insert(schema.candidateSkills).values(rows);
  }

  if (step === 5) {
    const s = z.array(projectSchema).max(20).safeParse(data);
    if (!s.success) return fail(s.error.issues[0]?.message ?? "Invalid projects", 422);
    await db.delete(schema.projects).where(eq(schema.projects.userId, userId));
    if (s.data.length) {
      await db.insert(schema.projects).values(
        s.data.map((p) => ({
          userId,
          title: p.title,
          description: p.description || null,
          link: p.link || null,
          technologies: p.technologies ?? [],
        }))
      );
    }
  }

  if (step === 6) {
    const s = preferencesSchema.safeParse(data);
    if (!s.success) return fail(s.error.issues[0]?.message ?? "Invalid preferences", 422);
    await ensureProfile();
    await db
      .update(schema.candidateProfiles)
      .set({
        preferredJobTitle: s.data.preferredJobTitle || null,
        preferredSalaryMin: s.data.preferredSalaryMin ?? null,
        preferredSalaryMax: s.data.preferredSalaryMax ?? null,
        preferredWorkplace: s.data.preferredWorkplace,
        preferredLocations: s.data.preferredLocations,
        preferredCategories: s.data.preferredCategories,
        experienceLevel: s.data.experienceLevel,
        willingToRelocate: s.data.willingToRelocate,
        updatedAt: now,
      })
      .where(eq(schema.candidateProfiles.userId, userId));
  }

  // Record progress
  await ensureProfile();
  const [profile] = await db
    .select({ completedSteps: schema.candidateProfiles.completedSteps })
    .from(schema.candidateProfiles)
    .where(eq(schema.candidateProfiles.userId, userId))
    .limit(1);
  const steps = profile?.completedSteps ?? [];
  if (!steps.includes(step)) {
    await db
      .update(schema.candidateProfiles)
      .set({ completedSteps: [...steps, step] })
      .where(and(eq(schema.candidateProfiles.userId, userId)));
  }

  return ok({ step, saved: true });
}

/** Marks the whole onboarding as completed. */
export async function PUT(req: Request) {
  const cross = rejectCrossSite(req);
  if (cross) return cross;
  const session = await getSession();
  if (!session) return fail("Unauthorized", 401);
  const db = await getDb();
  const existing = await db
    .select({ id: schema.candidateProfiles.id })
    .from(schema.candidateProfiles)
    .where(eq(schema.candidateProfiles.userId, session.user.id))
    .limit(1);
  if (!existing[0]) await db.insert(schema.candidateProfiles).values({ userId: session.user.id });
  await db
    .update(schema.candidateProfiles)
    .set({ onboardingCompletedAt: new Date(), completedSteps: [1, 2, 3, 4, 5, 6], updatedAt: new Date() })
    .where(and(eq(schema.candidateProfiles.userId, session.user.id)));
  return ok({ completed: true });
}

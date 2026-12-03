import { and, eq } from "drizzle-orm";
import { getDb, schema, type DB } from "@/lib/db";

export type ProfileBundle = {
  user: { id: string; name: string; email: string; avatarUrl: string | null };
  profile: typeof schema.candidateProfiles.$inferSelect | null;
  education: typeof schema.education.$inferSelect[];
  experience: typeof schema.experience.$inferSelect[];
  skills: (typeof schema.candidateSkills.$inferSelect & { name: string; category: string })[];
  projects: typeof schema.projects.$inferSelect[];
  certifications: typeof schema.certifications.$inferSelect[];
  languages: typeof schema.languages.$inferSelect[];
};

export const ONBOARDING_STEPS = [
  { step: 1, key: "personal", label: "Personal", weight: 20, icon: "User" },
  { step: 2, key: "education", label: "Education", weight: 20, icon: "GraduationCap" },
  { step: 3, key: "experience", label: "Experience", weight: 20, icon: "Briefcase" },
  { step: 4, key: "skills", label: "Skills", weight: 15, icon: "Sparkles" },
  { step: 5, key: "projects", label: "Projects", weight: 10, icon: "Rocket" },
  { step: 6, key: "preferences", label: "Preferences", weight: 15, icon: "Target" },
] as const;

export async function getProfileBundle(db: DB, userId: string): Promise<ProfileBundle> {
  const [user] = await db
    .select({ id: schema.users.id, name: schema.users.name, email: schema.users.email, avatarUrl: schema.users.avatarUrl })
    .from(schema.users)
    .where(eq(schema.users.id, userId))
    .limit(1);
  const [profile] = await db.select().from(schema.candidateProfiles).where(eq(schema.candidateProfiles.userId, userId)).limit(1);
  const [education, experience, skills, projects, certifications, languages] = await Promise.all([
    db.select().from(schema.education).where(eq(schema.education.userId, userId)),
    db.select().from(schema.experience).where(eq(schema.experience.userId, userId)),
    db
      .select({ cs: schema.candidateSkills, name: schema.skills.name, category: schema.skills.category })
      .from(schema.candidateSkills)
      .innerJoin(schema.skills, eq(schema.candidateSkills.skillId, schema.skills.id))
      .where(eq(schema.candidateSkills.userId, userId))
      .then((rows) => rows.map((r) => ({ ...r.cs, name: r.name, category: r.category }))),
    db.select().from(schema.projects).where(eq(schema.projects.userId, userId)),
    db.select().from(schema.certifications).where(eq(schema.certifications.userId, userId)),
    db.select().from(schema.languages).where(eq(schema.languages.userId, userId)),
  ]);
  if (!user) {
    throw new Error("Profile bundle requested for a missing user");
  }
  return { user, profile: profile ?? null, education, experience, skills, projects, certifications, languages };
}

export type CompletionStep = { step: number; key: string; label: string; weight: number; percent: number; done: boolean; hint: string };

export function profileCompletion(bundle: ProfileBundle): { percent: number; steps: CompletionStep[] } {
  const p = bundle.profile;
  const done = (n: number) => Boolean(p && p.completedSteps.includes(n));

  const personalRaw = (p?.headline ? 40 : 0) + (p?.city ? 30 : 0) + (p?.phone ? 15 : 0) + (p?.bio ? 15 : 0);
  const personalPercent = Math.max(personalRaw, done(1) ? 60 : 0);

  const educationPercent = bundle.education.length > 0 ? 100 : done(2) ? 100 : 0;
  const experiencePercent = bundle.experience.length > 0 ? 100 : done(3) ? 100 : 0;
  const skillsPercent = bundle.skills.length >= 3 ? 100 : bundle.skills.length > 0 ? 50 : 0;
  const projectsPercent = bundle.projects.length > 0 ? 100 : done(5) ? 60 : 0;
  const prefsPercent = Math.min(
    100,
    (p?.preferredJobTitle ? 50 : 0) + (p?.preferredCategories.length ? 25 : 0) + (p?.preferredLocations.length || (p && p.preferredWorkplace !== "any") ? 25 : 0)
  );

  const values: Record<string, { percent: number; hint: string; doneOverride?: boolean }> = {
    personal: { percent: personalPercent, hint: "Add a headline, city and phone number" },
    education: { percent: educationPercent, hint: "Add at least one education entry" },
    experience: { percent: experiencePercent, hint: "Add experience or mark yourself as a fresher" },
    skills: { percent: skillsPercent, hint: "Add at least 3 skills" },
    projects: { percent: projectsPercent, hint: "Add a project (or skip this step)" },
    preferences: { percent: prefsPercent, hint: "Tell us your target role and preferences" },
  };

  const steps: CompletionStep[] = ONBOARDING_STEPS.map((s) => {
    const v = values[s.key];
    return {
      step: s.step,
      key: s.key,
      label: s.label,
      weight: s.weight,
      percent: v.percent,
      done: v.percent >= 60,
      hint: v.hint,
    };
  });

  const percent = Math.round(steps.reduce((acc, s) => acc + (s.percent * s.weight) / 100, 0));
  return { percent, steps };
}

export async function getProfileCompletion(db: DB, userId: string) {
  const bundle = await getProfileBundle(db, userId);
  const completion = profileCompletion(bundle);
  return { bundle, completion, needsOnboarding: !bundle.profile?.onboardingCompletedAt };
}

/** Used by the dashboard "skill gaps" widget: missing required skills across the user's top matches. */
export function topMissingSkills(missing: string[][], limit = 6): { skill: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const list of missing) for (const s of list) counts.set(s, (counts.get(s) ?? 0) + 1);
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([skill, count]) => ({ skill, count }));
}

export async function ensureProfile(db: DB, userId: string) {
  const existing = await db.select({ id: schema.candidateProfiles.id }).from(schema.candidateProfiles).where(and(eq(schema.candidateProfiles.userId, userId))).limit(1);
  if (existing[0]) return;
  await db.insert(schema.candidateProfiles).values({ userId });
}

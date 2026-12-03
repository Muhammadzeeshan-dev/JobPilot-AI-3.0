import { desc, eq, sql, and, ilike, or, inArray, gte, lte, isNull, count, type SQL } from "drizzle-orm";
import { getDb, schema, type DB } from "@/lib/db";
import { assessPakistanEligibility } from "@/lib/eligibility";
import { computeMatch, totalExperienceYears, type CandidateMatchProfile, type JobMatchProfile, type MatchResult } from "@/lib/matching";
import { canonicalSkill } from "@/lib/skills-taxonomy";
import { SALARY_BUCKETS, type JobQuery } from "@/lib/constants";
import { rankWithLocalTfidf, type TfidfJobResult } from "@/lib/ml-engine";

export type JobListRow = {
  job: typeof schema.jobs.$inferSelect;
  company: typeof schema.companies.$inferSelect;
  match: MatchResult | null;
  saved: boolean;
};

export const PAGE_SIZE = 10;

/** Builds the private candidate profile for rule-based fit and local lexical retrieval. */
export async function getCandidateMatchProfile(db: DB, userId: string): Promise<CandidateMatchProfile | null> {
  const [profile] = await db.select().from(schema.candidateProfiles).where(eq(schema.candidateProfiles.userId, userId)).limit(1);
  if (!profile) return null;
  const skillRows = await db
    .select({ name: schema.skills.name, level: schema.candidateSkills.level })
    .from(schema.candidateSkills)
    .innerJoin(schema.skills, eq(schema.candidateSkills.skillId, schema.skills.id))
    .where(eq(schema.candidateSkills.userId, userId));
  const [expRows, eduRows, projects, certifications] = await Promise.all([
    db.select({ title: schema.experience.title, description: schema.experience.description, startDate: schema.experience.startDate, endDate: schema.experience.endDate, isCurrent: schema.experience.isCurrent }).from(schema.experience).where(eq(schema.experience.userId, userId)),
    db.select({ degree: schema.education.degree, fieldOfStudy: schema.education.fieldOfStudy }).from(schema.education).where(eq(schema.education.userId, userId)),
    db.select({ title: schema.projects.title, description: schema.projects.description, technologies: schema.projects.technologies }).from(schema.projects).where(eq(schema.projects.userId, userId)),
    db.select({ name: schema.certifications.name }).from(schema.certifications).where(eq(schema.certifications.userId, userId)),
  ]);
  const educationLevel = degreeToLevel(eduRows.map((e) => e.degree));
  const text = [
    profile.headline,
    profile.bio,
    ...skillRows.map((s) => s.name),
    ...expRows.flatMap((e) => [e.title, e.description]),
    ...eduRows.flatMap((e) => [e.degree, e.fieldOfStudy]),
    ...projects.flatMap((p) => [p.title, p.description, ...p.technologies]),
    ...certifications.map((c) => c.name),
  ].filter(Boolean).join(" ");
  return {
    skills: skillRows.map((s) => ({ name: s.name, level: s.level })),
    experienceYears: totalExperienceYears(expRows),
    educationLevel,
    preferredWorkplace: profile.preferredWorkplace,
    preferredCategories: profile.preferredCategories,
    preferredJobTitle: profile.preferredJobTitle,
    preferredLocations: profile.preferredLocations,
    city: profile.city,
    text,
  };
}

export function degreeToLevel(degrees: string[]): "intermediate" | "bachelors" | "masters" | null {
  const has = (re: RegExp) => degrees.some((d) => re.test(d));
  if (has(/^(MS|MPhil|MBA|MCS|PhD|ME)/i)) return "masters";
  if (has(/^(BS|BE|BBA|BCS|ADP|BSSE|BSCS|BSEE)/i)) return "bachelors";
  if (has(/intermediate|a-levels|fsc|ics|dae/i)) return "intermediate";
  return degrees.length ? "bachelors" : null;
}

export function toJobMatchProfile(job: typeof schema.jobs.$inferSelect): JobMatchProfile {
  return {
    id: job.id,
    title: job.title,
    category: job.category,
    requiredSkills: job.requiredSkills,
    preferredSkills: job.preferredSkills,
    experienceMinYears: job.experienceMinYears,
    experienceMaxYears: job.experienceMaxYears,
    educationLevel: job.educationLevel ?? "any",
    workplace: job.workplace,
    locationCity: job.locationCity,
    locationCountry: job.locationCountry,
    pakEligibility: job.pakEligibility ?? "unknown",
    salaryMin: job.salaryMin,
    salaryMax: job.salaryMax,
    salaryCurrency: job.salaryCurrency,
  };
}

export function matchAll(candidate: CandidateMatchProfile | null, jobs: typeof schema.jobs.$inferSelect[]) {
  const map = new Map<string, MatchResult>();
  if (!candidate) return map;
  for (const job of jobs) {
    map.set(job.id, computeMatch(candidate, toJobMatchProfile(job)));
  }
  return map;
}

/** Filter + search + sort + paginate. Returns rows with match + saved state for the user. */
export async function listJobs(query: JobQuery, userId?: string): Promise<{ rows: JobListRow[]; total: number; page: number; totalPages: number }> {
  const db = await getDb();
  const conditions: Array<SQL | undefined> = [eq(schema.jobs.status, "published")];

  if (query.q) {
    const term = `%${query.q.replace(/[%_]/g, "\\$&")}%`;
    const q = ilike(schema.jobs.title, term);
    const c = ilike(schema.companies.name, term);
    const skills = sql`${schema.jobs.requiredSkills}::text[] @> ARRAY[${query.q}]::text[]`;
    const d = ilike(schema.jobs.description, term);
    conditions.push(or(q, c, d, skills) ?? sql`true`);
  }
  if (query.city) conditions.push(or(eq(schema.jobs.locationCity, query.city), ilike(schema.jobs.locationCity, `%${query.city}%`)) ?? sql`true`);
  if (query.category) conditions.push(eq(schema.jobs.category, query.category));
  if (query.workplace) conditions.push(eq(schema.jobs.workplace, query.workplace));
  if (query.type) conditions.push(eq(schema.jobs.employmentType, query.type));
  if (query.eligibility) conditions.push(eq(schema.jobs.pakEligibility, query.eligibility));
  if (query.featured) conditions.push(eq(schema.jobs.isFeatured, true));
  if (query.salary) {
    const bucket = SALARY_BUCKETS.find((b) => b.value === query.salary);
    if (bucket) {
      const parts: Array<SQL | undefined> = [or(gte(schema.jobs.salaryMax, bucket.min), isNull(schema.jobs.salaryMax))];
      if (bucket.max !== null) parts.push(lte(schema.jobs.salaryMin, bucket.max));
      conditions.push(and(...parts) ?? sql`true`);
    }
  }
  if (query.level) {
    const ranges: Record<string, [number, number | null]> = { fresher: [0, 1], junior: [1, 3], mid: [3, 6], senior: [6, null] };
    const [min, max] = ranges[query.level];
    conditions.push(lte(schema.jobs.experienceMinYears, min + 0.9));
    if (max !== null) conditions.push(or(sql`${schema.jobs.experienceMaxYears} >= ${min}`, isNull(schema.jobs.experienceMaxYears)) ?? sql`true`);
  }

  const where = and(...conditions);
  const base = db
    .select({ job: schema.jobs, company: schema.companies })
    .from(schema.jobs)
    .innerJoin(schema.companies, eq(schema.jobs.companyId, schema.companies.id))
    .where(where ?? sql`true`);

  let rows: Omit<JobListRow, "match" | "saved">[];
  if (query.sort === "salary") {
    rows = await base.orderBy(desc(sql`COALESCE(${schema.jobs.salaryMax}, 0)`), desc(schema.jobs.postedAt));
  } else if (query.sort === "recent") {
    rows = await base.orderBy(desc(schema.jobs.postedAt));
  } else {
    rows = await base.orderBy(desc(schema.jobs.isFeatured), desc(schema.jobs.postedAt));
  }

  let matchMap = new Map<string, MatchResult>();
  if (userId) {
    const profile = await getCandidateMatchProfile(db, userId);
    matchMap = matchAll(profile, rows.map((r) => r.job));
    if (query.sort === "relevance") {
      rows = [...rows].sort((a, b) => (matchMap.get(b.job.id)?.score ?? 0) - (matchMap.get(a.job.id)?.score ?? 0));
    }
  }

  const total = rows.length;
  const page = Math.max(1, Math.min(query.page, Math.max(1, Math.ceil(total / PAGE_SIZE))));
  const slice = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const savedIds = new Set<string>();
  if (userId && slice.length) {
    const saved = await db
      .select({ jobId: schema.savedJobs.jobId })
      .from(schema.savedJobs)
      .where(and(eq(schema.savedJobs.userId, userId), inArray(schema.savedJobs.jobId, slice.map((s) => s.job.id))));
    for (const s of saved) savedIds.add(s.jobId);
  }

  return {
    rows: slice.map((r) => ({ ...r, match: matchMap.get(r.job.id) ?? null, saved: savedIds.has(r.job.id) })),
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

export async function getJobBySlug(slug: string, userId?: string) {
  const db = await getDb();
  const [row] = await db
    .select({ job: schema.jobs, company: schema.companies, source: schema.jobSources })
    .from(schema.jobs)
    .leftJoin(schema.companies, eq(schema.jobs.companyId, schema.companies.id))
    .leftJoin(schema.jobSources, eq(schema.jobs.sourceId, schema.jobSources.id))
    .where(eq(schema.jobs.slug, slug))
    .limit(1);
  if (!row?.job) return null;
  let match: MatchResult | null = null;
  let saved = false;
  if (userId) {
    const profile = await getCandidateMatchProfile(db, userId);
    match = profile ? computeMatch(profile, toJobMatchProfile(row.job)) : null;
    const s = await db.select({ id: schema.savedJobs.id }).from(schema.savedJobs).where(and(eq(schema.savedJobs.userId, userId), eq(schema.savedJobs.jobId, row.job.id))).limit(1);
    saved = s.length > 0;
  }
  return {
    job: row.job,
    company: row.company ?? null,
    source: row.source ?? null,
    eligibility: assessPakistanEligibility(row.job),
    match,
    saved,
  };
}

export type JobDetail = NonNullable<Awaited<ReturnType<typeof getJobBySlug>>>;

export async function recordJobView(jobId: string, userId?: string) {
  const db = await getDb();
  await Promise.all([
    db.update(schema.jobs).set({ views: sql`${schema.jobs.views} + 1` }).where(eq(schema.jobs.id, jobId)),
    userId ? db.insert(schema.jobViews).values({ userId, jobId }) : Promise.resolve(),
  ]);
}

/** Recommended = published, Pakistan-eligible, scored by the matching engine, best first. */
export async function getRecommendedJobs(userId: string, limit = 12) {
  const db = await getDb();
  const profile = await getCandidateMatchProfile(db, userId);
  const rows = await db
    .select({ job: schema.jobs, company: schema.companies })
    .from(schema.jobs)
    .innerJoin(schema.companies, eq(schema.jobs.companyId, schema.companies.id))
    .where(and(eq(schema.jobs.status, "published"), sql`${schema.jobs.pakEligibility} <> 'not_eligible'`));
  const tfidfResults = profile?.text ? await rankWithLocalTfidf(profile.text, rows.map((r) => ({
    id: r.job.id,
    title: r.job.title,
    description: r.job.description,
    requiredSkills: r.job.requiredSkills,
    preferredSkills: r.job.preferredSkills,
  }))) : null;
  const scored = rows
    .map((r) => ({ ...r, match: profile ? computeMatch(profile, toJobMatchProfile(r.job)) : null, textRelevance: tfidfResults?.get(r.job.id) ?? null }))
    .sort((a, b) => {
      if (tfidfResults) return (b.textRelevance?.similarityPercent ?? 0) - (a.textRelevance?.similarityPercent ?? 0) || (b.match?.score ?? 0) - (a.match?.score ?? 0);
      return (b.match?.score ?? 0) - (a.match?.score ?? 0);
    });
  const saved = await db.select({ jobId: schema.savedJobs.jobId }).from(schema.savedJobs).where(eq(schema.savedJobs.userId, userId));
  const savedIds = new Set(saved.map((s) => s.jobId));
  return scored.slice(0, limit).map((r) => ({ ...r, saved: savedIds.has(r.job.id) }));
}

export async function getSavedJobs(userId: string) {
  const db = await getDb();
  const rows = await db
    .select({ job: schema.jobs, company: schema.companies, savedAt: schema.savedJobs.createdAt })
    .from(schema.savedJobs)
    .innerJoin(schema.jobs, eq(schema.savedJobs.jobId, schema.jobs.id))
    .innerJoin(schema.companies, eq(schema.jobs.companyId, schema.companies.id))
    .where(eq(schema.savedJobs.userId, userId))
    .orderBy(desc(schema.savedJobs.createdAt));
  const profile = await getCandidateMatchProfile(db, userId);
  return rows.map((r) => ({ ...r, match: profile ? computeMatch(profile, toJobMatchProfile(r.job)) : null }));
}

export async function getRecentlyViewed(userId: string, limit = 6) {
  const db = await getDb();
  const views = await db
    .select({ jobId: schema.jobViews.jobId, viewedAt: schema.jobViews.viewedAt })
    .from(schema.jobViews)
    .where(eq(schema.jobViews.userId, userId))
    .orderBy(desc(schema.jobViews.viewedAt))
    .limit(30);
  const ids = Array.from(new Set(views.map((v) => v.jobId))).slice(0, limit);
  if (!ids.length) return [];
  const rows = await db
    .select({ job: schema.jobs, company: schema.companies })
    .from(schema.jobs)
    .innerJoin(schema.companies, eq(schema.jobs.companyId, schema.companies.id))
    .where(inArray(schema.jobs.id, ids));
  return rows;
}

export async function getSimilarJobs(job: typeof schema.jobs.$inferSelect, limit = 4) {
  const db = await getDb();
  const rows = await db
    .select({ job: schema.jobs, company: schema.companies })
    .from(schema.jobs)
    .innerJoin(schema.companies, eq(schema.jobs.companyId, schema.companies.id))
    .where(and(eq(schema.jobs.status, "published"), sql`${schema.jobs.id} <> ${job.id}`))
    .orderBy(desc(schema.jobs.postedAt))
    .limit(200);
  const targetSkills = new Set(job.requiredSkills.map(canonicalSkill));
  return rows
    .map((r) => {
      const overlap = r.job.requiredSkills.map(canonicalSkill).filter((s) => targetSkills.has(s)).length;
      const cat = r.job.category === job.category ? 2 : 0;
      return { ...r, rank: overlap + cat };
    })
    .sort((a, b) => b.rank - a.rank)
    .filter((r) => r.rank > 0)
    .slice(0, limit);
}

export async function getPlatformStats() {
  const db = await getDb();
  const [[jobs], [companies], [users]] = await Promise.all([
    db.select({ value: count() }).from(schema.jobs).where(eq(schema.jobs.status, "published")),
    db.select({ value: count() }).from(schema.companies),
    db.select({ value: count() }).from(schema.users).where(eq(schema.users.role, "candidate")),
  ]);
  return { jobs: Number(jobs.value), companies: Number(companies.value), candidates: Number(users.value) };
}

export async function getFeaturedJobs(limit = 6) {
  const db = await getDb();
  const featured = await db
    .select({ job: schema.jobs, company: schema.companies })
    .from(schema.jobs)
    .innerJoin(schema.companies, eq(schema.jobs.companyId, schema.companies.id))
    .where(and(eq(schema.jobs.status, "published"), eq(schema.jobs.isFeatured, true)))
    .orderBy(desc(schema.jobs.postedAt))
    .limit(limit);
  if (featured.length >= limit) return featured;
  const recent = await db
    .select({ job: schema.jobs, company: schema.companies })
    .from(schema.jobs)
    .innerJoin(schema.companies, eq(schema.jobs.companyId, schema.companies.id))
    .where(and(eq(schema.jobs.status, "published"), eq(schema.jobs.isFeatured, false)))
    .orderBy(desc(schema.jobs.postedAt))
    .limit(limit - featured.length);
  return [...featured, ...recent];
}

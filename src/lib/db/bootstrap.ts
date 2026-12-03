import { count, eq, inArray } from "drizzle-orm";
import { hashPassword } from "@/lib/password";
import { SKILL_TAXONOMY, canonicalSkill } from "@/lib/skills-taxonomy";
import { slugify } from "@/lib/utils";
import { schema, type DB } from "./index";
import { SEED_COMPANIES, SEED_JOBS } from "./seed-data";

export const DEV_ADMIN_EMAIL = "admin@jobpilot.pk";
export const DEV_ADMIN_PASSWORD = "Admin@12345";
export const DEV_DEMO_EMAIL = "candidate@jobpilot.pk";
export const DEV_DEMO_PASSWORD = "Candidate@123";

/**
 * Runs after migrations on startup. Idempotent:
 *  1. Loads the master skill taxonomy
 *  2. Guarantees at least one admin exists
 *  3. Seeds clearly-labelled sample companies/jobs on an empty database (dev by default)
 *  4. Creates a demo candidate (development only) so the dashboard can be explored instantly
 */
export async function bootstrapDatabase(db: DB) {
  await ensureSkills(db);
  await ensureAdmin(db);

  const [{ value: jobCount }] = await db.select({ value: count() }).from(schema.jobs);
  const wantSeed =
    process.env.SEED_SAMPLE_DATA === "true" ||
    (process.env.NODE_ENV !== "production" && process.env.SEED_SAMPLE_DATA !== "false");

  if (Number(jobCount) === 0 && wantSeed) {
    const inserted = await seedJobs(db);
    console.log(`[db] seeded ${inserted.companies} sample companies and ${inserted.jobs} sample jobs`);
    if (process.env.NODE_ENV !== "production" && process.env.SEED_DEMO_USER !== "false") {
      await seedDemoCandidate(db);
      console.log(`[db] demo candidate ready: ${DEV_DEMO_EMAIL} / ${DEV_DEMO_PASSWORD}`);
    }
  }
}

/* ───────────────────────── skills ───────────────────────── */

async function ensureSkills(db: DB) {
  const existing = await db.select({ name: schema.skills.name }).from(schema.skills);
  const have = new Set(existing.map((s) => s.name));
  const missing = SKILL_TAXONOMY.filter((s) => !have.has(s.name));
  if (missing.length) {
    await db.insert(schema.skills).values(missing.map((s) => ({ name: s.name, category: s.category, aliases: s.aliases ?? [] })));
  }
}

/** Returns a name → id map for the requested skills, creating unknown ones as "Other". */
export async function resolveSkillIds(db: DB, names: string[]): Promise<Map<string, string>> {
  const canonical = Array.from(new Set(names.map(canonicalSkill)));
  const rows = await db.select({ id: schema.skills.id, name: schema.skills.name }).from(schema.skills);
  const byName = new Map(rows.map((r) => [r.name, r.id]));
  const missing = canonical.filter((n) => !byName.has(n));
  if (missing.length) {
    const inserted = await db
      .insert(schema.skills)
      .values(missing.map((name) => ({ name, category: "Other", aliases: [] })))
      .returning({ id: schema.skills.id, name: schema.skills.name });
    for (const r of inserted) byName.set(r.name, r.id);
  }
  const map = new Map<string, string>();
  for (const n of names) {
    const c = canonicalSkill(n);
    const id = byName.get(c);
    if (id) map.set(n, id);
  }
  return map;
}

/* ───────────────────────── admin ───────────────────────── */

async function ensureAdmin(db: DB) {
  const [row] = await db
    .select({ value: count() })
    .from(schema.users)
    .where(eq(schema.users.role, "admin"));
  if (Number(row?.value ?? 0) > 0) return;

  const email = (process.env.ADMIN_EMAIL ?? DEV_ADMIN_EMAIL).toLowerCase();
  const isProd = process.env.NODE_ENV === "production";
  const password = process.env.ADMIN_PASSWORD ?? (isProd ? randomPassword() : DEV_ADMIN_PASSWORD);
  const existing = await db.select({ id: schema.users.id, role: schema.users.role }).from(schema.users).where(eq(schema.users.email, email)).limit(1);
  if (existing[0]) {
    await db.update(schema.users).set({ role: "admin" }).where(eq(schema.users.id, existing[0].id));
    return;
  }
  await db.insert(schema.users).values({
    email,
    name: "JobPilot Admin",
    passwordHash: await hashPassword(password),
    role: "admin",
    emailVerifiedAt: new Date(),
  });
  console.log(`[db] admin created → ${email}${isProd ? " (password from ADMIN_PASSWORD or generated below)" : ` / ${password}`}`);
  if (isProd && !process.env.ADMIN_PASSWORD) {
    console.log(`[db] GENERATED ADMIN PASSWORD (shown once): ${password}`);
  }
}

function randomPassword(): string {
  const bytes = Buffer.alloc(18);
  require("node:crypto").randomFillSync(bytes);
  return `Jp!${bytes.toString("base64url")}9a`;
}

/* ───────────────────────── sample jobs ───────────────────────── */

async function seedJobs(db: DB) {
  const [source] = await db
    .insert(schema.jobSources)
    .values({
      name: "JobPilot sample data",
      type: "seed",
      description: "Fictional companies and vacancies used to demonstrate the platform. Not real openings.",
      isActive: true,
    })
    .returning({ id: schema.jobSources.id });

  const companies = await db
    .insert(schema.companies)
    .values(SEED_COMPANIES.map((c) => ({ name: c.name, slug: slugify(c.name), industry: c.industry, location: c.location, description: c.description })))
    .returning({ id: schema.companies.id, name: schema.companies.name });
  const companyIds = new Map(companies.map((c) => [c.name, c.id]));

  const allSkillNames = SEED_JOBS.flatMap((j) => [...j.required, ...j.preferred]);
  const skillIds = await resolveSkillIds(db, allSkillNames);

  const now = Date.now();
  const DAY = 86_400_000;
  const rows = SEED_JOBS.map((j, idx) => {
    const company = SEED_COMPANIES.find((c) => c.name === j.company)!;
    const postedAt = new Date(now - j.daysAgo * DAY - idx * 60_000);
    const slug = `${slugify(j.title)}-${slugify(j.company)}`;
    return {
      row: {
        companyId: companyIds.get(j.company)!,
        sourceId: source.id,
        title: j.title,
        slug,
        category: j.category,
        description: j.summary.join("\n\n"),
        responsibilities: j.responsibilities,
        requiredSkills: j.required,
        preferredSkills: j.preferred,
        experienceMinYears: j.minYears,
        experienceMaxYears: j.maxYears ?? null,
        educationLevel: j.education,
        educationField: j.educationField ?? null,
        employmentType: j.type,
        workplace: j.workplace,
        locationCity: j.city ?? null,
        locationCountry: j.country ?? "PK",
        salaryMin: j.salaryMin ?? null,
        salaryMax: j.salaryMax ?? null,
        salaryCurrency: j.currency ?? "PKR",
        salaryPeriod: j.period ?? "monthly",
        deadline: new Date(postedAt.getTime() + 35 * DAY),
        postedAt,
        expiresAt: new Date(postedAt.getTime() + 45 * DAY),
        applyUrl: `https://example.com/careers/${slug}`,
        sourceUrl: null,
        status: "published" as const,
        isFeatured: Boolean(j.featured),
        pakEligibility: j.pak,
        pakEvidence: j.evidence ?? (j.pak === "confirmed" ? "Position is located in Pakistan." : null),
        remoteRegions: j.remoteRegions ?? [],
        workAuthRestriction: j.workAuth ?? null,
        visaSponsorship: j.visa ?? "unknown",
        lastCheckedAt: postedAt,
      },
      company,
      required: j.required,
      preferred: j.preferred,
    };
  });

  const inserted = await db
    .insert(schema.jobs)
    .values(rows.map((r) => r.row))
    .returning({ id: schema.jobs.id, slug: schema.jobs.slug });
  const bySlug = new Map(inserted.map((j) => [j.slug, j.id]));

  const jobSkillRows = rows.flatMap((r) => [
    ...r.required.map((name) => ({ jobId: bySlug.get(r.row.slug)!, skillId: skillIds.get(name)!, importance: "required" as const })),
    ...r.preferred.map((name) => ({ jobId: bySlug.get(r.row.slug)!, skillId: skillIds.get(name)!, importance: "preferred" as const })),
  ]);
  // dedupe (a skill can appear in both lists of the same job)
  const seen = new Set<string>();
  const unique = jobSkillRows.filter((r) => {
    if (!r.skillId) return false;
    const key = `${r.jobId}:${r.skillId}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  await db.insert(schema.jobSkills).values(unique);

  return { companies: companies.length, jobs: inserted.length };
}

/* ───────────────────────── demo candidate (development only) ───────────────────────── */

async function seedDemoCandidate(db: DB) {
  const existing = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.email, DEV_DEMO_EMAIL)).limit(1);
  if (existing[0]) return;

  const [user] = await db
    .insert(schema.users)
    .values({
      email: DEV_DEMO_EMAIL,
      name: "Ayesha Khan",
      passwordHash: await hashPassword(DEV_DEMO_PASSWORD),
      role: "candidate",
      emailVerifiedAt: new Date(),
      lastLoginAt: new Date(),
    })
    .returning({ id: schema.users.id });
  const uid = user.id;

  await db.insert(schema.candidateProfiles).values({
    userId: uid,
    headline: "Frontend Developer (React)",
    phone: "+92 300 1234567",
    city: "Lahore",
    province: "Punjab",
    bio: "Computer Science graduate from COMSATS Lahore. I enjoy turning Figma files into fast, accessible interfaces and have shipped three production React apps.",
    githubUrl: "https://github.com/example",
    linkedinUrl: "https://www.linkedin.com/in/example",
    portfolioUrl: "https://example.com",
    preferredJobTitle: "Frontend Developer",
    preferredSalaryMin: 120000,
    preferredSalaryMax: 220000,
    preferredWorkplace: "hybrid",
    preferredLocations: ["Lahore", "Remote (Pakistan)"],
    preferredCategories: ["frontend", "software-engineering"],
    experienceLevel: "junior",
    willingToRelocate: true,
    onboardingCompletedAt: new Date(),
  });

  await db.insert(schema.education).values({
    userId: uid,
    degree: "BS",
    fieldOfStudy: "Computer Science",
    institution: "COMSATS University Islamabad, Lahore Campus",
    startYear: 2021,
    endYear: 2025,
    grade: "3.4 CGPA",
    isCurrent: false,
  });

  await db.insert(schema.experience).values([
    {
      userId: uid,
      title: "Frontend Developer Intern",
      company: "Karwaan Labs",
      employmentType: "internship",
      location: "Lahore",
      startDate: "2024-06",
      endDate: "2024-09",
      isCurrent: false,
      description: "Built reusable React components for a client dashboard, improved Lighthouse performance from 62 to 91, and wrote Jest tests for the checkout flow.",
    },
    {
      userId: uid,
      title: "Freelance Web Developer",
      company: "Self-employed",
      employmentType: "freelance",
      location: "Remote",
      startDate: "2023-03",
      endDate: null,
      isCurrent: true,
      description: "Delivered marketing sites and small web apps for local businesses using React, Next.js and Tailwind CSS.",
    },
  ]);

  const skillNames: Array<[string, "beginner" | "intermediate" | "advanced" | "expert"]> = [
    ["HTML", "advanced"],
    ["CSS", "advanced"],
    ["JavaScript", "intermediate"],
    ["React", "intermediate"],
    ["TypeScript", "beginner"],
    ["Tailwind CSS", "intermediate"],
    ["Git", "intermediate"],
    ["Node.js", "beginner"],
    ["REST APIs", "beginner"],
    ["Communication", "advanced"],
    ["Problem Solving", "intermediate"],
    ["English Proficiency", "advanced"],
    ["Urdu", "advanced"],
  ];
  const skills = await db.select({ id: schema.skills.id, name: schema.skills.name }).from(schema.skills);
  const idByName = new Map(skills.map((s) => [s.name, s.id]));
  await db.insert(schema.candidateSkills).values(
    skillNames
      .filter(([name]) => idByName.has(canonicalSkill(name)))
      .map(([name, level]) => ({ userId: uid, skillId: idByName.get(canonicalSkill(name))!, level }))
  );

  await db.insert(schema.projects).values([
    {
      userId: uid,
      title: "Campus Event Hub",
      description: "A Next.js app for discovering and registering for university events. Used by 2,000+ students in its first semester.",
      link: "https://example.com/projects/campus-event-hub",
      technologies: ["Next.js", "React", "Tailwind CSS", "PostgreSQL"],
      startDate: "2024-01",
      endDate: "2024-05",
    },
    {
      userId: uid,
      title: "Expense Tracker PWA",
      description: "Offline-first expense tracker with charts and category budgets, built with React and IndexedDB.",
      link: "https://example.com/projects/expense-tracker",
      technologies: ["React", "TypeScript", "Chart.js"],
      startDate: "2023-08",
      endDate: "2023-11",
    },
  ]);

  await db.insert(schema.userSettings).values({ userId: uid });

  // A few saved jobs, applications and an upcoming interview so the tracker is explorable.
  const jobs = await db
    .select({ id: schema.jobs.id, title: schema.jobs.title, companyId: schema.jobs.companyId })
    .from(schema.jobs)
    .where(inArray(schema.jobs.title, ["Frontend Developer (React)", "Frontend Developer", "Junior Frontend Developer", "Full Stack Developer (MERN)", "Junior Full Stack Developer"]));
  const companyRows = await db.select({ id: schema.companies.id, name: schema.companies.name }).from(schema.companies);
  const companyName = new Map(companyRows.map((c) => [c.id, c.name]));
  const findJob = (title: string) => jobs.find((j) => j.title === title);

  const saved = [findJob("Frontend Developer"), findJob("Full Stack Developer (MERN)")].filter(Boolean);
  if (saved.length) {
    await db.insert(schema.savedJobs).values(saved.map((j) => ({ userId: uid, jobId: j!.id })));
  }

  const applied = findJob("Frontend Developer (React)");
  const planned = findJob("Junior Frontend Developer");
  const third = findJob("Junior Full Stack Developer");
  const now = Date.now();
  const appsToInsert = [
    applied && {
      jobId: applied.id,
      companyName: companyName.get(applied.companyId)!,
      jobTitle: applied.title,
      status: "interview" as const,
      appliedAt: new Date(now - 9 * 86_400_000),
      interviewAt: new Date(now + 26 * 3_600_000),
      notes: "Applied via company careers page. HR called to schedule a technical round.",
      source: "jobpilot" as const,
    },
    planned && {
      jobId: planned.id,
      companyName: companyName.get(planned.companyId)!,
      jobTitle: planned.title,
      status: "applied" as const,
      appliedAt: new Date(now - 3 * 86_400_000),
      followUpAt: new Date(now + 4 * 86_400_000),
      notes: "Sent CV through the careers portal. Follow up if no reply in a week.",
      source: "jobpilot" as const,
    },
    third && {
      jobId: third.id,
      companyName: companyName.get(third.companyId)!,
      jobTitle: third.title,
      status: "planned" as const,
      notes: "Need to tailor CV for this one before applying.",
      source: "jobpilot" as const,
    },
  ].filter(Boolean);
  if (appsToInsert.length) {
    const apps = await db.insert(schema.applications).values(appsToInsert.map((a) => ({ userId: uid, ...a! }))).returning({ id: schema.applications.id, status: schema.applications.status, jobTitle: schema.applications.jobTitle, companyName: schema.applications.companyName, interviewAt: schema.applications.interviewAt });
    await db.insert(schema.applicationEvents).values(apps.map((a) => ({ applicationId: a.id, fromStatus: null, toStatus: a.status, note: "Application created" })));
    const interviewApp = apps.find((a) => a.status === "interview");
    if (interviewApp?.interviewAt) {
      await db.insert(schema.interviews).values({
        userId: uid,
        applicationId: interviewApp.id,
        jobTitle: interviewApp.jobTitle,
        companyName: interviewApp.companyName,
        scheduledAt: interviewApp.interviewAt,
        type: "technical",
        locationOrLink: "Google Meet (link shared by HR)",
        contactPerson: "Mahnoor (Talent Acquisition)",
        notes: "Prepare: React hooks, performance optimisation, a small live-coding task.",
      });
    }
  }

  await db.insert(schema.notifications).values([
    { userId: uid, type: "interview_reminder", title: "Technical interview in 2 days", body: "Baithak Commerce — Frontend Developer (React). Review the job description and prep notes.", link: "/interviews" },
    { userId: uid, type: "new_match", title: "8 new jobs match your profile", body: "Including Frontend Developer roles in Lahore and Karachi.", link: "/jobs/recommended" },
    { userId: uid, type: "application_reminder", title: "Follow-up due for TaleemEd", body: "You planned to follow up on Junior Frontend Developer.", link: "/applications" },
  ]);

}


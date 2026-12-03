import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  real,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

/* ───────────────────────── helpers ───────────────────────── */

const id = () => uuid("id").defaultRandom().primaryKey();
const createdAt = () => timestamp("created_at", { withTimezone: true }).defaultNow().notNull();
const updatedAt = () => timestamp("updated_at", { withTimezone: true }).defaultNow().notNull();
const strArray = (name: string) => text(name).array().notNull().default(sql`'{}'::text[]`);

export type Role = "candidate" | "admin";
export type UserStatus = "active" | "suspended";

/* ───────────────────────── accounts ───────────────────────── */

export const users = pgTable("users", {
  id: id(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: text("name").notNull(),
  role: text("role", { enum: ["candidate", "admin"] }).default("candidate").notNull(),
  status: text("status", { enum: ["active", "suspended"] }).default("active").notNull(),
  emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
  avatarUrl: text("avatar_url"),
  suspendedReason: text("suspended_reason"),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const sessions = pgTable(
  "sessions",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    userAgent: text("user_agent"),
    ip: text("ip"),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).defaultNow().notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)]
);

export const verificationTokens = pgTable(
  "verification_tokens",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    purpose: text("purpose", { enum: ["verify_email", "reset_password"] }).notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("verification_tokens_user_idx").on(t.userId, t.purpose)]
);

/* Rate limiting counters (works across serverless instances) */
export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull().default(0),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
});

/* Dev-only outbox so verification/reset emails can be read without a mail provider */
export const emailOutbox = pgTable("email_outbox", {
  id: id(),
  toEmail: text("to_email").notNull(),
  subject: text("subject").notNull(),
  html: text("html").notNull(),
  createdAt: createdAt(),
});

/* ───────────────────────── candidate profile ───────────────────────── */

export type ExperienceLevel = "fresher" | "junior" | "mid" | "senior";
export type Workplace = "remote" | "hybrid" | "onsite" | "any";

export const candidateProfiles = pgTable("candidate_profiles", {
  id: id(),
  userId: uuid("user_id")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),
  headline: text("headline"),
  phone: text("phone"),
  city: text("city"),
  province: text("province"),
  bio: text("bio"),
  githubUrl: text("github_url"),
  linkedinUrl: text("linkedin_url"),
  portfolioUrl: text("portfolio_url"),
  preferredJobTitle: text("preferred_job_title"),
  preferredSalaryMin: integer("preferred_salary_min"),
  preferredSalaryMax: integer("preferred_salary_max"),
  preferredWorkplace: text("preferred_workplace", { enum: ["any", "remote", "hybrid", "onsite"] })
    .default("any")
    .notNull(),
  preferredLocations: strArray("preferred_locations"),
  preferredCategories: strArray("preferred_categories"),
  experienceLevel: text("experience_level", { enum: ["fresher", "junior", "mid", "senior"] })
    .default("fresher")
    .notNull(),
  willingToRelocate: boolean("willing_to_relocate").default(false).notNull(),
  jobAlertsEnabled: boolean("job_alerts_enabled").default(true).notNull(),
  aiConsent: boolean("ai_consent").default(false).notNull(),
  completedSteps: integer("completed_steps").array().notNull().default(sql`'{}'::integer[]`),
  onboardingCompletedAt: timestamp("onboarding_completed_at", { withTimezone: true }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const education = pgTable(
  "education",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    degree: text("degree").notNull(),
    fieldOfStudy: text("field_of_study"),
    institution: text("institution").notNull(),
    startYear: integer("start_year"),
    endYear: integer("end_year"),
    grade: text("grade"),
    isCurrent: boolean("is_current").default(false).notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("education_user_idx").on(t.userId)]
);

export const experience = pgTable(
  "experience",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    company: text("company").notNull(),
    employmentType: text("employment_type", {
      enum: ["full_time", "part_time", "contract", "internship", "freelance"],
    }).default("full_time"),
    location: text("location"),
    startDate: text("start_date").notNull(), // YYYY-MM
    endDate: text("end_date"), // YYYY-MM
    isCurrent: boolean("is_current").default(false).notNull(),
    description: text("description"),
    createdAt: createdAt(),
  },
  (t) => [index("experience_user_idx").on(t.userId)]
);

export const skills = pgTable("skills", {
  id: id(),
  name: text("name").notNull().unique(),
  category: text("category").notNull().default("Other"),
  aliases: strArray("aliases"),
  isActive: boolean("is_active").default(true).notNull(),
  isApproved: boolean("is_approved").default(true).notNull(),
  createdAt: createdAt(),
});

export const candidateSkills = pgTable(
  "candidate_skills",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    skillId: uuid("skill_id")
      .notNull()
      .references(() => skills.id, { onDelete: "cascade" }),
    level: text("level", { enum: ["beginner", "intermediate", "advanced", "expert"] })
      .default("intermediate")
      .notNull(),
    yearsOfExperience: real("years_of_experience"),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("candidate_skills_unique").on(t.userId, t.skillId)]
);

export const projects = pgTable(
  "projects",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description"),
    link: text("link"),
    technologies: strArray("technologies"),
    startDate: text("start_date"),
    endDate: text("end_date"),
    createdAt: createdAt(),
  },
  (t) => [index("projects_user_idx").on(t.userId)]
);

export const certifications = pgTable(
  "certifications",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    issuer: text("issuer"),
    issueDate: text("issue_date"),
    credentialUrl: text("credential_url"),
    createdAt: createdAt(),
  },
  (t) => [index("certifications_user_idx").on(t.userId)]
);

export const languages = pgTable(
  "languages",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    proficiency: text("proficiency", { enum: ["basic", "conversational", "fluent", "native"] })
      .default("conversational")
      .notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("languages_user_idx").on(t.userId)]
);

/* ───────────────────────── jobs ───────────────────────── */

export const companies = pgTable("companies", {
  id: id(),
  name: text("name").notNull().unique(),
  slug: text("slug").notNull().unique(),
  logoUrl: text("logo_url"),
  website: text("website"),
  industry: text("industry"),
  description: text("description"),
  location: text("location"),
  createdAt: createdAt(),
});

export const jobSources = pgTable("job_sources", {
  id: id(),
  name: text("name").notNull(),
  type: text("type", { enum: ["admin", "api", "career_page", "provider", "seed"] }).notNull(),
  url: text("url"),
  description: text("description"),
  apiKeyHash: text("api_key_hash"),
  isActive: boolean("is_active").default(true).notNull(),
  lastFetchedAt: timestamp("last_fetched_at", { withTimezone: true }),
  createdAt: createdAt(),
});

export type PakEligibility = "confirmed" | "likely" | "unknown" | "not_eligible";
export type JobStatus = "draft" | "published" | "archived";

export const jobs = pgTable(
  "jobs",
  {
    id: id(),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "restrict" }),
    sourceId: uuid("source_id").references(() => jobSources.id, { onDelete: "set null" }),
    externalId: text("external_id"),
    title: text("title").notNull(),
    slug: text("slug").notNull(),
    category: text("category").notNull(),
    description: text("description").notNull(),
    responsibilities: strArray("responsibilities"),
    requiredSkills: strArray("required_skills"),
    preferredSkills: strArray("preferred_skills"),
    experienceMinYears: real("experience_min_years").default(0).notNull(),
    experienceMaxYears: real("experience_max_years"),
    educationLevel: text("education_level", {
      enum: ["any", "intermediate", "bachelors", "masters"],
    }).default("bachelors"),
    educationField: text("education_field"),
    employmentType: text("employment_type", {
      enum: ["full_time", "part_time", "contract", "internship"],
    }).default("full_time"),
    workplace: text("workplace", { enum: ["remote", "hybrid", "onsite"] }).default("onsite"),
    locationCity: text("location_city"),
    locationCountry: text("location_country").default("PK"),
    salaryMin: integer("salary_min"),
    salaryMax: integer("salary_max"),
    salaryCurrency: text("salary_currency").default("PKR"),
    salaryPeriod: text("salary_period", { enum: ["monthly", "yearly", "hourly"] }).default("monthly"),
    deadline: timestamp("deadline", { withTimezone: true }),
    postedAt: timestamp("posted_at", { withTimezone: true }).defaultNow().notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    applyUrl: text("apply_url"),
    sourceUrl: text("source_url"),
    applicationEmail: text("application_email"),
    status: text("status", { enum: ["draft", "published", "archived"] }).default("published"),
    isFeatured: boolean("is_featured").default(false).notNull(),
    views: integer("views").default(0).notNull(),
    // Pakistan eligibility intelligence
    pakEligibility: text("pak_eligibility", {
      enum: ["confirmed", "likely", "unknown", "not_eligible"],
    }).default("unknown"),
    pakEvidence: text("pak_evidence"),
    remoteRegions: strArray("remote_regions"),
    workAuthRestriction: text("work_auth_restriction"),
    visaSponsorship: text("visa_sponsorship", { enum: ["offered", "not_offered", "unknown"] }).default(
      "unknown"
    ),
    lastCheckedAt: timestamp("last_checked_at", { withTimezone: true }),
    lastCheckedBy: uuid("last_checked_by"),
    createdBy: uuid("created_by"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("jobs_status_posted_idx").on(t.status, t.postedAt),
    index("jobs_category_idx").on(t.category),
    index("jobs_company_idx").on(t.companyId),
    index("jobs_pak_eligibility_idx").on(t.pakEligibility),
  ]
);

export const jobSkills = pgTable(
  "job_skills",
  {
    id: id(),
    jobId: uuid("job_id")
      .notNull()
      .references(() => jobs.id, { onDelete: "cascade" }),
    skillId: uuid("skill_id")
      .notNull()
      .references(() => skills.id, { onDelete: "cascade" }),
    importance: text("importance", { enum: ["required", "preferred"] }).default("required"),
  },
  (t) => [uniqueIndex("job_skills_unique").on(t.jobId, t.skillId)]
);

export const savedJobs = pgTable(
  "saved_jobs",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    jobId: uuid("job_id")
      .notNull()
      .references(() => jobs.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("saved_jobs_unique").on(t.userId, t.jobId)]
);

export const jobViews = pgTable(
  "job_views",
  {
    id: id(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
    jobId: uuid("job_id")
      .notNull()
      .references(() => jobs.id, { onDelete: "cascade" }),
    viewedAt: timestamp("viewed_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("job_views_user_idx").on(t.userId, t.viewedAt)]
);

export const jobAlerts = pgTable(
  "job_alerts",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    keywords: strArray("keywords"),
    category: text("category"),
    locations: strArray("locations"),
    workplace: text("workplace", { enum: ["any", "remote", "hybrid", "onsite"] }).default("any"),
    minSalary: integer("min_salary"),
    isActive: boolean("is_active").default(true).notNull(),
    lastNotifiedAt: timestamp("last_notified_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("job_alerts_user_idx").on(t.userId)]
);

/* ───────────────────────── resumes ───────────────────────── */

export type ResumeSection = {
  id: string;
  type: "summary" | "experience" | "education" | "skills" | "projects" | "certifications" | "languages";
  visible: boolean;
};

export type ResumeContent = {
  template: "classic" | "modern" | "minimal" | "compact";
  accentColor: string;
  sections: ResumeSection[];
  summary: string;
  profile?: { name: string; email: string; phone: string; city: string; headline: string };
  education?: Array<{ degree: string; field: string; institution: string; years: string }>;
  experience?: Array<{ title: string; company: string; dates: string; description: string }>;
  skills?: string[];
  projects?: Array<{ title: string; description: string; technologies: string[]; link: string }>;
  certifications?: Array<{ name: string; issuer: string; date: string }>;
  languages?: Array<{ name: string; proficiency: string }>;
};

export const resumes = pgTable(
  "resumes",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    kind: text("kind", { enum: ["uploaded", "builder"] }).default("builder"),
    fileName: text("file_name"),
    fileKey: text("file_key"),
    fileSize: integer("file_size"),
    mimeType: text("mime_type"),
    status: text("status", { enum: ["processing", "ready", "failed"] }).default("ready"),
    parsedData: jsonb("parsed_data").$type<Record<string, unknown>>(),
    isDefault: boolean("is_default").default(false).notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("resumes_user_idx").on(t.userId)]
);

export const resumeVersions = pgTable(
  "resume_versions",
  {
    id: id(),
    resumeId: uuid("resume_id")
      .notNull()
      .references(() => resumes.id, { onDelete: "cascade" }),
    versionNumber: integer("version_number").notNull(),
    content: jsonb("content").$type<ResumeContent>().notNull(),
    plainText: text("plain_text"),
    createdAt: createdAt(),
  },
  (t) => [index("resume_versions_resume_idx").on(t.resumeId)]
);

export type AtsBreakdown = {
  formatting: number;
  skillsCoverage: number;
  experience: number;
  keywordRelevance: number;
  contact: number;
  education: number;
};

export const resumeAnalyses = pgTable(
  "resume_analyses",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    resumeId: uuid("resume_id")
      .notNull()
      .references(() => resumes.id, { onDelete: "cascade" }),
    resumeVersionId: uuid("resume_version_id").references(() => resumeVersions.id, {
      onDelete: "set null",
    }),
    jobId: uuid("job_id").references(() => jobs.id, { onDelete: "set null" }),
    overallScore: integer("overall_score").notNull(),
    breakdown: jsonb("breakdown").$type<AtsBreakdown>().notNull(),
    missingKeywords: strArray("missing_keywords"),
    matchedKeywords: strArray("matched_keywords"),
    suggestions: jsonb("suggestions").$type<Array<{ title: string; detail: string; severity: "high" | "medium" | "low" }>>(),
    createdAt: createdAt(),
  },
  (t) => [index("resume_analyses_user_idx").on(t.userId, t.createdAt)]
);

export const coverLetters = pgTable(
  "cover_letters",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    jobId: uuid("job_id").references(() => jobs.id, { onDelete: "set null" }),
    companyName: text("company_name"),
    jobTitle: text("job_title"),
    kind: text("kind", { enum: ["cover_letter", "recruiter_email", "follow_up", "linkedin", "intro"] })
      .default("cover_letter"),
    content: text("content").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("cover_letters_user_idx").on(t.userId)]
);

/* ───────────────────────── applications ───────────────────────── */

export type ApplicationStatus =
  | "planned"
  | "applied"
  | "assessment"
  | "interview"
  | "offer"
  | "rejected"
  | "withdrawn";

export const applications = pgTable(
  "applications",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    jobId: uuid("job_id").references(() => jobs.id, { onDelete: "set null" }),
    resumeId: uuid("resume_id").references(() => resumes.id, { onDelete: "set null" }),
    companyName: text("company_name").notNull(),
    jobTitle: text("job_title").notNull(),
    jobUrl: text("job_url"),
    status: text("status", {
      enum: ["planned", "applied", "assessment", "interview", "offer", "rejected", "withdrawn"],
    })
      .default("planned")
      .notNull(),
    source: text("source", { enum: ["jobpilot", "manual"] }).default("manual"),
    appliedAt: timestamp("applied_at", { withTimezone: true }),
    interviewAt: timestamp("interview_at", { withTimezone: true }),
    followUpAt: timestamp("follow_up_at", { withTimezone: true }),
    salaryOffered: integer("salary_offered"),
    salaryCurrency: text("salary_currency").default("PKR"),
    notes: text("notes"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("applications_user_idx").on(t.userId, t.updatedAt),
    index("applications_status_idx").on(t.userId, t.status),
  ]
);

export const applicationEvents = pgTable(
  "application_events",
  {
    id: id(),
    applicationId: uuid("application_id")
      .notNull()
      .references(() => applications.id, { onDelete: "cascade" }),
    fromStatus: text("from_status"),
    toStatus: text("to_status").notNull(),
    note: text("note"),
    createdAt: createdAt(),
  },
  (t) => [index("application_events_app_idx").on(t.applicationId, t.createdAt)]
);

export const interviews = pgTable(
  "interviews",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    applicationId: uuid("application_id").references(() => applications.id, { onDelete: "cascade" }),
    jobTitle: text("job_title").notNull(),
    companyName: text("company_name").notNull(),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }).notNull(),
    type: text("type", { enum: ["phone", "video", "onsite", "technical", "hr", "panel"] })
      .default("video"),
    locationOrLink: text("location_or_link"),
    contactPerson: text("contact_person"),
    notes: text("notes"),
    status: text("status", { enum: ["scheduled", "completed", "cancelled"] })
      .default("scheduled")
      .notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("interviews_user_idx").on(t.userId, t.scheduledAt)]
);

/* ───────────────────────── career development ───────────────────────── */

export const careerRoadmaps = pgTable(
  "career_roadmaps",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    targetRole: text("target_role").notNull(),
    currentSkills: jsonb("current_skills").$type<Array<{ skill: string; level: string }>>(),
    targetSkills: jsonb("target_skills").$type<Array<{ skill: string; level: string; priority: number }>>(),
    weeklyTargetHours: integer("weekly_target_hours").default(6),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("career_roadmaps_user_idx").on(t.userId)]
);

export const roadmapTasks = pgTable(
  "roadmap_tasks",
  {
    id: id(),
    roadmapId: uuid("roadmap_id")
      .notNull()
      .references(() => careerRoadmaps.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description"),
    skill: text("skill"),
    phase: integer("phase").default(1),
    estimatedHours: integer("estimated_hours").default(4),
    resourceUrl: text("resource_url"),
    resourceName: text("resource_name"),
    status: text("status", { enum: ["todo", "in_progress", "done"] }).default("todo"),
    dueDate: timestamp("due_date", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("roadmap_tasks_roadmap_idx").on(t.roadmapId, t.phase)]
);

export const assistantConversations = pgTable(
  "assistant_conversations",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("assistant_conversations_user_idx").on(t.userId, t.updatedAt)]
);

export const assistantMessages = pgTable(
  "assistant_messages",
  {
    id: id(),
    conversationId: uuid("conversation_id")
      .notNull()
      .references(() => assistantConversations.id, { onDelete: "cascade" }),
    role: text("role", { enum: ["user", "assistant", "system"] }).notNull(),
    content: text("content").notNull(),
    context: jsonb("context").$type<Record<string, unknown>>(),
    provider: text("provider"), // "gemini" | "offline"
    createdAt: createdAt(),
  },
  (t) => [index("assistant_messages_conversation_idx").on(t.conversationId, t.createdAt)]
);

export const interviewPractices = pgTable(
  "interview_practices",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role").notNull(),
    category: text("category", { enum: ["technical", "behavioral", "hr", "situational"] }),
    difficulty: text("difficulty", { enum: ["easy", "medium", "hard"] }).default("medium"),
    question: text("question").notNull(),
    answer: text("answer"),
    feedback: jsonb("feedback").$type<{ score: number; strengths: string[]; improvements: string[]; sampleAnswer?: string }>(),
    createdAt: createdAt(),
  },
  (t) => [index("interview_practices_user_idx").on(t.userId, t.createdAt)]
);

/* ───────────────────────── notifications & comms ───────────────────────── */

export const notifications = pgTable(
  "notifications",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    title: text("title").notNull(),
    body: text("body"),
    link: text("link"),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("notifications_user_idx").on(t.userId, t.createdAt)]
);

export const announcements = pgTable("announcements", {
  id: id(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  link: text("link"),
  publishedAt: timestamp("published_at", { withTimezone: true }).defaultNow(),
  createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt(),
});

export const contactMessages = pgTable("contact_messages", {
  id: id(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  subject: text("subject").notNull(),
  message: text("message").notNull(),
  status: text("status", { enum: ["new", "read", "resolved"] }).default("new"),
  createdAt: createdAt(),
});

export const reports = pgTable(
  "reports",
  {
    id: id(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    jobId: uuid("job_id").references(() => jobs.id, { onDelete: "cascade" }),
    type: text("type", { enum: ["expired", "fake", "broken_link", "ineligible", "offensive", "other"] })
      .notNull(),
    details: text("details").notNull(),
    status: text("status", { enum: ["open", "in_review", "resolved", "dismissed"] }).default("open"),
    resolution: text("resolution"),
    createdAt: createdAt(),
  },
  (t) => [index("reports_status_idx").on(t.status, t.createdAt)]
);

/* ───────────────────────── admin & settings ───────────────────────── */

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: id(),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    ip: text("ip"),
    createdAt: createdAt(),
  },
  (t) => [index("audit_logs_created_idx").on(t.createdAt), index("audit_logs_actor_idx").on(t.actorId)]
);

export const platformSettings = pgTable("platform_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").$type<unknown>().notNull(),
  updatedAt: updatedAt(),
});

export type UserPreferences = {
  emailNotifications: boolean;
  applicationReminders: boolean;
  interviewReminders: boolean;
  jobAlerts: boolean;
  productUpdates: boolean;
  browserNotifications: boolean;
};

export const userSettings = pgTable("user_settings", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  emailNotifications: boolean("email_notifications").default(true).notNull(),
  applicationReminders: boolean("application_reminders").default(true).notNull(),
  interviewReminders: boolean("interview_reminders").default(true).notNull(),
  jobAlerts: boolean("job_alerts").default(true).notNull(),
  productUpdates: boolean("product_updates").default(false).notNull(),
  browserNotifications: boolean("browser_notifications").default(false).notNull(),
  updatedAt: updatedAt(),
});


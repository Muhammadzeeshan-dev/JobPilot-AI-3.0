import { z } from "zod";
import { CURRENT_YEAR } from "@/lib/constants";
import { isValidUrl } from "@/lib/utils";

/* ───────────────────────── primitives ───────────────────────── */

export const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .email("Enter a valid email address")
  .max(254);

export const passwordField = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password is too long")
  .regex(/[A-Za-z]/, "Password must include at least one letter")
  .regex(/\d/, "Password must include at least one number");

export const nameField = z.string().trim().min(2, "Enter at least 2 characters").max(80, "Keep it under 80 characters");

export const optionalText = (max: number) => z.string().trim().max(max).optional().default("");

export const optionalUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || isValidUrl(v), "Enter a valid URL starting with https://")
  .optional()
  .transform((v) => (v ? v : undefined));

/** Accepts an ISO datetime string, empty string or null. Returns a Date or null. */
export const optionalDate = z
  .string()
  .nullable()
  .optional()
  .transform((v) => {
    if (!v) return null;
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? null : d;
  });

const yearField = z
  .number()
  .int()
  .min(1970, "Enter a valid year")
  .max(CURRENT_YEAR + 6, "Enter a valid year")
  .nullable()
  .optional();

const monthYear = z
  .string()
  .trim()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Use YYYY-MM format");

/* ───────────────────────── auth ───────────────────────── */

export const registerSchema = z
  .object({
    name: nameField,
    email: emailField,
    password: passwordField,
    confirmPassword: z.string(),
    acceptTerms: z.literal(true, { error: () => "Please accept the Terms and Privacy Policy" }),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().min(1, "Email is required"),
  password: z.string().min(1, "Password is required"),
  remember: z.boolean().optional().default(true),
  next: z.string().max(300).optional(),
});

export const forgotPasswordSchema = z.object({ email: emailField });
export const resetPasswordSchema = z.object({ token: z.string().min(10, "Invalid reset link"), password: passwordField });
export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password"),
    newPassword: passwordField,
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

/* ───────────────────────── onboarding / profile ───────────────────────── */

export const personalSchema = z.object({
  name: nameField,
  headline: optionalText(120),
  phone: z.string().trim().max(30, "Keep it under 30 characters").optional().default(""),
  city: z.string().trim().max(60).optional().default(""),
  province: z.string().trim().max(60).optional().default(""),
  bio: z.string().trim().max(1200, "Keep your bio under 1200 characters").optional().default(""),
  githubUrl: optionalUrl,
  linkedinUrl: optionalUrl,
  portfolioUrl: optionalUrl,
});

export const educationSchema = z.object({
  id: z.string().uuid().optional(),
  degree: z.string().trim().min(1, "Degree is required").max(80),
  fieldOfStudy: z.string().trim().max(120).optional().default(""),
  institution: z.string().trim().min(2, "Institution is required").max(160),
  startYear: yearField,
  endYear: yearField,
  grade: z.string().trim().max(20).optional().default(""),
  isCurrent: z.boolean().optional().default(false),
});

export const employmentTypeSchema = z.enum(["full_time", "part_time", "contract", "internship", "freelance"]);

export const experienceSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(2, "Job title is required").max(120),
  company: z.string().trim().min(2, "Company is required").max(120),
  employmentType: employmentTypeSchema.optional().default("full_time"),
  location: z.string().trim().max(120).optional().default(""),
  startDate: monthYear,
  endDate: monthYear.nullable().optional(),
  isCurrent: z.boolean().optional().default(false),
  description: z.string().trim().max(1500, "Keep it under 1500 characters").optional().default(""),
});

export const skillLevelSchema = z.enum(["beginner", "intermediate", "advanced", "expert"]);

export const skillsSchema = z.object({
  skills: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(60),
        level: skillLevelSchema.default("intermediate"),
        yearsOfExperience: z.number().min(0).max(40).optional(),
      })
    )
    .max(60, "You can add up to 60 skills"),
});

export const projectSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(2, "Title is required").max(120),
  description: z.string().trim().max(1000).optional().default(""),
  link: optionalUrl,
  technologies: z.array(z.string().trim().min(1).max(40)).max(15).optional().default([]),
});

export const certificationSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2, "Name is required").max(120),
  issuer: z.string().trim().max(120).optional().default(""),
  issueDate: z.string().trim().max(20).optional().default(""),
  credentialUrl: optionalUrl,
});

export const languageSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2, "Language is required").max(40),
  proficiency: z.enum(["basic", "conversational", "fluent", "native"]).default("conversational"),
});

export const preferencesSchema = z.object({
  preferredJobTitle: z.string().trim().max(120).optional().default(""),
  preferredSalaryMin: z.number().int().min(0).max(10_000_000).nullable().optional(),
  preferredSalaryMax: z.number().int().min(0).max(10_000_000).nullable().optional(),
  preferredWorkplace: z.enum(["any", "remote", "hybrid", "onsite"]).default("any"),
  preferredLocations: z.array(z.string().trim().min(1).max(60)).max(10).default([]),
  preferredCategories: z.array(z.string().trim().min(1).max(60)).max(12).default([]),
  experienceLevel: z.enum(["fresher", "junior", "mid", "senior"]).default("fresher"),
  willingToRelocate: z.boolean().default(false),
});

export const onboardingStepSchema = z.discriminatedUnion("step", [
  z.object({ step: z.literal(1), personal: personalSchema }),
  z.object({ step: z.literal(2), education: z.array(educationSchema).max(10) }),
  z.object({ step: z.literal(3), experience: z.array(experienceSchema).max(20) }),
  z.object({ step: z.literal(4), skills: skillsSchema.shape.skills }),
  z.object({ step: z.literal(5), projects: z.array(projectSchema).max(20) }),
  z.object({ step: z.literal(6), preferences: preferencesSchema }),
]);

export type OnboardingStepInput = z.infer<typeof onboardingStepSchema>;

export const profileBundleSchema = z.object({
  personal: personalSchema,
  education: z.array(educationSchema).max(10),
  experience: z.array(experienceSchema).max(20),
  skills: skillsSchema.shape.skills,
  projects: z.array(projectSchema).max(20),
  certifications: z.array(certificationSchema).max(20),
  languages: z.array(languageSchema).max(10),
  preferences: preferencesSchema,
});

export const privacySchema = z.object({
  aiConsent: z.boolean(),
  jobAlertsEnabled: z.boolean(),
});

export const settingsSchema = z.object({
  emailNotifications: z.boolean(),
  applicationReminders: z.boolean(),
  interviewReminders: z.boolean(),
  jobAlerts: z.boolean(),
  productUpdates: z.boolean(),
  browserNotifications: z.boolean(),
});

/* ───────────────────────── jobs ───────────────────────── */

export const jobQuerySchema = z.object({
  q: z.string().trim().max(120).optional().default(""),
  city: z.string().trim().max(60).optional().default(""),
  category: z.string().trim().max(60).optional().default(""),
  workplace: z.enum(["remote", "hybrid", "onsite"]).optional(),
  type: z.enum(["full_time", "part_time", "contract", "internship"]).optional(),
  level: z.enum(["fresher", "junior", "mid", "senior"]).optional(),
  salary: z.string().max(20).optional(),
  eligibility: z.enum(["confirmed", "likely", "unknown", "not_eligible"]).optional(),
  sort: z.enum(["relevance", "recent", "salary"]).optional().default("recent"),
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
  featured: z.enum(["1"]).optional(),
});

export type JobQuery = z.infer<typeof jobQuerySchema>;

export const reportSchema = z.object({
  jobId: z.string().uuid(),
  type: z.enum(["expired", "fake", "broken_link", "ineligible", "offensive", "other"]),
  details: z.string().trim().min(5, "Please describe the issue").max(1000),
});

export const jobAlertSchema = z.object({
  title: z.string().trim().min(2, "Give your alert a name").max(80),
  keywords: z.array(z.string().trim().min(1).max(40)).max(10).default([]),
  category: z.string().trim().max(60).optional().default(""),
  locations: z.array(z.string().trim().min(1).max(60)).max(10).default([]),
  workplace: z.enum(["any", "remote", "hybrid", "onsite"]).default("any"),
  minSalary: z.number().int().min(0).nullable().optional(),
  isActive: z.boolean().default(true),
});

/* ───────────────────────── applications & interviews ───────────────────────── */

export const applicationStatusSchema = z.enum([
  "planned",
  "applied",
  "assessment",
  "interview",
  "offer",
  "rejected",
  "withdrawn",
]);

export const applicationSchema = z.object({
  jobId: z.string().uuid().optional(),
  companyName: z.string().trim().min(2, "Company name is required").max(120),
  jobTitle: z.string().trim().min(2, "Job title is required").max(120),
  jobUrl: optionalUrl,
  status: applicationStatusSchema.default("planned"),
  source: z.enum(["jobpilot", "manual"]).default("manual"),
  appliedAt: optionalDate,
  interviewAt: optionalDate,
  followUpAt: optionalDate,
  notes: z.string().trim().max(3000).optional().default(""),
  salaryOffered: z.number().int().min(0).nullable().optional(),
  resumeId: z.string().uuid().optional(),
});

export const applicationPatchSchema = z
  .object({
    status: applicationStatusSchema.optional(),
    companyName: z.string().trim().min(2).max(120).optional(),
    jobTitle: z.string().trim().min(2).max(120).optional(),
    jobUrl: z.union([optionalUrl, z.null()]).optional(),
    appliedAt: z.union([optionalDate, z.null()]).optional(),
    interviewAt: z.union([optionalDate, z.null()]).optional(),
    followUpAt: z.union([optionalDate, z.null()]).optional(),
    notes: z.string().trim().max(3000).optional(),
    salaryOffered: z.number().int().min(0).nullable().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: "Nothing to update" });

export const interviewSchema = z.object({
  applicationId: z.string().uuid().optional(),
  jobTitle: z.string().trim().min(2, "Job title is required").max(120),
  companyName: z.string().trim().min(2, "Company name is required").max(120),
  scheduledAt: z
    .string()
    .min(1, "Pick a date and time")
    .refine((v) => !Number.isNaN(new Date(v).getTime()), "Enter a valid date"),
  type: z.enum(["phone", "video", "onsite", "technical", "hr", "panel"]).default("video"),
  locationOrLink: z.string().trim().max(300).optional().default(""),
  contactPerson: z.string().trim().max(120).optional().default(""),
  notes: z.string().trim().max(1500).optional().default(""),
  status: z.enum(["scheduled", "completed", "cancelled"]).default("scheduled"),
});

/* ───────────────────────── public & settings ───────────────────────── */

export const contactSchema = z.object({
  name: nameField,
  email: emailField,
  subject: z.string().trim().min(3, "Subject is required").max(150),
  message: z.string().trim().min(10, "Message must be at least 10 characters").max(3000),
});

export const accountSchema = z.object({
  name: nameField,
  avatarUrl: optionalUrl,
});

/* ───────────────────────── admin ───────────────────────── */

export const adminJobSchema = z.object({
  companyId: z.string().uuid("Choose a company"),
  sourceId: z.string().uuid().optional().nullable(),
  title: z.string().trim().min(3, "Title is required").max(120),
  category: z.string().trim().min(1, "Category is required").max(60),
  description: z.string().trim().min(30, "Description must be at least 30 characters").max(8000),
  responsibilities: z.array(z.string().trim().min(1).max(400)).max(30).default([]),
  requiredSkills: z.array(z.string().trim().min(1).max(60)).max(30).default([]),
  preferredSkills: z.array(z.string().trim().min(1).max(60)).max(30).default([]),
  experienceMinYears: z.number().min(0).max(40).default(0),
  experienceMaxYears: z.number().min(0).max(40).nullable().optional(),
  educationLevel: z.enum(["any", "intermediate", "bachelors", "masters"]).default("bachelors"),
  educationField: z.string().trim().max(160).optional().default(""),
  employmentType: z.enum(["full_time", "part_time", "contract", "internship"]).default("full_time"),
  workplace: z.enum(["remote", "hybrid", "onsite"]).default("onsite"),
  locationCity: z.string().trim().max(120).optional().default(""),
  locationCountry: z.string().trim().max(2).default("PK"),
  salaryMin: z.number().int().min(0).nullable().optional(),
  salaryMax: z.number().int().min(0).nullable().optional(),
  salaryCurrency: z.enum(["PKR", "USD", "EUR", "GBP", "AED"]).default("PKR"),
  salaryPeriod: z.enum(["monthly", "yearly", "hourly"]).default("monthly"),
  deadline: optionalDate,
  applyUrl: z.string().trim().refine((v) => v === "" || isValidUrl(v), "Enter a valid URL").optional().default(""),
  sourceUrl: z.string().trim().refine((v) => v === "" || isValidUrl(v), "Enter a valid URL").optional().default(""),
  applicationEmail: z.string().trim().email("Enter a valid email").optional().or(z.literal("")),
  status: z.enum(["draft", "published", "archived"]).default("published"),
  isFeatured: z.boolean().default(false),
  pakEligibility: z.enum(["confirmed", "likely", "unknown", "not_eligible"]).default("unknown"),
  pakEvidence: z.string().trim().max(1000).optional().default(""),
  remoteRegions: z.array(z.string().trim().min(1).max(40)).max(10).default([]),
  workAuthRestriction: z.string().trim().max(500).optional().default(""),
  visaSponsorship: z.enum(["offered", "not_offered", "unknown"]).default("unknown"),
});

export const adminCompanySchema = z.object({
  name: z.string().trim().min(2).max(120),
  industry: z.string().trim().max(120).optional().default(""),
  location: z.string().trim().max(120).optional().default(""),
  description: z.string().trim().max(2000).optional().default(""),
  website: optionalUrl,
  logoUrl: optionalUrl,
});

export const adminSourceSchema = z.object({
  name: z.string().trim().min(2).max(120),
  type: z.enum(["admin", "api", "career_page", "provider", "seed"]),
  url: optionalUrl,
  description: z.string().trim().max(1000).optional().default(""),
  isActive: z.boolean().default(true),
});

export const adminSkillSchema = z.object({
  name: z.string().trim().min(1).max(60),
  category: z.string().trim().min(1).max(60),
  aliases: z.array(z.string().trim().min(1).max(60)).max(20).default([]),
  isActive: z.boolean().default(true),
  isApproved: z.boolean().default(true),
});

export const adminUserSchema = z.object({
  role: z.enum(["candidate", "admin"]).optional(),
  status: z.enum(["active", "suspended"]).optional(),
  suspendedReason: z.string().trim().max(300).optional(),
});

export const announcementSchema = z.object({
  title: z.string().trim().min(3).max(160),
  body: z.string().trim().min(5).max(3000),
  link: optionalUrl,
  notifyUsers: z.boolean().default(true),
});

export const platformSettingSchema = z.object({
  value: z.unknown(),
});

export const reportStatusSchema = z.object({
  status: z.enum(["open", "in_review", "resolved", "dismissed"]),
  resolution: z.string().trim().max(1000).optional().default(""),
});

export const contactStatusSchema = z.object({
  status: z.enum(["new", "read", "resolved"]),
});

export function zodToFieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

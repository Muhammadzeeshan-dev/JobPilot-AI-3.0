export const APP_NAME = "JobPilot AI";
export const APP_VERSION = "3.0";

export const PAKISTAN_CITIES = [
  "Karachi",
  "Lahore",
  "Islamabad",
  "Rawalpindi",
  "Faisalabad",
  "Multan",
  "Peshawar",
  "Quetta",
  "Hyderabad",
  "Sialkot",
  "Gujranwala",
  "Sargodha",
  "Bahawalpur",
  "Abbottabad",
  "Sukkur",
  "Mardan",
  "Other",
] as const;

export const PROVINCES = [
  "Punjab",
  "Sindh",
  "Khyber Pakhtunkhwa",
  "Balochistan",
  "Gilgit-Baltistan",
  "Islamabad Capital Territory",
  "Azad Jammu & Kashmir",
] as const;

export const JOB_CATEGORIES = [
  { value: "software-engineering", label: "Software Engineering", icon: "Code" },
  { value: "frontend", label: "Frontend Development", icon: "Layout" },
  { value: "backend", label: "Backend Development", icon: "Server" },
  { value: "fullstack", label: "Full Stack Development", icon: "Layers" },
  { value: "data-science", label: "Data Science", icon: "Chart" },
  { value: "ai-ml", label: "AI / ML", icon: "Brain" },
  { value: "cybersecurity", label: "Cybersecurity", icon: "Shield" },
  { value: "cloud-devops", label: "Cloud & DevOps", icon: "Cloud" },
  { value: "ui-ux", label: "UI / UX Design", icon: "Pen" },
  { value: "digital-marketing", label: "Digital Marketing", icon: "Megaphone" },
  { value: "business-finance", label: "Business & Finance", icon: "Briefcase" },
  { value: "internships", label: "Internships", icon: "Graduation" },
] as const;

export type JobCategory = (typeof JOB_CATEGORIES)[number]["value"];

export const categoryLabel = (value: string) =>
  JOB_CATEGORIES.find((c) => c.value === value)?.label ?? value;

export const EXPERIENCE_LEVELS = [
  { value: "fresher", label: "Fresher (0–1 years)" },
  { value: "junior", label: "Junior (1–3 years)" },
  { value: "mid", label: "Mid-level (3–6 years)" },
  { value: "senior", label: "Senior (6+ years)" },
] as const;

export const experienceLabel = (value: string | null | undefined) =>
  EXPERIENCE_LEVELS.find((l) => l.value === value)?.label ?? value ?? "";

export const EMPLOYMENT_TYPES = [
  { value: "full_time", label: "Full-time" },
  { value: "part_time", label: "Part-time" },
  { value: "contract", label: "Contract" },
  { value: "internship", label: "Internship" },
] as const;

export const employmentLabel = (value: string) =>
  EMPLOYMENT_TYPES.find((t) => t.value === value)?.label ?? value;

export const WORKPLACE_TYPES = [
  { value: "remote", label: "Remote" },
  { value: "hybrid", label: "Hybrid" },
  { value: "onsite", label: "On-site" },
] as const;

export const workplaceLabel = (value: string | null | undefined) =>
  value === "any" ? "Any" : (WORKPLACE_TYPES.find((w) => w.value === value)?.label ?? value ?? "");

export const EDUCATION_LEVELS = [
  { value: "any", label: "Any / Not required" },
  { value: "intermediate", label: "Intermediate / A-Levels" },
  { value: "bachelors", label: "Bachelor's" },
  { value: "masters", label: "Master's" },
] as const;

export const educationLabel = (value: string | null | undefined) =>
  EDUCATION_LEVELS.find((e) => e.value === value)?.label ?? value ?? "";

export const DEGREE_TYPES = [
  "BS",
  "BE",
  "BBA",
  "BCS",
  "MCS",
  "MS",
  "MPhil",
  "MBA",
  "Intermediate (FSc / ICS / I.Com)",
  "A-Levels",
  "DAE",
  "Other",
] as const;

export const SKILL_LEVELS = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
  { value: "expert", label: "Expert" },
] as const;

export const skillLevelLabel = (value: string | null | undefined) =>
  SKILL_LEVELS.find((s) => s.value === value)?.label ?? value ?? "";

export const LANGUAGE_PROFICIENCY = [
  { value: "basic", label: "Basic" },
  { value: "conversational", label: "Conversational" },
  { value: "fluent", label: "Fluent" },
  { value: "native", label: "Native" },
] as const;

export const PAK_ELIGIBILITY = {
  confirmed: {
    label: "Confirmed",
    description: "The listing text explicitly says applicants based in Pakistan may apply. Confirm this with the employer.",
    tone: "success",
  },
  likely: {
    label: "Likely eligible",
    description: "The listing text suggests Pakistan applicants may be eligible, but does not explicitly confirm it.",
    tone: "info",
  },
  unknown: {
    label: "Unknown",
    description: "The listing text does not provide enough information. Confirm directly with the employer.",
    tone: "warning",
  },
  not_eligible: {
    label: "Not eligible",
    description: "The listing text appears to restrict applicants who need work authorisation in the job's country. Confirm directly with the employer.",
    tone: "destructive",
  },
} as const;

export type PakEligibility = keyof typeof PAK_ELIGIBILITY;
export type JobQuery = {
  q: string;
  city: string;
  category: string;
  workplace?: "remote" | "hybrid" | "onsite";
  type?: "full_time" | "part_time" | "contract" | "internship";
  level?: "fresher" | "junior" | "mid" | "senior";
  salary?: string;
  eligibility?: PakEligibility;
  sort: "relevance" | "recent" | "salary";
  page: number;
  featured?: "1";
};

export const VISA_SPONSORSHIP = {
  offered: "Offered",
  not_offered: "Not offered",
  unknown: "Not confirmed",
} as const;

export const APPLICATION_STATUSES = [
  { value: "planned", label: "Planned", color: "#64748B" },
  { value: "applied", label: "Applied", color: "#2563EB" },
  { value: "assessment", label: "Assessment", color: "#8B5CF6" },
  { value: "interview", label: "Interview", color: "#F59E0B" },
  { value: "offer", label: "Offer", color: "#16A34A" },
  { value: "rejected", label: "Rejected", color: "#DC2626" },
  { value: "withdrawn", label: "Withdrawn", color: "#94A3B8" },
] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number]["value"];

export const applicationStatusLabel = (value: string) =>
  APPLICATION_STATUSES.find((s) => s.value === value)?.label ?? value;

export const INTERVIEW_TYPES = [
  { value: "phone", label: "Phone screen" },
  { value: "video", label: "Video call" },
  { value: "onsite", label: "On-site" },
  { value: "technical", label: "Technical" },
  { value: "hr", label: "HR / Cultural" },
  { value: "panel", label: "Panel" },
] as const;

export const REPORT_TYPES = [
  { value: "expired", label: "Job is expired / closed" },
  { value: "fake", label: "Looks like a fake or misleading posting" },
  { value: "broken_link", label: "Apply link is broken" },
  { value: "ineligible", label: "Eligibility information is wrong" },
  { value: "offensive", label: "Offensive or inappropriate content" },
  { value: "other", label: "Other" },
] as const;

export const SALARY_BUCKETS = [
  { value: "0-50000", label: "Under PKR 50k", min: 0, max: 50000 },
  { value: "50000-100000", label: "PKR 50k – 100k", min: 50000, max: 100000 },
  { value: "100000-200000", label: "PKR 100k – 200k", min: 100000, max: 200000 },
  { value: "200000-400000", label: "PKR 200k – 400k", min: 200000, max: 400000 },
  { value: "400000+", label: "PKR 400k+", min: 400000, max: null },
] as const;

export const SORT_OPTIONS = [
  { value: "relevance", label: "Most relevant" },
  { value: "recent", label: "Most recent" },
  { value: "salary", label: "Highest salary" },
] as const;

export const DEPARTMENTS = [
  "Engineering",
  "Design",
  "Product",
  "Data",
  "Marketing",
  "Sales",
  "Operations",
  "Finance",
  "Human Resources",
  "Customer Support",
] as const;

export const CURRENT_YEAR = new Date().getFullYear();

export const YEARS = Array.from({ length: 30 }, (_, i) => CURRENT_YEAR - i);

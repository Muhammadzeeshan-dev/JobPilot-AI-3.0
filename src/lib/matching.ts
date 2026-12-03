import { educationLabel, experienceLabel, type JobCategory } from "@/lib/constants";
import { canonicalSkill } from "@/lib/skills-taxonomy";

/**
 * Explainable job-matching engine (deterministic ranking, not an LLM).
 * Weighting: skills 50 · experience 20 · education 10 · Pakistan eligibility 15 · preferences 5.
 * Every score ships with the reasons behind it — a percentage alone is not enough.
 */

export type CandidateMatchProfile = {
  /** Private profile text used only by the local TF-IDF retrieval adapter; never returned to clients. */
  text?: string;
  skills: { name: string; level: string }[];
  experienceYears: number;
  educationLevel: "intermediate" | "bachelors" | "masters" | null;
  preferredWorkplace: "any" | "remote" | "hybrid" | "onsite";
  preferredCategories: string[];
  preferredJobTitle: string | null;
  preferredLocations: string[];
  city: string | null;
};

export type JobMatchProfile = {
  id?: string;
  title: string;
  category: string | JobCategory;
  requiredSkills: string[];
  preferredSkills: string[];
  experienceMinYears: number;
  experienceMaxYears: number | null;
  educationLevel: "any" | "intermediate" | "bachelors" | "masters";
  workplace: "remote" | "hybrid" | "onsite" | null;
  locationCity: string | null;
  locationCountry: string | null;
  pakEligibility: "confirmed" | "likely" | "unknown" | "not_eligible";
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string | null;
};

export type MatchLevel = "strong" | "good" | "fair" | "low";

export type MatchResult = {
  score: number;
  level: MatchLevel;
  skills: { matched: string[]; missing: string[]; preferredMatched: string[]; coverage: number };
  experience: { status: "match" | "partial" | "gap"; detail: string };
  education: { status: "match" | "partial" | "gap"; detail: string };
  eligibility: { status: JobMatchProfile["pakEligibility"]; detail: string };
  preferences: { score: number; detail: string };
  reasons: string[];
};

const ELIGIBILITY_WEIGHT: Record<JobMatchProfile["pakEligibility"], number> = {
  confirmed: 1,
  likely: 0.75,
  unknown: 0.4,
  not_eligible: 0,
};

const EDUCATION_RANK = { any: 0, intermediate: 1, bachelors: 2, masters: 3 } as const;

function levelFor(score: number, notEligible: boolean): MatchLevel {
  if (notEligible) return "low";
  if (score >= 75) return "strong";
  if (score >= 55) return "good";
  if (score >= 35) return "fair";
  return "low";
}

export function computeMatch(candidate: CandidateMatchProfile, job: JobMatchProfile): MatchResult {
  const candidateCanonical = new Map<string, string>();
  for (const s of candidate.skills) {
    const canonical = canonicalSkill(s.name);
    if (!candidateCanonical.has(canonical.toLowerCase())) candidateCanonical.set(canonical.toLowerCase(), canonical);
  }
  const has = (name: string) => candidateCanonical.has(canonicalSkill(name).toLowerCase());
  const display = (name: string) => candidateCanonical.get(canonicalSkill(name).toLowerCase()) ?? canonicalSkill(name);

  // Skills (50)
  const required = Array.from(new Set(job.requiredSkills.map(canonicalSkill)));
  const preferred = Array.from(new Set(job.preferredSkills.map(canonicalSkill))).filter((p) => !required.includes(p));
  const matched = required.filter((s) => has(s));
  const missing = required.filter((s) => !has(s));
  const preferredMatched = preferred.filter((s) => has(s));
  const coverage = required.length ? matched.length / required.length : 0.7;
  const preferredBoost = preferred.length ? (preferredMatched.length / preferred.length) * 0.1 : 0;
  const skillsScore = Math.min(1, coverage + preferredBoost);

  // Experience (20)
  const years = candidate.experienceYears;
  const maxYears = job.experienceMaxYears ?? Number.POSITIVE_INFINITY;
  let experience: MatchResult["experience"];
  if (years >= job.experienceMinYears && years <= maxYears) {
    experience = { status: "match", detail: `Requires ${formatYears(job.experienceMinYears, job.experienceMaxYears)}; you have ${formatYears(years, null, true)}.` };
  } else if (years < job.experienceMinYears) {
    const shortBy = job.experienceMinYears - years;
    experience = {
      status: "gap",
      detail: `Requires ${formatYears(job.experienceMinYears, job.experienceMaxYears)}; you are ${formatYears(shortBy, null, true)} short.`,
    };
  } else {
    experience = { status: "partial", detail: `You exceed the ${formatYears(job.experienceMinYears, job.experienceMaxYears)} range. You may be over-qualified.` };
  }
  const experienceScore =
    experience.status === "match" ? 1 : experience.status === "partial" ? 0.6 : Math.max(0, 1 - (job.experienceMinYears - years) / Math.max(2, job.experienceMinYears + 1));

  // Education (10)
  let education: MatchResult["education"];
  const need = EDUCATION_RANK[job.educationLevel];
  const have = candidate.educationLevel ? EDUCATION_RANK[candidate.educationLevel] : -1;
  if (need === 0) {
    education = { status: "match", detail: "No formal education requirement." };
  } else if (have >= need) {
    education = { status: "match", detail: `Requires ${educationLabel(job.educationLevel)}; you meet this.` };
  } else if (have > 0) {
    education = { status: "partial", detail: `Requires ${educationLabel(job.educationLevel)}; your highest is ${educationLabel(candidate.educationLevel!)}.` };
  } else {
    education = { status: "gap", detail: `Requires ${educationLabel(job.educationLevel)}; add your education to evaluate.` };
  }
  const educationScore = education.status === "match" ? 1 : education.status === "partial" ? 0.5 : 0.25;

  // Pakistan eligibility (15)
  const eligibilityScore = ELIGIBILITY_WEIGHT[job.pakEligibility];

  // Preferences (5)
  let prefScore = 0.5;
  const prefNotes: string[] = [];
  if (candidate.preferredWorkplace !== "any") {
    const ok = candidate.preferredWorkplace === job.workplace;
    prefNotes.push(ok ? `Workplace matches your preference (${job.workplace})` : `You prefer ${candidate.preferredWorkplace}; this role is ${job.workplace}`);
    prefScore += ok ? 0.3 : -0.3;
  }
  if (candidate.preferredCategories.includes(job.category)) {
    prefScore += 0.2;
    prefNotes.push("Matches one of your preferred categories");
  }
  if (candidate.preferredJobTitle) {
    const tokens = candidate.preferredJobTitle.toLowerCase().split(/[^a-z]+/).filter((t) => t.length > 3);
    const hits = tokens.filter((t) => job.title.toLowerCase().includes(t)).length;
    if (hits > 0) {
      prefScore += 0.2;
      prefNotes.push("Title is close to your target role");
    }
  }
  if (candidate.city && job.locationCity?.toLowerCase().includes(candidate.city.toLowerCase())) {
    prefScore += 0.1;
    prefNotes.push(`Located in ${candidate.city}`);
  }
  const preferencesScore = Math.max(0, Math.min(1, prefScore));

  const raw = skillsScore * 50 + experienceScore * 20 + educationScore * 10 + eligibilityScore * 15 + preferencesScore * 5;
  const notEligible = job.pakEligibility === "not_eligible";
  const score = Math.round(notEligible ? Math.min(raw, 30) : raw);

  const reasons: string[] = [];
  if (required.length === 0) reasons.push("No required skills listed — match is based on experience and preferences.");
  else if (matched.length === required.length) reasons.push(`You match all ${required.length} required skills.`);
  else reasons.push(`You match ${matched.length} of ${required.length} required skills${missing.length ? ` (missing: ${missing.slice(0, 4).join(", ")}${missing.length > 4 ? "…" : ""})` : ""}.`);
  if (preferredMatched.length) reasons.push(`You also have ${preferredMatched.length} preferred skill${preferredMatched.length > 1 ? "s" : ""}.`);
  reasons.push(experience.detail);
  reasons.push(education.detail);
  if (notEligible) reasons.unshift("Not eligible for Pakistan-based applicants — excluded from recommendations.");
  reasons.push(...prefNotes);

  return {
    score,
    level: levelFor(score, notEligible),
    skills: {
      matched: matched.map(display),
      missing: missing.map(display),
      preferredMatched: preferredMatched.map(display),
      coverage: Math.round(coverage * 100),
    },
    experience,
    education,
    eligibility: { status: job.pakEligibility, detail: "" },
    preferences: { score: Math.round(preferencesScore * 100), detail: prefNotes.join(" · ") },
    reasons,
  };
}

function formatYears(min: number, max: number | null, isHave = false) {
  if (isHave) return min === 0 ? "no formal experience yet" : `${min} year${min === 1 ? "" : "s"}`;
  if (max == null || !Number.isFinite(max)) return `${min}+ years`;
  if (min === max) return `${min} year${min === 1 ? "" : "s"}`;
  return `${min}–${max} years`;
}

export const MATCH_LEVEL_META: Record<MatchLevel, { label: string; className: string; barClass: string }> = {
  strong: { label: "Strong match", className: "bg-success-soft text-success", barClass: "bg-success" },
  good: { label: "Good match", className: "bg-accent text-accent-foreground", barClass: "bg-primary" },
  fair: { label: "Fair match", className: "bg-warning-soft text-warning", barClass: "bg-warning" },
  low: { label: "Low match", className: "bg-muted text-muted-foreground", barClass: "bg-muted-foreground" },
};

/** Total years of experience from a list of YYYY-MM ranges (current roles count up to today). */
export function totalExperienceYears(
  ranges: { startDate: string; endDate: string | null; isCurrent: boolean }[]
): number {
  const now = new Date();
  let months = 0;
  const seen = new Set<string>();
  for (const r of ranges) {
    const key = `${r.startDate}-${r.endDate}-${r.isCurrent}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const start = parseMonth(r.startDate);
    if (!start) continue;
    const end = r.isCurrent || !r.endDate ? now : (parseMonth(r.endDate) ?? now);
    if (end > start) months += (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth());
  }
  return Math.round((months / 12) * 10) / 10;
}

function parseMonth(value: string): Date | null {
  const m = /^(\d{4})-(\d{2})$/.exec(value);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, 1);
}

export { experienceLabel };

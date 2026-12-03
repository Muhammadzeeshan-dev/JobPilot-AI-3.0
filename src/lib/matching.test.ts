import { describe, expect, it } from "vitest";
import { computeMatch, type CandidateMatchProfile, type JobMatchProfile } from "@/lib/matching";

const candidate = (overrides: Partial<CandidateMatchProfile> = {}): CandidateMatchProfile => ({
  skills: [{ name: "React", level: "intermediate" }, { name: "TypeScript", level: "beginner" }],
  experienceYears: 2,
  educationLevel: "bachelors",
  preferredWorkplace: "remote",
  preferredCategories: ["frontend"],
  preferredJobTitle: "Frontend Developer",
  preferredLocations: [],
  city: "Lahore",
  ...overrides,
});

const job = (overrides: Partial<JobMatchProfile> = {}): JobMatchProfile => ({
  id: "job-1",
  title: "Frontend Developer",
  category: "frontend",
  requiredSkills: ["React", "TypeScript"],
  preferredSkills: [],
  experienceMinYears: 1,
  experienceMaxYears: 4,
  educationLevel: "bachelors",
  workplace: "remote",
  locationCity: null,
  locationCountry: "PK",
  pakEligibility: "confirmed",
  salaryMin: null,
  salaryMax: null,
  salaryCurrency: "PKR",
  ...overrides,
});

describe("computeMatch", () => {
  it("returns an explainable high match when core requirements line up", () => {
    const result = computeMatch(candidate(), job());
    expect(result.score).toBeGreaterThanOrEqual(75);
    expect(result.level).toBe("strong");
    expect(result.skills.matched).toEqual(["React", "TypeScript"]);
    expect(result.skills.missing).toEqual([]);
    expect(result.reasons.length).toBeGreaterThan(0);
  });

  it("lists missing required skills and reduces the score", () => {
    const result = computeMatch(candidate({ skills: [{ name: "React", level: "beginner" }] }), job({ requiredSkills: ["React", "TypeScript", "Testing"] }));
    expect(result.skills.missing).toContain("TypeScript");
    expect(result.skills.missing).toContain("Jest");
    expect(result.score).toBeLessThan(75);
  });

  it("does not label explicitly ineligible jobs as a strong match", () => {
    const result = computeMatch(candidate(), job({ pakEligibility: "not_eligible" }));
    expect(result.eligibility.status).toBe("not_eligible");
    expect(result.level).toBe("low");
  });

  it("handles a job without an explicit workplace", () => {
    const result = computeMatch(candidate(), job({ workplace: null }));
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.preferences.detail).toContain("null");
  });
});

import { describe, expect, it } from "vitest";
import type { ResumeContent } from "@/lib/db/schema";
import { analyzeResume } from "@/lib/resume";

const content: ResumeContent = {
  template: "classic",
  accentColor: "#2563eb",
  sections: [{ id: "summary", type: "summary", visible: true }, { id: "skills", type: "skills", visible: true }],
  summary: "Frontend developer building accessible React interfaces with a focus on performance and user experience.",
  profile: { name: "Ayesha Khan", email: "ayesha@example.test", phone: "03000000000", city: "Lahore", headline: "Frontend Developer" },
  education: [{ degree: "BS", field: "Computer Science", institution: "Example University", years: "2022 – 2026" }],
  experience: [{ title: "Intern", company: "Example Co", dates: "2025 – Present", description: "Built React components." }],
  skills: ["React", "TypeScript"],
  projects: [],
};

describe("analyzeResume", () => {
  it("returns a bounded, explainable score and matches listed skills", () => {
    const result = analyzeResume(content, ["React", "TypeScript"]);
    expect(result.overallScore).toBeGreaterThanOrEqual(0);
    expect(result.overallScore).toBeLessThanOrEqual(100);
    expect(result.matchedKeywords).toEqual(["React", "TypeScript"]);
    expect(result.missingKeywords).toEqual([]);
  });

  it("reports job skills missing from the saved resume content", () => {
    const result = analyzeResume(content, ["React", "Jest", "Node.js"]);
    expect(result.missingKeywords).toEqual(["Jest", "Node.js"]);
    expect(result.suggestions.some((item) => item.title === "Address job keywords")).toBe(true);
  });

  it("flags incomplete contact information without claiming a hiring prediction", () => {
    const result = analyzeResume({ ...content, profile: { ...content.profile!, email: "" } });
    expect(result.breakdown.contact).toBe(25);
    expect(result.suggestions.some((item) => item.title === "Complete your contact details")).toBe(true);
  });
});

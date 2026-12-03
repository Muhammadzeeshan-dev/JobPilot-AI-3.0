import type { ResumeContent } from "@/lib/db/schema";
import type { ProfileBundle } from "@/lib/profile";
import { canonicalSkill } from "@/lib/skills-taxonomy";

export function buildResumeContent(bundle: ProfileBundle): ResumeContent {
  const visible = ["summary", "experience", "education", "skills", "projects", "certifications", "languages"] as const;
  return {
    template: "classic",
    accentColor: "#2563eb",
    sections: visible.map((type) => ({ id: type, type, visible: true })),
    summary: bundle.profile?.bio ?? "",
    profile: {
      name: bundle.user.name,
      email: bundle.user.email,
      phone: bundle.profile?.phone ?? "",
      city: bundle.profile?.city ?? "",
      headline: bundle.profile?.headline ?? "",
    },
    education: bundle.education.map((item) => ({
      degree: item.degree,
      field: item.fieldOfStudy ?? "",
      institution: item.institution,
      years: [item.startYear, item.endYear].filter(Boolean).join(" – "),
    })),
    experience: bundle.experience.map((item) => ({
      title: item.title,
      company: item.company,
      dates: [item.startDate, item.isCurrent ? "Present" : item.endDate].filter(Boolean).join(" – "),
      description: item.description ?? "",
    })),
    skills: bundle.skills.map((item) => item.name),
    projects: bundle.projects.map((item) => ({
      title: item.title,
      description: item.description ?? "",
      technologies: item.technologies,
      link: item.link ?? "",
    })),
    certifications: bundle.certifications.map((item) => ({ name: item.name, issuer: item.issuer ?? "", date: item.issueDate ?? "" })),
    languages: bundle.languages.map((item) => ({ name: item.name, proficiency: item.proficiency })),
  };
}

export type ResumeAnalysis = {
  overallScore: number;
  breakdown: { formatting: number; skillsCoverage: number; experience: number; keywordRelevance: number; contact: number; education: number };
  matchedKeywords: string[];
  missingKeywords: string[];
  suggestions: Array<{ title: string; detail: string; severity: "high" | "medium" | "low" }>;
};

export function analyzeResume(content: ResumeContent, requiredSkills: string[] = []): ResumeAnalysis {
  const profile = content.profile;
  const sections = content.sections.filter((section) => section.visible).map((section) => section.type);
  const text = [
    content.summary,
    ...(content.skills ?? []),
    ...(content.experience ?? []).flatMap((item) => [item.title, item.description]),
    ...(content.education ?? []).flatMap((item) => [item.degree, item.field, item.institution]),
    ...(content.projects ?? []).flatMap((item) => [item.title, item.description, ...item.technologies]),
  ].join(" ").toLowerCase();

  const normalizedSkills = (content.skills ?? []).map((skill) => canonicalSkill(skill).toLowerCase());
  const required = [...new Set(requiredSkills.map((skill) => canonicalSkill(skill)))];
  const matchedKeywords = required.filter((skill) => normalizedSkills.includes(skill.toLowerCase()) || text.includes(skill.toLowerCase()));
  const missingKeywords = required.filter((skill) => !matchedKeywords.includes(skill));
  const breakdown = {
    formatting: Math.min(100, 45 + sections.length * 8 + (content.template ? 7 : 0)),
    skillsCoverage: required.length ? Math.round((matchedKeywords.length / required.length) * 100) : Math.min(100, normalizedSkills.length * 12),
    experience: (content.experience?.length ?? 0) > 0 ? 85 : (content.projects?.length ?? 0) > 0 ? 65 : 25,
    keywordRelevance: required.length ? Math.round((matchedKeywords.length / required.length) * 100) : (content.summary.length >= 80 ? 70 : 45),
    contact: profile?.name && profile.email ? (profile.phone ? 100 : 80) : 25,
    education: (content.education?.length ?? 0) > 0 ? 100 : 35,
  };
  const weights = { formatting: 0.15, skillsCoverage: 0.25, experience: 0.2, keywordRelevance: 0.2, contact: 0.1, education: 0.1 };
  const overallScore = Math.round(Object.entries(breakdown).reduce((sum, [key, score]) => sum + score * weights[key as keyof typeof weights], 0));
  const suggestions: ResumeAnalysis["suggestions"] = [];
  if (!profile?.email || !profile.name) suggestions.push({ title: "Complete your contact details", detail: "Add your name and email to the resume header.", severity: "high" });
  if (!sections.includes("experience") && !(content.projects?.length)) suggestions.push({ title: "Add evidence of your work", detail: "Include a role, internship, or project with your contribution and outcome.", severity: "high" });
  if (missingKeywords.length) suggestions.push({ title: "Address job keywords", detail: `Where accurate, include evidence for: ${missingKeywords.slice(0, 8).join(", ")}.`, severity: "medium" });
  if (!content.summary || content.summary.length < 80) suggestions.push({ title: "Write a focused summary", detail: "Add a short, factual summary tied to the roles you want.", severity: "medium" });
  return { overallScore, breakdown, matchedKeywords, missingKeywords, suggestions };
}

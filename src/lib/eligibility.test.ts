import { describe, expect, it } from "vitest";
import { assessPakistanEligibility, type EligibilityJob } from "@/lib/eligibility";

const job = (overrides: Partial<EligibilityJob> = {}): EligibilityJob => ({
  title: "Software Engineer",
  locationCity: null,
  locationCountry: "US",
  workplace: "remote",
  remoteRegions: [],
  pakEligibility: "unknown",
  pakEvidence: null,
  workAuthRestriction: null,
  visaSponsorship: "unknown",
  ...overrides,
});

describe("assessPakistanEligibility", () => {
  it("confirms jobs based in Pakistan and explains why", () => {
    const result = assessPakistanEligibility(job({ locationCountry: "PK", locationCity: "Lahore", workplace: "onsite" }));
    expect(result.status).toBe("confirmed");
    expect(result.evidence.join(" ")).toContain("Lahore");
  });

  it("treats worldwide remote roles as likely, not confirmed", () => {
    const result = assessPakistanEligibility(job({ remoteRegions: ["Worldwide"] }));
    expect(result.status).toBe("likely");
    expect(result.disclaimer).toContain("suggests Pakistan applicants may be eligible");
  });

  it("keeps remote roles with no region evidence unknown", () => {
    expect(assessPakistanEligibility(job()).status).toBe("unknown");
  });

  it("rejects an explicit work authorization restriction for an on-site role", () => {
    const result = assessPakistanEligibility(job({ workplace: "onsite", workAuthRestriction: "US citizens only" }));
    expect(result.status).toBe("not_eligible");
    expect(result.evidence[0]).toContain("restricts eligibility");
  });

  it("does not infer eligibility when a remote posting names a restriction", () => {
    expect(assessPakistanEligibility(job({ workAuthRestriction: "US citizens only" })).status).toBe("unknown");
  });
});

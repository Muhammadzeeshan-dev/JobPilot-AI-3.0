import { PAK_ELIGIBILITY, VISA_SPONSORSHIP, type PakEligibility } from "@/lib/constants";
import { schema } from "@/lib/db";

/**
 * Pakistan eligibility engine — evidence-based rules, never a guess from the word "remote".
 *
 * Inputs come from two places:
 *  - structured job facts (location, workplace, remote regions, work-authorisation text)
 *  - an admin-recorded assessment (`pakEligibility` + `pakEvidence`) backed by an official source
 *
 * Output statuses: confirmed | likely | unknown | not_eligible
 */
export type EligibilityJob = Pick<
  typeof schema.jobs.$inferSelect,
  | "title"
  | "locationCity"
  | "locationCountry"
  | "workplace"
  | "remoteRegions"
  | "pakEligibility"
  | "pakEvidence"
  | "workAuthRestriction"
  | "visaSponsorship"
>;

export type EligibilityAssessment = {
  status: PakEligibility;
  remoteWork: boolean;
  pakistanApplicants: PakEligibility;
  visaSponsorship: keyof typeof VISA_SPONSORSHIP;
  evidence: string[];
  disclaimer: string;
  tone: (typeof PAK_ELIGIBILITY)[PakEligibility]["tone"];
};

const RESTRICTION_PATTERNS = [
  /\b(us|u\.s\.|united states|usa)[- ]only\b/i,
  /\bmust be (authorized|authorised|legally (authorized|authorised)) to work in (the )?(u\.?s\.?|united states)/i,
  /\bus citizens? only\b/i,
  /\bcitizens? (of|or permanent residents of) the united states\b/i,
  /\b(no|without) (visa )?sponsorship\b/i,
  /\bwill not sponsor\b/i,
  /\b(uk|united kingdom)[- ]only\b/i,
  /\b(canada|canadian)s? (only|citizens)\b/i,
  /\beu (citizens|only|based)\b/i,
  /\brequires? (a )?(valid )?(us|u\.s\.)? (work )?(visa|permit|authori[sz]ation)\b/i,
  /\bnot open to (applicants from )?(outside|international)\b/i,
];

const OPEN_REGIONS = ["worldwide", "world-wide", "global", "anywhere", "pakistan", "asia", "apac", "emea"];

function hasOpenRegion(regions: string[]): string | null {
  return regions.find((r) => OPEN_REGIONS.some((o) => r.toLowerCase().includes(o))) ?? null;
}

function restrictionText(text: string | null | undefined): string | null {
  if (!text) return null;
  return RESTRICTION_PATTERNS.find((re) => re.test(text)) ? text : null;
}

export function assessPakistanEligibility(job: EligibilityJob): EligibilityAssessment {
  const evidence: string[] = [];
  const isPakistanBased = (job.locationCountry ?? "PK").toUpperCase() === "PK";
  const isRemote = job.workplace === "remote";
  const adminStatus = job.pakEligibility;
  const restriction = restrictionText(job.workAuthRestriction);
  const openRegion = hasOpenRegion(job.remoteRegions);

  // 1) Located in Pakistan → the vacancy itself is in the local market.
  if (isPakistanBased) {
    evidence.push(
      job.locationCity
        ? `Position is based in ${job.locationCity}, Pakistan.`
        : "Position is based in Pakistan."
    );
    return finalize("confirmed");
  }

  // 2) Explicit restrictions or an admin finding of ineligibility.
  if (adminStatus === "not_eligible") {
    evidence.push(job.pakEvidence || "Verified by JobPilot team: applicants who require work authorisation abroad are excluded.");
    return finalize("not_eligible");
  }
  if (restriction && !isRemote) {
    evidence.push(`Posting restricts eligibility: “${restriction}”.`);
    return finalize("not_eligible");
  }

  // 3) Admin-verified positive evidence beats inference.
  if (adminStatus === "confirmed" && job.pakEvidence) {
    evidence.push(job.pakEvidence);
    return finalize("confirmed");
  }

  // 4) Remote roles: open regions make it *likely*, never confirmed on the word "remote" alone.
  if (isRemote) {
    if (restriction) {
      evidence.push(`Posting mentions a restriction (“${restriction}”) although the role is remote. Confirm with the employer.`);
      return finalize("unknown");
    }
    if (openRegion) {
      evidence.push(
        `Role is remote and lists “${openRegion}”. Remote availability alone does not confirm Pakistan eligibility.`
      );
      return finalize(adminStatus === "likely" ? "likely" : "likely");
    }
    evidence.push("Role is remote but the posting does not state which regions may apply.");
    return finalize("unknown");
  }

  // 5) On-site/hybrid abroad.
  if (job.visaSponsorship === "offered") {
    evidence.push("Employer offers visa sponsorship; relocation would be required.");
    return finalize("likely");
  }
  evidence.push("Position is based outside Pakistan with no sponsorship or Pakistan eligibility information.");
  return finalize("unknown");

  function finalize(status: PakEligibility): EligibilityAssessment {
    return {
      status,
      remoteWork: isRemote,
      pakistanApplicants: status,
      visaSponsorship: job.visaSponsorship ?? "unknown",
      evidence,
      disclaimer: PAK_ELIGIBILITY[status].description,
      tone: PAK_ELIGIBILITY[status].tone,
    };
  }
}

export function eligibilityBadgeLabel(status: PakEligibility | null | undefined): string {
  return status ? PAK_ELIGIBILITY[status].label : PAK_ELIGIBILITY.unknown.label;
}

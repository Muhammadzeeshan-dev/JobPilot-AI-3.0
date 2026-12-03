import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { SaveJobButton } from "@/components/app/save-job-button";
import { PAK_ELIGIBILITY, employmentLabel, workplaceLabel } from "@/lib/constants";
import { MATCH_LEVEL_META } from "@/lib/matching";
import { cn, formatSalaryRange, timeAgo } from "@/lib/utils";
import { MapPin, Clock, Banknote } from "lucide-react";

type JobCardProps = {
  job: {
    id: string;
    slug: string;
    title: string;
    locationCity: string | null;
    workplace: string | null;
    employmentType: string | null;
    salaryMin: number | null;
    salaryMax: number | null;
    salaryCurrency: string | null;
    salaryPeriod: string | null;
    requiredSkills: string[];
    postedAt: Date;
    pakEligibility: string | null;
    deadline: Date | null;
    isFeatured: boolean;
  };
  company: { name: string; logoUrl: string | null };
  match: { score: number; level: "strong" | "good" | "fair" | "low" } | null;
  textRelevance?: { similarityPercent: number; sharedTerms: string[]; modelVersion: string } | null;
  saved: boolean;
  showSave?: boolean;
};

export function JobCard({ job, company, match, textRelevance, saved, showSave = true }: JobCardProps) {
  const eligibility = PAK_ELIGIBILITY[(job.pakEligibility ?? "unknown") as keyof typeof PAK_ELIGIBILITY] ?? PAK_ELIGIBILITY.unknown;
  const matchMeta = match ? MATCH_LEVEL_META[match.level] : null;
  return (
    <div className="group relative rounded-xl border bg-card p-4 transition-all hover:border-primary/40 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link href={`/jobs/${job.slug}`} className="truncate font-semibold hover:text-primary">
              {job.title}
            </Link>
            {job.isFeatured && <Badge variant="navy" className="text-[10px]">Featured</Badge>}
          </div>
          <p className="text-muted-foreground mt-0.5 truncate text-sm">{company.name}</p>
          <div className="text-muted-foreground mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px]">
            {job.locationCity && <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" />{job.locationCity}</span>}
            <span>{workplaceLabel(job.workplace)}</span>
            <span>{employmentLabel(job.employmentType ?? "full_time")}</span>
            <span className={cn("inline-flex items-center gap-1", (job.salaryMin || job.salaryMax) && "text-foreground font-medium")}>
              <Banknote className="size-3.5" />{formatSalaryRange(job.salaryMin, job.salaryMax, job.salaryCurrency ?? "PKR", job.salaryPeriod ?? "monthly")}
            </span>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {job.requiredSkills.slice(0, 4).map((s) => (
              <Badge key={s} variant="muted" className="text-[11px]">{s}</Badge>
            ))}
            {job.requiredSkills.length > 4 && <Badge variant="muted" className="text-[11px]">+{job.requiredSkills.length - 4}</Badge>}
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          {match && (
            <div className="text-right">
              <p className={cn("inline-flex rounded-md px-2 py-1 text-xs font-bold", matchMeta?.className)}>{match.score}%</p>
              <p className="text-muted-foreground mt-0.5 text-[10px]">{matchMeta?.label}</p>
            </div>
          )}
          {textRelevance && (
            <div className="text-right" title={textRelevance.sharedTerms.length ? `Shared terms: ${textRelevance.sharedTerms.join(", ")}` : "TF-IDF cosine similarity; this is not a hiring probability."}>
              <p className="inline-flex rounded-md border px-2 py-1 text-xs font-semibold">Text {textRelevance.similarityPercent}%</p>
              <p className="text-muted-foreground mt-0.5 text-[10px]">TF-IDF similarity</p>
            </div>
          )}
          <Badge variant={eligibility.tone as "success"} className="text-[11px]">{eligibility.label}</Badge>
          {showSave && <SaveJobButton jobId={job.id} saved={saved} />}
        </div>
      </div>
      <div className="text-muted-foreground mt-3 flex items-center justify-between border-t pt-2.5 text-xs">
        <span className="inline-flex items-center gap-1"><Clock className="size-3.5" /> Posted {timeAgo(job.postedAt)}</span>
        <Link href={`/jobs/${job.slug}`} className="font-medium text-primary hover:underline">View details →</Link>
      </div>
    </div>
  );
}

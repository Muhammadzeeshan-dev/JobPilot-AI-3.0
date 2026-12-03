import { PageHeader } from "@/components/page-header";
import { getRecommendedJobs } from "@/lib/jobs";
import { requireUser } from "@/lib/auth";
import { JobCard } from "@/components/app/job-card";
import { EmptyState } from "@/components/ui/empty-state";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Sparkles, UserRound } from "lucide-react";

export const metadata = { title: "Recommended Jobs" };

export default async function RecommendedJobsPage() {
  const session = await requireUser("/jobs/recommended");
  const jobs = await getRecommendedJobs(session.user.id, 24);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Recommended for you"
        badge={<Sparkles className="text-primary size-5" />}
        description="Profile-fit rules and, when the local NLP engine is running, a separate TF-IDF text similarity. Text similarity is not a hiring probability."
      />
      {!session.user.emailVerified && (
        <Alert variant="info">
          <AlertDescription>Verify your email (Dev Mailbox in development) to enable job alerts for new matches.</AlertDescription>
        </Alert>
      )}
      {jobs.length === 0 ? (
        <EmptyState
          icon={UserRound}
          title="Recommendations need your profile"
          description="Add your skills, education and preferences so the engine can rank jobs for you."
          action={<Button asChild><Link href="/profile">Complete profile</Link></Button>}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {jobs.map((r) => (
            <JobCard key={r.job.id} job={r.job} company={r.company} match={r.match} textRelevance={r.textRelevance} saved={r.saved} />
          ))}
        </div>
      )}
    </div>
  );
}

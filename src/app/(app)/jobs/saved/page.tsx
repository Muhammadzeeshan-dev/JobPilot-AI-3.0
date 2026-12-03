import { PageHeader } from "@/components/page-header";
import { requireUser } from "@/lib/auth";
import { getSavedJobs } from "@/lib/jobs";
import { JobCard } from "@/components/app/job-card";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Bookmark } from "lucide-react";

export const metadata = { title: "Saved Jobs" };

export default async function SavedJobsPage() {
  const session = await requireUser("/jobs/saved");
  const rows = await getSavedJobs(session.user.id);

  return (
    <div className="space-y-6">
      <PageHeader title="Saved jobs" description="Your bookmarked roles, with live match scores." />
      {rows.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No saved jobs yet"
          description="Tap the bookmark icon on any job to keep it here for later."
          action={<Button asChild><Link href="/jobs">Browse jobs</Link></Button>}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {rows.map((r) => (
            <JobCard key={r.job.id} job={r.job} company={r.company} match={r.match} saved />
          ))}
        </div>
      )}
    </div>
  );
}

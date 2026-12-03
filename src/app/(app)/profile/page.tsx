import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getProfileBundle, profileCompletion } from "@/lib/profile";
import { PageHeader } from "@/components/page-header";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Sparkles, UserRound, GraduationCap, Briefcase, Rocket, Target } from "lucide-react";

export const metadata = { title: "Profile" };

const STEP_ICONS = [UserRound, GraduationCap, Briefcase, Sparkles, Rocket, Target];

export default async function ProfilePage() {
  const session = await requireUser("/profile");
  const db = await getDb();
  const bundle = await getProfileBundle(db, session.user.id);
  const completion = profileCompletion(bundle);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Your profile"
        badge={<Badge variant={completion.percent >= 80 ? "success" : "warning"}>{completion.percent}% complete</Badge>}
        description="Everything here powers job matching. Edit any step of the wizard anytime."
        actions={<Button asChild><Link href="/profile?edit=1">Edit profile</Link></Button>}
      />
      <Card>
        <CardContent>
          <Progress value={completion.percent} />
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {completion.steps.map((s, i) => {
              const Icon = STEP_ICONS[i];
              return (
                <Link key={s.key} href={`/onboarding?step=${s.step}`} className="flex items-center gap-3 rounded-lg border p-3 transition-colors hover:bg-accent/40">
                  <div className={`flex size-9 items-center justify-center rounded-lg ${s.done ? "bg-success-soft text-success" : "bg-muted text-muted-foreground"}`}>
                    <Icon className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{s.label}</p>
                    <p className="text-muted-foreground truncate text-xs">{s.done ? "Complete" : s.hint}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Quick summary */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card><CardContent className="gap-1"><p className="text-muted-foreground text-xs font-medium uppercase">Skills</p><p className="text-2xl font-bold tabular">{bundle.skills.length}</p></CardContent></Card>
        <Card><CardContent className="gap-1"><p className="text-muted-foreground text-xs font-medium uppercase">Experience entries</p><p className="text-2xl font-bold tabular">{bundle.experience.length}</p></CardContent></Card>
        <Card><CardContent className="gap-1"><p className="text-muted-foreground text-xs font-medium uppercase">Projects</p><p className="text-2xl font-bold tabular">{bundle.projects.length}</p></CardContent></Card>
      </div>
    </div>
  );
}

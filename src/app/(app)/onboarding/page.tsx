import { requireUser } from "@/lib/auth";
import { getProfileBundle } from "@/lib/profile";
import { getDb } from "@/lib/db";
import { OnboardingWizard } from "./wizard";

export const metadata = { title: "Complete your profile" };

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ step?: string }> }) {
  const session = await requireUser("/onboarding");
  const { step } = await searchParams;
  const db = await getDb();
  const bundle = await getProfileBundle(db, session.user.id);

  return (
    <div className="py-4">
      <div className="mx-auto mb-8 max-w-2xl text-center">
        <h1 className="text-2xl font-bold tracking-tight text-navy dark:text-white">
          {bundle.profile?.onboardingCompletedAt ? "Edit your profile" : "Let's set up your profile"}
        </h1>
        <p className="text-muted-foreground mt-1.5 text-sm">
          Six quick steps. Everything here powers your job matches — and you can change it anytime.
        </p>
      </div>
      <OnboardingWizard
        startStep={step && Number(step) >= 1 && Number(step) <= 6 ? Number(step) : 1}
        bundle={{
          user: { name: bundle.user.name },
          profile: bundle.profile,
          education: bundle.education,
          experience: bundle.experience,
          skills: bundle.skills,
          projects: bundle.projects,
        }}
      />
    </div>
  );
}

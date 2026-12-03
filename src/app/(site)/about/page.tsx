import type { Metadata } from "next";
import { Compass, HeartHandshake, Lightbulb, ShieldCheck, Users } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "About" };

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
      <Badge variant="accent" className="mb-4">Our mission</Badge>
      <h1 className="text-balance text-3xl font-bold tracking-tight text-navy dark:text-white sm:text-4xl">
        Every Pakistani graduate deserves an honest shot at the right job.
      </h1>
      <p className="mt-4 max-w-3xl leading-relaxed text-muted-foreground">
        JobPilot AI began with a simple observation: talented students spend hours applying to jobs they were never
        going to get — remote roles that quietly exclude applicants who need sponsorship, postings with hidden
        requirements, CVs that never reach a human. We are building the platform we wished existed: one that tells
        you the truth about your chances, then helps you improve them.
      </p>

      <div className="mt-12 grid gap-4 sm:grid-cols-2">
        <Card>
          <CardContent>
            <Compass className="text-primary mb-3 size-6" />
            <h2 className="font-semibold">What we do</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              This demonstration combines fictional sample listings with a skills taxonomy, deterministic profile
              fit, optional lexical text retrieval, illustrative Pakistan eligibility guidance, resume tools and an
              application tracker.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <ShieldCheck className="text-primary mb-3 size-6" />
            <h2 className="font-semibold">How we&apos;re different</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              We refuse fake numbers and inflated promises. Match scores come with reasons. Eligibility verdicts
              come with evidence. Sample data is labelled. If a feature can&apos;t be honest, we don&apos;t ship it.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <Users className="text-primary mb-3 size-6" />
            <h2 className="font-semibold">Who it&apos;s for</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              The product is designed for students, fresh graduates and early-career professionals. This local
              demonstration uses fictional data and is not yet an operational job placement service.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <Lightbulb className="text-primary mb-3 size-6" />
            <h2 className="font-semibold">Where we&apos;re going</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              A licensed live job feed, approved resume-job relevance labels, measured model comparisons and
              external service integrations remain future work. No model quality metrics are claimed today.
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="mt-12 rounded-2xl border bg-card p-8 text-center">
        <HeartHandshake className="text-primary mx-auto mb-3 size-8" />
        <h2 className="text-xl font-bold">Our commitments</h2>
        <div className="mx-auto mt-6 grid max-w-2xl gap-4 text-left sm:grid-cols-3">
          <div>
            <p className="font-semibold text-sm">No fake vacancies</p>
            <p className="mt-1 text-sm text-muted-foreground">The current catalogue is fictional sample data and is labelled as such.</p>
          </div>
          <div>
            <p className="font-semibold text-sm">Explainable AI</p>
            <p className="mt-1 text-sm text-muted-foreground">Profile-fit rules and lexical text similarity are separately labelled; neither is a hiring probability.</p>
          </div>
          <div>
            <p className="font-semibold text-sm">Your data is yours</p>
            <p className="mt-1 text-sm text-muted-foreground">Private by default, exportable anytime, deletable on request.</p>
          </div>
        </div>
        <Button asChild size="lg" className="mt-8">
          <a href="/register">Join JobPilot AI</a>
        </Button>
      </div>
    </div>
  );
}

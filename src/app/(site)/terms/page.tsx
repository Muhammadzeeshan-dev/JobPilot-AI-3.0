import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms of Service" };

const sections = [
  {
    title: "1. The service",
    body: [
      "JobPilot AI provides job-search, matching, resume and career-tracking tools for personal, non-commercial use by job seekers.",
      "Job listings carry their source and last-checked date. Listings marked as sample data use fictional companies; they exist to demonstrate the platform and are not real vacancies.",
    ],
  },
  {
    title: "2. Your account",
    body: [
      "Provide accurate information and keep your credentials secure. You are responsible for activity under your account.",
      "One person, one account. Automated scraping or abuse of the platform may lead to suspension.",
    ],
  },
  {
    title: "3. Applications and eligibility",
    body: [
      "You apply to jobs through employers' official channels. JobPilot does not submit applications on your behalf.",
      "Eligibility verdicts and match scores are decision-support estimates based on available evidence — final eligibility is always confirmed with the employer. They are not guarantees of selection.",
    ],
  },
  {
    title: "4. Acceptable use",
    body: [
      "Do not upload content you have no right to share, misrepresent your identity or experience, or attempt to access other users' data.",
      "Report postings that appear fake, expired or mis-categorised using the report button on each job.",
    ],
  },
  {
    title: "5. Intellectual property",
    body: [
      "Your profile and resumes remain yours. You grant JobPilot the limited licence needed to store and process them to operate the service for you.",
      "The platform's design, code, taxonomy and content are protected; don't reproduce them commercially without permission.",
    ],
  },
  {
    title: "6. Availability and changes",
    body: [
      "We aim for high availability but provide the service 'as is' without warranties. Features may evolve; breaking changes to your data will be communicated in advance.",
      "We may update these terms; material changes will be announced in-app.",
    ],
  },
  {
    title: "7. Termination",
    body: ["You can delete your account anytime from Settings. We may suspend accounts that violate these terms, with reason recorded and recoverable via support."],
  },
  {
    title: "8. Contact",
    body: ["Questions about these terms: hello@jobpilot.pk."],
  },
];

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight text-navy dark:text-white">Terms of Service</h1>
      <p className="text-muted-foreground mt-2 text-sm">Last updated: November 2026</p>
      <div className="mt-10 space-y-8">
        {sections.map((s) => (
          <section key={s.title}>
            <h2 className="text-lg font-semibold">{s.title}</h2>
            <ul className="mt-2 space-y-2">
              {s.body.map((p) => (
                <li key={p.slice(0, 24)} className="text-muted-foreground text-sm leading-relaxed">{p}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

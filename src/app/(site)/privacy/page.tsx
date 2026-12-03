import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy Policy" };

const sections = [
  {
    title: "1. What we collect",
    body: [
      "Account data: your name, email address and a securely-hashed password (we never store the password itself).",
      "Profile data: education, experience, skills, projects and job preferences you enter, plus resumes you upload.",
      "Activity data: saved jobs, applications, interviews and notifications needed to run the product for you.",
      "Technical data: session records (device/browser string, IP) for security, and rate-limiting counters against abuse.",
    ],
  },
  {
    title: "2. How we use it",
    body: [
      "To operate your account, compute job matches, assess Pakistan eligibility and run the application tracker.",
      "To send service emails (verification, password reset, security notices) and — only if you opt in — product notifications.",
      "We do not sell personal data. We do not share it with advertisers. There are no third-party tracking pixels.",
    ],
  },
  {
    title: "3. AI processing and consent",
    body: [
      "Core features (matching, eligibility, ATS scoring) run on our own deterministic logic — your data is not sent to any external AI provider for them.",
      "Optional AI-assisted features (career assistant, drafting) send context to a model provider only after you explicitly enable AI consent in Settings, and only the minimum context needed for your request.",
    ],
  },
  {
    title: "4. Storage and security",
    body: [
      "Passwords use scrypt hashing; sessions use hashed, random tokens in httpOnly cookies.",
      "Uploaded resumes are private to your account and served only through authorisation checks.",
      "All mutations are CSRF-protected and rate-limited; administrative actions are audit-logged.",
    ],
  },
  {
    title: "5. Your rights",
    body: [
      "Export: download your profile and application data from Settings at any time.",
      "Deletion: delete individual resumes, or your entire account (which cascades to all personal data).",
      "Correction: edit every field of your profile from the Profile page.",
    ],
  },
  {
    title: "6. Retention",
    body: [
      "Account data is retained while your account is active. Deleting your account removes your personal data immediately, except minimal audit/security records we must keep.",
      "Verification and reset tokens expire automatically (24 hours / 1 hour) and are purged regularly.",
    ],
  },
  {
    title: "7. Contact",
    body: ["Privacy questions or data requests: hello@jobpilot.pk, or use the contact form. We respond within two working days."],
  },
];

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight text-navy dark:text-white">Privacy Policy</h1>
      <p className="text-muted-foreground mt-2 text-sm">Last updated: November 2026 · Applies to the JobPilot AI platform.</p>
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

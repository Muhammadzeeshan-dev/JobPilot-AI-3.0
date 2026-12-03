import type { Metadata } from "next";
import Link from "next/link";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "FAQ" };

const faqs = [
  {
    q: "Is JobPilot AI free?",
    a: "This local demonstration has no payment flow. Pricing and commercial service commitments have not been set.",
  },
  {
    q: "How does the Pakistan eligibility check work?",
    a: "The demonstration applies rules to the sample posting text and shows the reasons behind a verdict. The companies and listings are fictional, so the result is illustrative only; always confirm current work-authorisation requirements with an employer.",
  },
  {
    q: "Are the jobs real?",
    a: "No. The local job board is seeded with clearly-labelled fictional companies and sample vacancies. A verified live job feed is not connected.",
  },
  {
    q: "What does the match percentage actually mean?",
    a: "The profile-fit percentage uses a fixed rules-based rubric (required skills 50%, experience 20%, eligibility 15%, education 10%, preferences 5%). When the local NLP service is running, a separate TF-IDF text-similarity score is also shown. Neither score is a hiring probability or validated against real outcomes.",
  },
  {
    q: "Do you submit my applications for me?",
    a: "No. A sample listing may have a demonstration link; some listings have no application link. No application is submitted by JobPilot. Verify opportunities independently before sharing information with an employer.",
  },
  {
    q: "Is my data private?",
    a: "The local app scopes candidate data to an account and provides export and delete controls. This demo has no external AI provider connected. Review the privacy policy and production configuration before entering real resume data.",
  },
  {
    q: "What happens without an AI API key?",
    a: "The local assistant uses deterministic offline guidance. Cover-letter drafts are editable templates. A contextual AI provider is not connected in this demonstration.",
  },
  {
    q: "Can employers post jobs here?",
    a: "Employer accounts and a verified job feed are not connected in this demonstration. The catalogue is fictional sample data.",
  },
];

export default function FaqPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <div className="text-center">
        <Badge variant="accent" className="mb-4">Answers</Badge>
        <h1 className="text-3xl font-bold tracking-tight text-navy dark:text-white sm:text-4xl">Frequently asked questions</h1>
      </div>
      <Accordion type="single" collapsible className="mt-10">
        {faqs.map((f, i) => (
          <AccordionItem key={f.q} value={`faq-${i}`}>
            <AccordionTrigger className="text-left text-[15px]">{f.q}</AccordionTrigger>
            <AccordionContent className="text-muted-foreground leading-relaxed">{f.a}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
      <div className="mt-10 rounded-xl border bg-card p-6 text-center">
        <p className="font-medium">Still have a question?</p>
        <p className="text-muted-foreground mt-1 text-sm">We usually reply within two working days.</p>
        <Button asChild variant="outline" className="mt-4"><Link href="/contact">Contact us</Link></Button>
      </div>
    </div>
  );
}

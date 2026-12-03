import type { Metadata } from "next";
import { Clock, Mail, MapPin } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { ContactForm } from "./contact-form";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-navy dark:text-white">Get in touch</h1>
          <p className="mt-3 leading-relaxed text-muted-foreground">
            Questions, feedback, a wrong job posting, or a university/employer partnership — this form reaches the team directly.
          </p>
          <div className="mt-8 space-y-4">
            {[
              { icon: Mail, title: "Email", text: "hello@jobpilot.pk" },
              { icon: Clock, title: "Response time", text: "Within two working days" },
              { icon: MapPin, title: "Based in", text: "Pakistan (remote-first team)" },
            ].map((item) => (
              <div key={item.title} className="flex items-center gap-3">
                <div className="bg-accent text-accent-foreground flex size-10 items-center justify-center rounded-xl">
                  <item.icon className="size-5" />
                </div>
                <div>
                  <p className="text-sm font-medium">{item.title}</p>
                  <p className="text-muted-foreground text-sm">{item.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
        <Card>
          <CardContent>
            <ContactForm />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

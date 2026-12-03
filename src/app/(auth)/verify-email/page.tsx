import type { Metadata } from "next";
import Link from "next/link";
import { eq } from "drizzle-orm";
import { CheckCircle2, CircleX, Mail } from "lucide-react";
import { getDb, schema } from "@/lib/db";
import { consumeVerificationToken } from "@/lib/auth";
import { emailTemplates, deliver } from "@/lib/email";
import { notify } from "@/lib/notifications";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = { title: "Verify your email" };

export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;

  let state: "success" | "invalid" | "missing" = "missing";
  let name = "";

  if (token) {
    const userId = await consumeVerificationToken(token, "verify_email");
    if (userId) {
      const db = await getDb();
      const [user] = await db.select().from(schema.users).where(eq(schema.users.id, userId)).limit(1);
      if (user) {
        state = "success";
        name = user.name;
        await db.update(schema.users).set({ emailVerifiedAt: new Date() }).where(eq(schema.users.id, userId));
        await deliver(emailTemplates.welcome(user.name), user.email).catch(() => {});
        await notify(userId, { type: "profile_suggestion", title: "Complete your profile to unlock job matches", body: "The 6-step profile takes about 5 minutes.", link: "/onboarding" });
      }
    } else {
      state = "invalid";
    }
  }

  const content = {
    success: {
      icon: CheckCircle2,
      tone: "text-success",
      title: "Email verified!",
      body: <>Thanks{name ? `, ${name}` : ""} — your email is confirmed. Your profile, job matches and resume tools are now unlocked.</>,
      action: <Button asChild size="lg" className="w-full"><Link href="/onboarding">Complete your profile</Link></Button>,
    },
    invalid: {
      icon: CircleX,
      tone: "text-destructive",
      title: "Link expired or already used",
      body: <>Verification links expire after 24 hours and can only be used once. Log in and request a new verification email from Settings.</>,
      action: <Button asChild variant="outline" className="w-full"><Link href="/login">Go to login</Link></Button>,
    },
    missing: {
      icon: Mail,
      tone: "text-primary",
      title: "Check your inbox",
      body: <>We sent a verification link to your email address. In development you can read it in the Dev Mailbox at <code className="font-mono">/dev/mailbox</code>.</>,
      action: <Button asChild variant="outline" className="w-full"><Link href="/login">Back to login</Link></Button>,
    },
  }[state];

  const Icon = content.icon;

  return (
    <Card className="border-0 shadow-xl">
      <CardContent className="flex flex-col items-center gap-4 pt-4 text-center">
        <div className={`flex size-14 items-center justify-center rounded-2xl bg-muted ${content.tone}`}>
          <Icon className="size-7" />
        </div>
        <h2 className="text-xl font-bold text-navy dark:text-white">{content.title}</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">{content.body}</p>
        {content.action}
      </CardContent>
    </Card>
  );
}

import type { Metadata } from "next";
import { CircleX } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ResetForm } from "./reset-form";

export const metadata: Metadata = { title: "Choose a new password" };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;

  if (!token) {
    return (
      <div className="space-y-4">
        <h2 className="text-2xl font-bold tracking-tight text-navy dark:text-white">Invalid reset link</h2>
        <Alert variant="destructive">
          <CircleX />
          <AlertDescription>This link is missing its token. Request a fresh reset email and try again.</AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-navy dark:text-white">Choose a new password</h2>
        <p className="text-muted-foreground mt-1 text-sm">For security, all your other sessions will be logged out.</p>
      </div>
      <ResetForm token={token} />
    </div>
  );
}

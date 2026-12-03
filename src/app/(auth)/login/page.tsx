import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { isPathAllowed } from "@/lib/auth";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; verified?: string; reset?: string; demo?: string }> }) {
  const params = await searchParams;
  const session = await getSession();
  if (session) {
    redirect(session.user.role === "admin" ? "/admin" : "/dashboard");
  }
  const next = params.next && isPathAllowed(params.next) ? params.next : undefined;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-navy dark:text-white">Welcome back</h2>
        <p className="text-muted-foreground mt-1 text-sm">Log in to continue your job search.</p>
      </div>

      {params.verified === "1" && (
        <Alert variant="success">
          <AlertDescription>Email verified successfully. Log in to continue.</AlertDescription>
        </Alert>
      )}
      {params.verified === "0" && (
        <Alert variant="warning">
          <AlertDescription>That verification link was invalid or expired. You can request a new one from Settings after logging in.</AlertDescription>
        </Alert>
      )}
      {params.reset === "1" && (
        <Alert variant="success">
          <AlertDescription>Password updated. Log in with your new password.</AlertDescription>
        </Alert>
      )}

      <LoginForm next={next} />

      {process.env.NODE_ENV !== "production" && (
        <div className="rounded-lg border border-dashed p-3 text-[13px] text-muted-foreground">
          <p className="font-medium text-foreground">Demo accounts (development)</p>
          <p>Candidate: <code className="font-mono">candidate@jobpilot.pk</code> / <code className="font-mono">Candidate@123</code></p>
          <p>Admin: <code className="font-mono">admin@jobpilot.pk</code> / <code className="font-mono">Admin@12345</code></p>
        </div>
      )}

      <p className="text-center text-sm text-muted-foreground">
        New to JobPilot?{" "}
        <Link href={next ? `/register?next=${encodeURIComponent(next)}` : "/register"} className="font-medium text-primary hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}

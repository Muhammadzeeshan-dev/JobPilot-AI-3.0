import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession, isPathAllowed } from "@/lib/auth";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Create your account" };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const params = await searchParams;
  const session = await getSession();
  if (session) {
    redirect(session.user.role === "admin" ? "/admin" : "/dashboard");
  }
  const next = params.next && isPathAllowed(params.next) ? params.next : undefined;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-navy dark:text-white">Create your account</h2>
        <p className="text-muted-foreground mt-1 text-sm">Create a candidate account for this local demonstration.</p>
      </div>
      <RegisterForm next={next} />
      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"} className="font-medium text-primary hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}

import Link from "next/link";
import { getSession } from "@/lib/auth";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Menu } from "lucide-react";

const NAV = [
  { href: "/jobs", label: "Find Jobs" },
  { href: "/features", label: "Features" },
  { href: "/how-it-works", label: "How It Works" },
  { href: "/career-resources", label: "Resources" },
  { href: "/about", label: "About" },
  { href: "/faq", label: "FAQ" },
];

export async function SiteHeader() {
  const session = await getSession();
  return (
    <header className="glass sticky top-0 z-40 border-b">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-8">
          <Logo />
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          {session ? (
            <Button asChild size="sm">
              <Link href={session.user.role === "admin" ? "/admin" : "/dashboard"}>
                {session.user.role === "admin" ? "Admin panel" : "My dashboard"}
              </Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
                <Link href="/login">Log in</Link>
              </Button>
              <Button asChild size="sm">
                <Link href="/register">Get started</Link>
              </Button>
            </>
          )}
          {/* Mobile nav */}
          <details className="relative lg:hidden">
            <summary className="flex size-9 cursor-pointer list-none items-center justify-center rounded-md hover:bg-accent [&::-webkit-details-marker]:hidden">
              <Menu className="size-5" />
              <span className="sr-only">Open menu</span>
            </summary>
            <div className="glass absolute right-0 top-12 w-56 rounded-xl border p-2 shadow-xl">
              {NAV.map((item) => (
                <Link key={item.href} href={item.href} className="block rounded-md px-3 py-2 text-sm font-medium hover:bg-accent">
                  {item.label}
                </Link>
              ))}
              <div className="my-1 h-px bg-border" />
              <Link href="/login" className="block rounded-md px-3 py-2 text-sm font-medium hover:bg-accent">Log in</Link>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}

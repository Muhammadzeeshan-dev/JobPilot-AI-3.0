"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  Bookmark,
  Bot,
  Briefcase,
  Calendar,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Menu,
  MessagesSquare,
  Search,
  Settings,
  Sparkles,
  Target,
  UserRound,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Logo, LogoMark } from "@/components/logo";
import { LogoutButton } from "@/components/app/logout-button";
import { NotificationsBell } from "@/components/app/notifications-bell";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent } from "@/components/ui/sheet";

const NAV = [
  { section: "Overview", items: [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/jobs", label: "Find Jobs", icon: Search },
    { href: "/jobs/recommended", label: "Recommended", icon: Sparkles },
    { href: "/jobs/saved", label: "Saved Jobs", icon: Bookmark },
    { href: "/jobs/alerts", label: "Job Alerts", icon: Bell },
  ]},
  { section: "Resume Studio", items: [
    { href: "/resume-studio", label: "My Resumes", icon: FileText },
    { href: "/resume-studio/ats", label: "ATS Analyzer", icon: Target },
  ]},
  { section: "Applications", items: [
    { href: "/applications", label: "Applications", icon: Briefcase },
    { href: "/interviews", label: "Interviews", icon: Calendar },
  ]},
  { section: "Career Intelligence", items: [
    { href: "/career/skill-gap", label: "Skill Gap", icon: GraduationCap },
    { href: "/career/assistant", label: "Career Assistant", icon: Bot },
    { href: "/career/interview-prep", label: "Interview Prep", icon: MessagesSquare },
  ]},
  { section: "Account", items: [
    { href: "/notifications", label: "Notifications", icon: Bell },
    { href: "/profile", label: "Profile", icon: UserRound },
    { href: "/settings", label: "Settings", icon: Settings },
  ]},
  { section: "Platform", items: [
    { href: "/admin", label: "Admin Console", icon: Settings, badge: "Admin" },
  ]},
];

type NavItem = { href: string; label: string; icon: typeof LayoutDashboard; badge?: string };

function NavLink({ item, onNavigate }: { item: NavItem; onNavigate?: () => void }) {
  const pathname = usePathname();
  const active = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href + "/")) || (item.href === "/jobs" && pathname === "/jobs");
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      className={cn(
        "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
        active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
      )}
    >
      <item.icon className={cn("size-4", active && "text-primary")} />
      <span className="flex-1">{item.label}</span>
      {item.badge && (
        <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
          {item.badge}
        </span>
      )}
    </Link>
  );
}

function SidebarContent({ user, onNavigate }: { user: { name: string; email: string; role?: string }; onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center border-b px-4">
        <Logo href="/dashboard" />
      </div>
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="App navigation">
        {NAV.filter((group) => group.section !== "Platform" || user.role === "admin").map((group) => (
          <div key={group.section}>
            <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70">{group.section}</p>
            <div className="space-y-0.5">
              {group.items.map((item) => (
                <NavLink key={item.href} item={item} onNavigate={onNavigate} />
              ))}
            </div>
          </div>
        ))}
      </nav>
      <div className="border-t p-3">
        <div className="flex items-center gap-2.5 px-1 py-1.5">
          <Avatar name={user.name} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="text-muted-foreground truncate text-xs">{user.email}</p>
          </div>
        </div>
        <LogoutButton className="mt-1 w-full justify-start text-muted-foreground" />
      </div>
    </div>
  );
}

export function AppShell({
  user,
  children,
}: {
  user: { name: string; email: string; role?: string };
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  return (
    <div className="min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r bg-card lg:block">
        <SidebarContent user={user} />
      </aside>

      {/* Topbar */}
      <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b bg-card/80 px-4 backdrop-blur lg:pl-72">
        <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu">
          <Menu className="size-5" />
        </Button>
        <div className="lg:hidden">
          <a href="/dashboard" className="flex items-center gap-2">
            <LogoMark className="size-8" />
            <span className="font-bold text-navy dark:text-white">JobPilot</span>
          </a>
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <NotificationsBell />
          <Link href="/jobs" className="hidden sm:block">
            <Button size="sm" variant="outline">
              <Search className="size-4" /> Find jobs
            </Button>
          </Link>
          <Link href="/profile" className="ml-1" aria-label="Your profile">
            <Avatar name={user.name} size="sm" />
          </Link>
        </div>
      </header>

      {/* Mobile nav */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="p-0">
          <SidebarContent user={user} onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <main className="lg:pl-64">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-8">{children}</div>
      </main>
    </div>
  );
}

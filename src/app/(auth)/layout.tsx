import { LogoMark } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { ShieldCheck, Sparkles, Target } from "lucide-react";

const highlights = [
  { icon: Target, title: "Compare profile and sample jobs", text: "See deterministic profile fit and the skills that overlap or are missing." },
  { icon: ShieldCheck, title: "Illustrative eligibility guidance", text: "Review text-based reasons for fictional listings; confirm current rules with employers." },
  { icon: Sparkles, title: "Resume builder and checklist", text: "Draft a resume and review heuristic suggestions, not a predicted ATS outcome." },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Brand panel */}
      <div className="premium-blue-panel relative hidden flex-col justify-between overflow-hidden p-10 text-white lg:flex">
        <div className="bg-grid absolute inset-0 opacity-40" aria-hidden="true" />
        <div className="relative">
          <a href="/" className="inline-flex items-center gap-2.5">
            <LogoMark className="size-9" />
            <span className="text-xl font-bold tracking-tight">
              JobPilot <span className="rounded-md bg-white/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">AI 3.0</span>
            </span>
          </a>
        </div>
        <div className="relative max-w-md">
          <h1 className="text-3xl font-bold leading-tight">
            Career planning tools to explore and verify for yourself.
          </h1>
          <div className="mt-10 space-y-6">
            {highlights.map((h) => (
              <div key={h.title} className="flex gap-4">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/10">
                  <h.icon className="size-5 text-blue-200" />
                </div>
                <div>
                  <p className="font-semibold">{h.title}</p>
                  <p className="mt-0.5 text-sm text-slate-300">{h.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
        <p className="relative text-xs text-slate-400">
          Sample jobs on this platform use fictional companies and are clearly labelled — no fake vacancies from real employers.
        </p>
      </div>

      {/* Form panel */}
      <div className="relative flex flex-col">
        <div className="flex items-center justify-between p-4 lg:hidden">
          <a href="/" className="inline-flex items-center gap-2">
            <LogoMark className="size-8" />
            <span className="font-bold text-navy dark:text-white">JobPilot AI</span>
          </a>
          <ThemeToggle />
        </div>
        <div className="hidden justify-end p-4 lg:flex">
          <ThemeToggle />
        </div>
        <div className="flex flex-1 items-center justify-center px-4 pb-16 lg:pb-24">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </div>
    </div>
  );
}

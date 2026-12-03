import Link from "next/link";
import { Logo } from "@/components/logo";
import { Mail } from "lucide-react";

const groups = [
  {
    title: "Platform",
    links: [
      { href: "/jobs", label: "Find jobs" },
      { href: "/jobs?category=internships", label: "Internships" },
      { href: "/features", label: "Features" },
      { href: "/how-it-works", label: "How it works" },
    ],
  },
  {
    title: "Resources",
    links: [
      { href: "/career-resources", label: "Career guides" },
      { href: "/faq", label: "FAQ" },
      { href: "/contact", label: "Contact us" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/about", label: "About" },
      { href: "/privacy", label: "Privacy policy" },
      { href: "/terms", label: "Terms of service" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="bg-navy text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <Logo dark />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-400">
              This local demonstration shows Pakistan-focused career workflows using fictional sample listings.
              It is not a live job service, and its guidance does not predict hiring or ATS outcomes.
            </p>
            <div className="mt-5 space-y-2 text-sm text-slate-400">
              <p className="flex items-center gap-2">
                <Mail className="size-4 text-blue-300" />
                <Link href="/contact" className="hover:text-white">Contact the project team</Link>
              </p>
            </div>
          </div>
          {groups.map((group) => (
            <div key={group.title}>
              <h3 className="text-sm font-semibold text-white">{group.title}</h3>
              <ul className="mt-4 space-y-2.5">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-sm text-slate-400 transition-colors hover:text-white">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} JobPilot AI. Built for Pakistan&apos;s job seekers.</p>
          <p>
            Sample listings use fictional companies and are clearly labelled — JobPilot never publishes fake
            vacancies attributed to real employers.
          </p>
        </div>
      </div>
    </footer>
  );
}

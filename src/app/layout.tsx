import type { Metadata, Viewport } from "next";
import { Inter, Geist_Mono } from "next/font/google";
import { Providers } from "@/components/providers";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

// Tolerate a protocol-less NEXT_PUBLIC_APP_URL (e.g. "jobpilot-web.netlify.app"
// set in Netlify): new URL() below would otherwise crash the production build.
const rawSiteUrl = process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";
const siteUrl = /^https?:\/\//i.test(rawSiteUrl) ? rawSiteUrl : `https://${rawSiteUrl}`;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "JobPilot AI 3.0 — Career Intelligence Platform for Pakistan",
    template: "%s · JobPilot AI",
  },
  description:
    "Explore fictional sample jobs and transparent profile-fit tools in a local Pakistan-focused career platform demonstration.",
  keywords: [
    "jobs in Pakistan",
    "job search Pakistan",
    "ATS resume checker",
    "resume builder Pakistan",
    "fresh graduate jobs Pakistan",
    "remote jobs Pakistan",
    "interview preparation",
    "career roadmap",
  ],
  authors: [{ name: "JobPilot AI" }],
  openGraph: {
    type: "website",
    locale: "en_PK",
    url: siteUrl,
    siteName: "JobPilot AI",
    title: "JobPilot AI 3.0 — Career Intelligence Platform for Pakistan",
    description:
      "Try fictional sample listings, rules-based profile fit, resume tools and application tracking in the JobPilot AI local demonstration.",
  },
  twitter: {
    card: "summary_large_image",
    title: "JobPilot AI 3.0",
    description: "Career Intelligence Platform for Pakistan",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f9fc" },
    { media: "(prefers-color-scheme: dark)", color: "#070d19" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} ${geistMono.variable} font-sans`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

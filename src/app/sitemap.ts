import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const routes = ["", "/jobs", "/features", "/how-it-works", "/career-resources", "/about", "/faq", "/contact", "/privacy", "/terms", "/login", "/register"];
  return routes.map((route) => ({
    url: `${base}${route}`,
    lastModified: new Date(),
    changeFrequency: route === "" || route === "/jobs" ? "daily" : "weekly",
    priority: route === "" ? 1 : route === "/jobs" ? 0.9 : 0.5,
  }));
}

import { defineConfig } from "drizzle-kit";

// `generate` works offline against src/lib/db/schema.ts.
// `migrate`/`studio` need DATABASE_URL (Neon/Postgres). Local dev applies migrations at startup via PGlite.
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/lib/db/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "postgresql://placeholder:placeholder@localhost:5432/placeholder",
  },
  strict: true,
  verbose: true,
});

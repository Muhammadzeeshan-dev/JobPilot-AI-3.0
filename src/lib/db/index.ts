import path from "node:path";
import { mkdir } from "node:fs/promises";
import type { PgliteDatabase } from "drizzle-orm/pglite";
import { bootstrapDatabase } from "./bootstrap";
import * as schema from "./schema";

export type DB = PgliteDatabase<typeof schema>;
export { schema };

declare global {
  // eslint-disable-next-line no-var
  var __jobpilotDb: Promise<DB> | undefined;
}

/**
 * Returns the singleton database connection.
 * - Without DATABASE_URL: PGlite (real Postgres compiled to WASM) persisted in ./.pglite — zero setup.
 * - With DATABASE_URL: Neon serverless driver — production-ready, same Postgres schema.
 * Migrations are applied idempotently on first access; the first admin is bootstrapped here too.
 */
export function getDb(): Promise<DB> {
  if (!globalThis.__jobpilotDb) {
    globalThis.__jobpilotDb = initDb().catch((err) => {
      globalThis.__jobpilotDb = undefined;
      throw err;
    });
  }
  return globalThis.__jobpilotDb;
}

async function initDb(): Promise<DB> {
  const started = Date.now();
  const migrationsFolder = path.join(process.cwd(), "drizzle");
  let db: DB;

  if (process.env.DATABASE_URL) {
    const [{ neon }, { drizzle }, { migrate }] = await Promise.all([
      import("@neondatabase/serverless"),
      import("drizzle-orm/neon-http"),
      import("drizzle-orm/neon-http/migrator"),
    ]);
    const client = neon(process.env.DATABASE_URL);
    const neonDb = drizzle(client, { schema });
    if (process.env.AUTO_MIGRATE !== "false") {
      await migrate(neonDb, { migrationsFolder });
    }
    db = neonDb as unknown as DB;
  } else {
    const [{ PGlite }, { drizzle }, { migrate }] = await Promise.all([
      import("@electric-sql/pglite"),
      import("drizzle-orm/pglite"),
      import("drizzle-orm/pglite/migrator"),
    ]);
    const dataDir = process.env.PGLITE_DIR ?? path.join(process.cwd(), ".pglite");
    // PGlite creates its final data directory, but not missing parent folders.
    // Make custom Windows/macOS/Linux data paths usable before opening the database.
    await mkdir(path.dirname(path.resolve(dataDir)), { recursive: true });
    try {
      const client = new PGlite(dataDir);
      const pgliteDb = drizzle(client, { schema });
      await migrate(pgliteDb, { migrationsFolder });
      db = pgliteDb;
    } catch (error) {
      throw new Error(
        `Could not initialize the local PGlite database at "${path.resolve(dataDir)}". ` +
          "Check the database error below. If it reports an invalid checkpoint, stop every JobPilot server and preserve this folder before attempting recovery.",
        { cause: error },
      );
    }
  }

  await bootstrapDatabase(db);
  console.log(`[db] ready in ${Date.now() - started}ms (${process.env.DATABASE_URL ? "neon" : "pglite"})`);
  return db;
}

/**
 * Runs `fn` inside a transaction when the driver supports it (PGlite / node-postgres).
 * Neon's HTTP driver has no transactions, so `fn` runs directly — keep each callback's
 * operations individually safe.
 */
export async function runInTransaction<T>(db: DB, fn: (tx: DB) => Promise<T>): Promise<T> {
  if (process.env.DATABASE_URL) {
    return fn(db);
  }
  return (db as unknown as { transaction: (cb: (tx: DB) => Promise<T>) => Promise<T> }).transaction((tx) => fn(tx));
}

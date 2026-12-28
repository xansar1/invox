import "./env";

import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { getMigrations } from "better-auth/db/migration";

import { authOptions } from "../src/lib/auth";
import { pool, rows, transaction } from "../src/lib/db";

/** Brings the database up to date. Running it again changes nothing. */
export async function migrate() {
  await transaction(async (client) => {
    // Two deployments at the same moment must not do this together.
    await client.query("SELECT pg_advisory_xact_lock(724001)");
    await client.query("CREATE TABLE IF NOT EXISTS schema_migrations (filename text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())");
    const done = new Set((await rows<{ filename: string }>("SELECT filename FROM schema_migrations", [], client)).map((r) => r.filename));
    const folder = path.join(process.cwd(), "db", "migrations");
    for (const filename of readdirSync(folder).filter((f) => f.endsWith(".sql")).sort()) {
      if (done.has(filename)) continue;
      await client.query(readFileSync(path.join(folder, filename), "utf8"));
      await client.query("INSERT INTO schema_migrations (filename) VALUES ($1)", [filename]);
      console.log(`Applied ${filename}`);
    }
  });
  await (await getMigrations(authOptions())).runMigrations();
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await migrate();
  await pool().end();
  console.log("The database is up to date.");
}

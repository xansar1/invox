
import Database from "better-sqlite3";
import path from "node:path";
import fs from "node:fs";

const dataDir = path.join(process.cwd(), "data");

fs.mkdirSync(dataDir, { recursive: true });

const db = new Database(
  path.join(dataDir, "invox.db")
);

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");
db.pragma("busy_timeout = 5000");

// Automatically run database migrations
const migrationsDir = path.join(
  process.cwd(),
  "src",
  "lib",
  "database",
  "migrations"
);

if (!fs.existsSync(migrationsDir)) {
  throw new Error(
    `Database migrations directory not found: ${migrationsDir}`
  );
}

db.exec(`
  CREATE TABLE IF NOT EXISTS schema_migrations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    filename TEXT NOT NULL UNIQUE,
    applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )
`);

const migrationFiles = fs
  .readdirSync(migrationsDir)
  .filter(file => file.endsWith(".sql"))
  .sort();

for (const filename of migrationFiles) {

  // Do not insert demo trip data in production.
  if (
    process.env.NODE_ENV === "production" &&
    filename === "003_demo_trip.sql"
  ) {
    continue;
  }

  const applied = db.prepare(`
    SELECT filename
    FROM schema_migrations
    WHERE filename = ?
  `).get(filename);

  if (applied) continue;

  let sql = fs.readFileSync(
    path.join(migrationsDir, filename),
    "utf8"
  );

  // Avoid duplicate ALTER TABLE columns in existing databases.
  sql = sql.replace(
    /ALTER TABLE\s+(\w+)\s+ADD COLUMN\s+(\w+)[^;]*;/gi,
    (statement, table, column) => {
      const columns = db.prepare(
        `PRAGMA table_info("${table}")`
      ).all() as { name: string }[];

      return columns.some(item => item.name === column)
        ? ""
        : statement;
    }
  );

  const applyMigration = db.transaction(() => {
    db.exec(sql);

    db.prepare(`
      INSERT INTO schema_migrations (filename)
      VALUES (?)
    `).run(filename);
  });

  applyMigration();
}

export default db;

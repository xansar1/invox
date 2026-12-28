import "./env";

import { existsSync } from "node:fs";
import { DatabaseSync, type SQLOutputValue } from "node:sqlite";

import { pool, transaction } from "../src/lib/db";
import { migrate } from "./migrate";

/** Copies the trips of the old data/invox.db. The old file is only read. */
const file = process.argv[2] || "data/invox.db";
if (!existsSync(file)) throw new Error(`${file} does not exist.`);
await migrate();

const old = new DatabaseSync(file, { readOnly: true });
const all = (sql: string) => old.prepare(sql).all() as Record<string, SQLOutputValue>[];
let copied = 0, skipped = 0;

for (const trip of all("SELECT * FROM trips")) {
  const mine = (table: string, more = "") => old.prepare(`SELECT * FROM ${table} WHERE trip_id = ? ${more}`).all(trip.id) as Record<string, SQLOutputValue>[];
  const expenses = mine("trip_expenses");
  // The sample trip that nobody used
  if (trip.id === "trip-demo" && !expenses.length) continue;
  const added = await transaction(async (db) => {
    const result = await db.query(
      `INSERT INTO trips (id, name, location, start_date, end_date, status, completed_at) VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT DO NOTHING`,
      [trip.id, trip.name, trip.location || "", trip.start_date || null, trip.end_date || null, trip.status, trip.completed_at || null]
    );
    if (!result.rowCount) return false;
    for (const p of mine("trip_participants")) await db.query("INSERT INTO trip_participants (id, trip_id, name) VALUES ($1,$2,$3)", [p.id, trip.id, p.name]);
    for (const e of expenses) {
      await db.query("INSERT INTO trip_expenses (id, trip_id, paid_by, category, description, amount_paise, expense_date) VALUES ($1,$2,$3,$4,$5,$6,$7)", [e.id, trip.id, e.paid_by, e.category, e.description || "", e.amount_paise, e.expense_date]);
      for (const s of old.prepare("SELECT * FROM trip_expense_shares WHERE expense_id = ?").all(e.id) as Record<string, SQLOutputValue>[])
        await db.query("INSERT INTO trip_expense_shares VALUES ($1,$2,$3)", [e.id, s.participant_id, s.share_paise]);
    }
    for (const s of mine("trip_settlements")) await db.query("INSERT INTO trip_settlements (id, trip_id, from_id, to_id, amount_paise, paid_on, method, notes) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)", [s.id, trip.id, s.from_participant_id, s.to_participant_id, s.amount_paise, s.payment_date, s.payment_method || "Other", s.notes || ""]);
    return true;
  });
  if (added) copied++; else skipped++;
}
old.close();
await pool().end();
console.log(`${copied} trips copied, ${skipped} were already there.`);

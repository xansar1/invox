import "server-only";

import type { PoolClient } from "pg";

import { pool, rows } from "./db";
import type { Balance } from "./trip-math";

export type Trip = { id: string; name: string; location: string; start_date: string | null; end_date: string | null; status: "active" | "completed"; completed_at: Date | null };

export async function getBalances(tripId: string, client: Pick<PoolClient, "query"> = pool()): Promise<Balance[]> {
  const people = await rows<Omit<Balance, "net">>(
    `SELECT p.id, p.name,
       (SELECT COALESCE(SUM(amount_paise), 0)::bigint FROM trip_expenses WHERE trip_id = p.trip_id AND paid_by = p.id) AS paid,
       (SELECT COALESCE(SUM(share_paise), 0)::bigint FROM trip_expense_shares WHERE participant_id = p.id) AS share,
       (SELECT COALESCE(SUM(amount_paise), 0)::bigint FROM trip_settlements WHERE from_id = p.id) AS sent,
       (SELECT COALESCE(SUM(amount_paise), 0)::bigint FROM trip_settlements WHERE to_id = p.id) AS received
     FROM trip_participants p WHERE p.trip_id = $1 ORDER BY lower(p.name)`, [tripId], client);
  return people.map((p) => ({ ...p, net: p.paid - p.share + p.sent - p.received }));
}

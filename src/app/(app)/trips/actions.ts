"use server";

import type { PoolClient } from "pg";

import { act } from "@/lib/action";
import { today } from "@/lib/dates";
import { one, rows, transaction } from "@/lib/db";
import { InputError, METHODS, read } from "@/lib/form";
import { money } from "@/lib/money";
import { split } from "@/lib/trip-math";
import { getBalances } from "@/lib/trips";

/** Locks the trip, so that nothing is added while it is being finished. */
async function lock(client: PoolClient, tripId: string, status: "active" | "completed") {
  const trip = await one<{ status: string }>("SELECT status FROM trips WHERE id = $1 FOR UPDATE", [String(tripId)], client);
  if (!trip) throw new InputError("This trip was not found.");
  if (trip.status !== status) throw new InputError(status === "active" ? "This trip is finished. Open it again to change it." : "Finish the trip first.");
}

export async function createTrip(data: FormData) {
  return act(async () => {
    const form = read(data);
    const start = form.date("start", "The start date"), end = form.date("end", "The end date");
    if (end < start) throw new InputError("The end date is before the start date.");
    const names = data.getAll("person").map((p) => String(p).trim()).filter(Boolean);
    if (!names.length) throw new InputError("Add at least one person.");
    if (names.some((n) => n.length > 80)) throw new InputError("A name can have 80 characters at most.");
    if (new Set(names.map((n) => n.toLowerCase())).size < names.length) throw new InputError("Two people have the same name.");
    const id = await transaction(async (client) => {
      const trip = (await one<{ id: string }>("INSERT INTO trips (name, location, start_date, end_date) VALUES ($1,$2,$3,$4) RETURNING id", [form.text("name", "The trip name", 120, true), form.text("location", "The place", 120), start, end], client))!;
      for (const name of names) await client.query("INSERT INTO trip_participants (trip_id, name) VALUES ($1,$2)", [trip.id, name]);
      return trip.id;
    });
    return { to: `/trips/${id}` };
  });
}

export async function saveTripExpense(tripId: string, expenseId: string | null, data: FormData) {
  return act(async () => {
    const form = read(data);
    const amount = form.paise("amount", "The amount"), date = form.date("date", "The date");
    const chosen = form.text("category", "The category", 60, true);
    const category = chosen === "Other" ? form.text("custom", "Your own category", 60) || "Other" : chosen;
    const payer = form.text("payer", "The payer", 80, true), description = form.text("description", "The description", 300);
    const people = [...new Set([payer, ...data.getAll("person").map(String)])];
    await transaction(async (client) => {
      await lock(client, tripId, "active");
      const known = await rows<{ id: string }>("SELECT id FROM trip_participants WHERE trip_id = $1 AND id = ANY($2)", [tripId, people], client);
      if (known.length !== people.length) throw new InputError("Someone in this split is not part of the trip.");
      let id = expenseId;
      if (id) {
        const found = await one("UPDATE trip_expenses SET paid_by=$3, category=$4, description=$5, amount_paise=$6, expense_date=$7 WHERE id=$1 AND trip_id=$2 RETURNING id", [id, tripId, payer, category, description, amount, date], client);
        if (!found) throw new InputError("This expense was not found.");
        await client.query("DELETE FROM trip_expense_shares WHERE expense_id = $1", [id]);
      } else
        id = (await one<{ id: string }>("INSERT INTO trip_expenses (trip_id, paid_by, category, description, amount_paise, expense_date) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id", [tripId, payer, category, description, amount, date], client))!.id;
      for (const [n, share] of split(amount, people.length).entries()) await client.query("INSERT INTO trip_expense_shares VALUES ($1,$2,$3)", [id, people[n], share]);
    });
    return expenseId ? { to: `/trips/${tripId}` } : { ok: "The expense is saved." };
  });
}

export async function deleteTripExpense(tripId: string, expenseId: string) {
  return act(async () => {
    await transaction(async (client) => {
      await lock(client, tripId, "active");
      await client.query("DELETE FROM trip_expenses WHERE id = $1 AND trip_id = $2", [expenseId, tripId]);
    });
    return { ok: "The expense is deleted." };
  });
}

export async function addPerson(tripId: string, data: FormData) {
  return act(async () => {
    const name = read(data).text("name", "The name", 80, true);
    await transaction(async (client) => {
      await lock(client, tripId, "active");
      if (await one("SELECT 1 FROM trip_participants WHERE trip_id = $1 AND lower(name) = lower($2)", [tripId, name], client)) throw new InputError(`${name} is already in this trip.`);
      await client.query("INSERT INTO trip_participants (trip_id, name) VALUES ($1,$2)", [tripId, name]);
    });
    return { ok: `${name} is added.` };
  });
}

export async function removePerson(tripId: string, personId: string) {
  return act(async () => {
    await transaction(async (client) => {
      await lock(client, tripId, "active");
      const used = await one(
        `SELECT 1 FROM trip_expenses WHERE paid_by = $1 UNION SELECT 1 FROM trip_expense_shares WHERE participant_id = $1
         UNION SELECT 1 FROM trip_settlements WHERE from_id = $1 OR to_id = $1`, [personId], client);
      if (used) throw new InputError("This person is part of an expense and cannot be removed.");
      await client.query("DELETE FROM trip_participants WHERE id = $1 AND trip_id = $2", [personId, tripId]);
    });
    return { ok: "The person is removed." };
  });
}

export async function finishTrip(tripId: string) {
  return act(async () => {
    await transaction(async (client) => {
      await lock(client, tripId, "active");
      if (!(await one("SELECT 1 FROM trip_expenses WHERE trip_id = $1 LIMIT 1", [tripId], client))) throw new InputError("Add at least one expense first.");
      await client.query("UPDATE trips SET status = 'completed', completed_at = now() WHERE id = $1", [tripId]);
    });
    return { ok: "The trip is finished." };
  });
}

export async function reopenTrip(tripId: string) {
  return act(async () => {
    await transaction(async (client) => {
      await lock(client, tripId, "completed");
      await client.query("UPDATE trips SET status = 'active', completed_at = NULL WHERE id = $1", [tripId]);
    });
    return { ok: "The trip is open again." };
  });
}

export async function deleteTrip(tripId: string) {
  return act(async () => {
    await transaction(async (client) => {
      // Expenses and settlements point at people, so they go first.
      await client.query("DELETE FROM trip_settlements WHERE trip_id = $1", [tripId]);
      await client.query("DELETE FROM trip_expenses WHERE trip_id = $1", [tripId]);
      await client.query("DELETE FROM trips WHERE id = $1", [tripId]);
    });
    return { to: "/trips" };
  });
}

export async function settle(tripId: string, data: FormData) {
  return act(async () => {
    const form = read(data);
    const amount = form.paise("amount", "The amount"), date = form.date("date", "The date");
    if (date > today()) throw new InputError("The date is in the future.");
    const method = form.pick("method", "how it was paid", METHODS), notes = form.text("notes", "The note", 300);
    const from = form.text("from", "Who paid", 80, true), to = form.text("to", "Who got the money", 80, true);
    await transaction(async (client) => {
      await lock(client, tripId, "completed");
      const balances = await getBalances(tripId, client);
      const sender = balances.find((p) => p.id === from), receiver = balances.find((p) => p.id === to);
      if (!sender || !receiver) throw new InputError("Someone here is not part of the trip.");
      if (sender.net >= 0) throw new InputError(`${sender.name} owes nothing.`);
      if (receiver.net <= 0) throw new InputError(`${receiver.name} gets no money.`);
      const most = Math.min(-sender.net, receiver.net);
      if (amount > most) throw new InputError(`The most for this payment is ${money(most)}.`);
      await client.query("INSERT INTO trip_settlements (trip_id, from_id, to_id, amount_paise, paid_on, method, notes) VALUES ($1,$2,$3,$4,$5,$6,$7)", [tripId, from, to, amount, date, method, notes]);
    });
    return { ok: "The payment is recorded." };
  });
}

export async function deleteSettlement(tripId: string, settlementId: string) {
  return act(async () => {
    await rows("DELETE FROM trip_settlements WHERE id = $1 AND trip_id = $2", [settlementId, tripId]);
    return { ok: "The payment is deleted." };
  });
}

"use server";

import { act } from "@/lib/action";
import { rows } from "@/lib/db";
import { today } from "@/lib/dates";
import { id as checkId, InputError, METHODS, read } from "@/lib/form";

export async function saveExpense(id: string | null, data: FormData) {
  return act(async () => {
    const form = read(data);
    const date = form.date("date", "The date");
    if (date > today()) throw new InputError("The date is in the future.");
    const values = [date, form.text("category", "The category", 60, true), form.text("description", "The description", 300), form.paise("amount", "The amount"), form.pick("method", "how it was paid", METHODS)];
    if (id) await rows("UPDATE expenses SET spent_on=$2, category=$3, description=$4, amount_paise=$5, method=$6 WHERE id=$1", [checkId(id, "The expense"), ...values]);
    else await rows("INSERT INTO expenses (spent_on, category, description, amount_paise, method) VALUES ($1,$2,$3,$4,$5)", values);
    return id ? { to: "/expenses" } : { ok: "The expense is saved." };
  });
}

export async function deleteExpense(id: string) {
  return act(async () => {
    await rows("DELETE FROM expenses WHERE id = $1", [checkId(id, "The expense")]);
    return { ok: "The expense is deleted." };
  });
}

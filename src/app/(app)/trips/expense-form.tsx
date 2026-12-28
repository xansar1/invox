"use client";

import { useState } from "react";

import { ActionForm, Submit } from "@/components/form";
import { Field } from "@/components/ui";
import { money, plain, toPaise } from "@/lib/money";
import { split } from "@/lib/trip-math";
import { saveTripExpense } from "./actions";

const CATEGORIES = ["Fuel", "Food", "Hotel", "Toll", "Parking", "Tickets", "Shopping", "Other"];
export type TripExpense = { id: string; paid_by: string; payer: string; category: string; description: string; amount_paise: number; expense_date: string; people: string[] };

export default function ExpenseForm({ tripId, people, today, edit }: { tripId: string; people: { id: string; name: string }[]; today: string; edit?: TripExpense }) {
  const own = edit && !CATEGORIES.includes(edit.category);
  const [category, setCategory] = useState(own ? "Other" : edit?.category || "Food");
  const [payer, setPayer] = useState(edit?.paid_by || people[0]?.id || "");
  const [amount, setAmount] = useState(edit ? plain(edit.amount_paise) : "");
  // Kept as the people who are left out, so that a new person joins the next split without being ticked.
  const [out, setOut] = useState<string[]>(edit ? people.filter((p) => !edit.people.includes(p.id)).map((p) => p.id) : []);
  const inside = people.filter((p) => p.id === payer || !out.includes(p.id));
  const paise = toPaise(amount) || 0;
  return (
    <ActionForm
      action={async (data) => { const answer = await saveTripExpense(tripId, edit?.id ?? null, data); if (answer?.ok) { setAmount(""); setOut([]); setCategory("Food"); } return answer; }}
      clear className="space-y-3"
    >
      <div className="grid grid-cols-2 gap-3">
        <Field label="Amount (₹)"><input className="input" name="amount" inputMode="decimal" required placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
        <Field label="Category"><select className="input" name="category" value={category} onChange={(e) => setCategory(e.target.value)}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
      </div>
      {category === "Other" && <Field label="Your own category"><input className="input" name="custom" maxLength={60} defaultValue={own ? edit.category : ""} /></Field>}
      <Field label="What was it for?"><input className="input" name="description" maxLength={300} defaultValue={edit?.description} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Paid by"><select className="input" name="payer" value={payer} onChange={(e) => setPayer(e.target.value)}>{people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
        <Field label="Date"><input className="input" name="date" type="date" required defaultValue={edit?.expense_date || today} /></Field>
      </div>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">Split between</legend>
        <div className="grid gap-x-4 sm:grid-cols-2">
          {people.map((p) => (
            <label key={p.id} className="flex min-h-11 items-center gap-2.5 text-sm">
              <input type="checkbox" name="person" value={p.id} checked={inside.includes(p)} disabled={p.id === payer} onChange={(e) => setOut((old) => (e.target.checked ? old.filter((k) => k !== p.id) : [...old, p.id]))} className="h-5 w-5 shrink-0 accent-blue-600" />
              <span className="min-w-0 break-words">{p.name}</span>
            </label>
          ))}
        </div>
        <p className="num mt-1 text-sm text-soft">{paise > 0 ? `About ${money(split(paise, inside.length)[0])} for each of ${inside.length}.` : "The payer is always part of the split."}</p>
      </fieldset>
      <Submit className="btn-main w-full">{edit ? "Save changes" : "Add expense"}</Submit>
    </ActionForm>
  );
}

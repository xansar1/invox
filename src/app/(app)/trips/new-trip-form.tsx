"use client";

import { Plus, X } from "lucide-react";
import { useState } from "react";

import { ActionForm, Submit } from "@/components/form";
import { Field } from "@/components/ui";
import { createTrip } from "./actions";

export default function NewTripForm() {
  const [people, setPeople] = useState([0, 1]);
  return (
    <ActionForm action={createTrip} className="space-y-3">
      <Field label="Name"><input className="input" name="name" required maxLength={120} placeholder="Weekend trip" /></Field>
      <Field label="Place"><input className="input" name="location" maxLength={120} placeholder="Kodaikanal" /></Field>
      <div className="grid grid-cols-2 gap-3"><Field label="From"><input className="input" name="start" type="date" required /></Field><Field label="To"><input className="input" name="end" type="date" required /></Field></div>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">People</legend>
        <div className="space-y-2">
          {people.map((key, n) => (
            <div key={key} className="flex gap-2">
              <input className="input" name="person" aria-label={`Person ${n + 1}`} placeholder={`Person ${n + 1}`} maxLength={80} required={n === 0} />
              <button type="button" aria-label={`Remove person ${n + 1}`} disabled={people.length === 1} onClick={() => setPeople((old) => old.filter((k) => k !== key))} className="flex h-11 w-10 shrink-0 items-center justify-center rounded-xl text-soft hover:bg-red-50 hover:text-red-700 disabled:opacity-30"><X size={18} /></button>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => setPeople((old) => [...old, Math.max(...old) + 1])} className="mt-2 inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-brand"><Plus size={16} aria-hidden />Add person</button>
      </fieldset>
      <Submit className="btn-main w-full">Create trip</Submit>
    </ActionForm>
  );
}

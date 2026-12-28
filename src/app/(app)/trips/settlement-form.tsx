"use client";

import { useState } from "react";

import { ActionForm, Submit } from "@/components/form";
import { Field } from "@/components/ui";
import { money, plain } from "@/lib/money";
import type { Balance, Transfer } from "@/lib/trip-math";
import { settle } from "./actions";

export default function SettlementForm({ tripId, balances, plan, today, methods }: { tripId: string; balances: Balance[]; plan: Transfer[]; today: string; methods: string[] }) {
  const debtors = balances.filter((p) => p.net < 0), creditors = balances.filter((p) => p.net > 0);
  const [from, setFrom] = useState(plan[0].fromId);
  const [to, setTo] = useState(plan[0].toId);
  const most = Math.min(-(debtors.find((p) => p.id === from)?.net ?? 0), creditors.find((p) => p.id === to)?.net ?? 0);
  return (
    <ActionForm action={settle.bind(null, tripId)} className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Who paid?"><select className="input" name="from" value={from} onChange={(e) => setFrom(e.target.value)}>{debtors.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
        <Field label="To whom?"><select className="input" name="to" value={to} onChange={(e) => setTo(e.target.value)}>{creditors.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
        <Field label="Amount (₹)" note={`At most ${money(most)}`}><input key={`${from}${to}`} className="input" name="amount" inputMode="decimal" required defaultValue={plain(most)} /></Field>
        <Field label="Date"><input className="input" name="date" type="date" required defaultValue={today} max={today} /></Field>
        <Field label="Paid by"><select className="input" name="method">{methods.map((m) => <option key={m}>{m}</option>)}</select></Field>
        <Field label="Note"><input className="input" name="notes" maxLength={300} /></Field>
      </div>
      <Submit className="btn-main w-full">Record payment</Submit>
    </ActionForm>
  );
}

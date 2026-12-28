"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";

import { Message } from "@/components/form";
import { Field, StateOptions } from "@/components/ui";
import type { Result } from "@/lib/form";
import { calculate } from "@/lib/invoice-math";
import { money, plain, toMilli, toPaise } from "@/lib/money";
import { saveInvoice, type InvoiceInput } from "./actions";

type Line = InvoiceInput["lines"][number] & { key: number };
type Props = {
  id: string | null;
  start: Omit<InvoiceInput, "lines"> & { lines: InvoiceInput["lines"] };
  customers: { id: string; name: string; state_code: string }[];
  products: { name: string; description: string; unit: string; price_paise: number; hsn: string; gst_bp: number }[];
  settings: { gst: boolean; state: string; round: boolean };
};
const blank = { name: "", hsn: "", unit: "", qty: "1", rate: "", gst: "18" };

export default function InvoiceEditor({ id, start, customers, products, settings }: Props) {
  const [head, setHead] = useState(start);
  const [lines, setLines] = useState<Line[]>(() => (start.lines.length ? start.lines : [blank]).map((line, key) => ({ ...line, key })));
  const [result, setResult] = useState<Result>({});
  const [busy, begin] = useTransition();
  const set = (values: Partial<Props["start"]>) => setHead((old) => ({ ...old, ...values }));
  const change = (key: number, values: Partial<Line>) => setLines((old) => old.map((line) => (line.key === key ? { ...line, ...values } : line)));

  const sums = calculate(
    lines.map((l) => ({ qtyMilli: toMilli(l.qty) || 0, ratePaise: toPaise(l.rate) || 0, gstBp: toPaise(l.gst) || 0 })),
    { discount: toPaise(head.discount) || 0, gst: settings.gst, sameState: head.placeOfSupply === settings.state, round: settings.round }
  );

  /** A known product fills in the rest of its line. */
  function name(key: number, value: string) {
    const product = products.find((p) => p.name === value);
    change(key, product ? { name: value, hsn: product.hsn, unit: product.unit, rate: plain(product.price_paise), gst: String(product.gst_bp / 100) } : { name: value });
  }
  const save = (issue: boolean) => {
    if (issue && !window.confirm("Issue this invoice? It gets its number and cannot be changed afterwards.")) return;
    setResult({});
    begin(async () => {
      const answer = await saveInvoice(id, { ...head, lines: lines.map(({ name, hsn, unit, qty, rate, gst }) => ({ name, hsn, unit, qty, rate, gst })) }, issue);
      if (answer) setResult(answer);
    });
  };

  return (
    <form onSubmit={(e) => { e.preventDefault(); save(false); }} className="space-y-5">
      <section className="card grid gap-4 p-4 sm:grid-cols-2 sm:p-6 lg:grid-cols-4">
        <Field label="Customer" className="sm:col-span-2">
          <select className="input" required value={head.customerId} onChange={(e) => { const c = customers.find((x) => x.id === e.target.value); set({ customerId: e.target.value, placeOfSupply: c?.state_code || settings.state }); }}>
            <option value="">Choose a customer</option>
            {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="Invoice date"><input className="input" type="date" required value={head.issueDate} onChange={(e) => set({ issueDate: e.target.value })} /></Field>
        <Field label="Due date"><input className="input" type="date" required min={head.issueDate} value={head.dueDate} onChange={(e) => set({ dueDate: e.target.value })} /></Field>
        {settings.gst && (
          <Field label="Place of supply" className="sm:col-span-2" note={head.placeOfSupply === settings.state ? "Your own state: CGST and SGST" : "Another state: IGST"}>
            <select className="input" value={head.placeOfSupply} onChange={(e) => set({ placeOfSupply: e.target.value })}><StateOptions /></select>
          </Field>
        )}
      </section>

      <section className="card p-4 sm:p-6">
        <h2 className="mb-4 font-semibold">Items</h2>
        <datalist id="products">{products.map((p, n) => <option key={n} value={p.name}>{p.description}</option>)}</datalist>
        <div className="space-y-4">
          {lines.map((line, n) => (
            <fieldset key={line.key} className="grid grid-cols-2 gap-3 border-b border-line pb-4 sm:grid-cols-12">
              <legend className="sr-only">Item {n + 1}</legend>
              <Field label="Item" className={`col-span-2 ${settings.gst ? "sm:col-span-4" : "sm:col-span-5"}`}><input className="input" list="products" maxLength={300} value={line.name} onChange={(e) => name(line.key, e.target.value)} /></Field>
              {settings.gst && <Field label="HSN/SAC" className="sm:col-span-2"><input className="input" maxLength={10} value={line.hsn} onChange={(e) => change(line.key, { hsn: e.target.value })} /></Field>}
              <Field label="Quantity" className={settings.gst ? "sm:col-span-1" : "sm:col-span-2"}><input className="input" inputMode="decimal" value={line.qty} onChange={(e) => change(line.key, { qty: e.target.value })} /></Field>
              <Field label="Rate (₹)" className="sm:col-span-2"><input className="input" inputMode="decimal" placeholder="0.00" value={line.rate} onChange={(e) => change(line.key, { rate: e.target.value })} /></Field>
              {settings.gst && <Field label="GST %" className="sm:col-span-1"><input className="input" inputMode="decimal" value={line.gst} onChange={(e) => change(line.key, { gst: e.target.value })} /></Field>}
              <div className="col-span-2 flex items-end justify-between gap-2 sm:justify-end">
                <span className="num pb-3 text-sm font-semibold">{money(sums.lines[n].amount)}</span>
                <button type="button" aria-label={`Remove item ${n + 1}`} disabled={lines.length === 1} onClick={() => setLines((old) => old.filter((l) => l.key !== line.key))} className="flex h-11 w-10 items-center justify-center rounded-xl text-soft hover:bg-red-50 hover:text-red-700 disabled:opacity-30"><Trash2 size={18} /></button>
              </div>
            </fieldset>
          ))}
        </div>
        <button type="button" onClick={() => setLines((old) => [...old, { ...blank, key: Math.max(...old.map((l) => l.key)) + 1 }])} className="btn-soft mt-4"><Plus size={17} aria-hidden />Add item</button>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card space-y-4 p-4 sm:p-6">
          <Field label="Note to the customer"><textarea className="input" rows={2} maxLength={1000} value={head.notes} onChange={(e) => set({ notes: e.target.value })} /></Field>
          <Field label="Terms"><textarea className="input" rows={3} maxLength={2000} value={head.terms} onChange={(e) => set({ terms: e.target.value })} /></Field>
        </section>
        <section className="card p-4 sm:p-6">
          <Field label="Discount (₹)" className="mb-4"><input className="input" inputMode="decimal" placeholder="0.00" value={head.discount} onChange={(e) => set({ discount: e.target.value })} /></Field>
          <Sums {...sums} />
        </section>
      </div>

      <Message result={result} />
      <div className="flex flex-wrap justify-end gap-2">
        <button type="submit" disabled={busy} className="btn-soft">{busy ? "Saving…" : "Save as draft"}</button>
        <button type="button" disabled={busy} onClick={() => save(true)} className="btn-main">Issue invoice</button>
      </div>
    </form>
  );
}

export function Sums({ subtotal, discount, cgst, sgst, igst, roundOff, total }: { subtotal: number; discount: number; cgst: number; sgst: number; igst: number; roundOff: number; total: number }) {
  const list: [string, number][] = [["Subtotal", subtotal], ["Discount", -discount], ["CGST", cgst], ["SGST", sgst], ["IGST", igst], ["Round off", roundOff]];
  return (
    <dl className="num space-y-2 text-sm">
      {list.filter(([label, value]) => value || label === "Subtotal").map(([label, value]) => <div key={label} className="flex justify-between gap-4"><dt className="text-soft">{label}</dt><dd>{money(value)}</dd></div>)}
      <div className="flex justify-between gap-4 border-t border-line pt-3 text-lg font-bold"><dt>Total</dt><dd>{money(total)}</dd></div>
    </dl>
  );
}

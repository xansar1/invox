import { Pencil, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { ActionButton, ActionForm, Submit } from "@/components/form";
import { Card, Empty, Field, PageHead, Pager } from "@/components/ui";
import { PAGE, pageOf } from "@/lib/data";
import { showDate, today } from "@/lib/dates";
import { one, rows } from "@/lib/db";
import { isId, METHODS } from "@/lib/form";
import { money, plain } from "@/lib/money";
import { requireOwner } from "@/lib/session";
import { deleteExpense, saveExpense } from "./actions";

export const metadata: Metadata = { title: "Expenses" };
type Expense = { id: string; spent_on: string; category: string; description: string; amount_paise: number; method: string };
const COMMON = ["Software", "Travel", "Food", "Office", "Internet and phone", "Advertising", "Equipment", "Fees"];

export default async function ExpensesPage({ searchParams }: { searchParams: Promise<{ page?: string; edit?: string }> }) {
  await requireOwner();
  const query = await searchParams, page = pageOf(query.page);
  const [found, edit, categories, month] = await Promise.all([
    rows<Expense>(`SELECT * FROM expenses ORDER BY spent_on DESC, created_at DESC LIMIT ${PAGE + 1} OFFSET $1`, [(page - 1) * PAGE]),
    isId(query.edit) ? one<Expense>("SELECT * FROM expenses WHERE id = $1", [query.edit]) : undefined,
    rows<{ category: string }>("SELECT category FROM expenses GROUP BY category ORDER BY count(*) DESC LIMIT 20"),
    one<{ sum: number }>("SELECT COALESCE(SUM(amount_paise), 0)::bigint AS sum FROM expenses WHERE to_char(spent_on, 'YYYY-MM') = $1", [today().slice(0, 7)]),
  ]);
  return (
    <>
      <PageHead title="Expenses" note={`${money(month!.sum)} this month. Trip expenses are kept under Trips.`} />
      <div className="grid items-start gap-5 lg:grid-cols-[20rem_1fr]">
        <Card title={edit ? "Edit expense" : "New expense"} side={edit && <Link href="/expenses" className="text-sm text-brand hover:underline">Cancel</Link>}>
          <ActionForm key={edit?.id || "new"} action={saveExpense.bind(null, edit?.id ?? null)} clear={!edit} className="space-y-3">
            <Field label="Amount (₹)"><input className="input" name="amount" inputMode="decimal" required placeholder="0.00" defaultValue={edit ? plain(edit.amount_paise) : ""} /></Field>
            <Field label="Category"><input className="input" name="category" list="categories" required maxLength={60} defaultValue={edit?.category} /></Field>
            <datalist id="categories">{[...new Set([...categories.map((c) => c.category), ...COMMON])].map((c) => <option key={c} value={c} />)}</datalist>
            <Field label="What was it for?"><input className="input" name="description" maxLength={300} defaultValue={edit?.description} /></Field>
            <Field label="Date"><input className="input" name="date" type="date" required max={today()} defaultValue={edit?.spent_on || today()} /></Field>
            <Field label="Paid by"><select className="input" name="method" defaultValue={edit?.method}>{METHODS.map((m) => <option key={m}>{m}</option>)}</select></Field>
            <Submit className="btn-main w-full">{edit ? "Save changes" : "Add expense"}</Submit>
          </ActionForm>
        </Card>
        <div className="min-w-0">
          <div className="card overflow-hidden">
            {found.length ? (
              <ul className="divide-y divide-line">
                {found.slice(0, PAGE).map((e) => (
                  <li key={e.id} className="flex items-center gap-3 p-4 sm:px-6">
                    <div className="min-w-0 flex-1"><p className="font-semibold break-words">{e.description || e.category}</p><p className="text-sm break-words text-soft">{showDate(e.spent_on)}, {e.category}, {e.method}</p></div>
                    <p className="num font-semibold whitespace-nowrap">{money(e.amount_paise)}</p>
                    <div className="flex">
                      <Link href={`/expenses?edit=${e.id}`} aria-label="Edit expense" className="flex h-11 w-10 items-center justify-center rounded-xl text-soft hover:bg-slate-100"><Pencil size={17} /></Link>
                      <ActionButton action={deleteExpense.bind(null, e.id)} ask={`Delete this expense of ${money(e.amount_paise)}?`} label="Delete expense" className="flex h-11 w-10 items-center justify-center rounded-xl text-soft hover:bg-red-50 hover:text-red-700"><Trash2 size={17} /></ActionButton>
                    </div>
                  </li>
                ))}
              </ul>
            ) : <Empty>No expenses yet.</Empty>}
          </div>
          <Pager page={page} more={found.length > PAGE} href={(p) => `/expenses?page=${p}`} />
        </div>
      </div>
    </>
  );
}

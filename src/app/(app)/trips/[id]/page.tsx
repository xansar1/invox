import { ArrowRight, Pencil, Trash2, X } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ActionButton, ActionForm, Submit } from "@/components/form";
import { Card, Empty, PageHead, Stat } from "@/components/ui";
import { showDate, today } from "@/lib/dates";
import { one, rows } from "@/lib/db";
import { METHODS } from "@/lib/form";
import { money } from "@/lib/money";
import { requireOwner } from "@/lib/session";
import { transfers } from "@/lib/trip-math";
import { getBalances, type Trip } from "@/lib/trips";
import { addPerson, deleteSettlement, deleteTrip, deleteTripExpense, finishTrip, removePerson, reopenTrip } from "../actions";
import { TripBadge } from "../badge";
import ExpenseForm, { type TripExpense } from "../expense-form";
import SettlementForm from "../settlement-form";

export const metadata: Metadata = { title: "Trip" };
const ICON = "flex h-11 w-10 shrink-0 items-center justify-center rounded-xl text-soft hover:bg-slate-100";

export default async function TripPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ edit?: string }> }) {
  await requireOwner();
  const { id } = await params, { edit } = await searchParams;
  const trip = await one<Trip>("SELECT * FROM trips WHERE id = $1", [id]);
  if (!trip) notFound();
  const [balances, expenses, settlements] = await Promise.all([
    getBalances(id),
    rows<TripExpense>(
      `SELECT e.*, p.name AS payer, ARRAY(SELECT participant_id FROM trip_expense_shares WHERE expense_id = e.id) AS people
       FROM trip_expenses e JOIN trip_participants p ON p.id = e.paid_by WHERE e.trip_id = $1 ORDER BY e.expense_date DESC, e.created_at DESC`, [id]),
    rows<{ id: string; from_name: string; to_name: string; amount_paise: number; paid_on: string; method: string; notes: string }>(
      `SELECT s.*, f.name AS from_name, t.name AS to_name FROM trip_settlements s JOIN trip_participants f ON f.id = s.from_id JOIN trip_participants t ON t.id = s.to_id
       WHERE s.trip_id = $1 ORDER BY s.paid_on DESC, s.created_at DESC`, [id]),
  ]);
  const active = trip.status === "active", total = expenses.reduce((a, e) => a + e.amount_paise, 0);
  const plan = transfers(balances), open = plan.reduce((a, t) => a + t.amount, 0), editing = active ? expenses.find((e) => e.id === edit) : undefined;
  const people = balances.map(({ id, name }) => ({ id, name })), date = today();

  return (
    <>
      <PageHead title={trip.name} back={{ href: "/trips", label: "trips" }} note={<span className="flex flex-wrap items-center gap-x-3"><TripBadge status={trip.status} />{[trip.location, trip.start_date && `${showDate(trip.start_date)} to ${showDate(trip.end_date)}`].filter(Boolean).join(", ")}</span>}>
        <ActionButton action={deleteTrip.bind(null, id)} ask={`Delete ${trip.name} with all its expenses? This cannot be undone.`} className="btn-red">Delete</ActionButton>
        {active ? <ActionButton action={finishTrip.bind(null, id)} ask="Finish this trip? Then payments between people can be recorded." className="btn-main">Finish trip</ActionButton> : <ActionButton action={reopenTrip.bind(null, id)}>Open again</ActionButton>}
      </PageHead>
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3"><Stat label="Total" value={money(total)} note={`${expenses.length} expenses`} /><Stat label="Still to settle" value={money(open)} /><Stat label="People" value={String(people.length)} /></div>

      <div className="grid items-start gap-5 lg:grid-cols-[1fr_22rem]">
        <div className="min-w-0 space-y-5">
          <Card title="Who owes whom" note={active ? "Until now. Record payments after the trip is finished." : undefined}>
            {plan.length ? <ul className="divide-y divide-line">{plan.map((t) => <li key={t.fromId + t.toId} className="flex items-center justify-between gap-4 py-3 text-sm"><span className="flex min-w-0 flex-wrap items-center gap-2 font-medium"><span className="break-words">{t.from}</span><ArrowRight size={16} className="text-soft" aria-label="pays" /><span className="break-words">{t.to}</span></span><span className="num font-bold whitespace-nowrap">{money(t.amount)}</span></li>)}</ul> : <p className="text-sm text-soft">{total ? "Everything is settled." : "Add the first expense to see this."}</p>}
          </Card>
          <Card title="Expenses">
            {expenses.length ? (
              <ul className="divide-y divide-line">
                {expenses.map((e) => (
                  <li key={e.id} className="flex items-center gap-2 py-3">
                    <div className="min-w-0 flex-1 text-sm"><p className="font-semibold break-words">{e.description || e.category}</p><p className="break-words text-soft">{showDate(e.expense_date)}, {e.category}, paid by {e.payer} for {e.people.length === people.length ? "all" : e.people.length}</p></div>
                    <p className="num text-sm font-semibold whitespace-nowrap">{money(e.amount_paise)}</p>
                    {active && <div className="flex">
                      <Link href={`/trips/${id}?edit=${e.id}`} aria-label="Edit expense" className={ICON}><Pencil size={17} /></Link>
                      <ActionButton action={deleteTripExpense.bind(null, id, e.id)} ask={`Delete this expense of ${money(e.amount_paise)}?`} label="Delete expense" className={ICON}><Trash2 size={17} /></ActionButton>
                    </div>}
                  </li>
                ))}
              </ul>
            ) : <Empty>No expenses yet.</Empty>}
          </Card>
          {settlements.length > 0 && <Card title="Payments between people">
            <ul className="divide-y divide-line">{settlements.map((s) => <li key={s.id} className="flex items-center gap-2 py-3 text-sm"><div className="min-w-0 flex-1"><p className="font-semibold break-words">{s.from_name} paid {s.to_name}</p><p className="break-words text-soft">{showDate(s.paid_on)}, {s.method}{s.notes && `, ${s.notes}`}</p></div><p className="num font-semibold whitespace-nowrap text-emerald-700">{money(s.amount_paise)}</p><ActionButton action={deleteSettlement.bind(null, id, s.id)} ask={`Delete this payment of ${money(s.amount_paise)}?`} label="Delete payment" className={ICON}><Trash2 size={17} /></ActionButton></li>)}</ul>
          </Card>}
        </div>

        <div className="space-y-5">
          {active && <Card title={editing ? "Edit expense" : "New expense"} side={editing && <Link href={`/trips/${id}`} className="text-sm text-brand hover:underline">Cancel</Link>}><ExpenseForm key={editing?.id || "new"} tripId={id} people={people} today={date} edit={editing} /></Card>}
          {!active && plan.length > 0 && <Card title="Record a payment"><SettlementForm key={`${plan[0].fromId}${plan[0].toId}${plan[0].amount}`} tripId={id} balances={balances} plan={plan} today={date} methods={METHODS} /></Card>}
          <Card title="People">
            <ul className="divide-y divide-line">
              {balances.map((p) => (
                <li key={p.id} className="flex items-center gap-2 py-2.5 text-sm">
                  <div className="min-w-0 flex-1"><p className="font-semibold break-words">{p.name}</p><p className="num text-soft">Paid {money(p.paid)}, share {money(p.share)}</p></div>
                  <p className={`num text-right font-semibold whitespace-nowrap ${p.net > 0 ? "text-emerald-700" : p.net < 0 ? "text-red-700" : "text-soft"}`}>{p.net > 0 ? `Gets ${money(p.net)}` : p.net < 0 ? `Owes ${money(-p.net)}` : "Even"}</p>
                  {active && !p.paid && !p.share && <ActionButton action={removePerson.bind(null, id, p.id)} ask={`Remove ${p.name}?`} label={`Remove ${p.name}`} className={ICON}><X size={17} /></ActionButton>}
                </li>
              ))}
            </ul>
            {active && <ActionForm action={addPerson.bind(null, id)} clear className="mt-3"><div className="flex gap-2"><input className="input" name="name" aria-label="Name of the new person" placeholder="Name" required maxLength={80} /><Submit className="btn-soft">Add</Submit></div></ActionForm>}
          </Card>
        </div>
      </div>
    </>
  );
}

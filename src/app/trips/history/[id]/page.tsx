
import { Suspense } from "react";
import { connection } from "next/server";
import db from "@/lib/database";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Receipt,
  Users,
  Wallet,
  ArrowRightLeft,
  CreditCard,
  CircleDollarSign,
} from "lucide-react";
import SettlementForm from "./settlement-form";

type Props = {
  params: Promise<{ id: string }>;
};

type Person = {
  id: string;
  name: string;
  paid: number;
  share: number;
  sent: number;
  received: number;
};

async function ReportContent({ params }: Props) {
  const { id } = await params;
  await connection();

  const trip = db.prepare(`
    SELECT id, name, location, start_date, end_date, completed_at
    FROM trips
    WHERE id = ? AND status = 'completed'
  `).get(id) as {
    id: string;
    name: string;
    location: string | null;
    start_date: string | null;
    end_date: string | null;
    completed_at: string | null;
  } | undefined;

  if (!trip) notFound();

  const people = db.prepare(`
    SELECT id, name
    FROM trip_participants
    WHERE trip_id = ?
    ORDER BY name
  `).all(id) as { id: string; name: string }[];

  const expenses = db.prepare(`
    SELECT
      e.id,
      e.category,
      e.description,
      e.amount_paise,
      e.expense_date,
      p.name AS payer_name
    FROM trip_expenses e
    JOIN trip_participants p ON p.id = e.paid_by
    WHERE e.trip_id = ?
    ORDER BY e.expense_date DESC, e.created_at DESC
  `).all(id) as {
    id: string;
    category: string;
    description: string | null;
    amount_paise: number;
    expense_date: string;
    payer_name: string;
  }[];

  const totalExpenses = expenses.reduce(
    (sum, expense) => sum + expense.amount_paise,
    0
  );

  const settlements = db.prepare(`
    SELECT
      st.id,
      st.from_participant_id,
      st.to_participant_id,
      st.amount_paise,
      st.payment_date,
      st.payment_method,
      st.notes,
      sender.name AS sender_name,
      receiver.name AS receiver_name
    FROM trip_settlements st
    JOIN trip_participants sender
      ON sender.id = st.from_participant_id
    JOIN trip_participants receiver
      ON receiver.id = st.to_participant_id
    WHERE st.trip_id = ?
    ORDER BY st.payment_date DESC, st.created_at DESC
  `).all(id) as {
    id: string;
    from_participant_id: string;
    to_participant_id: string;
    amount_paise: number;
    payment_date: string;
    payment_method: string | null;
    notes: string | null;
    sender_name: string;
    receiver_name: string;
  }[];

  const summary: Person[] = people.map(person => {
    const paid = db.prepare(`
      SELECT COALESCE(SUM(amount_paise), 0) AS total
      FROM trip_expenses
      WHERE trip_id = ? AND paid_by = ?
    `).get(id, person.id) as { total: number };

    const share = db.prepare(`
      SELECT COALESCE(SUM(s.share_paise), 0) AS total
      FROM trip_expense_shares s
      JOIN trip_expenses e ON e.id = s.expense_id
      WHERE e.trip_id = ? AND s.participant_id = ?
    `).get(id, person.id) as { total: number };

    const sent = settlements
      .filter(s => s.from_participant_id === person.id)
      .reduce((sum, s) => sum + s.amount_paise, 0);

    const received = settlements
      .filter(s => s.to_participant_id === person.id)
      .reduce((sum, s) => sum + s.amount_paise, 0);

    return {
      id: person.id,
      name: person.name,
      paid: paid.total,
      share: share.total,
      sent,
      received,
    };
  });

  // Positive = should receive money.
  // Negative = should pay money.
  const balances = summary.map(person => ({
    ...person,
    net: person.paid - person.share + person.sent - person.received,
  }));

  const totalRepaid = settlements.reduce(
    (sum, settlement) => sum + settlement.amount_paise,
    0
  );
  const totalOutstanding = balances.reduce(
    (sum, person) => sum + Math.max(0, person.net),
    0
  );
  const settlementDebtors = balances
    .filter(person => person.net < 0)
    .map(person => ({
      id: person.id,
      name: person.name,
      balancePaise: person.net,
    }));
  const settlementCreditors = balances
    .filter(person => person.net > 0)
    .map(person => ({
      id: person.id,
      name: person.name,
      balancePaise: person.net,
    }));

  // Generate suggested transfers from debtors to creditors.
  const debtors = balances
    .filter(person => person.net < 0)
    .map(person => ({
      id: person.id,
      name: person.name,
      amount: -person.net,
    }));
  const creditors = balances
    .filter(person => person.net > 0)
    .map(person => ({
      id: person.id,
      name: person.name,
      amount: person.net,
    }));

  const transfers: {
    from: string;
    to: string;
    amount: number;
  }[] = [];

  let d = 0;
  let c = 0;

  while (d < debtors.length && c < creditors.length) {
    const amount = Math.min(
      debtors[d].amount,
      creditors[c].amount
    );

    if (amount > 0) {
      transfers.push({
        from: debtors[d].name,
        to: creditors[c].name,
        amount,
      });
    }

    debtors[d].amount -= amount;
    creditors[c].amount -= amount;

    if (debtors[d].amount === 0) d++;
    if (creditors[c].amount === 0) c++;
  }

  return (
    <main className="min-h-screen bg-white p-5 md:p-9">
      <div className="mx-auto max-w-4xl space-y-6">

        <Link
          href="/trips/history"
          className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-blue-600"
        >
          <ArrowLeft size={17} />
          Trip History
        </Link>

        <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="mb-2 flex items-center gap-2 text-sm font-bold text-emerald-600">
                <CheckCircle2 size={17} />
                TRIP COMPLETED
              </p>

              <h1 className="text-3xl font-extrabold text-[#17243B]">
                {trip.name}
              </h1>

              <p className="mt-2 text-slate-500">
                {trip.location || "Location not specified"}
              </p>
            </div>
            <div className="rounded-2xl bg-emerald-50 p-4 text-emerald-600">
              <CheckCircle2 size={30} />
            </div>
          </div>

          <p className="mt-5 text-xs text-slate-400">
            Completed: {trip.completed_at
              ? new Date(trip.completed_at).toLocaleString("en-IN")
              : "Unavailable"}
          </p>
        </section>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <Receipt className="mb-3 text-blue-600" size={21} />
            <p className="text-xs text-slate-500">Total expenses</p>
            <p className="mt-1 text-xl font-bold">
              ₹{(totalExpenses / 100).toFixed(2)}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <Users className="mb-3 text-blue-600" size={21} />
            <p className="text-xs text-slate-500">Participants</p>
            <p className="mt-1 text-xl font-bold">{people.length}</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <Wallet className="mb-3 text-blue-600" size={21} />
            <p className="text-xs text-slate-500">Expense entries</p>
            <p className="mt-1 text-xl font-bold">{expenses.length}</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <CreditCard className="mb-3 text-emerald-600" size={21} />
            <p className="text-xs text-slate-500">Settlements paid</p>
            <p className="mt-1 text-xl font-bold text-emerald-600">
              ₹{(totalRepaid / 100).toFixed(2)}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <CircleDollarSign className="mb-3 text-blue-600" size={21} />
            <p className="text-xs text-slate-500">Remaining outstanding</p>
            <p className="mt-1 text-xl font-bold text-[#17243B]">
              ₹{(totalOutstanding / 100).toFixed(2)}
            </p>
          </div>
        </div>

        <SettlementForm
          tripId={trip.id}
          debtors={settlementDebtors}
          creditors={settlementCreditors}
        />

        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-xl font-bold text-[#17243B]">
            Individual Financial Summary
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Amount paid, actual share and outstanding balance.
          </p>

          <div className="mt-5 space-y-3">
            {balances.map(person => (
              <div
                key={person.id}
                className="rounded-xl border border-slate-100 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold">{person.name}</h3>

                  <span className={`font-bold ${
                    person.net > 0
                      ? "text-emerald-600"
                      : person.net < 0
                        ? "text-red-600"
                        : "text-slate-500"
                  }`}>
                    {person.net > 0
                      ? `Gets ₹${(person.net / 100).toFixed(2)}`
                      : person.net < 0
                        ? `Owes ₹${(-person.net / 100).toFixed(2)}`
                        : "Settled"}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
                  <div>
                    <p className="text-xs text-slate-400">Total paid</p>
                    <p className="mt-1 font-semibold">
                      ₹{(person.paid / 100).toFixed(2)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">Actual share</p>
                    <p className="mt-1 font-semibold">
                      ₹{(person.share / 100).toFixed(2)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">Repaid</p>
                    <p className="mt-1 font-semibold">
                      ₹{(person.sent / 100).toFixed(2)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">Received</p>
                    <p className="mt-1 font-semibold">
                      ₹{(person.received / 100).toFixed(2)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">Remaining balance</p>
                    <p className={`mt-1 font-semibold ${
                      person.net < 0
                        ? "text-red-600"
                        : person.net > 0
                          ? "text-emerald-600"
                          : "text-slate-600"
                    }`}>
                      {person.net < 0
                        ? `Owes ₹${(-person.net / 100).toFixed(2)}`
                        : person.net > 0
                          ? `Gets ₹${(person.net / 100).toFixed(2)}`
                          : "Settled"}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-2">
            <ArrowRightLeft className="text-blue-600" size={22} />
            <h2 className="text-xl font-bold">
              Settlement Summary
            </h2>
          </div>

          <p className="mt-2 text-sm text-slate-500">
            Suggested payments to clear the remaining balances.
          </p>

          <div className="mt-5 space-y-3">
            {transfers.length === 0 ? (
              <p className="rounded-xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-700">
                All participants are settled.
              </p>
            ) : (
              transfers.map((transfer, index) => (
                <div
                  key={index}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 p-4"
                >
                  <div>
                    <p className="font-semibold">
                      {transfer.from}
                      <span className="mx-2 text-blue-600">→</span>
                      {transfer.to}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Suggested repayment
                    </p>
                  </div>

                  <p className="text-lg font-bold text-blue-600">
                    ₹{(transfer.amount / 100).toFixed(2)}
                  </p>
                </div>
              ))
            )}
          </div>

          <p className="mt-4 text-xs text-slate-400">
            These are calculated settlement suggestions, not confirmed payments.
          </p>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-2">
            <CreditCard className="text-emerald-600" size={22} />
            <h2 className="text-xl font-bold text-[#17243B]">
              Settlement History
            </h2>
          </div>

          {settlements.length === 0 ? (
            <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
              No settlement payments recorded yet.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {settlements.map(settlement => (
                <div
                  key={settlement.id}
                  className="flex flex-wrap items-start justify-between gap-3 py-4"
                >
                  <div>
                    <p className="font-semibold text-[#17243B]">
                      {settlement.sender_name}
                      <span className="mx-2 text-blue-600">→</span>
                      {settlement.receiver_name}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      {settlement.payment_date} · {settlement.payment_method ?? "Other"}
                    </p>
                    {settlement.notes && (
                      <p className="mt-1 break-words text-sm text-slate-400">
                        {settlement.notes}
                      </p>
                    )}
                  </div>
                  <p className="font-bold text-emerald-600">
                    ₹{(settlement.amount_paise / 100).toFixed(2)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-xl font-bold">All Trip Expenses</h2>

          <div className="mt-4 space-y-3">
            {expenses.map(expense => (
              <div
                key={expense.id}
                className="flex items-center justify-between gap-3 border-b border-slate-100 py-3"
              >
                <div>
                  <p className="font-semibold">{expense.category}</p>
                  <p className="text-sm text-slate-500">
                    {expense.description} · Paid by {expense.payer_name}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    {expense.expense_date}
                  </p>
                </div>

                <p className="font-bold">
                  ₹{(expense.amount_paise / 100).toFixed(2)}
                </p>
              </div>
            ))}
          </div>
        </section>

        <Link
          href="/trips"
          className="flex w-full items-center justify-center rounded-xl bg-blue-600 px-5 py-3.5 font-semibold text-white hover:bg-blue-700"
        >
          Back to Trip Management
        </Link>

      </div>
    </main>
  );
}

export default function TripReportPage({ params }: Props) {
  return (
    <Suspense fallback={
      <main className="min-h-screen bg-white p-8">
        Loading financial report...
      </main>
    }>
      <ReportContent params={params} />
    </Suspense>
  );
}

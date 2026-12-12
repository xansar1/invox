
import db from "@/lib/database";
import ExpenseForm from "./expense-form";
import ExpenseList from "./expense-list";
import TripFinish from "./trip-finish";
import ParticipantManager from "./participant-manager";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import NewTripForm from "./new-trip-form";

import {
  ArrowLeft,
  Plane,
  Receipt,
  Wallet,
  CheckCircle2,
  Clock,
  ArrowRight,
  History,
} from "lucide-react";

type Trip = {
  id: string;
  name: string;
  location: string | null;
  status: "active" | "completed";
  completed_at: string | null;
};

type Participant = {
  id: string;
  name: string;
};

type ExpenseRow = {
  id: string;
  category: string;
  description: string | null;
  amount_paise: number;
  expense_date: string;
  payer_id: string;
  payer_name: string;
};

type Balance = {
  id: string;
  name: string;
  paid_paise: number;
  share_paise: number;
  sent_paise: number;
  received_paise: number;
  balance_paise: number;
};

function formatMoney(paise: number) {
  return `₹${(paise / 100).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function createSettlementPlan(balances: Balance[]) {
  const debtors = balances
    .filter(p => p.balance_paise < 0)
    .map(p => ({
      id: p.id,
      name: p.name,
      remaining: -p.balance_paise,
    }));

  const creditors = balances
    .filter(p => p.balance_paise > 0)
    .map(p => ({
      id: p.id,
      name: p.name,
      remaining: p.balance_paise,
    }));

  const transfers: {
    from: string;
    to: string;
    amount: number;
  }[] = [];

  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const amount = Math.min(
      debtors[i].remaining,
      creditors[j].remaining
    );

    if (amount > 0) {
      transfers.push({
        from: debtors[i].name,
        to: creditors[j].name,
        amount,
      });
    }

    debtors[i].remaining -= amount;
    creditors[j].remaining -= amount;

    if (debtors[i].remaining === 0) i++;
    if (creditors[j].remaining === 0) j++;
  }

  return transfers;
}

async function TripsContent() {
  await connection();
  // Only show active trip in Trip Management.
  const trip = db.prepare(`
    SELECT id, name, location, status, completed_at
    FROM trips
    WHERE status = 'active'
    ORDER BY created_at DESC
    LIMIT 1
 `).get() as Trip | undefined;

  
    if (!trip) {
    return (
        <main className="min-h-screen bg-[#F5F7FB] p-4 sm:p-5 md:p-9">
        <div className="mx-auto max-w-3xl space-y-6">

            <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-blue-600"
            >
            <ArrowLeft size={17} />
            Dashboard
            </Link>

            <div>
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-blue-600">
                <Plane size={24} />
            </div>

            <h1 className="text-3xl font-extrabold text-[#17243B]">
                Trip Management
            </h1>

            <p className="mt-2 text-slate-500">
                Create and manage your next trip.
            </p>
            </div>

            <NewTripForm />

            <Link
            href="/trips/history"
            className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-300"
            >
            <div>
                <h2 className="font-bold text-[#17243B]">
                Trip History
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                View completed trips and financial reports.
                </p>
            </div>

            <History size={24} className="text-blue-600" />
            </Link>

        </div>
        </main>
    );
    }


  const participants = db.prepare(`
    SELECT id, name
    FROM trip_participants
    WHERE trip_id = ?
    ORDER BY name
  `).all(trip.id) as Participant[];

  const expenseRows = db.prepare(`
    SELECT
      e.id,
      e.category,
      e.description,
      e.amount_paise,
      e.expense_date,
      e.paid_by AS payer_id,
      p.name AS payer_name
    FROM trip_expenses e
    JOIN trip_participants p ON p.id = e.paid_by
    WHERE e.trip_id = ?
    ORDER BY e.expense_date DESC, e.created_at DESC
  `).all(trip.id) as ExpenseRow[];

  const expenses = expenseRows.map(expense => {
    const shares = db.prepare(`
      SELECT participant_id
      FROM trip_expense_shares
      WHERE expense_id = ?
    `).all(expense.id) as { participant_id: string }[];

    return {
      ...expense,
      participant_ids: shares.map(s => s.participant_id),
    };
  });

  const totalExpenses = expenses.reduce(
    (sum, expense) => sum + expense.amount_paise,
    0
  );

  // COMPLETED TRIP REPORT
  if (trip.status === "completed") {
    const balances = db.prepare(`
      SELECT
        p.id,
        p.name,

        COALESCE((
          SELECT SUM(e.amount_paise)
          FROM trip_expenses e
          WHERE e.trip_id = p.trip_id
          AND e.paid_by = p.id
        ), 0) AS paid_paise,

        COALESCE((
          SELECT SUM(s.share_paise)
          FROM trip_expense_shares s
          JOIN trip_expenses e ON e.id = s.expense_id
          WHERE e.trip_id = p.trip_id
          AND s.participant_id = p.id
        ), 0) AS share_paise,

        COALESCE((
          SELECT SUM(st.amount_paise)
          FROM trip_settlements st
          WHERE st.trip_id = p.trip_id
          AND st.from_participant_id = p.id
        ), 0) AS sent_paise,

        COALESCE((
          SELECT SUM(st.amount_paise)
          FROM trip_settlements st
          WHERE st.trip_id = p.trip_id
          AND st.to_participant_id = p.id
        ), 0) AS received_paise

      FROM trip_participants p
      WHERE p.trip_id = ?
      ORDER BY p.name
    `).all(trip.id) as Omit<Balance, "balance_paise">[];

    const finalBalances: Balance[] = balances.map(person => ({
      ...person,
      balance_paise:
        person.paid_paise -
        person.share_paise +
        person.sent_paise -
        person.received_paise,
    }));

    const transfers = createSettlementPlan(finalBalances);

    const settlements = db.prepare(`
      SELECT
        st.id,
        st.amount_paise,
        st.payment_date,
        st.payment_method,
        sender.name AS sender_name,
        receiver.name AS receiver_name
      FROM trip_settlements st
      JOIN trip_participants sender
        ON sender.id = st.from_participant_id
      JOIN trip_participants receiver
        ON receiver.id = st.to_participant_id
      WHERE st.trip_id = ?
      ORDER BY st.payment_date DESC, st.created_at DESC
    `).all(trip.id) as {
      id: string;
      amount_paise: number;
      payment_date: string;
      payment_method: string | null;
      sender_name: string;
      receiver_name: string;
    }[];

    const totalPaidBack = settlements.reduce(
      (sum, payment) => sum + payment.amount_paise,
      0
    );

    const remainingSettlement = finalBalances.reduce(
      (sum, person) => sum + Math.max(0, person.balance_paise),
      0
    );

    const fullySettled = finalBalances.every(
      person => person.balance_paise === 0
    );

    return (
      <main className="min-h-screen bg-[#F5F7FB] p-4 sm:p-5 md:p-9">
        <div className="mx-auto max-w-4xl space-y-6">

          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-blue-600"
          >
            <ArrowLeft size={17} /> Dashboard
          </Link>

          {/* COMPLETED HEADER */}
          <section className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-sm font-semibold text-emerald-600">
                  <CheckCircle2 size={18} />
                  TRIP COMPLETED
                </div>

                <h1 className="mt-3 break-words text-2xl font-extrabold text-[#17243B] sm:text-3xl">
                  {trip.name}
                </h1>

                <p className="mt-2 text-sm text-slate-500">
                  {trip.location ?? "Trip location"}
                </p>
              </div>

              <div className="shrink-0 rounded-xl bg-emerald-50 p-3 text-emerald-600 sm:p-4">
                <Plane size={30} />
              </div>
            </div>

            <p className="mt-4 text-xs text-slate-400">
              Completed: {trip.completed_at?.replace("T", " ").slice(0, 16) ?? "Date unavailable"}
            </p>
          </section>

          {/* FINANCIAL OVERVIEW */}
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="min-w-0 rounded-2xl bg-white p-4 shadow-sm sm:p-5">
              <p className="text-sm text-slate-500">Total expenses</p>
              <p className="mt-2 break-all text-xl font-bold text-[#17243B] sm:text-2xl">
                {formatMoney(totalExpenses)}
              </p>
            </div>

            <div className="min-w-0 rounded-2xl bg-white p-4 shadow-sm sm:p-5">
              <p className="text-sm text-slate-500">Participants</p>
              <p className="mt-2 text-2xl font-bold">
                {participants.length}
              </p>
            </div>

            <div className="min-w-0 rounded-2xl bg-white p-4 shadow-sm sm:p-5">
              <p className="text-sm text-slate-500">Expense entries</p>
              <p className="mt-2 text-2xl font-bold">
                {expenses.length}
              </p>
            </div>

            <div className="min-w-0 rounded-2xl bg-white p-4 shadow-sm sm:p-5">
              <p className="text-sm text-slate-500">Repaid</p>
              <p className="mt-2 text-2xl font-bold text-emerald-600">
                {formatMoney(totalPaidBack)}
              </p>
            </div>
          </section>

          {/* PARTICIPANT REPORT */}
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            <h2 className="text-xl font-bold text-[#17243B]">
              Individual Financial Summary
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Amount paid compared with each person's actual share.
            </p>

            <div className="mt-5 space-y-4">
              {finalBalances.map(person => (
                <div
                  key={person.id}
                  className="rounded-xl border border-slate-100 p-4"
                >
                  <div className="flex flex-wrap justify-between gap-2">
                    <p className="min-w-0 break-words font-semibold">{person.name}</p>

                    <p className={`break-words text-left font-bold sm:text-right ${
                      person.balance_paise > 0
                        ? "text-emerald-600"
                        : person.balance_paise < 0
                          ? "text-red-600"
                          : "text-slate-500"
                    }`}>
                      {person.balance_paise > 0
                        ? `Gets ${formatMoney(person.balance_paise)}`
                        : person.balance_paise < 0
                          ? `Owes ${formatMoney(-person.balance_paise)}`
                          : "Settled"}
                    </p>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-xs text-slate-400">Total paid</p>
                      <p className="mt-1 font-semibold">
                        {formatMoney(person.paid_paise)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-400">Actual share</p>
                      <p className="mt-1 font-semibold">
                        {formatMoney(person.share_paise)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* SETTLEMENT PLAN */}
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            <div className="flex items-center gap-2">
              <Wallet className="text-blue-600" size={22} />
              <h2 className="text-xl font-bold text-[#17243B]">
                Who Pays Whom?
              </h2>
            </div>

            {fullySettled ? (
              <div className="mt-5 rounded-xl bg-emerald-50 p-5 text-center">
                <CheckCircle2 className="mx-auto text-emerald-600" size={32} />
                <p className="mt-2 font-bold text-emerald-700">
                  All participants are settled!
                </p>
              </div>
            ) : transfers.length === 0 ? (
              <p className="mt-5 text-sm text-slate-500">
                No settlement transfers available.
              </p>
            ) : (
              <div className="mt-5 space-y-3">
                {transfers.map((transfer, index) => (
                  <div
                    key={index}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-blue-50 p-4"
                  >
                    <div className="flex min-w-0 flex-wrap items-center gap-2 text-sm font-medium">
                      <span className="break-words">{transfer.from}</span>
                      <ArrowRight size={17} className="text-blue-600" />
                      <span className="break-words">{transfer.to}</span>
                    </div>

                    <span className="shrink-0 break-all font-bold text-blue-700">
                      {formatMoney(transfer.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-5 border-t border-slate-100 pt-4">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Outstanding amount</span>
                <span className="font-bold text-red-600">
                  {formatMoney(remainingSettlement)}
                </span>
              </div>
            </div>
          </section>

          {/* PAYMENT HISTORY */}
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            <div className="flex items-center gap-2">
              <History size={21} className="text-blue-600" />
              <h2 className="text-lg font-bold">Repayment History</h2>
            </div>

            {settlements.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">
                No repayments recorded yet.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {settlements.map(payment => (
                  <div
                    key={payment.id}
                    className="flex items-start justify-between gap-3 border-b border-slate-100 py-3"
                  >
                    <div className="min-w-0">
                      <p className="break-words text-sm font-semibold">
                        {payment.sender_name} → {payment.receiver_name}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {payment.payment_date} · {payment.payment_method ?? "Other"}
                      </p>
                    </div>

                    <p className="shrink-0 break-all font-bold text-emerald-600">
                      {formatMoney(payment.amount_paise)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* EXPENSE HISTORY */}
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            <h2 className="text-lg font-bold">Final Expense History</h2>

            <div className="mt-4 space-y-3">
              {expenses.map(expense => (
                <div
                  key={expense.id}
                  className="flex items-start justify-between gap-3 border-b border-slate-100 py-3"
                >
                <div className="min-w-0">
                    <p className="font-semibold">{expense.category}</p>
                    <p className="text-xs text-slate-500">
                      {expense.description} · Paid by {expense.payer_name}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      {expense.expense_date}
                    </p>
                  </div>

                  <p className="shrink-0 break-all font-bold">
                    {formatMoney(expense.amount_paise)}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <Link
            href="/"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-4 font-semibold text-white hover:bg-blue-700"
          >
            <ArrowLeft size={18} />
            Back to Dashboard
          </Link>

        </div>
      </main>
    );
  }

  // ACTIVE TRIP PAGE
  return (
    <main className="min-h-screen bg-[#F5F7FB] p-4 sm:p-5 md:p-9">
      <div className="mx-auto max-w-3xl space-y-6">

        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-blue-600"
        >
          <ArrowLeft size={17} />
          Back to Dashboard
        </Link>

        <div>
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-blue-600">
            <Plane size={24} />
          </div>

          <h1 className="text-3xl font-extrabold text-[#17243B]">
            Trip Manager
          </h1>

          <p className="mt-2 text-slate-500">
            Manage participants, expenses and trip settlements.
          </p>
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
              <Receipt size={22} />
            </div>

            <div className="min-w-0">
              <h2 className="font-bold">{trip.name}</h2>
              <p className="break-words text-sm text-slate-500">
                {trip.location ?? "Trip location"}
                {" · "}
                {participants.length} participants
              </p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-blue-50 p-4">
              <p className="text-xs text-slate-500">Total Expenses</p>
              <p className="mt-1 break-all text-lg font-bold text-blue-700 sm:text-xl">
                {formatMoney(totalExpenses)}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs text-slate-500">Expense Entries</p>
              <p className="mt-1 break-all text-lg font-bold sm:text-xl">
                {expenses.length}
              </p>
            </div>
          </div>
        </section>

        <ParticipantManager
          tripId={trip.id}
          participants={participants}
        />

        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <div className="mb-6 flex items-center gap-3">
            <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
              <Wallet size={22} />
            </div>

            <div>
              <h2 className="font-bold">Add Trip Expense</h2>
              <p className="text-sm text-slate-500">
                Record and split expenses during your trip.
              </p>
            </div>
          </div>

          <div className="mb-6 border-t border-slate-100" />

          <ExpenseForm
            key={participants.map(p => p.id).join("-")}
            tripId={trip.id}
            participants={participants}
          />
        </section>

        <ExpenseList
          tripId={trip.id}
          expenses={expenses}
          participants={participants}
        />

        <TripFinish tripId={trip.id} />

      </div>
    </main>
  );
}

export default function TripsPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#F5F7FB] p-4 sm:p-8">
          <div className="mx-auto max-w-3xl animate-pulse space-y-4">
            <div className="h-8 w-48 rounded-lg bg-slate-200" />
            <div className="h-40 rounded-2xl bg-white" />
            <div className="h-64 rounded-2xl bg-white" />
          </div>
        </main>
      }
    >
      <TripsContent />
    </Suspense>
  );
}

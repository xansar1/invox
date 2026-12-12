"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowRightLeft, CalendarDays, Wallet } from "lucide-react";
import { recordTripSettlement } from "../../actions";

type ParticipantBalance = {
  id: string;
  name: string;
  balancePaise: number;
};

type Props = {
  tripId: string;
  debtors: ParticipantBalance[];
  creditors: ParticipantBalance[];
};

export default function SettlementForm({
  tripId,
  debtors,
  creditors,
}: Props) {
  const router = useRouter();
  const [fromId, setFromId] = useState(debtors[0]?.id ?? "");
  const [toId, setToId] = useState(creditors[0]?.id ?? "");
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [pending, startTransition] = useTransition();

  const fromParticipant =
    debtors.find((person) => person.id === fromId) ?? debtors[0];
  const toParticipant =
    creditors.find((person) => person.id === toId) ?? creditors[0];
  const maximumAmount = fromParticipant && toParticipant
    ? Math.min(
        -fromParticipant.balancePaise,
        toParticipant.balancePaise
      ) / 100
    : 0;
  const hasOutstandingBalances = debtors.length > 0 && creditors.length > 0;

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setSuccess(false);

    const form = event.currentTarget;
    const formData = new FormData(form);

    startTransition(async () => {
      const result = await recordTripSettlement({
        tripId,
        fromParticipantId: String(formData.get("fromParticipantId") ?? ""),
        toParticipantId: String(formData.get("toParticipantId") ?? ""),
        amount: String(formData.get("amount") ?? ""),
        paymentDate: String(formData.get("paymentDate") ?? ""),
        paymentMethod: String(formData.get("paymentMethod") ?? ""),
        notes: String(formData.get("notes") ?? ""),
      });

      setSuccess(result.success);
      setMessage(result.message);

      if (result.success) {
        form.reset();
        router.refresh();
      }
    });
  }

  return (
    <section className="rounded-2xl border border-blue-100 bg-white p-4 shadow-sm sm:p-6">
      <div className="flex items-start gap-3">
        <div className="shrink-0 rounded-xl bg-blue-50 p-3 text-blue-600">
          <ArrowRightLeft size={22} />
        </div>
        <div className="min-w-0">
          <h2 className="text-xl font-bold text-[#17243B]">
            Record Settlement
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Record a payment between participants. The remaining balances
            update as soon as it is saved.
          </p>
        </div>
      </div>

      {!hasOutstandingBalances ? (
        <p className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-700">
          All participant balances are settled.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="settlement-from"
                className="mb-2 block text-sm font-semibold text-[#17243B]"
              >
                Who paid?
              </label>
              <select
                id="settlement-from"
                name="fromParticipantId"
                value={fromParticipant?.id ?? ""}
                onChange={(event) => setFromId(event.target.value)}
                required
                className="w-full min-w-0 rounded-xl border border-slate-200 bg-white px-4 py-3 text-base outline-none focus:border-blue-500"
              >
                {debtors.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.name} · owes ₹
                    {(-person.balancePaise / 100).toFixed(2)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="settlement-to"
                className="mb-2 block text-sm font-semibold text-[#17243B]"
              >
                Who received payment?
              </label>
              <select
                id="settlement-to"
                name="toParticipantId"
                value={toParticipant?.id ?? ""}
                onChange={(event) => setToId(event.target.value)}
                required
                className="w-full min-w-0 rounded-xl border border-slate-200 bg-white px-4 py-3 text-base outline-none focus:border-blue-500"
              >
                {creditors.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.name} · owed ₹
                    {(person.balancePaise / 100).toFixed(2)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="settlement-amount"
                className="mb-2 block text-sm font-semibold text-[#17243B]"
              >
                Amount (₹)
              </label>
              <input
                id="settlement-amount"
                name="amount"
                type="number"
                min="0.01"
                max={maximumAmount.toFixed(2)}
                step="0.01"
                required
                placeholder="0.00"
                className="w-full min-w-0 rounded-xl border border-slate-200 bg-white px-4 py-3 text-base outline-none focus:border-blue-500"
              />
              <p className="mt-1 text-xs text-slate-400">
                Maximum for this payment: ₹{maximumAmount.toFixed(2)}
              </p>
            </div>

            <div>
              <label
                htmlFor="settlement-date"
                className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#17243B]"
              >
                <CalendarDays size={16} className="text-blue-600" />
                Payment date
              </label>
              <input
                id="settlement-date"
                name="paymentDate"
                type="date"
                required
                className="w-full min-w-0 rounded-xl border border-slate-200 bg-white px-4 py-3 text-base outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="settlement-method"
                className="mb-2 block text-sm font-semibold text-[#17243B]"
              >
                Payment method
              </label>
              <select
                id="settlement-method"
                name="paymentMethod"
                defaultValue="UPI"
                required
                className="w-full min-w-0 rounded-xl border border-slate-200 bg-white px-4 py-3 text-base outline-none focus:border-blue-500"
              >
                {["UPI", "Cash", "Bank Transfer", "Other"].map((method) => (
                  <option key={method} value={method}>
                    {method}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="settlement-notes"
                className="mb-2 block text-sm font-semibold text-[#17243B]"
              >
                Notes <span className="font-normal text-slate-400">· optional</span>
              </label>
              <input
                id="settlement-notes"
                name="notes"
                type="text"
                maxLength={500}
                placeholder="Add a payment reference or note"
                className="w-full min-w-0 rounded-xl border border-slate-200 bg-white px-4 py-3 text-base outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {message && (
            <p
              role="status"
              className={`rounded-xl p-3 text-sm ${
                success
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-red-50 text-red-700"
              }`}
            >
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={pending || !hasOutstandingBalances || maximumAmount <= 0}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Wallet size={18} />
            {pending ? "Recording payment..." : "Record Payment"}
          </button>
        </form>
      )}
    </section>
  );
}

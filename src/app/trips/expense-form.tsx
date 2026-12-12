
"use client";

import { useState, useTransition, useEffect } from "react";
import { addTripExpense } from "./actions";
import {
  CalendarDays,
  Receipt,
  Users,
  Wallet,
} from "lucide-react";

type Participant = {
  id: string;
  name: string;
};

type Props = {
  tripId: string;
  participants: Participant[];
};

// Get today's date in local timezone
function getLocalDate() {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export default function ExpenseForm({
  tripId,
  participants,
}: Props) {
  const [category, setCategory] = useState("Fuel");
  const [customCategory, setCustomCategory] = useState("");

  const [expenseDate, setExpenseDate] = useState("");

    useEffect(() => {
    setExpenseDate(getLocalDate());
    }, []);;

  const [amount, setAmount] = useState("2500");
  const [description, setDescription] = useState("Car fuel");

  const [payerId, setPayerId] = useState(
    participants.find(p => p.name === "Ansar")?.id ??
    participants[0]?.id ?? ""
  );

  const [selected, setSelected] = useState(
    participants.map(p => p.id)
  );

  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [pending, startTransition] = useTransition();

  // Participant selection
  const toggleParticipant = (id: string) => {
    if (id === payerId) return;

    setSelected(current =>
      current.includes(id)
        ? current.filter(item => item !== id)
        : [...current, id]
    );
  };

  // Estimated individual share
  const splitAmount =
    selected.length > 0
      ? Number(amount || 0) / selected.length
      : 0;

  // Form submission
  function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setMessage("");
    setSuccess(false);

    const finalCategory =
      category === "Other"
        ? customCategory.trim()
        : category;

    if (!finalCategory) {
      setMessage("Please enter an expense category.");
      return;
    }

    if (!amount || Number(amount) <= 0) {
      setMessage("Please enter a valid amount.");
      return;
    }

    if (!expenseDate) {
      setMessage("Please select an expense date.");
      return;
    }

    if (selected.length === 0) {
      setMessage("Select at least one participant.");
      return;
    }

    if (!selected.includes(payerId)) {
      setMessage("The payer must be included in the split.");
      return;
    }

    startTransition(async () => {
      const result = await addTripExpense({
        tripId,
        category: finalCategory,
        amount,
        description,
        payerId,
        participantIds: selected,
        expenseDate,
      });

      setSuccess(result.success);
      setMessage(result.message);

      if (result.success) {
        setAmount("");
        setDescription("");
        setCategory("Fuel");
        setCustomCategory("");
        setExpenseDate(getLocalDate());

        setSelected(participants.map(p => p.id));

        window.dispatchEvent(
          new Event("invox-expense-saved")
        );
      }
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6"
    >

      {/* FORM HEADER */}
      <div className="flex items-center gap-3">
        <div className="shrink-0 rounded-xl bg-blue-50 p-3 text-blue-600">
          <Receipt size={22} />
        </div>

        <div className="min-w-0">
          <h3 className="font-bold text-[#17243B]">
            Add New Expense
          </h3>

          <p className="text-xs text-slate-500">
            Record and split your trip expenses.
          </p>
        </div>
      </div>

      {/* CATEGORY AND AMOUNT */}
      <div className="grid gap-5 sm:grid-cols-2">

        <div>
          <label className="mb-2 block text-sm font-semibold">
            Expense category
          </label>

          <select
            value={category}
            onChange={e => setCategory(e.target.value)}
            className="w-full min-w-0 rounded-xl border border-slate-200 bg-white px-4 py-3 text-base outline-none transition focus:border-blue-500"
          >
            {[
              "Fuel",
              "Food",
              "Hotel",
              "Toll",
              "Parking",
              "Tickets",
              "Shopping",
              "Other",
            ].map(item => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          {category === "Other" && (
            <input
              value={customCategory}
              onChange={e =>
                setCustomCategory(e.target.value)
              }
              placeholder="Enter custom category"
              maxLength={60}
              required
              className="mt-3 w-full min-w-0 rounded-xl border border-slate-200 px-4 py-3 text-base outline-none focus:border-blue-500"
            />
          )}
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold">
            Amount (₹)
          </label>

          <input
            type="number"
            min="0.01"
            step="0.01"
            required
            value={amount}
            onChange={e => setAmount(e.target.value)}
            placeholder="Enter amount"
            className="w-full min-w-0 rounded-xl border border-slate-200 bg-white px-4 py-3 text-base outline-none focus:border-blue-500"
          />
        </div>

      </div>

      {/* EXPENSE DATE */}
      <div>
        <label className="mb-2 flex items-center gap-2 text-sm font-semibold">
          <CalendarDays size={16} className="text-blue-600" />
          Expense date
        </label>

        <input
         type="date"
         value={expenseDate}
         onChange={e => setExpenseDate(e.target.value)}
         required
         className="w-full min-w-0 rounded-xl border border-slate-200 bg-white px-4 py-3 text-base outline-none focus:border-blue-500"
        />

        <p className="mt-1 text-xs text-slate-400">
          Select the actual date on which the expense occurred.
        </p>
      </div>

      {/* DESCRIPTION */}
      <div>
        <label className="mb-2 block text-sm font-semibold">
          Description
        </label>

        <input
          value={description}
          onChange={e => setDescription(e.target.value)}
          placeholder="What was this expense?"
          className="w-full min-w-0 rounded-xl border border-slate-200 bg-white px-4 py-3 text-base outline-none focus:border-blue-500"
        />
      </div>

      {/* PAYER */}
      <div>
        <label className="mb-2 block text-sm font-semibold">
          Paid by
        </label>

        <select
          value={payerId}
          onChange={e => {
            const id = e.target.value;

            setPayerId(id);

            // Automatically include payer in the split
            setSelected(current =>
              current.includes(id)
                ? current
                : [...current, id]
            );
          }}
          className="w-full min-w-0 rounded-xl border border-slate-200 bg-white px-4 py-3 text-base outline-none focus:border-blue-500"
          required
        >
          {participants.map(person => (
            <option key={person.id} value={person.id}>
              {person.name}
            </option>
          ))}
        </select>
      </div>

      {/* PARTICIPANTS */}
      <div>

        <div className="mb-3 flex items-center justify-between">
          <label className="flex items-center gap-2 text-sm font-semibold">
            <Users size={16} className="text-blue-600" />
            Split expense with
          </label>

          <span className="text-xs text-slate-500">
            {selected.length} of {participants.length} selected
          </span>
        </div>

        {participants.length === 0 ? (
          <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-700">
            Add participants before recording expenses.
          </p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {participants.map(person => (
              <label
                key={person.id}
                className={`flex min-w-0 cursor-pointer items-center gap-3 rounded-xl border p-3 transition ${
                  selected.includes(person.id)
                    ? "border-blue-300 bg-blue-50"
                    : "border-slate-200 bg-white"
                }`}
              >
                <input
                  type="checkbox"
                  checked={selected.includes(person.id)}
                  onChange={() =>
                    toggleParticipant(person.id)
                  }
                  className="h-4 w-4 accent-blue-600"
                />

                <span className="min-w-0 break-words text-sm font-medium">
                  {person.name}
                </span>

                <span className="ml-auto text-xs text-slate-500">
                  {selected.includes(person.id)
                    ? `₹${splitAmount.toFixed(2)}`
                    : "Excluded"}
                </span>
              </label>
            ))}
          </div>
        )}

        <p className="mt-2 text-xs text-slate-500">
          The payer is automatically included in the split.
        </p>
      </div>

      {/* SHARE SUMMARY */}
      <div className="rounded-xl bg-blue-50 p-4">

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-sm font-semibold text-slate-700">
              Each person's estimated share
            </span>

            <p className="mt-1 text-xs text-slate-500">
              {selected.length} participants
            </p>
          </div>

          <span className="text-xl font-bold text-blue-700">
            ₹{splitAmount.toFixed(2)}
          </span>
        </div>

      </div>

      {/* STATUS MESSAGE */}
      {message && (
        <div
          className={`rounded-xl p-3 text-sm ${
            success
              ? "bg-emerald-50 text-emerald-700"
              : "bg-red-50 text-red-700"
          }`}
        >
          {message}
        </div>
      )}

      {/* SUBMIT BUTTON */}
      <button
        type="submit"
        disabled={
          pending ||
          !amount ||
          selected.length === 0 ||
          participants.length === 0
        }
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Wallet size={18} />

        {pending
          ? "Saving expense..."
          : "Save Trip Expense"}
      </button>

    </form>
  );
}

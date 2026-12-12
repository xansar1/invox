
"use client";

import { useState, useTransition } from "react";
import {
  updateTripExpense,
  deleteTripExpense,
} from "./actions";
import {
  Pencil,
  Trash2,
  X,
  Save,
  CalendarDays,
} from "lucide-react";
import { useRouter } from "next/navigation";

type Participant = {
  id: string;
  name: string;
};

type Expense = {
  id: string;
  category: string;
  description: string | null;
  amount_paise: number;
  expense_date: string;
  payer_id: string;
  payer_name: string;
  participant_ids: string[];
};

export default function ExpenseList({
  tripId,
  expenses,
  participants,
}: {
  tripId: string;
  expenses: Expense[];
  participants: Participant[];
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");

  const [category, setCategory] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [expenseDate, setExpenseDate] = useState("");
  const [payerId, setPayerId] = useState("");
  const [selected, setSelected] = useState<string[]>([]);

  function startEditing(expense: Expense) {
    setEditing(expense.id);
    setCategory(expense.category);
    setAmount((expense.amount_paise / 100).toFixed(2));
    setDescription(expense.description ?? "");
    setExpenseDate(expense.expense_date);
    setPayerId(expense.payer_id);
    setSelected(expense.participant_ids);
    setMessage("");
  }

  function cancelEditing() {
    setEditing(null);
    setMessage("");
  }

  function toggleParticipant(id: string) {
    setSelected(current =>
      current.includes(id)
        ? current.filter(item => item !== id)
        : [...current, id]
    );
  }

  function saveEditing(expenseId: string) {
    if (!category.trim() || !amount || !expenseDate) {
      setMessage("Complete all required fields.");
      return;
    }

    startTransition(async () => {
      const result = await updateTripExpense({
        expenseId,
        tripId,
        category,
        amount,
        description,
        expenseDate,
        payerId,
        participantIds: selected,
      });

      setMessage(result.message);

      if (result.success) {
        setEditing(null);
        router.refresh();
      }
    });
  }

  function removeExpense(expense: Expense) {
    const confirmed = window.confirm(
      `Delete ${expense.category} expense of ₹${(
        expense.amount_paise / 100
      ).toFixed(2)}?`
    );

    if (!confirmed) return;

    startTransition(async () => {
      const result = await deleteTripExpense(
        tripId,
        expense.id
      );

      setMessage(result.message);

      if (result.success) {
        router.refresh();
      }
    });
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
      <div className="mb-5 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold">
            Recent Trip Expenses
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            View, edit and manage your expenses.
          </p>
        </div>

        <span className="rounded-lg bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-600">
          {expenses.length} entries
        </span>
      </div>

      {expenses.length === 0 ? (
        <p className="py-8 text-center text-sm text-slate-500">
          No expenses recorded yet.
        </p>
      ) : (
        <div className="space-y-3">
          {expenses.map(expense => (
            <div
              key={expense.id}
              className="rounded-xl border border-slate-100 p-4"
            >
              {editing === expense.id ? (
                <div className="space-y-4">
                  <h3 className="font-bold">
                    Edit Expense
                  </h3>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold">
                        Category
                      </label>
                      <input
                        value={category}
                        onChange={e => setCategory(e.target.value)}
                        maxLength={60}
                        className="w-full min-w-0 rounded-lg border p-3 text-base sm:text-sm"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold">
                        Amount (₹)
                      </label>
                      <input
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={amount}
                        onChange={e => setAmount(e.target.value)}
                        className="w-full min-w-0 rounded-lg border p-3 text-base sm:text-sm"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold">
                        Date
                      </label>
                      <input
                        type="date"
                        value={expenseDate}
                        onChange={e => setExpenseDate(e.target.value)}
                        className="w-full min-w-0 rounded-lg border p-3 text-base sm:text-sm"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold">
                        Paid by
                      </label>
                      <select
                        value={payerId}
                        onChange={e => {
                          const id = e.target.value;
                          setPayerId(id);
                          setSelected(current =>
                            current.includes(id)
                              ? current
                              : [...current, id]
                          );
                        }}
                        className="w-full min-w-0 rounded-lg border p-3 text-base sm:text-sm"
                      >
                        {participants.map(person => (
                          <option key={person.id} value={person.id}>
                            {person.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold">
                      Description
                    </label>
                    <input
                      value={description}
                      onChange={e => setDescription(e.target.value)}
                      className="w-full min-w-0 rounded-lg border p-3 text-base sm:text-sm"
                    />
                  </div>

                  <div>
                    <p className="mb-2 text-sm font-semibold">
                      Split with
                    </p>

                    <div className="grid gap-2 sm:grid-cols-2">
                      {participants.map(person => (
                        <label
                          key={person.id}
                          className="flex min-w-0 items-start gap-2 rounded-lg bg-slate-50 p-2 text-sm"
                        >
                          <input
                            type="checkbox"
                            checked={selected.includes(person.id)}
                            onChange={() => toggleParticipant(person.id)}
                          />
                          <span className="min-w-0 break-words">{person.name}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {message && (
                    <p className="text-sm text-red-600">
                      {message}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => saveEditing(expense.id)}
                      className="flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50 sm:px-4"
                    >
                      <Save size={16} />
                      {pending ? "Saving..." : "Save changes"}
                    </button>

                    <button
                      type="button"
                      disabled={pending}
                      onClick={cancelEditing}
                      className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm sm:px-4"
                    >
                      <X size={16} />
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <p className="font-semibold">
                      {expense.category}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {expense.description || "No description"}
                      {" · Paid by "}
                      {expense.payer_name}
                    </p>

                    <p className="mt-2 flex items-center gap-1 text-xs text-slate-400">
                      <CalendarDays size={13} />
                      {expense.expense_date}
                    </p>
                  </div>

                  <div className="flex min-w-0 items-center justify-between gap-2 sm:justify-end sm:gap-4">
                    <p className="min-w-0 break-all font-bold">
                      ₹{(expense.amount_paise / 100).toFixed(2)}
                    </p>

                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => startEditing(expense)}
                      className="shrink-0 rounded-lg p-2 text-blue-600 hover:bg-blue-50"
                      title="Edit expense"
                    >
                      <Pencil size={17} />
                    </button>

                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => removeExpense(expense)}
                      className="shrink-0 rounded-lg p-2 text-red-500 hover:bg-red-50"
                      title="Delete expense"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {message && !editing && (
        <p className="mt-4 text-sm text-slate-600">
          {message}
        </p>
      )}
    </section>
  );
}

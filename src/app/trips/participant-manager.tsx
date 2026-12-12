
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addTripParticipant, removeTripParticipant } from "./actions";
import { UserPlus, Trash2, Users } from "lucide-react";

type Participant = {
  id: string;
  name: string;
};

export default function ParticipantManager({
  tripId,
  participants,
}: {
  tripId: string;
  participants: Participant[];
}) {
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function handleAdd() {
    if (!name.trim()) return;

    startTransition(async () => {
      const result = await addTripParticipant(tripId, name);

      setMessage(result.message);

      if (result.success) {
        setName("");
        router.refresh();
      }
    });
  }

  function handleRemove(person: Participant) {
    if (!window.confirm(`Remove ${person.name} from this trip?`)) {
      return;
    }

    startTransition(async () => {
      const result = await removeTripParticipant(
        tripId,
        person.id
      );

      setMessage(result.message);
      router.refresh();
    });
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold">Participants</h2>
          <p className="text-sm text-slate-500">
            Manage people in your trip.
          </p>
        </div>

        <div className="rounded-xl bg-blue-50 px-3 py-2 text-blue-600">
          <Users size={20} />
        </div>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-slate-50 p-4">
          <p className="text-xs text-slate-500">Total persons</p>
          <p className="mt-1 text-2xl font-bold">
            {participants.length}
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 p-4">
          <p className="text-xs text-slate-500">Trip status</p>
          <p className="mt-2 text-sm font-semibold text-emerald-600">
            Active
          </p>
        </div>
      </div>

      <div className="space-y-2">
        {participants.map(person => (
          <div
            key={person.id}
            className="flex min-w-0 items-center justify-between gap-2 rounded-xl border border-slate-100 p-3"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-sm font-bold text-blue-600">
                {person.name.charAt(0).toUpperCase()}
              </div>

              <span className="min-w-0 break-words text-sm font-semibold">
                {person.name}
              </span>
            </div>

            <button
              type="button"
              disabled={pending}
              onClick={() => handleRemove(person)}
              className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
              title="Remove participant"
            >
              <Trash2 size={17} />
            </button>
          </div>
        ))}
      </div>

      <div className="mt-5 border-t border-slate-100 pt-5">
        <label className="mb-2 block text-sm font-semibold">
          Add new participant
        </label>

        <div className="flex gap-2">
          <input
            value={name}
            onChange={e => setName(e.target.value)}
            onKeyDown={e => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAdd();
              }
            }}
            placeholder="Enter person's name"
            maxLength={80}
            className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-3 text-base outline-none focus:border-blue-500 sm:px-4 sm:text-sm"
          />

          <button
            type="button"
            disabled={pending || name.trim().length < 2}
            onClick={handleAdd}
            className="flex shrink-0 items-center gap-2 rounded-xl bg-blue-600 px-3 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 sm:px-4"
          >
            <UserPlus size={17} />
            Add
          </button>
        </div>
      </div>

      {message && (
        <p className="mt-4 text-sm text-slate-600">
          {message}
        </p>
      )}
    </section>
  );
}

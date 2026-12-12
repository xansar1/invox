
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createTrip } from "./trip-actions";
import { Plus, Trash2, Plane } from "lucide-react";

export default function NewTripForm() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [participants, setParticipants] = useState([""]);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  function addPerson() {
    setParticipants((current) => [...current, ""]);
  }

  function updatePerson(index: number, value: string) {
    setParticipants((current) =>
      current.map((person, i) =>
        i === index ? value : person
      )
    );
  }

  function removePerson(index: number) {
    setParticipants((current) =>
      current.filter((_, i) => i !== index)
    );
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    startTransition(async () => {
      const result = await createTrip({
        name,
        location,
        startDate,
        endDate,
        participants,
      });

      setMessage(result.message);

      if (result.success) {
        router.push("/trips");
        router.refresh();
      }
    });
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <div className="mb-6 flex items-center gap-3">
        <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
          <Plane size={23} />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Create New Trip
          </h2>
          <p className="text-sm text-slate-500">
            Set up your trip and add your friends.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="mb-2 block text-sm font-semibold">
            Trip name
          </label>
          <input
            required
            minLength={2}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Weekend Trip"
            className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold">
            Location
          </label>
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="e.g. Kodaikanal"
            className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-semibold">
              Start date
            </label>
            <input
              type="date"
              required
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-4 py-3"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">
              End date
            </label>
            <input
              type="date"
              required
              min={startDate || undefined}
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-4 py-3"
            />
          </div>
        </div>

        <div>
          <div className="mb-3 flex items-center justify-between">
            <label className="text-sm font-semibold">
              Participants
            </label>

            <span className="text-xs text-slate-500">
              {participants.filter(p => p.trim()).length} added
            </span>
          </div>

          <div className="space-y-3">
            {participants.map((person, index) => (
              <div key={index} className="flex gap-2">
                <input
                  value={person}
                  onChange={(e) =>
                    updatePerson(index, e.target.value)
                  }
                  placeholder={`Person ${index + 1} name`}
                  className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-3"
                />

                <button
                  type="button"
                  onClick={() => removePerson(index)}
                  disabled={participants.length === 1}
                  className="shrink-0 rounded-xl border border-red-100 p-3 text-red-500 disabled:opacity-30"
                  aria-label="Remove participant"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={addPerson}
            className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-blue-600"
          >
            <Plus size={17} />
            Add participant
          </button>
        </div>

        {message && (
          <p className="text-sm text-red-600">{message}</p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-xl bg-blue-600 px-5 py-3.5 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {pending ? "Creating trip..." : "Create Trip"}
        </button>
      </form>
    </section>
  );
}

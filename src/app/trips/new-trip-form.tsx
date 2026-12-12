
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

  function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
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

  const inputClass =
    "block w-full min-w-0 max-w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-base font-normal text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

  const labelClass =
    "mb-2 block text-sm font-semibold text-slate-800";

  return (
    <section className="w-full min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 shadow-sm sm:p-6">

      {/* Header */}
      <div className="mb-6 flex min-w-0 items-center gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
          <Plane size={23} />
        </div>

        <div className="min-w-0">
          <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
            Create New Trip
          </h2>

          <p className="text-sm text-slate-500">
            Set up your trip and add your friends.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="w-full min-w-0 space-y-5"
      >

        {/* Trip name */}
        <div className="min-w-0">
          <label className={labelClass}>
            Trip name
          </label>

          <input
            required
            minLength={2}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Weekend Trip"
            className={inputClass}
          />
        </div>

        {/* Location */}
        <div className="min-w-0">
          <label className={labelClass}>
            Location
          </label>

          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="e.g. Kodaikanal"
            className={inputClass}
          />
        </div>

        {/* Dates */}
        <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">

          <div className="min-w-0">
            <label className={labelClass}>
              Start date
            </label>

            <input
              type="date"
              required
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="min-w-0">
            <label className={labelClass}>
              End date
            </label>

            <input
              type="date"
              required
              min={startDate || undefined}
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className={inputClass}
            />
          </div>

        </div>

        {/* Participants */}
        <div className="min-w-0">

          <div className="mb-3 flex items-center justify-between gap-2">
            <label className="text-sm font-semibold text-slate-800">
              Participants
            </label>

            <span className="text-xs text-slate-500">
              {participants.filter(p => p.trim()).length} added
            </span>
          </div>

          <div className="space-y-3">
            {participants.map((person, index) => (
              <div
                key={index}
                className="flex min-w-0 items-center gap-2"
              >
                <input
                  value={person}
                  onChange={(e) =>
                    updatePerson(index, e.target.value)
                  }
                  placeholder={`Person ${index + 1} name`}
                  className={inputClass}
                />

                <button
                  type="button"
                  onClick={() => removePerson(index)}
                  disabled={participants.length === 1}
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-red-100 bg-white text-red-500 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-30"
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
            className="mt-4 inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700"
          >
            <Plus size={18} />
            Add participant
          </button>
        </div>

        {/* Message */}
        {message && (
          <p
            role="status"
            className="rounded-xl bg-red-50 p-3 text-sm text-red-700"
          >
            {message}
          </p>
        )}

        {/* Submit */}
        <button
          type="submit"
          disabled={pending}
          className="flex min-h-12 w-full items-center justify-center rounded-xl bg-blue-600 px-5 py-3.5 font-semibold text-white transition hover:bg-blue-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending ? "Creating trip..." : "Create Trip"}
        </button>

      </form>
    </section>
  );
}

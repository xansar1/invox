
import { Suspense } from "react";
import { connection } from "next/server";
import db from "@/lib/database";
import Link from "next/link";
import { ArrowLeft, History, MapPin, CheckCircle2, ChevronRight } from "lucide-react";

type HistoryTrip = {
  id: string;
  name: string;
  location: string | null;
  start_date: string | null;
  end_date: string | null;
  completed_at: string | null;
  total_expenses: number;
  expense_count: number;
  participant_count: number;
};

async function HistoryContent() {
  await connection();

  const trips = db.prepare(`
    
  SELECT
    t.id,
    t.name,
    t.location,
    t.start_date,
    t.end_date,
    t.completed_at,

    (
      SELECT COALESCE(SUM(e.amount_paise), 0)
      FROM trip_expenses e
      WHERE e.trip_id = t.id
    ) AS total_expenses,

    (
      SELECT COUNT(*)
      FROM trip_expenses e
      WHERE e.trip_id = t.id
    ) AS expense_count,

    (
      SELECT COUNT(*)
      FROM trip_participants p
      WHERE p.trip_id = t.id
    ) AS participant_count

  FROM trips t
  WHERE t.status = 'completed'
  ORDER BY t.completed_at DESC, t.created_at DESC

  `).all() as HistoryTrip[];

  return (
    <main className="min-h-screen bg-[#F5F7FB] p-4 sm:p-5 md:p-9">
      <div className="mx-auto max-w-3xl space-y-6">

        <Link
          href="/trips"
          className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-blue-600"
        >
          <ArrowLeft size={17} />
          Trip Management
        </Link>

        <div>
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-blue-600">
            <History size={24} />
          </div>

          <h1 className="text-3xl font-extrabold text-[#17243B]">
            Trip History
          </h1>

          <p className="mt-2 text-slate-500">
            Your completed trips and financial records.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">
            Completed trips
          </p>
          <p className="mt-1 text-3xl font-bold text-[#17243B]">
            {trips.length}
          </p>
        </div>

        {trips.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <History size={40} className="mx-auto text-slate-300" />
            <h2 className="mt-4 text-lg font-bold">
              No trip history yet
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Completed trips will appear here.
            </p>
            <Link
              href="/trips"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white"
            >
              Start a new trip
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {trips.map((trip) => (
              <Link
                key={trip.id}
                href={`/trips/history/${trip.id}`}
                className="group block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-300 hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-emerald-600">
                      <CheckCircle2 size={15} />
                      COMPLETED
                    </div>

                    <h2 className="break-words text-xl font-bold text-[#17243B]">
                      {trip.name}
                    </h2>

                    <p className="mt-1 flex min-w-0 items-start gap-1 text-sm text-slate-500">
                      <MapPin size={14} className="mt-0.5 shrink-0" />
                      <span className="min-w-0 break-words">
                        {trip.location || "Location not specified"}
                      </span>
                    </p>
                  </div>

                  <ChevronRight
                    size={22}
                    className="shrink-0 text-slate-400 transition group-hover:translate-x-1 group-hover:text-blue-600"
                  />
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-3">
                  <div>
                    <p className="text-xs text-slate-500">
                      Total expenses
                    </p>
                    <p className="mt-1 break-all font-bold">
                      ₹{(trip.total_expenses / 100).toFixed(2)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500">
                      Participants
                    </p>
                    <p className="mt-1 font-bold">
                      {trip.participant_count}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500">
                      Entries
                    </p>
                    <p className="mt-1 font-bold">
                      {trip.expense_count}
                    </p>
                  </div>
                </div>

                <p className="mt-4 text-xs text-slate-400">
                  Completed: {trip.completed_at
                    ? new Date(trip.completed_at).toLocaleString("en-IN")
                    : "Date unavailable"}
                </p>
              </Link>
            ))}
          </div>
        )}

      </div>
    </main>
  );
}

export default function TripHistoryPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[#F5F7FB] p-4 sm:p-8">Loading trip history...</main>}>
      <HistoryContent />
    </Suspense>
  );
}

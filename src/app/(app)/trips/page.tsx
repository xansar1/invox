import type { Metadata } from "next";
import Link from "next/link";

import { TripBadge } from "./badge";
import { Card, Empty, PageHead } from "@/components/ui";
import { showDate } from "@/lib/dates";
import { rows } from "@/lib/db";
import { money } from "@/lib/money";
import { requireOwner } from "@/lib/session";
import type { Trip } from "@/lib/trips";
import NewTripForm from "./new-trip-form";

export const metadata: Metadata = { title: "Trips" };

export default async function TripsPage() {
  await requireOwner();
  const trips = await rows<Trip & { total: number; people: number }>(
    `SELECT t.*, (SELECT COALESCE(SUM(amount_paise), 0)::bigint FROM trip_expenses WHERE trip_id = t.id) AS total, (SELECT count(*)::int FROM trip_participants WHERE trip_id = t.id) AS people
     FROM trips t ORDER BY status, COALESCE(start_date, created_at::date) DESC, created_at DESC LIMIT 200`);
  return (
    <>
      <PageHead title="Trips" note="Share the costs of a trip and see who owes whom." />
      <div className="grid items-start gap-5 lg:grid-cols-[1fr_22rem]">
        <section className="card order-2 overflow-hidden lg:order-1">
          {trips.length ? (
            <ul className="divide-y divide-line">
              {trips.map((t) => (
                <li key={t.id}>
                  <Link href={`/trips/${t.id}`} className="row-link flex items-center justify-between gap-4 p-4 sm:px-6">
                    <span className="min-w-0"><span className="block font-semibold break-words">{t.name}</span><span className="block text-sm break-words text-soft">{[t.location, t.start_date && showDate(t.start_date), `${t.people} people`].filter(Boolean).join(", ")}</span></span>
                    <span className="shrink-0 text-right"><span className="num block font-semibold">{money(t.total)}</span><TripBadge status={t.status} /></span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <Empty>No trips yet.</Empty>}
        </section>
        <Card title="New trip" className="order-1 lg:order-2"><NewTripForm /></Card>
      </div>
    </>
  );
}

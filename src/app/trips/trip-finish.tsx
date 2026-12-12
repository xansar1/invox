
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { finishTrip } from "./trip-actions";
import { CheckCircle2, Lock } from "lucide-react";

export default function TripFinish({
  tripId,
}: {
  tripId: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");

  function handleFinish() {
    const confirmed = window.confirm(
      "Finish this trip? You can view its financial report in Trip History."
    );

    if (!confirmed) return;

    startTransition(async () => {
      const result = await finishTrip(tripId);

      if (!result.success) {
        setMessage(result.message);
        return;
      }

      router.push(`/trips/history/${tripId}`);
      router.refresh();
    });
  }

  return (
    <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm">
      <div className="mb-4">
        <h2 className="text-lg font-bold text-slate-900">
          Complete Your Trip
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Finish the trip and generate its final financial report.
        </p>
      </div>

      {message && (
        <p className="mb-3 text-sm text-red-600">
          {message}
        </p>
      )}

      <button
        type="button"
        onClick={handleFinish}
        disabled={pending}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3.5 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
      >
        {pending ? (
          "Finishing trip..."
        ) : (
          <>
            <CheckCircle2 size={19} />
            Finish Trip
            <Lock size={15} />
          </>
        )}
      </button>
    </section>
  );
}

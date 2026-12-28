export const TripBadge = ({ status }: { status: "active" | "completed" }) => (
  <span className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${status === "active" ? "bg-blue-50 text-blue-800" : "bg-emerald-50 text-emerald-800"}`}>{status === "active" ? "Open" : "Finished"}</span>
);

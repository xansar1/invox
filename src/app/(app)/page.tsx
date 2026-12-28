import { Plane, Plus } from "lucide-react";
import Link from "next/link";

import { Card, Empty, PageHead, Stat } from "@/components/ui";
import { getSettings, type Invoice } from "@/lib/data";
import { financialYear, today } from "@/lib/dates";
import { one, rows } from "@/lib/db";
import { money } from "@/lib/money";
import { requireOwner } from "@/lib/session";
import InvoiceTable from "./invoices/table";
import MoneyChart from "./reports/chart";
import { monthName, months } from "./reports/data";

export default async function OverviewPage() {
  await requireOwner();
  const date = today(), year = financialYear(date);
  const [settings, sums, data, invoices, trips] = await Promise.all([
    getSettings(),
    one<{ open: number; open_count: number; overdue: number; overdue_count: number }>(
      `SELECT COALESCE(SUM(balance_paise) FILTER (WHERE status = 'issued'), 0)::bigint AS open, (count(*) FILTER (WHERE status = 'issued' AND balance_paise > 0))::int AS open_count,
         COALESCE(SUM(balance_paise) FILTER (WHERE state = 'overdue'), 0)::bigint AS overdue, (count(*) FILTER (WHERE state = 'overdue'))::int AS overdue_count FROM invoice_list`),
    months(year.from),
    rows<Invoice>("SELECT * FROM invoice_list ORDER BY created_at DESC LIMIT 6"),
    rows<{ id: string; name: string; total: number }>("SELECT t.id, t.name, (SELECT COALESCE(SUM(amount_paise), 0)::bigint FROM trip_expenses WHERE trip_id = t.id) AS total FROM trips t WHERE status = 'active' ORDER BY created_at DESC LIMIT 4"),
  ]);
  const received = data.reduce((a, m) => a + m.received, 0), spent = data.reduce((a, m) => a + m.spent, 0);
  const count = (n: number) => `${n} ${n === 1 ? "invoice" : "invoices"}`;
  return (
    <>
      <PageHead title={settings.business_name} note={new Date(`${date}T00:00:00Z`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}>
        <Link href="/expenses" className="btn-soft">Add expense</Link>
        <Link href="/invoices/new" className="btn-main"><Plus size={18} aria-hidden />New invoice</Link>
      </PageHead>
      {settings.business_name === "My business" && <p className="mb-5 rounded-2xl bg-blue-50 px-4 py-3 text-sm text-blue-900">Your invoices still say “My business”. <Link href="/settings" className="font-semibold underline">Add your name, logo and UPI ID</Link>.</p>}
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Received this year" value={money(received)} note={`Financial year ${year.label}`} href="/payments" />
        <Stat label="Still open" value={money(sums!.open)} note={count(sums!.open_count)} href="/invoices?state=open" />
        <Stat label="Overdue" value={money(sums!.overdue)} note={count(sums!.overdue_count)} href="/invoices?state=overdue" tone={sums!.overdue ? "text-red-700" : ""} />
        <Stat label="Spent this year" value={money(spent)} note="Trips are not included" href="/expenses" />
      </div>
      <div className="mb-5 grid items-start gap-5 xl:grid-cols-3">
        <Card title="Received and spent" note={`Financial year ${year.label}`} className="xl:col-span-2" side={<Link href="/reports" className="text-sm font-medium text-brand hover:underline">All reports</Link>}>
          {received || spent ? <MoneyChart data={data.map((m) => ({ name: monthName(m.month), received: m.received, spent: m.spent }))} /> : <Empty>The chart starts with your first payment or expense.</Empty>}
        </Card>
        <Card title="Open trips" side={<Link href="/trips" className="text-sm font-medium text-brand hover:underline">All trips</Link>}>
          {trips.length ? <ul className="divide-y divide-line">{trips.map((t) => <li key={t.id}><Link href={`/trips/${t.id}`} className="flex items-center gap-3 py-3 hover:text-brand"><Plane size={18} className="shrink-0 text-soft" aria-hidden /><span className="min-w-0 flex-1 font-medium break-words">{t.name}</span><span className="num text-sm">{money(t.total)}</span></Link></li>)}</ul> : <p className="text-sm text-soft">No open trip.</p>}
        </Card>
      </div>
      <section className="card overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-4 pt-4 pb-2 sm:px-6 sm:pt-6"><h2 className="font-semibold">Latest invoices</h2><Link href="/invoices" className="text-sm font-medium text-brand hover:underline">All invoices</Link></div>
        {invoices.length ? <InvoiceTable invoices={invoices} /> : <Empty action={<Link href="/invoices/new" className="btn-main">Make the first invoice</Link>}>You have no invoices yet.</Empty>}
      </section>
    </>
  );
}

import { Download } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Card, Empty, PageHead, Stat } from "@/components/ui";
import { financialYear, today } from "@/lib/dates";
import { one, rows } from "@/lib/db";
import { money } from "@/lib/money";
import { requireOwner } from "@/lib/session";
import MoneyChart from "./chart";
import { monthName, months, type Month } from "./data";

export const metadata: Metadata = { title: "Reports" };

const Table = ({ head, list, total }: { head: string[]; list: { key: string; cells: string[] }[]; total: string[] }) => (
  <div className="-mx-4 overflow-x-auto sm:-mx-6">
    <table className="num w-full text-sm">
      <thead className="text-soft"><tr>{head.map((h, n) => <th key={h} className={`px-4 py-2 font-medium whitespace-nowrap sm:px-6 ${n ? "text-right" : "text-left"}`}>{h}</th>)}</tr></thead>
      <tbody>{list.map((row) => <tr key={row.key} className="border-t border-line">{row.cells.map((c, n) => <td key={n} className={`px-4 py-2.5 whitespace-nowrap sm:px-6 ${n ? "text-right" : ""}`}>{c}</td>)}</tr>)}</tbody>
      <tfoot><tr className="border-t-2 border-ink font-bold">{total.map((c, n) => <td key={n} className={`px-4 py-3 whitespace-nowrap sm:px-6 ${n ? "text-right" : ""}`}>{c}</td>)}</tr></tfoot>
    </table>
  </div>
);

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ year?: string }> }) {
  await requireOwner();
  const now = financialYear(today()), asked = Number((await searchParams).year);
  const year = financialYear(`${Number.isInteger(asked) && asked >= 2000 && asked <= now.year + 1 ? asked : now.year}-04-01`);
  const [data, first, debtors] = await Promise.all([
    months(year.from),
    one<{ day: string | null }>("SELECT LEAST((SELECT min(issue_date) FROM invoices), (SELECT min(spent_on) FROM expenses)) AS day"),
    rows<{ id: string; name: string; open: number; overdue: number }>(
      `SELECT customer_id AS id, customer_name AS name, SUM(balance_paise)::bigint AS open, COALESCE(SUM(balance_paise) FILTER (WHERE state = 'overdue'), 0)::bigint AS overdue
       FROM invoice_list WHERE status = 'issued' AND balance_paise > 0 GROUP BY 1, 2 ORDER BY open DESC LIMIT 50`),
  ]);
  const sum = (key: Exclude<keyof Month, "month">) => data.reduce((a, m) => a + m[key], 0);
  const years: number[] = [];
  for (let y = now.year; y >= (first?.day ? financialYear(first.day).year : now.year); y--) years.push(y);
  const gst = data.filter((m) => m.taxable);
  return (
    <>
      <PageHead title="Reports" note={`Financial year ${year.label}, April to March`}>
        {years.length > 1 && years.slice(0, 6).map((y) => <Link key={y} href={`/reports?year=${y}`} aria-current={y === year.year ? "page" : undefined} className={y === year.year ? "btn bg-ink text-white" : "btn-soft"}>{financialYear(`${y}-04-01`).label}</Link>)}
        <a href={`/reports/invoices.csv?year=${year.year}`} className="btn-soft"><Download size={17} aria-hidden />Invoices for Excel</a>
      </PageHead>
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Invoiced" value={money(sum("invoiced"))} /><Stat label="Received" value={money(sum("received"))} /><Stat label="Spent" value={money(sum("spent"))} />
        <Stat label="Received minus spent" value={money(sum("received") - sum("spent"))} />
      </div>
      <div className="space-y-5">
        <Card title="Received and spent"><MoneyChart data={data.map((m) => ({ name: monthName(m.month), received: m.received, spent: m.spent }))} /></Card>
        <Card title="Month by month" note="GST is included in the amounts. Trip expenses are not.">
          <Table head={["Month", "Invoiced", "Received", "Spent"]} list={data.map((m) => ({ key: m.month, cells: [monthName(m.month, true), money(m.invoiced), money(m.received), money(m.spent)] }))} total={["Total", money(sum("invoiced")), money(sum("received")), money(sum("spent"))]} />
        </Card>
        {gst.length > 0 && <Card title="GST on your invoices" note="Cancelled invoices are left out. Check the numbers with your accountant before you file.">
          <Table head={["Month", "Taxable value", "CGST", "SGST", "IGST"]} list={gst.map((m) => ({ key: m.month, cells: [monthName(m.month, true), money(m.taxable), money(m.cgst), money(m.sgst), money(m.igst)] }))} total={["Total", money(sum("taxable")), money(sum("cgst")), money(sum("sgst")), money(sum("igst"))]} />
        </Card>}
        <Card title="Who still has to pay" note="All years">
          {debtors.length ? <ul className="divide-y divide-line">{debtors.map((d) => <li key={d.id}><Link href={`/customers/${d.id}`} className="flex justify-between gap-4 py-3 text-sm hover:text-brand"><span className="min-w-0 font-medium break-words">{d.name}</span><span className="num text-right font-semibold whitespace-nowrap">{money(d.open)}{d.overdue > 0 && <span className="block font-normal text-red-700">{money(d.overdue)} overdue</span>}</span></Link></li>)}</ul> : <Empty>Nobody owes you money.</Empty>}
        </Card>
      </div>
    </>
  );
}

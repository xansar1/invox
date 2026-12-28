import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Empty, PageHead, Pager } from "@/components/ui";
import { PAGE, pageOf, type Invoice } from "@/lib/data";
import { rows } from "@/lib/db";
import { requireOwner } from "@/lib/session";
import InvoiceTable from "./table";

export const metadata: Metadata = { title: "Invoices" };
const TABS = [["", "All"], ["draft", "Drafts"], ["open", "Not paid"], ["overdue", "Overdue"], ["paid", "Paid"], ["cancelled", "Cancelled"]];

export default async function InvoicesPage({ searchParams }: { searchParams: Promise<{ state?: string; page?: string }> }) {
  await requireOwner();
  const query = await searchParams;
  const state = TABS.some(([key]) => key === query.state) ? query.state! : "", page = pageOf(query.page);
  const states = state === "open" ? ["sent", "partial", "overdue"] : state ? [state] : null;
  const found = await rows<Invoice>(
    `SELECT * FROM invoice_list WHERE ($1::text[] IS NULL OR state = ANY($1)) ORDER BY issue_date DESC, created_at DESC LIMIT ${PAGE + 1} OFFSET $2`, [states, (page - 1) * PAGE]);
  const link = (p: number) => `/invoices?${new URLSearchParams({ ...(state ? { state } : {}), ...(p > 1 ? { page: String(p) } : {}) })}`;
  return (
    <>
      <PageHead title="Invoices"><Link href="/invoices/new" className="btn-main"><Plus size={18} aria-hidden />New invoice</Link></PageHead>
      <nav aria-label="Filter" className="mb-4 flex gap-1 overflow-x-auto pb-1">
        {TABS.map(([key, label]) => <Link key={key} href={key ? `/invoices?state=${key}` : "/invoices"} aria-current={key === state ? "page" : undefined} className={`flex min-h-10 items-center rounded-full px-4 text-sm font-medium whitespace-nowrap ${key === state ? "bg-ink text-white" : "text-soft hover:bg-white"}`}>{label}</Link>)}
      </nav>
      <div className="card overflow-hidden">
        {found.length ? <InvoiceTable invoices={found.slice(0, PAGE)} /> : <Empty action={!state && <Link href="/invoices/new" className="btn-main">Make the first invoice</Link>}>{state ? "No invoice here." : "You have no invoices yet."}</Empty>}
      </div>
      <Pager page={page} more={found.length > PAGE} href={link} />
    </>
  );
}

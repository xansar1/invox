import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Empty, PageHead, Pager } from "@/components/ui";
import { PAGE, pageOf, type Customer } from "@/lib/data";
import { rows } from "@/lib/db";
import { money } from "@/lib/money";
import { requireOwner } from "@/lib/session";

export const metadata: Metadata = { title: "Customers" };

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ page?: string; hidden?: string }> }) {
  await requireOwner();
  const query = await searchParams;
  const page = pageOf(query.page), hidden = query.hidden === "1";
  const found = await rows<Customer & { invoices: number; open: number }>(
    `SELECT c.*, count(i.id)::int AS invoices, COALESCE(SUM(i.balance_paise) FILTER (WHERE i.status = 'issued'), 0)::bigint AS open
     FROM customers c LEFT JOIN invoice_list i ON i.customer_id = c.id WHERE c.archived = $1 GROUP BY c.id ORDER BY lower(c.name) LIMIT ${PAGE + 1} OFFSET $2`, [hidden, (page - 1) * PAGE]);
  return (
    <>
      <PageHead title={hidden ? "Hidden customers" : "Customers"}>
        <Link href={hidden ? "/customers" : "/customers?hidden=1"} className="btn-soft">{hidden ? "Show active" : "Show hidden"}</Link>
        <Link href="/customers/new" className="btn-main"><Plus size={18} aria-hidden />New customer</Link>
      </PageHead>
      <div className="card overflow-hidden">
        {found.length ? (
          <ul className="divide-y divide-line">
            {found.slice(0, PAGE).map((c) => (
              <li key={c.id}>
                <Link href={`/customers/${c.id}`} className="row-link flex items-center justify-between gap-4 p-4 sm:px-6">
                  <span className="min-w-0"><span className="block font-semibold break-words">{c.name}</span><span className="block text-sm break-words text-soft">{[c.phone, c.email].filter(Boolean).join(", ") || "No contact details"}</span></span>
                  <span className="num shrink-0 text-right text-sm"><span className={`block font-semibold ${c.open ? "" : "text-soft"}`}>{c.open ? `${money(c.open)} open` : "Nothing open"}</span><span className="block text-soft">{c.invoices} {c.invoices === 1 ? "invoice" : "invoices"}</span></span>
                </Link>
              </li>
            ))}
          </ul>
        ) : <Empty action={!hidden && <Link href="/customers/new" className="btn-main">Add the first customer</Link>}>{hidden ? "No customer is hidden." : "You have no customers yet."}</Empty>}
      </div>
      <Pager page={page} more={found.length > PAGE} href={(p) => `/customers?page=${p}${hidden ? "&hidden=1" : ""}`} />
    </>
  );
}

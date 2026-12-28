import type { Metadata } from "next";
import Link from "next/link";

import { Card, Empty, PageHead } from "@/components/ui";
import { like, type Customer, type Invoice } from "@/lib/data";
import { rows } from "@/lib/db";
import { requireOwner } from "@/lib/session";
import InvoiceTable from "../invoices/table";

export const metadata: Metadata = { title: "Search" };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  await requireOwner();
  const { q } = await searchParams;
  const text = (typeof q === "string" ? q : "").trim().slice(0, 100);
  const [invoices, customers] = text ? await Promise.all([
    rows<Invoice>("SELECT * FROM invoice_list i WHERE number ILIKE $1 OR customer_name ILIKE $1 OR EXISTS (SELECT 1 FROM invoice_items WHERE invoice_id = i.id AND name ILIKE $1) ORDER BY issue_date DESC LIMIT 50", [like(text)]),
    rows<Customer>("SELECT * FROM customers WHERE name ILIKE $1 OR phone ILIKE $1 OR email ILIKE $1 OR gstin ILIKE $1 ORDER BY lower(name) LIMIT 50", [like(text)]),
  ]) : [[], []];
  return (
    <>
      <PageHead title={text ? `Results for “${text}”` : "Search"} />
      <div className="space-y-5">
        {customers.length > 0 && <Card title="Customers"><ul className="divide-y divide-line">{customers.map((c) => <li key={c.id}><Link href={`/customers/${c.id}`} className="block py-3 hover:text-brand"><span className="font-semibold">{c.name}</span> <span className="text-sm text-soft">{c.phone}</span></Link></li>)}</ul></Card>}
        {invoices.length > 0 && <section className="card overflow-hidden"><h2 className="px-4 pt-4 pb-2 font-semibold sm:px-6 sm:pt-6">Invoices</h2><InvoiceTable invoices={invoices} /></section>}
        {!invoices.length && !customers.length && <div className="card"><Empty>{text ? "Nothing was found. Try a part of the name or the number." : "Type a name, a phone number or an invoice number above."}</Empty></div>}
      </div>
    </>
  );
}

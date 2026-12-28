import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ActionButton } from "@/components/form";
import { Card, Empty, PageHead, Stat } from "@/components/ui";
import type { Customer, Invoice } from "@/lib/data";
import { one, rows } from "@/lib/db";
import { isId } from "@/lib/form";
import { money } from "@/lib/money";
import { requireOwner } from "@/lib/session";
import InvoiceTable from "../../invoices/table";
import { removeCustomer, restoreCustomer } from "../actions";
import CustomerForm from "../form";

export const metadata: Metadata = { title: "Customer" };

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  await requireOwner();
  const { id } = await params;
  const customer = isId(id) ? await one<Customer>("SELECT * FROM customers WHERE id = $1", [id]) : null;
  if (!customer) notFound();
  const [invoices, sums] = await Promise.all([
    rows<Invoice>("SELECT * FROM invoice_list WHERE customer_id = $1 ORDER BY issue_date DESC, created_at DESC LIMIT 100", [id]),
    one<{ total: number; open: number; count: number }>("SELECT COALESCE(SUM(total_paise), 0)::bigint AS total, COALESCE(SUM(balance_paise), 0)::bigint AS open, count(*)::int AS count FROM invoice_list WHERE customer_id = $1 AND status = 'issued'", [id]),
  ]);
  return (
    <>
      <PageHead title={customer.name} back={{ href: "/customers", label: "customers" }} note={customer.archived ? "This customer is hidden." : undefined}>
        {customer.archived ? <ActionButton action={restoreCustomer.bind(null, id)}>Show again</ActionButton> : <>
          <ActionButton action={removeCustomer.bind(null, id)} ask={invoices.length ? "Hide this customer? The invoices stay." : "Delete this customer?"} className="btn-red">{invoices.length ? "Hide" : "Delete"}</ActionButton>
          <Link href={`/invoices/new?customer=${id}`} className="btn-main"><Plus size={18} aria-hidden />New invoice</Link>
        </>}
      </PageHead>
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3"><Stat label="Invoiced" value={money(sums!.total)} note={`${sums!.count} ${sums!.count === 1 ? "invoice" : "invoices"}`} /><Stat label="Still open" value={money(sums!.open)} /></div>
      <div className="grid items-start gap-5 xl:grid-cols-2">
        <Card title="Details"><CustomerForm customer={customer} state="" /></Card>
        <section className="card overflow-hidden"><h2 className="px-4 pt-4 font-semibold sm:px-6 sm:pt-6">Invoices</h2><div className="mt-3">{invoices.length ? <InvoiceTable invoices={invoices} /> : <Empty>No invoices yet.</Empty>}</div></section>
      </div>
    </>
  );
}

import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { PageHead } from "@/components/ui";
import { getInvoice, type Customer, type Product } from "@/lib/data";
import { rows } from "@/lib/db";
import { isId } from "@/lib/form";
import { plain, quantity } from "@/lib/money";
import { requireOwner } from "@/lib/session";
import InvoiceEditor from "../../editor";

export const metadata: Metadata = { title: "Edit draft" };

export default async function EditInvoicePage({ params }: { params: Promise<{ id: string }> }) {
  await requireOwner();
  const { id } = await params;
  const found = isId(id) ? await getInvoice(id) : null;
  if (!found) notFound();
  if (found.invoice.status !== "draft") redirect(`/invoices/${id}`);
  const { invoice, items, settings } = found;
  const [customers, products] = await Promise.all([
    rows<Customer>("SELECT id, name, state_code FROM customers WHERE NOT archived OR id = $1 ORDER BY lower(name)", [invoice.customer_id]), rows<Product>("SELECT * FROM products ORDER BY lower(name)"),
  ]);
  return (
    <>
      <PageHead title="Edit draft" back={{ href: `/invoices/${id}`, label: "the draft" }} />
      <InvoiceEditor id={id} customers={customers} products={products} settings={{ gst: settings.gst_enabled, state: settings.state_code, round: settings.round_total }}
        start={{
          customerId: invoice.customer_id, issueDate: invoice.issue_date, dueDate: invoice.due_date, placeOfSupply: invoice.place_of_supply, discount: invoice.discount_paise ? plain(invoice.discount_paise) : "", notes: invoice.notes, terms: invoice.terms,
          lines: items.map((i) => ({ name: i.name, hsn: i.hsn, unit: i.unit, qty: quantity(i.qty_milli), rate: plain(i.rate_paise), gst: String(i.gst_bp / 100) })),
        }} />
    </>
  );
}

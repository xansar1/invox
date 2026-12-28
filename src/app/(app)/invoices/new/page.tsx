import type { Metadata } from "next";
import Link from "next/link";

import { Empty, PageHead } from "@/components/ui";
import { getSettings, type Customer, type Product } from "@/lib/data";
import { addDays, today } from "@/lib/dates";
import { rows } from "@/lib/db";
import { requireOwner } from "@/lib/session";
import InvoiceEditor from "../editor";

export const metadata: Metadata = { title: "New invoice" };

export default async function NewInvoicePage({ searchParams }: { searchParams: Promise<{ customer?: string }> }) {
  await requireOwner();
  const [{ customer }, settings, customers, products] = await Promise.all([
    searchParams, getSettings(), rows<Customer>("SELECT id, name, state_code FROM customers WHERE NOT archived ORDER BY lower(name)"), rows<Product>("SELECT * FROM products ORDER BY lower(name)"),
  ]);
  if (!customers.length) return <><PageHead title="New invoice" /><div className="card"><Empty action={<Link href="/customers/new" className="btn-main">Add a customer</Link>}>An invoice needs a customer first.</Empty></div></>;
  const chosen = customers.find((c) => c.id === customer), date = today();
  return (
    <>
      <PageHead title="New invoice" back={{ href: "/invoices", label: "invoices" }} />
      <InvoiceEditor id={null} customers={customers} products={products} settings={{ gst: settings.gst_enabled, state: settings.state_code, round: settings.round_total }}
        start={{ customerId: chosen?.id || "", issueDate: date, dueDate: addDays(date, settings.due_days), placeOfSupply: chosen?.state_code || settings.state_code, discount: "", notes: "", terms: settings.terms, lines: [] }} />
    </>
  );
}

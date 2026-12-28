import "server-only";

import { one, rows } from "./db";

export type Settings = {
  business_name: string; address: string; email: string; phone: string; state_code: string; gst_enabled: boolean; gstin: string; invoice_prefix: string;
  due_days: number; round_total: boolean; upi_id: string; bank_details: string; terms: string; logo: string;
};
export type Customer = { id: string; name: string; email: string; phone: string; address: string; state_code: string; gstin: string; notes: string; archived: boolean };
export type Product = { id: string; name: string; description: string; unit: string; price_paise: number; hsn: string; gst_bp: number; archived: boolean };
export type Party = { name: string; address: string; email: string; phone: string; state_code: string; gstin: string };
export type InvoiceState = "draft" | "cancelled" | "paid" | "overdue" | "partial" | "sent";
export type Invoice = {
  id: string; number: string | null; status: "draft" | "issued" | "cancelled"; state: InvoiceState; customer_id: string; customer_name: string; issue_date: string; due_date: string;
  gst_enabled: boolean; place_of_supply: string; discount_paise: number; subtotal_paise: number; taxable_paise: number; cgst_paise: number; sgst_paise: number; igst_paise: number;
  round_off_paise: number; total_paise: number; paid_paise: number; balance_paise: number; notes: string; terms: string; seller: Party | null; buyer: Party | null;
};
export type Item = { id: string; name: string; hsn: string; unit: string; qty_milli: number; rate_paise: number; gst_bp: number; amount_paise: number; taxable_paise: number; tax_paise: number };
export type Payment = { id: string; invoice_id: string; amount_paise: number; paid_on: string; method: string; reference: string };

export const getSettings = async () => (await one<Settings>("SELECT * FROM settings WHERE id = 1"))!;

export const party = (from: Customer | Settings): Party => ({
  name: "business_name" in from ? from.business_name : from.name,
  address: from.address, email: from.email, phone: from.phone, state_code: from.state_code, gstin: from.gstin,
});

export async function getInvoice(id: string) {
  const invoice = await one<Invoice>("SELECT * FROM invoice_list WHERE id = $1", [id]);
  if (!invoice) return null;
  const [items, payments, customer, settings] = await Promise.all([
    rows<Item>("SELECT * FROM invoice_items WHERE invoice_id = $1 ORDER BY position", [id]),
    rows<Payment>("SELECT * FROM payments WHERE invoice_id = $1 ORDER BY paid_on, created_at", [id]),
    one<Customer>("SELECT * FROM customers WHERE id = $1", [invoice.customer_id]),
    getSettings(),
  ]);
  // An issued invoice keeps the names of its day. A draft shows the present ones.
  const seller: Party = invoice.seller || party({ ...settings, gstin: invoice.gst_enabled ? settings.gstin : "" });
  return { invoice, items, payments, settings, customer: customer!, seller, buyer: invoice.buyer || party(customer!) };
}
export type FullInvoice = NonNullable<Awaited<ReturnType<typeof getInvoice>>>;

export const PAGE = 50;
export const pageOf = (value: unknown) => Math.max(1, Math.min(10_000, Math.floor(Number(value)) || 1));
/** For a search with LIKE: the user's own % and _ are plain characters. */
export const like = (text: string) => `%${text.replace(/[\\%_]/g, "\\$&")}%`;

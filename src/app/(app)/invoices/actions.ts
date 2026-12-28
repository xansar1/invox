"use server";

import type { PoolClient } from "pg";

import { act } from "@/lib/action";
import { getSettings, party, type Customer, type Item, type Settings } from "@/lib/data";
import { addDays, financialYear, today } from "@/lib/dates";
import { one, rows, transaction } from "@/lib/db";
import { id as checkId, InputError, METHODS, read } from "@/lib/form";
import { STATES, validGstin } from "@/lib/gst";
import { calculate, type Line } from "@/lib/invoice-math";
import { money } from "@/lib/money";

export type InvoiceInput = {
  customerId: string; issueDate: string; dueDate: string; placeOfSupply: string; discount: string; notes: string; terms: string;
  lines: { name: string; hsn: string; unit: string; qty: string; rate: string; gst: string }[];
};
type Named = Line & { name: string; hsn: string; unit: string };

/** Works out all sums again and writes them. The browser's own sums are never used. */
async function price(client: PoolClient, id: string, lines: Named[], discount: number, place: string, settings: Settings) {
  const sums = calculate(lines, { discount, gst: settings.gst_enabled, sameState: place === settings.state_code, round: settings.round_total });
  await client.query(
    `UPDATE invoices SET gst_enabled = $2, place_of_supply = $3, discount_paise = $4, subtotal_paise = $5, taxable_paise = $6,
       cgst_paise = $7, sgst_paise = $8, igst_paise = $9, round_off_paise = $10, total_paise = $11 WHERE id = $1`,
    [id, settings.gst_enabled, place, sums.discount, sums.subtotal, sums.taxable, sums.cgst, sums.sgst, sums.igst, sums.roundOff, sums.total]
  );
  await client.query("DELETE FROM invoice_items WHERE invoice_id = $1", [id]);
  for (const [n, line] of lines.entries())
    await client.query(
      `INSERT INTO invoice_items (invoice_id, position, name, hsn, unit, qty_milli, rate_paise, gst_bp, amount_paise, taxable_paise, tax_paise)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [id, n, line.name, line.hsn, line.unit, line.qtyMilli, line.ratePaise, settings.gst_enabled ? line.gstBp : 0, sums.lines[n].amount, sums.lines[n].taxable, sums.lines[n].tax]
    );
}

const draft = async (client: PoolClient, id: string) => {
  const invoice = await one<{ status: string; issue_date: string; discount_paise: number; place_of_supply: string; customer_id: string }>("SELECT * FROM invoices WHERE id = $1 FOR UPDATE", [id], client);
  if (!invoice) throw new InputError("This invoice was not found.");
  if (invoice.status !== "draft") throw new InputError("This invoice is already issued and cannot be changed. Cancel it and make a copy instead.");
  return invoice;
};

async function issue(client: PoolClient, id: string) {
  const invoice = await draft(client, id);
  const settings = (await one<Settings>("SELECT * FROM settings WHERE id = 1", [], client))!;
  if (settings.gst_enabled && !validGstin(settings.gstin)) throw new InputError("Add your GST number in Settings first.");
  if (settings.gst_enabled && !invoice.place_of_supply) throw new InputError("Choose the place of supply.");
  // Settings may have changed since the draft was saved.
  const items = await rows<Item>("SELECT * FROM invoice_items WHERE invoice_id = $1 ORDER BY position", [id], client);
  await price(client, id, items.map((i) => ({ name: i.name, hsn: i.hsn, unit: i.unit, qtyMilli: i.qty_milli, ratePaise: i.rate_paise, gstBp: i.gst_bp })), invoice.discount_paise, invoice.place_of_supply, settings);

  const year = financialYear(invoice.issue_date).label;
  const { last } = (await one<{ last: number }>(
    `INSERT INTO invoice_counters (financial_year, last) VALUES ($1, 1)
     ON CONFLICT (financial_year) DO UPDATE SET last = invoice_counters.last + 1 RETURNING last`, [year], client))!;
  const buyer = (await one<Customer>("SELECT * FROM customers WHERE id = $1", [invoice.customer_id], client))!;
  await client.query("UPDATE invoices SET status = 'issued', number = $2, seller = $3, buyer = $4 WHERE id = $1", [
    id, `${settings.invoice_prefix}/${year}/${String(last).padStart(3, "0")}`,
    party({ ...settings, gstin: settings.gst_enabled ? settings.gstin : "" }), party(buyer),
  ]);
}

export async function saveInvoice(existing: string | null, input: InvoiceInput, issueNow: boolean) {
  return act(async () => {
    const form = read(input);
    const customerId = checkId(input.customerId, "The customer");
    const issueDate = form.date("issueDate", "The invoice date"), dueDate = form.date("dueDate", "The due date");
    if (dueDate < issueDate) throw new InputError("The due date is before the invoice date.");
    const discount = form.paise("discount", "The discount", true);
    const notes = form.text("notes", "The note", 1000), terms = form.text("terms", "The terms", 2000);
    if (!Array.isArray(input.lines) || !input.lines.length) throw new InputError("Add at least one item.");
    if (input.lines.length > 100) throw new InputError("An invoice can have 100 items at most.");
    const lines: Named[] = input.lines.map((raw, n) => {
      const line = read(raw), label = `Item ${n + 1}`;
      return {
        name: line.text("name", `${label}: the name`, 300, true), hsn: line.text("hsn", `${label}: the HSN/SAC code`, 10), unit: line.text("unit", `${label}: the unit`, 20),
        qtyMilli: line.milli("qty", `${label}: the quantity`), ratePaise: line.paise("rate", `${label}: the rate`, true), gstBp: line.percent("gst", `${label}: the GST rate`),
      };
    });
    if (discount > lines.reduce((sum, line) => sum + Math.round((line.qtyMilli * line.ratePaise) / 1000), 0)) throw new InputError("The discount is larger than the invoice.");

    const id = await transaction(async (client) => {
      const customer = await one<Customer>("SELECT * FROM customers WHERE id = $1", [customerId], client);
      if (!customer) throw new InputError("The customer was not found.");
      const settings = (await one<Settings>("SELECT * FROM settings WHERE id = 1", [], client))!;
      const place = STATES[input.placeOfSupply] ? input.placeOfSupply : customer.state_code || settings.state_code;
      let target = existing;
      if (target) {
        await draft(client, checkId(target, "This invoice"));
        await client.query("UPDATE invoices SET customer_id = $2, issue_date = $3, due_date = $4, notes = $5, terms = $6 WHERE id = $1", [target, customerId, issueDate, dueDate, notes, terms]);
      } else
        target = (await one<{ id: string }>(
          `INSERT INTO invoices (customer_id, issue_date, due_date, notes, terms, gst_enabled, subtotal_paise, taxable_paise, total_paise)
           VALUES ($1,$2,$3,$4,$5,$6,0,0,0) RETURNING id`, [customerId, issueDate, dueDate, notes, terms, settings.gst_enabled], client))!.id;
      await price(client, target, lines, discount, place, settings);
      if (issueNow) await issue(client, target);
      return target;
    });
    return { to: `/invoices/${id}` };
  });
}

export async function issueInvoice(id: string) {
  return act(async () => {
    await transaction((client) => issue(client, checkId(id, "This invoice")));
    return { ok: "The invoice is issued." };
  });
}

export async function deleteDraft(id: string) {
  return act(async () => {
    await transaction(async (client) => {
      await draft(client, checkId(id, "This invoice"));
      await client.query("DELETE FROM invoices WHERE id = $1", [id]);
    });
    return { to: "/invoices" };
  });
}

/** An issued number may not disappear, so the invoice stays in the list as cancelled. */
export async function cancelInvoice(id: string) {
  return act(async () => {
    await transaction(async (client) => {
      const invoice = await one<{ status: string }>("SELECT status FROM invoices WHERE id = $1 FOR UPDATE", [checkId(id, "This invoice")], client);
      if (invoice?.status !== "issued") throw new InputError("Only an issued invoice can be cancelled.");
      if (await one("SELECT 1 FROM payments WHERE invoice_id = $1 LIMIT 1", [id], client)) throw new InputError("This invoice has payments. Delete them first.");
      await client.query("UPDATE invoices SET status = 'cancelled' WHERE id = $1", [id]);
    });
    return { ok: "The invoice is cancelled." };
  });
}

export async function copyInvoice(id: string) {
  return act(async () => {
    const settings = await getSettings();
    const copy = await transaction(async (client) => {
      const date = today();
      const made = await one<{ id: string }>(
        `INSERT INTO invoices (customer_id, issue_date, due_date, gst_enabled, place_of_supply, discount_paise, subtotal_paise, taxable_paise, total_paise, notes, terms)
         SELECT customer_id, $2, $3, gst_enabled, place_of_supply, discount_paise, 0, 0, 0, notes, terms FROM invoices WHERE id = $1 RETURNING id`,
        [checkId(id, "This invoice"), date, addDays(date, settings.due_days)], client);
      if (!made) throw new InputError("This invoice was not found.");
      const items = await rows<Item>("SELECT * FROM invoice_items WHERE invoice_id = $1 ORDER BY position", [id], client);
      const old = (await one<{ discount_paise: number; place_of_supply: string }>("SELECT discount_paise, place_of_supply FROM invoices WHERE id = $1", [id], client))!;
      await price(client, made.id, items.map((i) => ({ name: i.name, hsn: i.hsn, unit: i.unit, qtyMilli: i.qty_milli, ratePaise: i.rate_paise, gstBp: i.gst_bp })), old.discount_paise, old.place_of_supply || settings.state_code, settings);
      return made.id;
    });
    return { to: `/invoices/${copy}/edit` };
  });
}

export async function addPayment(invoiceId: string, data: FormData) {
  return act(async () => {
    const form = read(data);
    const amount = form.paise("amount", "The amount"), date = form.date("date", "The date");
    if (date > today()) throw new InputError("The payment date is in the future.");
    const method = form.pick("method", "how it was paid", METHODS), reference = form.text("reference", "The reference", 100);
    await transaction(async (client) => {
      // Two payments at the same moment may not go over the total together.
      const invoice = await one<{ status: string }>("SELECT status FROM invoices WHERE id = $1 FOR UPDATE", [checkId(invoiceId, "This invoice")], client);
      if (invoice?.status !== "issued") throw new InputError("Only an issued invoice can be paid.");
      const { balance_paise: balance } = (await one<{ balance_paise: number }>("SELECT balance_paise FROM invoice_list WHERE id = $1", [invoiceId], client))!;
      if (amount > balance) throw new InputError(`Only ${money(balance)} is still open.`);
      await client.query("INSERT INTO payments (invoice_id, amount_paise, paid_on, method, reference) VALUES ($1,$2,$3,$4,$5)", [invoiceId, amount, date, method, reference]);
    });
    return { ok: "The payment is recorded." };
  });
}

export async function deletePayment(id: string) {
  return act(async () => {
    await rows("DELETE FROM payments WHERE id = $1", [checkId(id, "This payment")]);
    return { ok: "The payment is deleted." };
  });
}

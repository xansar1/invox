import { Copy, Download, MessageCircle, Pencil, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ActionButton, ActionForm, Submit } from "@/components/form";
import { Badge, Card, Field, PageHead } from "@/components/ui";
import { getInvoice, type Party } from "@/lib/data";
import { showDate, today } from "@/lib/dates";
import { isId, METHODS } from "@/lib/form";
import { stateName } from "@/lib/gst";
import { money, percent, plain, quantity } from "@/lib/money";
import { requireOwner } from "@/lib/session";
import { addPayment, cancelInvoice, copyInvoice, deleteDraft, deletePayment, issueInvoice } from "../actions";
import { Sums } from "../editor";

export const metadata: Metadata = { title: "Invoice" };

const Who = ({ title, who }: { title: string; who: Party }) => (
  <div className="min-w-0 text-sm">
    <p className="text-soft">{title}</p>
    <p className="mt-1 font-semibold break-words">{who.name}</p>
    <p className="break-words whitespace-pre-line text-soft">{[who.address, stateName(who.state_code), who.phone, who.email].filter(Boolean).join("\n")}</p>
    {who.gstin && <p className="mt-1">GSTIN {who.gstin}</p>}
  </div>
);

/** A WhatsApp message to the customer. The PDF is attached by hand. */
function whatsapp(phone: string, text: string) {
  const digits = phone.replace(/\D/g, "").replace(/^0+/, "");
  return `https://wa.me/${digits.length === 10 ? `91${digits}` : digits}?text=${encodeURIComponent(text)}`;
}

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  await requireOwner();
  const { id } = await params;
  const found = isId(id) ? await getInvoice(id) : null;
  if (!found) notFound();
  const { invoice: i, items, payments, settings, seller, buyer, customer } = found;
  const open = i.status === "issued" && i.balance_paise > 0;
  const text = `Hello ${buyer.name}, invoice ${i.number} from ${seller.name} is ${money(i.total_paise)}. ${i.paid_paise ? `Still open: ${money(i.balance_paise)}. ` : ""}Please pay by ${showDate(i.due_date)}.${settings.upi_id ? ` UPI: ${settings.upi_id}` : ""}`;

  return (
    <>
      <PageHead title={i.number || "Draft invoice"} back={{ href: "/invoices", label: "invoices" }} note={<span className="flex items-center gap-2"><Badge state={i.state} /><Link href={`/customers/${customer.id}`} className="hover:text-brand hover:underline">{customer.name}</Link></span>}>
        {i.status === "draft" && <>
          <Link href={`/invoices/${id}/edit`} className="btn-soft"><Pencil size={17} aria-hidden />Edit</Link>
          <ActionButton action={deleteDraft.bind(null, id)} ask="Delete this draft?" className="btn-red"><Trash2 size={17} aria-hidden />Delete</ActionButton>
          <ActionButton action={issueInvoice.bind(null, id)} ask="Issue this invoice? It gets its number and cannot be changed afterwards." className="btn-main">Issue invoice</ActionButton>
        </>}
        {i.status !== "draft" && <ActionButton action={copyInvoice.bind(null, id)}><Copy size={17} aria-hidden />Copy</ActionButton>}
        {i.status === "issued" && !payments.length && <ActionButton action={cancelInvoice.bind(null, id)} ask="Cancel this invoice? Its number stays used." className="btn-red">Cancel invoice</ActionButton>}
        {open && <a href={whatsapp(buyer.phone, text)} target="_blank" rel="noreferrer" className="btn-soft"><MessageCircle size={17} aria-hidden />WhatsApp</a>}
        <a href={`/invoices/${id}/pdf`} className={i.status === "draft" ? "btn-soft" : "btn-main"}><Download size={17} aria-hidden />PDF</a>
      </PageHead>

      <div className="grid items-start gap-5 lg:grid-cols-[1fr_20rem]">
        <section className="card min-w-0 p-4 sm:p-6">
          <div className="grid gap-5 sm:grid-cols-3">
            <Who title="From" who={seller} />
            <Who title="To" who={buyer} />
            <dl className="space-y-2 text-sm sm:text-right">
              <div><dt className="text-soft">Invoice date</dt><dd className="font-medium">{showDate(i.issue_date)}</dd></div>
              <div><dt className="text-soft">Due date</dt><dd className="font-medium">{showDate(i.due_date)}</dd></div>
              {i.gst_enabled && <div><dt className="text-soft">Place of supply</dt><dd className="font-medium">{stateName(i.place_of_supply)}</dd></div>}
            </dl>
          </div>
          <ul className="mt-6 divide-y divide-line border-y border-line">
            {items.map((item) => (
              <li key={item.id} className="flex justify-between gap-4 py-3 text-sm">
                <div className="min-w-0"><p className="font-medium break-words">{item.name}</p><p className="num text-soft">{quantity(item.qty_milli)} {item.unit} × {money(item.rate_paise)}{i.gst_enabled && `, GST ${percent(item.gst_bp)}`}{i.gst_enabled && item.hsn && `, HSN/SAC ${item.hsn}`}</p></div>
                <p className="num font-semibold whitespace-nowrap">{money(item.amount_paise)}</p>
              </li>
            ))}
          </ul>
          <div className="mt-5 sm:ml-auto sm:max-w-xs"><Sums subtotal={i.subtotal_paise} discount={i.discount_paise} cgst={i.cgst_paise} sgst={i.sgst_paise} igst={i.igst_paise} roundOff={i.round_off_paise} total={i.total_paise} /></div>
          {(i.notes || i.terms) && <div className="mt-6 space-y-3 text-sm break-words whitespace-pre-line text-soft">{i.notes && <p>{i.notes}</p>}{i.terms && <p>{i.terms}</p>}</div>}
        </section>

        {i.status === "issued" && (
          <Card title="Payments" side={<span className="num text-sm font-semibold">{open ? `${money(i.balance_paise)} open` : "All paid"}</span>}>
            {payments.length > 0 && <ul className="mb-5 divide-y divide-line">
              {payments.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                  <div className="min-w-0"><p className="num font-semibold">{money(p.amount_paise)}</p><p className="break-words text-soft">{showDate(p.paid_on)}, {p.method}{p.reference && `, ${p.reference}`}</p></div>
                  <ActionButton action={deletePayment.bind(null, p.id)} ask={`Delete this payment of ${money(p.amount_paise)}?`} label="Delete payment" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-soft hover:bg-red-50 hover:text-red-700"><Trash2 size={17} /></ActionButton>
                </li>
              ))}
            </ul>}
            {open && (
              <ActionForm key={i.balance_paise} action={addPayment.bind(null, id)} className="space-y-3">
                <Field label="Amount (₹)"><input className="input" name="amount" inputMode="decimal" required defaultValue={plain(i.balance_paise)} /></Field>
                <Field label="Date"><input className="input" name="date" type="date" required defaultValue={today()} max={today()} /></Field>
                <Field label="Paid by"><select className="input" name="method">{METHODS.map((m) => <option key={m}>{m}</option>)}</select></Field>
                <Field label="Reference"><input className="input" name="reference" maxLength={100} placeholder="UPI or cheque number" /></Field>
                <Submit className="btn-main w-full">Record payment</Submit>
              </ActionForm>
            )}
          </Card>
        )}
      </div>
    </>
  );
}

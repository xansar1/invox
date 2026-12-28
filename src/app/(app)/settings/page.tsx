import type { Metadata } from "next";

import { ActionForm, Submit } from "@/components/form";
import { Card, Field, PageHead, StateOptions } from "@/components/ui";
import { getSettings } from "@/lib/data";
import { requireOwner } from "@/lib/session";
import { changePassword, saveSettings } from "./actions";
import LogoField from "./logo";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireOwner();
  const s = await getSettings();
  return (
    <>
      <PageHead title="Settings" />
      <div className="max-w-3xl space-y-5">
        <ActionForm action={saveSettings} className="space-y-5">
          <Card title="Your business" note="Shown on every new invoice. Issued invoices keep the old details.">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Business name" className="sm:col-span-2"><input className="input" name="business_name" required maxLength={150} defaultValue={s.business_name} /></Field>
              <div className="sm:col-span-2"><LogoField start={s.logo} /></div>
              <Field label="Address" className="sm:col-span-2"><textarea className="input" name="address" rows={3} maxLength={500} defaultValue={s.address} /></Field>
              <Field label="Phone"><input className="input" name="phone" type="tel" maxLength={30} defaultValue={s.phone} /></Field>
              <Field label="Email"><input className="input" name="email" type="email" maxLength={200} defaultValue={s.email} /></Field>
              <Field label="State"><select className="input" name="state_code" defaultValue={s.state_code}><StateOptions /></select></Field>
            </div>
          </Card>
          <Card title="GST" note="Switch this on only when you are registered for GST.">
            <label className="flex min-h-11 items-center gap-3 text-sm font-medium"><input type="checkbox" name="gst_enabled" defaultChecked={s.gst_enabled} className="h-5 w-5 accent-blue-600" />Add GST to new invoices</label>
            <Field label="GST number" className="mt-3 max-w-sm" note="Your state is taken from its first two digits"><input className="input uppercase" name="gstin" maxLength={15} defaultValue={s.gstin} /></Field>
          </Card>
          <Card title="Invoices">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Start of the invoice number" note={`Next to it come the year and a number, like ${s.invoice_prefix}/26-27/001`}><input className="input uppercase" name="invoice_prefix" required maxLength={5} defaultValue={s.invoice_prefix} /></Field>
              <Field label="Days to pay"><input className="input" name="due_days" type="number" min={0} max={365} required defaultValue={s.due_days} /></Field>
              <label className="flex min-h-11 items-center gap-3 text-sm font-medium sm:col-span-2"><input type="checkbox" name="round_total" defaultChecked={s.round_total} className="h-5 w-5 accent-blue-600" />Round the total to a full rupee</label>
              <Field label="UPI ID" note="The PDF then shows a QR code to pay"><input className="input" name="upi_id" maxLength={100} placeholder="name@bank" defaultValue={s.upi_id} /></Field>
              <Field label="Bank details" className="sm:col-span-2"><textarea className="input" name="bank_details" rows={3} maxLength={500} placeholder={"Account name\nAccount number\nIFSC"} defaultValue={s.bank_details} /></Field>
              <Field label="Usual terms" className="sm:col-span-2"><textarea className="input" name="terms" rows={3} maxLength={2000} defaultValue={s.terms} /></Field>
            </div>
          </Card>
          <Submit>Save settings</Submit>
        </ActionForm>
        <Card title="Password" note={`You are logged in as ${user.email}.`}>
          <ActionForm action={changePassword} clear className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Present password"><input className="input" name="current" type="password" autoComplete="current-password" required /></Field>
              <Field label="New password"><input className="input" name="next" type="password" autoComplete="new-password" minLength={10} required /></Field>
              <Field label="New password again"><input className="input" name="again" type="password" autoComplete="new-password" minLength={10} required /></Field>
            </div>
            <Submit className="btn-soft">Change password</Submit>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}

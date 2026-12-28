import { ActionForm, Submit } from "@/components/form";
import { Field, StateOptions } from "@/components/ui";
import type { Customer } from "@/lib/data";
import { saveCustomer } from "./actions";

export default function CustomerForm({ customer, state }: { customer?: Customer; state: string }) {
  return (
    <ActionForm action={saveCustomer.bind(null, customer?.id ?? null)}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" className="sm:col-span-2"><input className="input" name="name" required maxLength={150} defaultValue={customer?.name} /></Field>
        <Field label="Phone" note="Used for WhatsApp"><input className="input" name="phone" type="tel" maxLength={30} defaultValue={customer?.phone} /></Field>
        <Field label="Email"><input className="input" name="email" type="email" maxLength={200} defaultValue={customer?.email} /></Field>
        <Field label="Address" className="sm:col-span-2"><textarea className="input" name="address" rows={3} maxLength={500} defaultValue={customer?.address} /></Field>
        <Field label="State"><select className="input" name="state_code" defaultValue={customer ? customer.state_code : state}><option value="">Not known</option><StateOptions /></select></Field>
        <Field label="GST number" note="Leave it empty for a private person"><input className="input uppercase" name="gstin" maxLength={15} defaultValue={customer?.gstin} /></Field>
        <Field label="Your own notes" note="Never shown on an invoice" className="sm:col-span-2"><textarea className="input" name="notes" rows={2} maxLength={1000} defaultValue={customer?.notes} /></Field>
      </div>
      <div className="mt-5"><Submit>{customer ? "Save changes" : "Add customer"}</Submit></div>
    </ActionForm>
  );
}

"use server";

import { act } from "@/lib/action";
import { one, rows } from "@/lib/db";
import { id as checkId, InputError, read } from "@/lib/form";
import { STATES, validGstin } from "@/lib/gst";

export async function saveCustomer(id: string | null, data: FormData) {
  return act(async () => {
    const form = read(data);
    const gstin = form.text("gstin", "The GST number", 15).toUpperCase();
    if (gstin && !validGstin(gstin)) throw new InputError("The GST number is not correct. Please check every character.");
    const chosen = form.text("state_code", "The state", 2);
    const state = gstin ? gstin.slice(0, 2) : STATES[chosen] ? chosen : "";
    const email = form.text("email", "The email", 200);
    if (email && !/^\S+@\S+\.\S+$/.test(email)) throw new InputError("The email address is not correct.");
    const values = [form.text("name", "The name", 150, true), email, form.text("phone", "The phone number", 30), form.text("address", "The address", 500), state, gstin, form.text("notes", "The note", 1000)];
    if (id) {
      const done = await one("UPDATE customers SET name=$2, email=$3, phone=$4, address=$5, state_code=$6, gstin=$7, notes=$8 WHERE id=$1 RETURNING id", [checkId(id, "The customer"), ...values]);
      if (!done) throw new InputError("The customer was not found.");
      return { ok: "Saved." };
    }
    const made = await one<{ id: string }>("INSERT INTO customers (name, email, phone, address, state_code, gstin, notes) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id", values);
    return { to: `/customers/${made!.id}` };
  });
}

/** A customer with invoices is only hidden, because the invoices still need the name. */
export async function removeCustomer(id: string) {
  return act(async () => {
    checkId(id, "The customer");
    if (await one("SELECT 1 FROM invoices WHERE customer_id = $1 LIMIT 1", [id])) await rows("UPDATE customers SET archived = true WHERE id = $1", [id]);
    else await rows("DELETE FROM customers WHERE id = $1", [id]);
    return { to: "/customers" };
  });
}

export async function restoreCustomer(id: string) {
  return act(async () => {
    await rows("UPDATE customers SET archived = false WHERE id = $1", [checkId(id, "The customer")]);
    return { ok: "The customer is back in the list." };
  });
}

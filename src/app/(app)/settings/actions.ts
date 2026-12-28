"use server";

import { headers } from "next/headers";

import { act } from "@/lib/action";
import { auth } from "@/lib/auth";
import { rows } from "@/lib/db";
import { InputError, read } from "@/lib/form";
import { STATES, validGstin } from "@/lib/gst";

export async function saveSettings(data: FormData) {
  return act(async () => {
    const form = read(data);
    const gst = form.flag("gst_enabled"), gstin = form.text("gstin", "The GST number", 15).toUpperCase();
    if (gst && !gstin) throw new InputError("Add your GST number to switch GST on.");
    if (gstin && !validGstin(gstin)) throw new InputError("The GST number is not correct. Please check every character.");
    const state = gstin ? gstin.slice(0, 2) : form.pick("state_code", "your state", Object.keys(STATES));
    const prefix = form.text("invoice_prefix", "The invoice prefix", 5, true).toUpperCase();
    if (!/^[A-Z0-9-]+$/.test(prefix)) throw new InputError("The invoice prefix can have letters, numbers and a dash.");
    const days = Number(form.text("due_days", "The days to pay", 3, true));
    if (!Number.isInteger(days) || days < 0 || days > 365) throw new InputError("The days to pay must be between 0 and 365.");
    const upi = form.text("upi_id", "The UPI ID", 100);
    if (upi && !/^[\w.-]{2,}@[a-zA-Z][\w.-]*$/.test(upi)) throw new InputError("The UPI ID is not correct. It looks like name@bank.");
    const logo = form.text("logo", "The logo", 300_000);
    if (logo && !/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(logo)) throw new InputError("The logo must be a PNG or JPG picture.");
    await rows(
      `UPDATE settings SET business_name=$1, address=$2, email=$3, phone=$4, state_code=$5, gst_enabled=$6, gstin=$7, invoice_prefix=$8, due_days=$9, round_total=$10, upi_id=$11, bank_details=$12, terms=$13, logo=$14 WHERE id = 1`,
      [form.text("business_name", "The business name", 150, true), form.text("address", "The address", 500), form.text("email", "The email", 200), form.text("phone", "The phone number", 30), state, gst, gstin, prefix, days, form.flag("round_total"), upi, form.text("bank_details", "The bank details", 500), form.text("terms", "The terms", 2000), logo]
    );
    return { ok: "The settings are saved." };
  });
}

export async function changePassword(data: FormData) {
  return act(async () => {
    const next = String(data.get("next") ?? "");
    if (next.length < 10) throw new InputError("The new password needs at least 10 characters.");
    if (next !== String(data.get("again") ?? "")) throw new InputError("The two new passwords are different.");
    try {
      await auth().api.changePassword({ body: { currentPassword: String(data.get("current") ?? ""), newPassword: next, revokeOtherSessions: true }, headers: await headers() });
    } catch {
      throw new InputError("The present password is wrong.");
    }
    return { ok: "The password is changed. Other devices are logged out." };
  });
}

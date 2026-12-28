"use server";

import { act } from "@/lib/action";
import { one, rows } from "@/lib/db";
import { id as checkId, InputError, read } from "@/lib/form";

export async function saveProduct(id: string | null, data: FormData) {
  return act(async () => {
    const form = read(data);
    const values = [form.text("name", "The name", 300, true), form.text("description", "The description", 500), form.text("unit", "The unit", 20), form.paise("price", "The price", true), form.text("hsn", "The HSN/SAC code", 10), form.percent("gst", "The GST rate")];
    if (id) {
      const done = await one("UPDATE products SET name=$2, description=$3, unit=$4, price_paise=$5, hsn=$6, gst_bp=$7 WHERE id=$1 RETURNING id", [checkId(id, "The product"), ...values]);
      if (!done) throw new InputError("The product was not found.");
    } else await rows("INSERT INTO products (name, description, unit, price_paise, hsn, gst_bp) VALUES ($1,$2,$3,$4,$5,$6)", values);
    return { to: "/products" };
  });
}

/** Invoices keep their own copy of an item, so a product can be deleted at any time. */
export async function deleteProduct(id: string) {
  return act(async () => {
    await rows("DELETE FROM products WHERE id = $1", [checkId(id, "The product")]);
    return { to: "/products" };
  });
}

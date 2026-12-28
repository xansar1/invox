import { ActionForm, Submit } from "@/components/form";
import { Field } from "@/components/ui";
import type { Product } from "@/lib/data";
import { plain } from "@/lib/money";
import { saveProduct } from "./actions";

export default function ProductForm({ product }: { product?: Product }) {
  return (
    <ActionForm action={saveProduct.bind(null, product?.id ?? null)}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" className="sm:col-span-2"><input className="input" name="name" required maxLength={300} placeholder="Logo design" defaultValue={product?.name} /></Field>
        <Field label="Price without GST (₹)"><input className="input" name="price" inputMode="decimal" required defaultValue={product ? plain(product.price_paise) : ""} /></Field>
        <Field label="Unit" note="For example: piece, hour, kg"><input className="input" name="unit" maxLength={20} defaultValue={product?.unit} /></Field>
        <Field label="GST rate (%)" note="Used only when GST is on"><input className="input" name="gst" inputMode="decimal" defaultValue={product ? product.gst_bp / 100 : 18} /></Field>
        <Field label="HSN/SAC code"><input className="input" name="hsn" maxLength={10} defaultValue={product?.hsn} /></Field>
        <Field label="Description" className="sm:col-span-2"><input className="input" name="description" maxLength={500} defaultValue={product?.description} /></Field>
      </div>
      <div className="mt-5"><Submit>{product ? "Save changes" : "Add product"}</Submit></div>
    </ActionForm>
  );
}

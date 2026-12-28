import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ActionButton } from "@/components/form";
import { Card, PageHead } from "@/components/ui";
import type { Product } from "@/lib/data";
import { one } from "@/lib/db";
import { isId } from "@/lib/form";
import { requireOwner } from "@/lib/session";
import { deleteProduct } from "../actions";
import ProductForm from "../form";

export const metadata: Metadata = { title: "Product" };

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  await requireOwner();
  const { id } = await params;
  const product = isId(id) ? await one<Product>("SELECT * FROM products WHERE id = $1", [id]) : null;
  if (!product) notFound();
  return (
    <>
      <PageHead title={product.name} back={{ href: "/products", label: "products" }}><ActionButton action={deleteProduct.bind(null, id)} ask="Delete this product? Invoices stay as they are." className="btn-red">Delete</ActionButton></PageHead>
      <Card className="max-w-3xl"><ProductForm product={product} /></Card>
    </>
  );
}

import type { Metadata } from "next";

import { Card, PageHead } from "@/components/ui";
import { requireOwner } from "@/lib/session";
import ProductForm from "../form";

export const metadata: Metadata = { title: "New product" };

export default async function NewProductPage() {
  await requireOwner();
  return <><PageHead title="New product" back={{ href: "/products", label: "products" }} /><Card className="max-w-3xl"><ProductForm /></Card></>;
}

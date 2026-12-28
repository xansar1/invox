import type { Metadata } from "next";

import { Card, PageHead } from "@/components/ui";
import { getSettings } from "@/lib/data";
import { requireOwner } from "@/lib/session";
import CustomerForm from "../form";

export const metadata: Metadata = { title: "New customer" };

export default async function NewCustomerPage() {
  await requireOwner();
  const { state_code } = await getSettings();
  return <><PageHead title="New customer" back={{ href: "/customers", label: "customers" }} /><Card className="max-w-3xl"><CustomerForm state={state_code} /></Card></>;
}

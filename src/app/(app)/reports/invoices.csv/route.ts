import type { NextRequest } from "next/server";

import type { Invoice } from "@/lib/data";
import { financialYear } from "@/lib/dates";
import { rows } from "@/lib/db";
import { stateName } from "@/lib/gst";
import { plain } from "@/lib/money";
import { requireOwner } from "@/lib/session";

/** A cell that starts with = + - or @ would run as a formula in Excel. */
const cell = (value: string) => `"${(/^[=+\-@\t\r]/.test(value) && !/^-?\d+(\.\d+)?$/.test(value) ? `'${value}` : value).replaceAll('"', '""')}"`;

export async function GET(request: NextRequest) {
  await requireOwner();
  const asked = Number(request.nextUrl.searchParams.get("year"));
  if (!Number.isInteger(asked) || asked < 2000 || asked > 2100) return new Response("The year is missing.", { status: 400 });
  const year = financialYear(`${asked}-04-01`);
  const found = await rows<Invoice>("SELECT * FROM invoice_list WHERE status <> 'draft' AND issue_date BETWEEN $1 AND $2 ORDER BY issue_date, number", [year.from, year.to]);
  const head = ["Number", "Date", "Due date", "Customer", "GSTIN", "Place of supply", "Status", "Taxable value", "CGST", "SGST", "IGST", "Round off", "Total", "Paid", "Open"];
  const lines = found.map((i) => [
    i.number || "", i.issue_date, i.due_date, i.buyer?.name || i.customer_name, i.buyer?.gstin || "", stateName(i.place_of_supply), i.state,
    ...[i.taxable_paise, i.cgst_paise, i.sgst_paise, i.igst_paise, i.round_off_paise, i.total_paise, i.paid_paise, i.status === "issued" ? i.balance_paise : 0].map(plain),
  ]);
  // The first character tells Excel that this is UTF-8.
  return new Response(`\uFEFF${[head, ...lines].map((line) => line.map(cell).join(",")).join("\r\n")}\r\n`, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="invoices-${year.label}.csv"`, "Cache-Control": "private, no-store" },
  });
}

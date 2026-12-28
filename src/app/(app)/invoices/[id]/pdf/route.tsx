import { renderToBuffer } from "@react-pdf/renderer";
import QRCode from "qrcode";

import { getInvoice } from "@/lib/data";
import { isId } from "@/lib/form";
import { plain } from "@/lib/money";
import { requireOwner } from "@/lib/session";
import { InvoiceDocument } from "./document";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireOwner();
  const { id } = await params;
  const found = isId(id) ? await getInvoice(id) : null;
  if (!found) return new Response("Not found", { status: 404 });
  const { invoice, settings, seller } = found;

  let qr: string | null = null;
  if (settings.upi_id && invoice.status === "issued" && invoice.balance_paise > 0) {
    // URLSearchParams would write spaces as "+", which some UPI apps show as they are. The @ of a UPI ID is left alone for the same reason.
    const parts = { pa: settings.upi_id, pn: seller.name, am: plain(invoice.balance_paise), cu: "INR", tn: `Invoice ${invoice.number}` };
    qr = await QRCode.toDataURL(`upi://pay?${Object.entries(parts).map(([k, v]) => `${k}=${encodeURIComponent(v).replace("%40", "@")}`).join("&")}`, { margin: 1, width: 360 });
  }
  const pdf = await renderToBuffer(<InvoiceDocument {...found} qr={qr} />);
  return new Response(new Uint8Array(pdf), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${(invoice.number || "draft").replace(/[^\w-]+/g, "-")}.pdf"`, "Cache-Control": "private, no-store" },
  });
}

import type { Metadata } from "next";
import Link from "next/link";

import { Empty, PageHead, Pager } from "@/components/ui";
import { PAGE, pageOf, type Payment } from "@/lib/data";
import { showDate } from "@/lib/dates";
import { rows } from "@/lib/db";
import { money } from "@/lib/money";
import { requireOwner } from "@/lib/session";

export const metadata: Metadata = { title: "Payments" };

export default async function PaymentsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireOwner();
  const page = pageOf((await searchParams).page);
  const found = await rows<Payment & { number: string; customer_name: string }>(
    `SELECT p.*, i.number, i.customer_name FROM payments p JOIN invoice_list i ON i.id = p.invoice_id ORDER BY p.paid_on DESC, p.created_at DESC LIMIT ${PAGE + 1} OFFSET $1`, [(page - 1) * PAGE]);
  return (
    <>
      <PageHead title="Payments" note="Money that came in. To add a payment, open its invoice."><Link href="/invoices?state=open" className="btn-main">Open invoices</Link></PageHead>
      <div className="card overflow-hidden">
        {found.length ? (
          <ul className="divide-y divide-line">
            {found.slice(0, PAGE).map((p) => (
              <li key={p.id}>
                <Link href={`/invoices/${p.invoice_id}`} className="row-link flex items-center justify-between gap-4 p-4 sm:px-6">
                  <span className="min-w-0"><span className="block font-semibold break-words">{p.customer_name}</span><span className="block text-sm break-words text-soft">{showDate(p.paid_on)}, {p.method}, {p.number}{p.reference && `, ${p.reference}`}</span></span>
                  <span className="num shrink-0 font-semibold text-emerald-700">{money(p.amount_paise)}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : <Empty>No payments yet.</Empty>}
      </div>
      <Pager page={page} more={found.length > PAGE} href={(p) => `/payments?page=${p}`} />
    </>
  );
}

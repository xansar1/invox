import Link from "next/link";

import { Badge } from "@/components/ui";
import type { Invoice } from "@/lib/data";
import { showDate } from "@/lib/dates";
import { money } from "@/lib/money";

export default function InvoiceTable({ invoices }: { invoices: Invoice[] }) {
  return (
    <>
      <ul className="divide-y divide-line md:hidden">
        {invoices.map((i) => (
          <li key={i.id}>
            <Link href={`/invoices/${i.id}`} className="row-link block p-4">
              <span className="flex items-start justify-between gap-3"><span className="min-w-0 font-semibold break-words">{i.customer_name}</span><span className="num font-semibold">{money(i.total_paise)}</span></span>
              <span className="mt-2 flex items-center justify-between gap-3 text-sm text-soft"><span>{i.number || "No number yet"}, {showDate(i.issue_date)}</span><Badge state={i.state} /></span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          <thead className="text-soft"><tr>{["Invoice", "Customer", "Date", "Due", "Total", "Open", "Status"].map((h, n) => <th key={h} className={`px-6 py-3 font-medium ${n === 4 || n === 5 ? "text-right" : ""}`}>{h}</th>)}</tr></thead>
          <tbody>
            {invoices.map((i) => (
              <tr key={i.id} className="row-link border-t border-line">
                <td className="px-6 py-3.5 font-semibold whitespace-nowrap"><Link className="hover:text-brand hover:underline" href={`/invoices/${i.id}`}>{i.number || "Draft"}</Link></td>
                <td className="px-6 py-3.5">{i.customer_name}</td>
                <td className="px-6 py-3.5 whitespace-nowrap text-soft">{showDate(i.issue_date)}</td>
                <td className="px-6 py-3.5 whitespace-nowrap text-soft">{showDate(i.due_date)}</td>
                <td className="num px-6 py-3.5 text-right font-semibold whitespace-nowrap">{money(i.total_paise)}</td>
                <td className="num px-6 py-3.5 text-right whitespace-nowrap">{i.status === "issued" ? money(i.balance_paise) : ""}</td>
                <td className="px-6 py-3.5"><Badge state={i.state} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

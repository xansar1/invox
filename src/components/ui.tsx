import Link from "next/link";
import type { ReactNode } from "react";

import type { InvoiceState } from "@/lib/data";
import { STATE_LIST } from "@/lib/gst";

export function PageHead({ title, note, children, back }: { title: string; note?: ReactNode; children?: ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="mb-6">
      {back && <Link href={back.href} className="mb-3 inline-flex min-h-8 items-center text-sm text-soft hover:text-brand">Back to {back.label}</Link>}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight break-words sm:text-3xl">{title}</h1>
          {note && <p className="mt-1 text-sm text-soft">{note}</p>}
        </div>
        {children && <div className="flex flex-wrap gap-2">{children}</div>}
      </div>
    </div>
  );
}

export function Card({ title, note, children, className = "", side }: { title?: string; note?: string; children: ReactNode; className?: string; side?: ReactNode }) {
  return (
    <section className={`card p-4 sm:p-6 ${className}`}>
      {title && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
          <div><h2 className="font-semibold">{title}</h2>{note && <p className="mt-0.5 text-sm text-soft">{note}</p>}</div>
          {side}
        </div>
      )}
      {children}
    </section>
  );
}

export function Field({ label, note, children, className = "" }: { label: string; note?: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block min-w-0 ${className}`}>
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      {children}
      {note && <span className="mt-1 block text-xs text-soft">{note}</span>}
    </label>
  );
}

export const StateOptions = () => <>{STATE_LIST.map(([code, name]) => <option key={code} value={code}>{name}</option>)}</>;

const LOOK: Record<InvoiceState, [string, string]> = {
  draft: ["Draft", "bg-slate-100 text-slate-700"], sent: ["Not paid", "bg-blue-50 text-blue-800"], partial: ["Partly paid", "bg-amber-50 text-amber-800"],
  paid: ["Paid", "bg-emerald-50 text-emerald-800"], overdue: ["Overdue", "bg-red-50 text-red-800"], cancelled: ["Cancelled", "bg-slate-100 text-slate-500 line-through"],
};
export function Badge({ state }: { state: InvoiceState }) {
  return <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${LOOK[state][1]}`}>{LOOK[state][0]}</span>;
}

export function Empty({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return <div className="px-4 py-12 text-center text-sm text-soft"><p>{children}</p>{action && <div className="mt-4">{action}</div>}</div>;
}

export function Pager({ page, more, href }: { page: number; more: boolean; href: (page: number) => string }) {
  if (page === 1 && !more) return null;
  return (
    <nav aria-label="Pages" className="mt-4 flex items-center justify-between gap-3">
      {page > 1 ? <Link className="btn-soft" href={href(page - 1)}>Newer</Link> : <span />}
      <span className="text-sm text-soft">Page {page}</span>
      {more ? <Link className="btn-soft" href={href(page + 1)}>Older</Link> : <span />}
    </nav>
  );
}

export function Stat({ label, value, note, href, tone = "" }: { label: string; value: string; note?: string; href?: string; tone?: string }) {
  const inside = (<><p className="text-sm text-soft">{label}</p><p className={`num mt-2 text-xl font-bold tracking-tight break-words sm:text-2xl ${tone}`}>{value}</p>{note && <p className="mt-1 text-xs text-soft">{note}</p>}</>);
  return href ? <Link href={href} className="card block min-w-0 p-4 transition-colors hover:border-blue-300 sm:p-5">{inside}</Link> : <div className="card min-w-0 p-4 sm:p-5">{inside}</div>;
}

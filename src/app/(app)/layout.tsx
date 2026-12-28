import { Bell } from "lucide-react";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";

import { SideNav, TopBar } from "@/components/nav";
import { one } from "@/lib/db";
import { requireOwner } from "@/lib/session";

async function Overdue() {
  await requireOwner();
  const { count } = (await one<{ count: number }>("SELECT count(*)::int AS count FROM invoice_list WHERE state = 'overdue'"))!;
  return (
    <Link href="/invoices?state=overdue" aria-label={`${count} overdue invoices`} className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-line text-soft hover:bg-slate-50">
      <Bell size={19} aria-hidden />
      {count > 0 && <span className="absolute -top-1.5 -right-1.5 min-w-5 rounded-full bg-red-600 px-1 text-center text-xs leading-5 font-bold text-white">{count}</span>}
    </Link>
  );
}

const Loading = () => <div role="status" aria-label="Loading" className="animate-pulse space-y-4"><div className="h-9 w-56 rounded-xl bg-slate-200" /><div className="h-40 rounded-2xl bg-white" /><div className="h-64 rounded-2xl bg-white" /></div>;

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh">
      <Suspense fallback={<div className="hidden w-60 lg:block" />}><SideNav /></Suspense>
      <div className="min-w-0 flex-1">
        <Suspense fallback={<div className="h-16 border-b border-line bg-white" />}><TopBar><Suspense fallback={null}><Overdue /></Suspense></TopBar></Suspense>
        <main className="mx-auto max-w-6xl p-4 pb-16 sm:p-6 lg:p-8"><Suspense fallback={<Loading />}>{children}</Suspense></main>
      </div>
    </div>
  );
}

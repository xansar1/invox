"use client";

import { ChartNoAxesCombined, FileText, LayoutDashboard, LogOut, Menu, Package, Plane, Receipt, Settings, Users, Wallet, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { logout } from "@/app/login/actions";

const LINKS = [
  ["/", "Overview", LayoutDashboard], ["/invoices", "Invoices", FileText], ["/customers", "Customers", Users], ["/products", "Products", Package],
  ["/payments", "Payments", Wallet], ["/expenses", "Expenses", Receipt], ["/reports", "Reports", ChartNoAxesCombined], ["/trips", "Trips", Plane], ["/settings", "Settings", Settings],
] as const;

export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white"><FileText size={20} aria-hidden /></span>
      <span className="text-xl font-extrabold tracking-tight">INVOX</span>
    </span>
  );
}

function Links({ onGo }: { onGo?: () => void }) {
  const path = usePathname();
  return (
    <ul className="space-y-1">
      {LINKS.map(([href, name, Icon]) => {
        const here = href === "/" ? path === "/" : path.startsWith(href);
        return (
          <li key={href}>
            <Link href={href} onClick={onGo} aria-current={here ? "page" : undefined} className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${here ? "bg-blue-50 text-blue-700" : "text-soft hover:bg-slate-50 hover:text-ink"}`}>
              <Icon size={19} aria-hidden />{name}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

const Out = () => (
  <form action={logout}>
    <button className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium text-soft hover:bg-slate-50 hover:text-ink"><LogOut size={19} aria-hidden />Log out</button>
  </form>
);

export function SideNav() {
  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col overflow-y-auto border-r border-line bg-white px-4 py-6 lg:flex print:hidden">
      <Link href="/" className="mb-8 px-2"><Logo /></Link>
      <nav aria-label="Main" className="flex-1"><Links /></nav>
      <Out />
    </aside>
  );
}

export function TopBar({ children }: { children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") { setOpen(false); button.current?.focus(); } };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-white print:hidden">
      <div className="flex min-h-16 items-center gap-3 px-4 sm:px-6">
        <button ref={button} type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? "Close menu" : "Open menu"} className="flex h-11 w-11 items-center justify-center rounded-xl text-soft hover:bg-slate-50 lg:hidden">
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
        <form action="/search" role="search" className="min-w-0 max-w-md flex-1">
          <input name="q" type="search" required aria-label="Search invoices and customers" placeholder="Search invoices, customers" className="input" />
        </form>
        <div className="ml-auto">{children}</div>
      </div>
      {open && <nav aria-label="Main" className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-line px-3 py-3 lg:hidden"><Links onGo={() => setOpen(false)} /><Out /></nav>}
    </header>
  );
}

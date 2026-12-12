
import {
  LayoutDashboard,
  FileText,
  Users,
  Package,
  Wallet,
  Receipt,
  ChartNoAxesCombined,
  Settings,
  Bell,
  Search,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  MoreHorizontal,
  Clock,
  CircleCheck,
  CircleAlert,
  CreditCard,
  Menu,
  Plane,
} from "lucide-react";

const navigation = [
  { name: "Overview", icon: LayoutDashboard, active: true },
  { name: "Invoices", icon: FileText },
  { name: "Customers", icon: Users },
  { name: "Products", icon: Package },
  { name: "Payments", icon: Wallet },
  { name: "Expenses", icon: Receipt },
  { name: "Reports", icon: ChartNoAxesCombined },
  { name: "Trips", icon: Plane, active: false },
];

const invoices = [
  { id: "INV-2026-001", customer: "Acme Solutions", date: "Dec 12, 2026", amount: "₹24,500", status: "Paid" },
  { id: "INV-2026-002", customer: "Bright Studio", date: "Dec 11, 2026", amount: "₹18,000", status: "Pending" },
  { id: "INV-2026-003", customer: "Urban Works", date: "Dec 10, 2026", amount: "₹32,800", status: "Overdue" },
  { id: "INV-2026-004", customer: "Nova Enterprises", date: "Dec 09, 2026", amount: "₹12,500", status: "Paid" },
];

const stats = [
  { title: "Total Revenue", value: "₹0.00", change: "No records yet", icon: Wallet, color: "blue" },
  { title: "Total Invoices", value: "0", change: "Start creating invoices", icon: FileText, color: "violet" },
  { title: "Outstanding", value: "₹0.00", change: "No pending payments", icon: Clock, color: "orange" },
  { title: "Customers", value: "0", change: "Build your customer list", icon: Users, color: "green" },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-[#F5F7FB] text-[#17243B]">
      <div className="flex min-h-screen">

        {/* SIDEBAR */}
        <aside className="hidden w-[250px] shrink-0 flex-col border-r border-[#E9EDF4] bg-white px-5 py-7 lg:flex">
          <div className="mb-12 flex items-center gap-3 px-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2563EB] text-white">
              <FileText size={23} />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight">INVOX</h1>
              <p className="text-[10px] font-semibold tracking-[2px] text-slate-400">
                BUSINESS MANAGER
              </p>
            </div>
          </div>

          <p className="mb-4 px-3 text-[10px] font-bold tracking-[2px] text-slate-400">
            WORKSPACE
          </p>

          <nav className="space-y-1">
            {navigation.map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.name}
                  href={
                    item.name === "Trips"
                      ? "/trips"
                      : "#"
                  }
                  className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${
                    item.active
                      ? "bg-blue-50 text-blue-600"
                      : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  <Icon size={19} />
                  {item.name}
                  {item.name === "Invoices" && (
                    <span className="ml-auto rounded-md bg-blue-100 px-2 py-0.5 text-[10px] text-blue-600">
                      0
                    </span>
                  )}
                </a>
              );
            })}
          </nav>

          <div className="mt-10">
            <p className="mb-4 px-3 text-[10px] font-bold tracking-[2px] text-slate-400">
              PREFERENCES
            </p>
            <a href="#" className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-500 hover:bg-slate-50">
              <Settings size={19} />
              Settings
            </a>
          </div>

          <div className="mt-auto rounded-2xl bg-[#F5F8FF] p-4">
            <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
              <CreditCard size={18} />
            </div>
            <p className="text-sm font-bold">INVOX Personal</p>
            <p className="mt-1 text-xs text-slate-500">
              Your private business workspace.
            </p>
          </div>
        </aside>

        {/* MAIN CONTENT */}
        <section className="min-w-0 flex-1">

          {/* TOPBAR */}
          <header className="sticky top-0 z-10 flex min-h-[76px] items-center justify-between gap-3 border-b border-[#E9EDF4] bg-white/90 px-4 py-3 backdrop-blur-xl sm:px-5 md:px-9">
            <div className="flex min-w-0 items-center gap-3">
              <details className="relative shrink-0 lg:hidden">
                <summary
                  aria-label="Open navigation"
                  className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-lg text-slate-500 hover:bg-slate-50 [&::-webkit-details-marker]:hidden"
                >
                  <Menu size={22} />
                </summary>
                <nav className="absolute left-0 top-full z-50 mt-2 w-56 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
                  {navigation.map((item) => {
                    const Icon = item.icon;
                    return (
                      <a
                        key={item.name}
                        href={item.name === "Trips" ? "/trips" : "#"}
                        className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium ${
                          item.active
                            ? "bg-blue-50 text-blue-600"
                            : "text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        <Icon size={18} />
                        {item.name}
                      </a>
                    );
                  })}
                  <a
                    href="#"
                    className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-600 hover:bg-slate-50"
                  >
                    <Settings size={18} />
                    Settings
                  </a>
                </nav>
              </details>
              <div>
                <p className="truncate text-xs text-slate-400">Workspace / Overview</p>
                <h2 className="text-base font-bold sm:text-lg">Dashboard</h2>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <button className="hidden items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-500 md:flex">
                <Search size={17} />
                Search
              </button>
              <button className="relative rounded-xl border border-slate-200 p-2.5 text-slate-500">
                <Bell size={19} />
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-blue-600" />
              </button>
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#17243B] text-sm font-bold text-white">
                A
              </div>
            </div>
          </header>

          {/* DASHBOARD */}
          <div className="mx-auto max-w-[1500px] space-y-6 p-4 sm:space-y-8 sm:p-5 md:p-9">

            {/* WELCOME */}
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
              <div>
                <p className="mb-2 text-sm font-medium text-blue-600">
                  Saturday, December 12, 2026
                </p>
                <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">
                  Welcome to INVOX
                </h1>
                <p className="mt-2 text-sm text-slate-500">
                  Here's what's happening with your business today.
                </p>
              </div>

              <button className="flex items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:bg-blue-700">
                <Plus size={19} />
                Create Invoice
              </button>
            </div>


          {/* TRIP MANAGEMENT */}
          <div className="grid gap-4 sm:grid-cols-2">

            <a
              href="/trips"
              className="group flex items-center justify-between rounded-2xl border border-blue-100 bg-white p-5 shadow-sm transition hover:border-blue-300 hover:shadow-md"
            >
              <div>
                <p className="text-sm font-semibold text-blue-600">
                  TRIP MANAGEMENT
                </p>
                <h3 className="mt-2 text-xl font-bold">
                  Manage Trips
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Participants, expenses and settlements.
                </p>
              </div>

              <div className="rounded-xl bg-blue-50 p-4 text-blue-600 transition group-hover:bg-blue-600 group-hover:text-white">
                <Plane size={25} />
              </div>
            </a>

            <a
              href="/trips"
              className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-emerald-300 hover:shadow-md"
            >
              <div>
                <p className="text-sm font-semibold text-emerald-600">
                  EXPENSE TRACKING
                </p>
                <h3 className="mt-2 text-xl font-bold">
                  Track Spending
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Monitor your daily and trip expenses.
                </p>
              </div>

              <div className="rounded-xl bg-emerald-50 p-4 text-emerald-600">
                <Wallet size={25} />
              </div>
            </a>

          </div>


            {/* STAT CARDS */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {stats.map((stat) => {
                const Icon = stat.icon;
                const colors: Record<string, string> = {
                  blue: "bg-blue-50 text-blue-600",
                  violet: "bg-violet-50 text-violet-600",
                  orange: "bg-orange-50 text-orange-600",
                  green: "bg-emerald-50 text-emerald-600",
                };

                return (
                  <div key={stat.title} className="rounded-2xl border border-[#E9EDF4] bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-slate-500">
                        {stat.title}
                      </p>
                      <div className={`rounded-xl p-3 ${colors[stat.color]}`}>
                        <Icon size={20} />
                      </div>
                    </div>
                    <h3 className="mt-5 text-2xl font-extrabold tracking-tight">
                      {stat.value}
                    </h3>
                    <p className="mt-2 text-xs text-slate-400">
                      {stat.change}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* CHART + SUMMARY */}
            <div className="grid gap-5 xl:grid-cols-3">
              <div className="rounded-2xl border border-[#E9EDF4] bg-white p-6 xl:col-span-2">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-bold">Revenue Overview</h3>
                    <p className="mt-1 text-xs text-slate-400">
                      Monthly business performance
                    </p>
                  </div>
                  <button className="rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-500">
                    This year
                  </button>
                </div>

                <div className="flex h-[220px] flex-col items-center justify-center text-center">
                  <ChartNoAxesCombined size={38} className="text-blue-300" />
                  <p className="mt-3 text-sm font-semibold text-slate-600">
                    No revenue data yet
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Your revenue chart will appear here.
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-[#E9EDF4] bg-white p-6">
                <h3 className="font-bold">Payment Summary</h3>
                <p className="mt-1 text-xs text-slate-400">
                  Your current payment status
                </p>

                <div className="mt-8 space-y-6">
                  {[
                    { label: "Paid", amount: "₹0.00", icon: CircleCheck, color: "text-emerald-500" },
                    { label: "Pending", amount: "₹0.00", icon: Clock, color: "text-orange-500" },
                    { label: "Overdue", amount: "₹0.00", icon: CircleAlert, color: "text-red-500" },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <div key={item.label} className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Icon size={19} className={item.color} />
                          <span className="text-sm text-slate-600">{item.label}</span>
                        </div>
                        <span className="text-sm font-bold">{item.amount}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* RECENT INVOICES */}
            <div className="overflow-hidden rounded-2xl border border-[#E9EDF4] bg-white">
              <div className="flex items-center justify-between gap-3 border-b border-[#E9EDF4] p-4 sm:p-6">
                <div>
                  <h3 className="font-bold">Recent Invoices</h3>
                  <p className="mt-1 text-xs text-slate-400">
                    Your latest billing activity
                  </p>
                </div>
                <button className="text-sm font-semibold text-blue-600">
                  View all
                </button>
              </div>

              <div className="divide-y divide-slate-100 md:hidden">
                {invoices.map((invoice) => (
                  <article key={invoice.id} className="space-y-3 p-4">
                    <div className="flex min-w-0 items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="break-all text-sm font-semibold">
                          {invoice.id}
                        </p>
                        <p className="mt-1 break-words text-sm text-slate-600">
                          {invoice.customer}
                        </p>
                      </div>
                      <MoreHorizontal
                        size={19}
                        className="shrink-0 text-slate-400"
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-slate-500">
                        {invoice.date}
                      </span>
                      <span className="font-semibold">{invoice.amount}</span>
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        invoice.status === "Paid"
                          ? "bg-emerald-50 text-emerald-600"
                          : invoice.status === "Pending"
                          ? "bg-orange-50 text-orange-600"
                          : "bg-red-50 text-red-600"
                      }`}>
                        {invoice.status}
                      </span>
                    </div>
                  </article>
                ))}
              </div>

              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#F8FAFD] text-xs text-slate-400">
                    <tr>
                      <th className="px-6 py-4 font-medium">Invoice</th>
                      <th className="px-6 py-4 font-medium">Customer</th>
                      <th className="px-6 py-4 font-medium">Date</th>
                      <th className="px-6 py-4 font-medium">Amount</th>
                      <th className="px-6 py-4 font-medium">Status</th>
                      <th className="px-6 py-4 font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoices.map((invoice) => (
                      <tr key={invoice.id} className="border-t border-slate-100">
                        <td className="whitespace-nowrap px-6 py-4 font-semibold">
                          {invoice.id}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-slate-600">
                          {invoice.customer}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-slate-500">
                          {invoice.date}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 font-semibold">
                          {invoice.amount}
                        </td>
                        <td className="px-6 py-4">
                          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            invoice.status === "Paid"
                              ? "bg-emerald-50 text-emerald-600"
                              : invoice.status === "Pending"
                              ? "bg-orange-50 text-orange-600"
                              : "bg-red-50 text-red-600"
                          }`}>
                            {invoice.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-slate-400">
                          <MoreHorizontal size={19} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="border-t border-slate-100 p-4 text-center text-xs text-slate-400">
                Sample layout only · Live invoice data will be connected later.
              </div>
            </div>

            {/* FOOTER */}
            <footer className="flex flex-col justify-between gap-2 pb-5 text-xs text-slate-400 sm:flex-row">
              <p>© 2026 INVOX. Personal Business Manager.</p>
              <p>Designed for smarter business management.</p>
            </footer>

          </div>
        </section>
      </div>
    </main>
  );
}

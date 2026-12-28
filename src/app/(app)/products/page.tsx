import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Empty, PageHead, Pager } from "@/components/ui";
import { getSettings, PAGE, pageOf, type Product } from "@/lib/data";
import { rows } from "@/lib/db";
import { money, percent } from "@/lib/money";
import { requireOwner } from "@/lib/session";

export const metadata: Metadata = { title: "Products" };

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireOwner();
  const page = pageOf((await searchParams).page);
  const [settings, found] = await Promise.all([getSettings(), rows<Product>(`SELECT * FROM products ORDER BY lower(name) LIMIT ${PAGE + 1} OFFSET $1`, [(page - 1) * PAGE])]);
  return (
    <>
      <PageHead title="Products" note="Goods and services that you sell. They fill in an invoice line for you."><Link href="/products/new" className="btn-main"><Plus size={18} aria-hidden />New product</Link></PageHead>
      <div className="card overflow-hidden">
        {found.length ? (
          <ul className="divide-y divide-line">
            {found.slice(0, PAGE).map((p) => (
              <li key={p.id}>
                <Link href={`/products/${p.id}`} className="row-link flex items-center justify-between gap-4 p-4 sm:px-6">
                  <span className="min-w-0"><span className="block font-semibold break-words">{p.name}</span>{p.description && <span className="block text-sm break-words text-soft">{p.description}</span>}</span>
                  <span className="num shrink-0 text-right text-sm"><span className="block font-semibold">{money(p.price_paise)}{p.unit && ` / ${p.unit}`}</span>{settings.gst_enabled && <span className="block text-soft">GST {percent(p.gst_bp)}</span>}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : <Empty action={<Link href="/products/new" className="btn-main">Add the first product</Link>}>You have no products yet.</Empty>}
      </div>
      <Pager page={page} more={found.length > PAGE} href={(p) => `/products?page=${p}`} />
    </>
  );
}

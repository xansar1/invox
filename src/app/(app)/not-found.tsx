import Link from "next/link";

export default function NotFound() {
  return <div className="card p-8 text-center"><h1 className="text-lg font-bold">This page does not exist</h1><p className="mt-2 text-sm text-soft">It may have been deleted.</p><Link href="/" className="btn-main mt-5">Go to the overview</Link></div>;
}

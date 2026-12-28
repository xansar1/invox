"use client";

import { useRouter } from "next/navigation";
import { Fragment, type ReactNode } from "react";

/**
 * Next.js keeps a page that was left, with everything typed into it. For an invoice that is dangerous:
 * "New invoice" would open with the lines of the last one. A new visit starts empty, only the browser's back button brings the old state.
 */
export default function Template({ children }: { children: ReactNode }) {
  return <Fragment key={useRouter().bfcacheId}>{children}</Fragment>;
}

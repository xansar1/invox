import "server-only";

import { rows } from "@/lib/db";

export type Month = { month: string; invoiced: number; taxable: number; cgst: number; sgst: number; igst: number; received: number; spent: number };

/** Twelve months of one financial year. Invoices count on their date, payments on the day they came. */
export const months = (from: string) => rows<Month>(
  `SELECT to_char(m, 'YYYY-MM') AS month, COALESCE(i.invoiced, 0)::bigint AS invoiced, COALESCE(i.taxable, 0)::bigint AS taxable, COALESCE(i.cgst, 0)::bigint AS cgst,
     COALESCE(i.sgst, 0)::bigint AS sgst, COALESCE(i.igst, 0)::bigint AS igst,
     (SELECT COALESCE(SUM(amount_paise), 0)::bigint FROM payments WHERE paid_on >= m AND paid_on < m + interval '1 month') AS received,
     (SELECT COALESCE(SUM(amount_paise), 0)::bigint FROM expenses WHERE spent_on >= m AND spent_on < m + interval '1 month') AS spent
   FROM generate_series($1::date::timestamp, $1::date::timestamp + interval '11 months', interval '1 month') m
   LEFT JOIN LATERAL (
     SELECT SUM(total_paise) AS invoiced, SUM(taxable_paise) FILTER (WHERE gst_enabled) AS taxable, SUM(cgst_paise) AS cgst, SUM(sgst_paise) AS sgst, SUM(igst_paise) AS igst
     FROM invoices WHERE status = 'issued' AND issue_date >= m AND issue_date < m + interval '1 month') i ON true
   ORDER BY m`, [from]);

export const monthName = (month: string, long = false) => new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-IN", { month: long ? "long" : "short", ...(long ? { year: "numeric" } : {}), timeZone: "UTC" });

/** Today in India, also when the server stands elsewhere */
export const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

export function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function addDays(value: string, days: number) {
  const date = new Date(`${value}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** "2026-12-29" → "29 Dec 2026" */
export const showDate = (value: string | null) =>
  value ? new Date(`${value}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : "";

/** The financial year that a day belongs to. It starts on 1 April. */
export function financialYear(value: string) {
  const year = Number(value.slice(0, 4)) - (value.slice(5, 7) < "04" ? 1 : 0);
  return { year, label: `${String(year).slice(2)}-${String(year + 1).slice(2)}`, from: `${year}-04-01`, to: `${year + 1}-03-31` };
}

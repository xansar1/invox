/** "1,234.50" → 123450 paise. Returns null when it is not an amount. */
export function toPaise(value: string): number | null {
  const text = value.replace(/[,\s₹]/g, "");
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(text)) return null;
  const [rupees, fraction = ""] = text.split(".");
  return Number(rupees) * 100 + Number(fraction.padEnd(2, "0"));
}

/** "1.5" → 1500 thousandths */
export function toMilli(value: string): number | null {
  const text = value.replace(/[,\s]/g, "");
  if (!/^\d{1,7}(\.\d{1,3})?$/.test(text)) return null;
  const [whole, fraction = ""] = text.split(".");
  return Number(whole) * 1000 + Number(fraction.padEnd(3, "0"));
}

export const money = (paise: number) =>
  `${paise < 0 ? "-" : ""}₹${(Math.abs(paise) / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** For input fields and files */
export const plain = (paise: number) => (paise / 100).toFixed(2);
export const quantity = (milli: number) => String(milli / 1000);
export const percent = (bp: number) => `${bp / 100}%`;

const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function words(n: number): string {
  if (n < 20) return ONES[n];
  if (n < 100) return `${TENS[Math.floor(n / 10)]} ${ONES[n % 10]}`.trim();
  for (const [size, name] of [[10_000_000, "Crore"], [100_000, "Lakh"], [1000, "Thousand"], [100, "Hundred"]] as const)
    if (n >= size) return `${words(Math.floor(n / size))} ${name} ${words(n % size)}`.trim();
  return "";
}

/** The amount in words, the Indian way */
export function inWords(paise: number) {
  const rupees = Math.floor(paise / 100), rest = paise % 100;
  return `Rupees ${words(rupees) || "Zero"}${rest ? ` and ${words(rest)} Paise` : ""} Only`;
}

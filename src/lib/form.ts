import { validDate } from "./dates";
import { toMilli, toPaise } from "./money";

/** A mistake that the user can correct. Its text is shown as it is. */
export class InputError extends Error {}

export type Result = { ok?: string; error?: string };
export const METHODS = ["UPI", "Cash", "Bank transfer", "Card", "Cheque", "Other"];

/** Reads and checks values that came from the browser. Nothing from there is trusted. */
export function read(source: FormData | Record<string, unknown>) {
  const raw = (name: string) => {
    const value = source instanceof FormData ? source.get(name) : source[name];
    return typeof value === "string" ? value.trim() : typeof value === "number" ? String(value) : "";
  };
  const text = (name: string, label: string, max = 200, required = false) => {
    const value = raw(name);
    if (required && !value) throw new InputError(`${label} is missing.`);
    if (value.length > max) throw new InputError(`${label} is too long. The most is ${max} characters.`);
    return value;
  };
  return {
    text,
    date(name: string, label: string) {
      const value = raw(name);
      if (!validDate(value)) throw new InputError(`${label} is not a date.`);
      return value;
    },
    paise(name: string, label: string, zero = false) {
      const value = toPaise(raw(name) || (zero ? "0" : ""));
      if (value === null || (!zero && value === 0)) throw new InputError(`${label} is not a valid amount.`);
      return value;
    },
    milli(name: string, label: string) {
      const value = toMilli(raw(name));
      if (!value) throw new InputError(`${label} must be more than zero.`);
      return value;
    },
    percent(name: string, label: string) {
      const value = toPaise(raw(name) || "0");
      if (value === null || value > 10_000) throw new InputError(`${label} must be between 0 and 100.`);
      return value;
    },
    pick(name: string, label: string, allowed: string[]) {
      const value = raw(name);
      if (!allowed.includes(value)) throw new InputError(`Choose ${label}.`);
      return value;
    },
    flag: (name: string) => ["on", "true", "1"].includes(raw(name)),
  };
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const isId = (value: unknown): value is string => typeof value === "string" && UUID.test(value);
export function id(value: unknown, label = "This entry"): string {
  if (!isId(value)) throw new InputError(`${label} was not found.`);
  return value;
}

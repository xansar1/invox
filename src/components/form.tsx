"use client";

import { createContext, useContext, useRef, useState, useTransition, type ReactNode } from "react";

import type { Result } from "@/lib/form";

const Busy = createContext(false);

/** A form for a server action. It keeps what was typed when something is wrong. */
export function ActionForm({ action, children, className, clear = false }: { action: (data: FormData) => Promise<Result>; children: ReactNode; className?: string; clear?: boolean }) {
  const [busy, start] = useTransition();
  const [result, setResult] = useState<Result>({});
  const form = useRef<HTMLFormElement>(null);
  return (
    <form
      ref={form}
      className={className}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        setResult({});
        start(async () => {
          const answer = await action(data);
          setResult(answer || {});
          if (answer?.ok && clear) form.current?.reset();
        });
      }}
    >
      <Busy.Provider value={busy}>{children}</Busy.Provider>
      <Message result={result} />
    </form>
  );
}

export function Message({ result }: { result: Result }) {
  if (result.error) return <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{result.error}</p>;
  if (result.ok) return <p role="status" className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{result.ok}</p>;
  return null;
}

export function Submit({ children, className = "btn-main" }: { children: ReactNode; className?: string }) {
  const busy = useContext(Busy);
  return <button type="submit" disabled={busy} className={className}>{busy ? "Saving…" : children}</button>;
}

/** One button for one action, with a question before it when it cannot be undone. */
export function ActionButton({ action, ask, children, className = "btn-soft", label }: { action: () => Promise<Result>; ask?: string; children: ReactNode; className?: string; label?: string }) {
  const [busy, start] = useTransition();
  return (
    <button
      type="button" disabled={busy} className={className} aria-label={label} title={label}
      onClick={() => {
        if (ask && !window.confirm(ask)) return;
        start(async () => {
          const answer = await action();
          if (answer?.error) window.alert(answer.error);
        });
      }}
    >
      {children}
    </button>
  );
}

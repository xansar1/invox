"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** Goes through /api/auth, because only there too many wrong passwords are stopped. */
export default function LoginForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    const answer = await fetch("/api/auth/sign-in/email", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: data.get("email"), password: data.get("password") }) }).catch(() => null);
    if (answer?.ok) return router.replace("/");
    setError(answer?.status === 429 ? "Too many tries. Wait five minutes and try again." : answer?.status === 401 ? "The email or password is wrong." : "The login does not work now. Please try again.");
    setBusy(false);
  }
  return (
    <form method="post" onSubmit={submit} className="space-y-4">
      <label className="block"><span className="mb-1.5 block text-sm font-medium">Email</span><input className="input" name="email" type="email" autoComplete="username" required /></label>
      <label className="block"><span className="mb-1.5 block text-sm font-medium">Password</span><input className="input" name="password" type="password" autoComplete="current-password" required /></label>
      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
      <button disabled={busy} className="btn-main w-full">{busy ? "Logging in…" : "Log in"}</button>
    </form>
  );
}

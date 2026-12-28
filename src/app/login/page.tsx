import type { Metadata } from "next";

import { Logo } from "@/components/nav";
import LoginForm from "./form";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <div className="card w-full max-w-sm p-6 sm:p-8">
        <Logo />
        <h1 className="mt-8 mb-5 text-xl font-bold">Log in</h1>
        <LoginForm />
      </div>
    </main>
  );
}

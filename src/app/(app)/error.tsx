"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="card p-8 text-center">
      <h1 className="text-lg font-bold">This page could not be loaded</h1>
      <p className="mt-2 text-sm text-soft">The database may not answer at the moment. Your data is not changed.</p>
      <button type="button" onClick={reset} className="btn-main mt-5">Try again</button>
    </div>
  );
}

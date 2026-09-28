"use client";

import Link from "next/link";
import { useEffect } from "react";

type ErrorPageProps = {
  error: Error & {
    digest?: string;
  };
  reset: () => void;
};

export default function ErrorPage({
  error,
  reset,
}: ErrorPageProps) {
  useEffect(() => {
    console.error(
      "Ascend route error:",
      error,
    );
  }, [error]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5 text-foreground">
      <section
        className="ascend-panel ascend-hud-corners w-full max-w-xl p-6 sm:p-8"
        aria-labelledby="error-heading"
      >
        <div className="flex items-center gap-3">
          <span className="ascend-micro-label">
            Ascend
          </span>

          <span
            className="h-px w-8 bg-negative/60"
            aria-hidden="true"
          />

          <span className="ascend-panel-id text-negative">
            Error
          </span>
        </div>

        <h1
          id="error-heading"
          className="mt-5 font-orbitron text-2xl font-black uppercase tracking-tight text-foreground"
        >
          Something went wrong
        </h1>

        <p className="mt-3 max-w-lg text-sm leading-6 text-muted">
          Ascend could not finish loading this page.
          You can try again without leaving the app.
        </p>

        <div className="mt-6 border border-negative/30 bg-negative-subtle px-4 py-4">
          <p className="font-orbitron text-[10px] font-bold uppercase tracking-[0.14em] text-negative">
            Request Failed
          </p>

          <p className="mt-2 text-sm leading-5 text-secondary">
            Ascend encountered an unexpected error while processing this page.
          </p>

          {error.digest && (
            <p className="mt-3 text-[10px] uppercase tracking-[0.12em] text-muted">
              Reference: {error.digest}
            </p>
          )}
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={reset}
            className="ascend-action justify-center px-5 py-3"
          >
            Try Again

            <span
              className="ml-1"
              aria-hidden="true"
            >
              ↻
            </span>
          </button>

          <Link
            href="/dashboard"
            className="ascend-action-outline justify-center px-5 py-3"
          >
            Return to Dashboard
          </Link>
        </div>

        <div
          className="ascend-divider mt-6"
          aria-hidden="true"
        />
      </section>
    </main>
  );
}
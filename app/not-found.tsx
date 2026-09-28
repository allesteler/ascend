import Link from "next/link";

export default function NotFound() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-5 py-10 text-foreground">
      <div
        className="pointer-events-none absolute inset-0 opacity-40"
        aria-hidden="true"
      >
        <div className="absolute left-1/2 top-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-accent/10" />

        <div className="absolute left-1/2 top-1/2 h-[380px] w-[380px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-accent/10" />

        <div className="absolute left-1/2 top-1/2 h-[240px] w-[240px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-accent/10" />

        <div className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-gradient-to-b from-transparent via-accent/10 to-transparent" />

        <div className="absolute left-0 top-1/2 h-px w-full -translate-y-1/2 bg-gradient-to-r from-transparent via-accent/10 to-transparent" />
      </div>

      <section
        className="ascend-panel ascend-hud-corners relative z-10 w-full max-w-2xl overflow-hidden p-6 sm:p-8"
        aria-labelledby="not-found-heading"
      >
        <div
          className="absolute right-0 top-0 h-20 w-20 border-r border-t border-accent/40"
          aria-hidden="true"
        />

        <div
          className="absolute bottom-0 left-0 h-16 w-16 border-b border-l border-accent/20"
          aria-hidden="true"
        />

        <div className="relative">
          <div className="flex flex-wrap items-center gap-3">
            <span className="ascend-micro-label">
              Navigation Error
            </span>

            <span
              className="h-px w-8 bg-accent/60"
              aria-hidden="true"
            />

            <span className="ascend-panel-id text-accent">
              ERR_404
            </span>

            <span
              className="h-1.5 w-1.5 bg-accent shadow-[0_0_10px_var(--accent-glow)]"
              aria-hidden="true"
            />
          </div>

          <div className="mt-8">
            <p
              className="font-orbitron text-7xl font-black leading-none tracking-[-0.06em] text-accent sm:text-8xl"
              aria-hidden="true"
            >
              404
            </p>

            <h1
              id="not-found-heading"
              className="mt-5 font-orbitron text-2xl font-black uppercase tracking-tight text-foreground sm:text-3xl"
            >
              Page Not Found
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-6 text-secondary sm:text-base">
              The requested Ascend module could not be located.
              The page may have been moved, deleted, or the
              address may be incorrect.
            </p>
          </div>

          <div className="ascend-divider mt-8" />

          <div className="mt-6 border border-border bg-surface-elevated/50 p-4">
            <div className="flex items-start gap-3">
              <span
                className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-accent shadow-[0_0_8px_var(--accent-glow)]"
                aria-hidden="true"
              />

              <div>
                <p className="font-orbitron text-[10px] font-bold uppercase tracking-[0.14em] text-accent">
                  Recovery Protocol
                </p>

                <p className="mt-2 text-sm leading-5 text-muted">
                  Return to your financial command center to
                  continue managing your Ascend data.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/dashboard"
              className="ascend-action justify-center px-5 py-3 sm:justify-start"
            >
              <span>
                Return to Dashboard
              </span>

              <span
                className="ml-1 text-xs"
                aria-hidden="true"
              >
                ›
              </span>
            </Link>

            <Link
              href="/"
              className="ascend-action-outline justify-center px-5 py-3"
            >
              Home
            </Link>
          </div>

          <div className="mt-7 flex items-center justify-between gap-4 border-t border-border pt-4">
            <span className="ascend-panel-id">
              ASCEND_SYS
            </span>

            <span className="ascend-panel-id text-accent">
              {"// ROUTE UNAVAILABLE"}
            </span>
          </div>
        </div>
      </section>
    </main>
  );
}
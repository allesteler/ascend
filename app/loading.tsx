export default function Loading() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5 text-foreground">
      <section
        className="ascend-panel ascend-hud-corners w-full max-w-md p-6 sm:p-8"
        aria-label="Loading Ascend"
        aria-live="polite"
      >
        <div className="flex items-center gap-3">
          <span className="ascend-micro-label">
            Ascend
          </span>

          <span
            className="h-px w-8 bg-accent/60"
            aria-hidden="true"
          />

          <span className="ascend-panel-id text-accent">
            Loading
          </span>
        </div>

        <h1 className="mt-5 font-orbitron text-xl font-black uppercase tracking-tight text-foreground">
          Loading your data
        </h1>

        <p className="mt-2 text-sm leading-6 text-muted">
          This should only take a moment.
        </p>

        <div className="mt-6 overflow-hidden border border-border bg-surface-elevated">
          <div className="h-1.5 w-full bg-border">
            <div className="h-full w-1/3 animate-pulse bg-accent" />
          </div>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-3">
          {["Accounts", "Activity", "Investments"].map(
            (label) => (
              <div
                key={label}
                className="border border-border bg-surface-elevated/50 px-3 py-3"
              >
                <div className="h-2 w-12 animate-pulse bg-border-strong" />

                <p className="mt-3 text-[9px] uppercase tracking-[0.12em] text-muted">
                  {label}
                </p>
              </div>
            ),
          )}
        </div>

        <div
          className="ascend-divider mt-6"
          aria-hidden="true"
        />
      </section>
    </main>
  );
}
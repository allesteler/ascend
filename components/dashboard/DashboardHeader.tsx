import Link from "next/link";

export default function DashboardHeader() {
  return (
    <section
      className="relative mt-4 border-b border-border pb-4 sm:mt-5"
      aria-labelledby="dashboard-heading"
    >
      <div className="relative">
        <div
          className="flex items-center gap-3"
          aria-hidden="true"
        >
          <span className="ascend-micro-label">
            System
          </span>

          <span className="text-xs text-muted">
            {"//"}
          </span>

          <span className="ascend-micro-label">
            Ascend
          </span>

          <span className="h-1.5 w-1.5 bg-accent shadow-[0_0_10px_var(--accent-glow)]" />
        </div>

        <div className="mt-3 grid gap-4 lg:grid-cols-[minmax(0,1fr)_390px] lg:items-center lg:gap-5">
          <div className="min-w-0 py-1 sm:py-2">
            <div className="flex min-w-0 items-end gap-2.5">
              <h1
                id="dashboard-heading"
                className="min-w-0 pb-1 font-orbitron text-[2rem] font-black uppercase leading-[0.98] tracking-[-0.035em] text-foreground sm:text-4xl lg:text-[2.5rem]"
              >
                Financial Dashboard
              </h1>

              <span
                className="mb-1 shrink-0 font-orbitron text-[11px] font-medium leading-none tracking-[0.12em] text-muted sm:text-sm sm:tracking-[0.14em]"
                aria-hidden="true"
              >
                _01
              </span>
            </div>

            <div className="mt-2.5 flex items-start gap-3">
              <span
                className="mt-2.5 h-px w-5 shrink-0 bg-accent sm:w-6"
                aria-hidden="true"
              />

              <p className="max-w-2xl text-[13px] leading-5 text-secondary sm:text-sm">
                Financial intelligence, position,
                and progress across your accounts,
                investments, and spending.
              </p>
            </div>
          </div>

          <div className="relative min-h-[92px] sm:min-h-[100px] lg:min-h-[108px]">
            <div
              className="pointer-events-none absolute -left-28 inset-y-0 hidden w-36 bg-gradient-to-r from-transparent to-accent/[0.02] lg:block"
              aria-hidden="true"
            />

            <div
              className="relative h-full min-h-[92px] overflow-hidden sm:min-h-[100px] lg:min-h-[108px]"
              style={{
                clipPath:
                  "polygon(28px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 28px)",
              }}
            >
              <div
                className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(16,232,154,0.01)_0%,rgba(16,232,154,0.022)_55%,rgba(16,232,154,0.045)_100%)]"
                aria-hidden="true"
              />

              <div
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_80%_55%,rgba(16,232,154,0.07),transparent_50%)]"
                aria-hidden="true"
              />

              <div
                className="pointer-events-none absolute inset-0 border border-accent/30"
                aria-hidden="true"
              />

              <div
                className="pointer-events-none absolute left-8 right-0 top-0 h-px bg-gradient-to-r from-accent/50 via-accent/25 to-accent/10 sm:left-11"
                aria-hidden="true"
              />

              <div
                className="pointer-events-none absolute bottom-0 left-0 right-4 h-px bg-gradient-to-r from-accent/10 via-accent/25 to-accent/40"
                aria-hidden="true"
              />

              <div
                className="pointer-events-none absolute right-3 top-3 h-4 w-4 border-r border-t border-accent/70"
                aria-hidden="true"
              />

              <div className="relative flex min-h-[92px] flex-col justify-between px-4 py-3 sm:min-h-[100px] sm:px-5 sm:py-3.5 lg:min-h-[108px] lg:py-4">
                <div
                  className="flex flex-wrap items-center justify-end gap-2.5 sm:gap-3"
                  aria-hidden="true"
                >
                  <span className="ascend-panel-id">
                    Discipline
                  </span>

                  <span className="h-px w-6 bg-border-strong sm:w-8" />

                  <span className="ascend-panel-id text-accent">
                    Builds Freedom
                  </span>
                </div>

                <div className="flex justify-end">
                  <Link
                    href="/transactions"
                    className="ascend-action w-full min-w-0 justify-center px-4 py-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70 focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:w-auto sm:min-w-[210px] sm:justify-start sm:px-5"
                    aria-label="View and manage transactions"
                  >
                    <span>
                      View Transactions
                    </span>

                    <span
                      className="ml-1 text-xs"
                      aria-hidden="true"
                    >
                      ›
                    </span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div
          className="ascend-divider mt-4"
          aria-hidden="true"
        />
      </div>
    </section>
  );
}
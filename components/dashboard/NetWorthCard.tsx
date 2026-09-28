import {
  formatCurrency,
} from "@/lib/utils/financeFormatters";

type NetWorthCardProps = {
  netWorth: number;
  totalAssets: number;
  totalDebt: number;
};

export default function NetWorthCard({
  netWorth,
  totalAssets,
  totalDebt,
}: NetWorthCardProps) {
  const debtFree =
    totalDebt <= 0;

  const negativeNetWorth =
    netWorth < 0;

  const formattedNetWorth =
    formatCurrency(netWorth);

  const formattedAssets =
    formatCurrency(totalAssets);

  const formattedDebt =
    formatCurrency(totalDebt);

  return (
    <section
      className="ascend-panel ascend-hud-corners min-w-0 p-5 sm:p-6"
      aria-labelledby="net-worth-heading"
    >
      <div className="flex flex-col justify-between gap-4 border-b border-border pb-4 sm:flex-row sm:items-start">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <span className="ascend-micro-label">
              Financial Snapshot
            </span>

            <span
              className="h-px w-8 bg-accent/60"
              aria-hidden="true"
            />
          </div>

          <h2
            id="net-worth-heading"
            className="mt-2.5 font-orbitron text-xl font-black uppercase tracking-tight text-foreground"
          >
            Net Worth

            <span
              className="ml-2 text-sm font-medium tracking-[0.12em] text-muted"
              aria-hidden="true"
            >
              _05
            </span>
          </h2>

          <p className="mt-1.5 max-w-lg text-sm leading-5 text-secondary">
            Current financial position from your
            accounts and investments.
          </p>
        </div>

        <div
          className="flex shrink-0 items-center gap-2 border border-border-strong bg-surface-elevated px-2.5 py-1.5"
          aria-label="Current balance summary"
        >
          <span
            className="h-1.5 w-1.5 bg-accent shadow-[0_0_8px_var(--accent-glow)]"
            aria-hidden="true"
          />

          <span className="ascend-panel-id text-accent">
            Live Balance
          </span>
        </div>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-[1.25fr_1fr_1fr]">
        <div
          className={`relative min-w-0 overflow-hidden border p-4 ${
            negativeNetWorth
              ? "border-negative/50 bg-negative-subtle"
              : "border-accent/50 bg-accent-subtle"
          }`}
        >
          <div
            className={`absolute right-0 top-0 h-7 w-7 border-r border-t ${
              negativeNetWorth
                ? "border-negative/60"
                : "border-accent/60"
            }`}
            aria-hidden="true"
          />

          <p className="ascend-micro-label">
            Net Worth
          </p>

          <p
            className={`mt-2.5 truncate text-2xl font-black tracking-tight tabular-nums sm:text-[2rem] ${
              negativeNetWorth
                ? "text-negative"
                : "text-foreground"
            }`}
            title={formattedNetWorth}
          >
            {formattedNetWorth}
          </p>

          <div className="mt-3 flex items-center gap-2">
            <span
              className={`h-px w-5 ${
                negativeNetWorth
                  ? "bg-negative"
                  : "bg-accent"
              }`}
              aria-hidden="true"
            />

            <p className="text-[10px] uppercase tracking-[0.12em] text-muted">
              Assets minus debt
            </p>
          </div>
        </div>

        <div className="relative min-w-0 overflow-hidden border border-border bg-surface-elevated p-4">
          <div
            className="absolute right-0 top-0 h-5 w-5 border-r border-t border-positive/40"
            aria-hidden="true"
          />

          <p className="ascend-panel-id">
            Total Assets
          </p>

          <p
            className="mt-2.5 truncate text-xl font-bold tracking-tight text-positive tabular-nums sm:text-2xl"
            title={formattedAssets}
          >
            {formattedAssets}
          </p>

          <p className="mt-3 text-[10px] uppercase tracking-[0.1em] text-muted">
            Cash + savings + investments
          </p>
        </div>

        <div className="relative min-w-0 overflow-hidden border border-border bg-surface-elevated p-4">
          <div
            className={`absolute right-0 top-0 h-5 w-5 border-r border-t ${
              debtFree
                ? "border-positive/40"
                : "border-negative/40"
            }`}
            aria-hidden="true"
          />

          <p className="ascend-panel-id">
            Total Debt
          </p>

          <p
            className={`mt-2.5 truncate text-xl font-bold tracking-tight tabular-nums sm:text-2xl ${
              debtFree
                ? "text-positive"
                : "text-negative"
            }`}
            title={formattedDebt}
          >
            {formattedDebt}
          </p>

          <p className="mt-3 text-[10px] uppercase tracking-[0.1em] text-muted">
            {debtFree
              ? "No current liabilities"
              : "Loans + cards + liabilities"}
          </p>
        </div>
      </div>

      <div className="mt-5 border border-border bg-surface-elevated/60 p-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <span className="ascend-micro-label">
                Trend Monitor
              </span>

              <span className="ascend-panel-id">
                {"// Recorded"}
              </span>
            </div>

            <p className="mt-1.5 max-w-2xl text-sm leading-5 text-muted">
              Net worth history is recorded from
              daily Ascend snapshots and displayed
              in the history chart below.
            </p>
          </div>

          <div
            className="flex shrink-0 items-center gap-2 border border-accent/30 bg-accent/5 px-3 py-2"
            aria-label="Daily net worth snapshots are enabled"
          >
            <span
              className="h-1.5 w-1.5 bg-accent shadow-[0_0_8px_var(--accent-glow)]"
              aria-hidden="true"
            />

            <span className="font-orbitron text-[9px] font-bold uppercase tracking-[0.14em] text-accent">
              Daily Snapshots
            </span>
          </div>
        </div>
      </div>

      <div
        className="ascend-divider mt-5"
        aria-hidden="true"
      />
    </section>
  );
}
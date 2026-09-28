import type { Transaction } from "@/types/Transaction";

type HealthMetric = {
  label: string;
  value: number | null;
  description: string;
};

type FinancialHealthProps = {
  transactions: Transaction[];
  totalAssets: number;
  totalDebt: number;
  investmentValue: number;
};

function clampScore(value: number) {
  return Math.max(
    0,
    Math.min(100, Math.round(value)),
  );
}

function getMetricTone(
  value: number | null,
) {
  if (value === null) {
    return {
      bar: "bg-border-strong",
      text: "text-muted",
      label: "Pending",
    };
  }

  if (value >= 70) {
    return {
      bar: "bg-positive",
      text: "text-positive",
      label: "Strong",
    };
  }

  if (value >= 40) {
    return {
      bar: "bg-accent",
      text: "text-accent",
      label: "Stable",
    };
  }

  return {
    bar: "bg-warning",
    text: "text-warning",
    label: "Watch",
  };
}

function getHealthRating(
  score: number | null,
) {
  if (score === null) {
    return {
      label: "Awaiting Data",
      text: "text-muted",
    };
  }

  if (score >= 70) {
    return {
      label: "Strong",
      text: "text-positive",
    };
  }

  if (score >= 40) {
    return {
      label: "Stable",
      text: "text-accent",
    };
  }

  return {
    label: "Watch",
    text: "text-warning",
  };
}

function isCurrentMonth(
  transaction: Transaction,
  year: number,
  month: number,
) {
  const [
    yearString,
    monthString,
  ] =
    transaction.transactionDate.split(
      "-",
    );

  return (
    Number(yearString) === year &&
    Number(monthString) === month
  );
}

export default function FinancialHealth({
  transactions,
  totalAssets,
  totalDebt,
  investmentValue,
}: FinancialHealthProps) {
  const now = new Date();

  const currentYear =
    now.getFullYear();

  const currentMonth =
    now.getMonth() + 1;

  const currentMonthName =
    now.toLocaleDateString("en-US", {
      month: "long",
    });

  const currentMonthTransactions =
    transactions.filter(
      (transaction) =>
        isCurrentMonth(
          transaction,
          currentYear,
          currentMonth,
        ),
    );

  const monthlyIncome =
    currentMonthTransactions
      .filter(
        (transaction) =>
          transaction.transactionType ===
          "income",
      )
      .reduce(
        (total, transaction) =>
          total +
          transaction.amountValue,
        0,
      );

  const monthlyExpenses =
    currentMonthTransactions
      .filter(
        (transaction) =>
          transaction.transactionType ===
          "expense",
      )
      .reduce(
        (total, transaction) =>
          total +
          transaction.amountValue,
        0,
      );

  const monthlyNetCashFlow =
    monthlyIncome -
    monthlyExpenses;

  const savingsRate =
    monthlyIncome > 0
      ? clampScore(
          (monthlyNetCashFlow /
            monthlyIncome) *
            100,
        )
      : null;

  const hasBalanceSheetData =
    totalAssets > 0 ||
    totalDebt > 0;

  const debtHealth =
    !hasBalanceSheetData
      ? null
      : totalDebt <= 0
        ? 100
        : totalAssets > 0
          ? clampScore(
              100 -
                (totalDebt /
                  totalAssets) *
                  100,
            )
          : 0;

  const investmentAllocation =
    totalAssets > 0
      ? clampScore(
          (investmentValue /
            totalAssets) *
            100,
        )
      : null;

  const healthMetrics: HealthMetric[] = [
    {
      label: "Savings Rate",
      value: savingsRate,
      description:
        monthlyIncome > 0
          ? "Current-month net cash flow as a share of income."
          : "Add current-month income to calculate this metric.",
    },
    {
      label: "Debt Health",
      value: debtHealth,
      description:
        hasBalanceSheetData
          ? "Score based on debt relative to total assets."
          : "Add an account balance to calculate this metric.",
    },
    {
      label: "Investment Allocation",
      value: investmentAllocation,
      description:
        totalAssets > 0
          ? "Investments as a share of total assets."
          : "Add assets to calculate this metric.",
    },
  ];

  const availableMetricValues =
    healthMetrics
      .map((metric) => metric.value)
      .filter(
        (
          value,
        ): value is number =>
          value !== null,
      );

  const healthScore =
    availableMetricValues.length > 0
      ? clampScore(
          availableMetricValues.reduce(
            (total, value) =>
              total + value,
            0,
          ) /
            availableMetricValues.length,
        )
      : null;

  const healthRating =
    getHealthRating(healthScore);

  const overallProgress =
    healthScore ?? 0;

  return (
    <section
      className="ascend-panel ascend-hud-corners h-full min-w-0 p-5"
      aria-labelledby="financial-health-heading"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <span className="ascend-micro-label">
              Financial Health
            </span>

            <span
              className="h-px w-7 bg-accent/60"
              aria-hidden="true"
            />
          </div>

          <h2
            id="financial-health-heading"
            className="mt-2.5 font-orbitron text-base font-black uppercase tracking-tight text-foreground"
          >
            Health Status
            <span
              className="ml-2 text-[10px] font-medium tracking-[0.12em] text-muted"
              aria-hidden="true"
            >
              _06
            </span>
          </h2>
        </div>

        <div
          className="flex shrink-0 items-center gap-2 border border-border-strong bg-surface-elevated px-2.5 py-1.5"
          aria-label={
            healthScore === null
              ? "Financial health is awaiting data"
              : "Financial health is active"
          }
        >
          <span
            className={`h-1.5 w-1.5 ${
              healthScore === null
                ? "bg-muted"
                : "bg-accent shadow-[0_0_8px_var(--accent-glow)]"
            }`}
            aria-hidden="true"
          />

          <span
            className={`ascend-panel-id ${
              healthScore === null
                ? "text-muted"
                : "text-accent"
            }`}
          >
            {healthScore === null
              ? "Pending"
              : "Active"}
          </span>
        </div>
      </div>

      <div className="mt-6 flex items-end justify-between gap-5">
        <div className="flex min-w-0 items-end gap-2.5">
          <p className="truncate font-orbitron text-5xl font-black leading-none tracking-tight text-foreground tabular-nums">
            {healthScore === null
              ? "—"
              : healthScore}
          </p>

          <p className="pb-1 text-xs text-muted">
            / 100
          </p>
        </div>

        <div className="shrink-0 text-right">
          <p className="ascend-panel-id">
            System Rating
          </p>

          <p
            className={`mt-1 font-orbitron text-[11px] font-bold uppercase tracking-[0.14em] ${healthRating.text}`}
          >
            {healthRating.label}
          </p>
        </div>
      </div>

      <div className="mt-5">
        <div className="mb-2 flex items-center justify-between gap-4">
          <span className="ascend-panel-id">
            Overall Score
          </span>

          <span className="ascend-panel-id text-accent tabular-nums">
            {healthScore === null
              ? "—"
              : `${healthScore}%`}
          </span>
        </div>

        <div
          className="relative h-2 overflow-hidden border border-border-strong bg-surface-elevated"
          role="progressbar"
          aria-label="Overall financial health score"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={
            healthScore ?? undefined
          }
          aria-valuetext={
            healthScore === null
              ? "Not enough data"
              : `${healthScore} out of 100`
          }
        >
          <div
            className={`h-full ${
              healthScore === null
                ? "bg-border-strong"
                : "bg-gradient-to-r from-accent-muted via-accent to-accent-hover shadow-[0_0_14px_var(--accent-glow)]"
            }`}
            style={{
              width: `${overallProgress}%`,
            }}
          />
        </div>
      </div>

      <div
        className="ascend-divider mt-5"
        aria-hidden="true"
      />

      <div className="mt-5 space-y-4">
        {healthMetrics.map(
          (metric, index) => {
            const tone =
              getMetricTone(
                metric.value,
              );

            const metricProgress =
              metric.value ?? 0;

            return (
              <div key={metric.label}>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <span
                      className="ascend-panel-id shrink-0"
                      aria-hidden="true"
                    >
                      {String(
                        index + 1,
                      ).padStart(
                        2,
                        "0",
                      )}
                    </span>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-secondary">
                        {metric.label}
                      </p>

                      <p className="mt-1 text-[10px] leading-4 text-muted">
                        {
                          metric.description
                        }
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2.5">
                    <span
                      className={`font-orbitron text-[11px] font-bold tabular-nums ${tone.text}`}
                    >
                      {metric.value ===
                      null
                        ? "—"
                        : `${metric.value}%`}
                    </span>

                    <span
                      className={`text-[9px] uppercase tracking-[0.12em] ${tone.text}`}
                    >
                      {tone.label}
                    </span>
                  </div>
                </div>

                <div
                  className="mt-2.5 h-1 overflow-hidden bg-surface-elevated"
                  role="progressbar"
                  aria-label={`${metric.label} score`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={
                    metric.value ??
                    undefined
                  }
                  aria-valuetext={
                    metric.value ===
                    null
                      ? "Not enough data"
                      : `${metric.value} percent`
                  }
                >
                  <div
                    className={`h-full ${tone.bar}`}
                    style={{
                      width: `${metricProgress}%`,
                    }}
                  />
                </div>
              </div>
            );
          },
        )}
      </div>

      <div className="mt-6 border-t border-border pt-3.5">
        <div className="flex items-center justify-between gap-4">
          <span className="ascend-panel-id">
            Current Month
          </span>

          <span className="font-orbitron text-[10px] font-bold uppercase tracking-[0.14em] text-accent">
            {currentMonthName}
          </span>
        </div>
      </div>
    </section>
  );
}

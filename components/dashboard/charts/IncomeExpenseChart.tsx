"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { Transaction } from "@/types/Transaction";

import ChartCard from "./ChartCard";

type IncomeExpenseChartProps = {
  transactions: Transaction[];
};

function formatCurrency(value: number) {
  return new Intl.NumberFormat(
    "en-US",
    {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    },
  ).format(value);
}

export default function IncomeExpenseChart({
  transactions,
}: IncomeExpenseChartProps) {
  const incomeTransactions =
    transactions.filter(
      (transaction) =>
        transaction.transactionType ===
        "income",
    );

  const expenseTransactions =
    transactions.filter(
      (transaction) =>
        transaction.transactionType ===
        "expense",
    );

  const totalIncome =
    incomeTransactions.reduce(
      (total, transaction) =>
        total +
        transaction.amountValue,
      0,
    );

  const totalExpenses =
    expenseTransactions.reduce(
      (total, transaction) =>
        total +
        transaction.amountValue,
      0,
    );

  const cashFlow =
    totalIncome - totalExpenses;

  const hasCashFlowData =
    incomeTransactions.length > 0 ||
    expenseTransactions.length > 0;

  const chartData = [
    {
      name: "Income",
      amount: totalIncome,
      color: "#22c55e",
    },
    {
      name: "Expenses",
      amount: totalExpenses,
      color: "#ef4444",
    },
  ];

  return (
    <ChartCard
      eyebrow="Cash Flow"
      title="Income vs. Expenses"
      description="Compare the money coming in with the money going out."
    >
      {!hasCashFlowData ? (
        <div className="flex min-h-[150px] items-center sm:min-h-[190px] lg:min-h-[220px]">
          <div className="w-full border border-border bg-surface-elevated/35 px-4 py-5 sm:px-5 sm:py-6">
            <div className="flex items-start gap-3">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-accent shadow-[0_0_8px_var(--accent-glow)]" />

              <div>
                <p className="font-orbitron text-[10px] font-bold uppercase tracking-[0.14em] text-accent">
                  No Cash Flow Data
                </p>

                <p className="mt-2 max-w-sm text-sm leading-5 text-muted">
                  Add income or expense
                  transactions to compare your
                  recorded cash flow.
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="border border-border bg-surface-elevated/70 p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs uppercase tracking-wider text-muted">
                  Income
                </p>

                <span className="h-1.5 w-1.5 bg-positive" />
              </div>

              <p className="mt-2 text-xl font-bold text-positive">
                {formatCurrency(
                  totalIncome,
                )}
              </p>
            </div>

            <div className="border border-border bg-surface-elevated/70 p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs uppercase tracking-wider text-muted">
                  Expenses
                </p>

                <span className="h-1.5 w-1.5 bg-negative" />
              </div>

              <p className="mt-2 text-xl font-bold text-negative">
                {formatCurrency(
                  totalExpenses,
                )}
              </p>
            </div>

            <div className="border border-border bg-surface-elevated/70 p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs uppercase tracking-wider text-muted">
                  Net Cash Flow
                </p>

                <span
                  className={`h-1.5 w-1.5 ${
                    cashFlow >= 0
                      ? "bg-positive"
                      : "bg-negative"
                  }`}
                />
              </div>

              <p
                className={`mt-2 text-xl font-bold ${
                  cashFlow >= 0
                    ? "text-positive"
                    : "text-negative"
                }`}
              >
                {cashFlow >= 0
                  ? "+"
                  : "-"}

                {formatCurrency(
                  Math.abs(cashFlow),
                )}
              </p>
            </div>
          </div>

          <div className="mt-5 h-[260px] w-full sm:mt-6 sm:h-[300px]">
            <ResponsiveContainer
              width="100%"
              height="100%"
            >
              <BarChart
                data={chartData}
                margin={{
                  top: 10,
                  right: 6,
                  left: 0,
                  bottom: 0,
                }}
              >
                <CartesianGrid
                  stroke="rgba(161, 161, 170, 0.12)"
                  strokeDasharray="3 6"
                  vertical={false}
                />

                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tickMargin={8}
                  tick={{
                    fill: "#a1a1aa",
                    fontSize: 12,
                  }}
                />

                <YAxis
                  axisLine={false}
                  tickLine={false}
                  width={46}
                  tickMargin={4}
                  tick={{
                    fill: "#71717a",
                    fontSize: 11,
                  }}
                  tickFormatter={(value) =>
                    `$${Math.round(
                      Number(value) /
                        1000,
                    )}k`
                  }
                />

                <Tooltip
                  cursor={{
                    fill:
                      "rgba(16, 232, 154, 0.05)",
                  }}
                  contentStyle={{
                    backgroundColor:
                      "#07100d",
                    border:
                      "1px solid rgba(16, 232, 154, 0.35)",
                    borderRadius:
                      "0px",
                    boxShadow:
                      "0 0 22px rgba(16, 232, 154, 0.08)",
                  }}
                  labelStyle={{
                    color: "#a1a1aa",
                  }}
                  itemStyle={{
                    color: "#ffffff",
                  }}
                  formatter={(value) => [
                    formatCurrency(
                      Number(value),
                    ),
                    "Amount",
                  ]}
                />

                <Bar
                  dataKey="amount"
                  radius={[
                    3,
                    3,
                    0,
                    0,
                  ]}
                  maxBarSize={120}
                >
                  {chartData.map(
                    (entry) => (
                      <Cell
                        key={entry.name}
                        fill={entry.color}
                      />
                    ),
                  )}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </ChartCard>
  );
}
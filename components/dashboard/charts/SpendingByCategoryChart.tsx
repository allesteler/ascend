"use client";

import {
  useMemo,
} from "react";

import Link from "next/link";

import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

import ChartCard from "./ChartCard";

import type {
  Transaction,
} from "@/types/Transaction";

import {
  formatCurrency,
} from "@/lib/utils/financeFormatters";

type SpendingByCategoryChartProps = {
  transactions: Transaction[];
};

type CategoryTotal = {
  category: string;
  amount: number;
};

const chartColors = [
  "#ef4444",
  "#f59e0b",
  "#22d3ee",
  "#10e89a",
  "#a78bfa",
  "#34d399",
  "#38bdf8",
  "#14b8a6",
];

function normalizeCategory(
  category: string,
) {
  return category
    .trim()
    .toLowerCase();
}

export default function SpendingByCategoryChart({
  transactions,
}: SpendingByCategoryChartProps) {
  const spendingByCategory =
    useMemo(() => {
      const categoryTotals =
        new Map<
          string,
          CategoryTotal
        >();

      for (
        const transaction of transactions
      ) {
        if (
          transaction.transactionType !==
          "expense"
        ) {
          continue;
        }

        const amount =
          Number(
            transaction.amountValue,
          );

        if (
          !Number.isFinite(amount) ||
          amount <= 0
        ) {
          continue;
        }

        const rawCategory =
          transaction.category.trim();

        const category =
          rawCategory || "Other";

        const categoryKey =
          normalizeCategory(
            category,
          );

        const existing =
          categoryTotals.get(
            categoryKey,
          );

        if (existing) {
          existing.amount += amount;
        } else {
          categoryTotals.set(
            categoryKey,
            {
              category,
              amount,
            },
          );
        }
      }

      return Array.from(
        categoryTotals.values(),
      ).sort(
        (a, b) =>
          b.amount - a.amount,
      );
    }, [transactions]);

  const totalSpending =
    useMemo(
      () =>
        spendingByCategory.reduce(
          (total, item) =>
            total + item.amount,
          0,
        ),
      [spendingByCategory],
    );

  const largestCategory =
    spendingByCategory[0];

  const largestCategoryPercentage =
    largestCategory &&
    totalSpending > 0
      ? (
          largestCategory.amount /
          totalSpending
        ) * 100
      : 0;

  return (
    <ChartCard
      eyebrow="Expense Breakdown"
      title="Spending by Category"
      description="See where your recorded expense transactions are going."
    >
      {spendingByCategory.length ===
      0 ? (
        <div className="flex min-h-[150px] items-center sm:min-h-[190px] lg:min-h-[220px]">
          <div className="w-full border border-border bg-surface-elevated/35 px-4 py-5 sm:px-5 sm:py-6">
            <div className="flex items-start gap-3">
              <span
                className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-accent shadow-[0_0_8px_var(--accent-glow)]"
                aria-hidden="true"
              />

              <div className="min-w-0">
                <p className="font-orbitron text-[10px] font-bold uppercase tracking-[0.14em] text-accent">
                  No Expense Data
                </p>

                <p className="mt-2 max-w-sm text-sm leading-5 text-muted">
                  Add an expense transaction to
                  see your spending breakdown.
                </p>

                <Link
                  href="/transactions"
                  className="ascend-action mt-4 inline-flex justify-center px-4 py-2.5 text-[10px]"
                >
                  Add Expense

                  <span
                    className="ml-1"
                    aria-hidden="true"
                  >
                    ›
                  </span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid min-w-0 gap-6 lg:grid-cols-[1fr_0.9fr] lg:items-center">
          <div className="min-w-0">
            <div
              className="relative h-[300px] w-full sm:h-[340px] lg:h-[380px]"
              role="img"
              aria-label={`Spending by category chart. Total recorded expenses ${formatCurrency(
                totalSpending,
              )}. Largest category ${
                largestCategory?.category ??
                "None"
              }.`}
            >
              <ResponsiveContainer
                width="100%"
                height="100%"
              >
                <PieChart>
                  <Pie
                    data={
                      spendingByCategory
                    }
                    dataKey="amount"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    innerRadius={92}
                    outerRadius={138}
                    paddingAngle={3}
                    stroke="#030706"
                    strokeWidth={2}
                    isAnimationActive
                  >
                    {spendingByCategory.map(
                      (
                        item,
                        index,
                      ) => (
                        <Cell
                          key={
                            item.category
                          }
                          fill={
                            chartColors[
                              index %
                                chartColors.length
                            ]
                          }
                        />
                      ),
                    )}
                  </Pie>

                  <Tooltip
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
                      color:
                        "#a1a1aa",
                    }}
                    itemStyle={{
                      color:
                        "#ffffff",
                    }}
                    formatter={(
                      value,
                    ) => [
                      formatCurrency(
                        Number(value),
                      ),
                      "Spent",
                    ]}
                  />
                </PieChart>
              </ResponsiveContainer>

              <div
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
                aria-hidden="true"
              >
                <div className="max-w-[170px] text-center">
                  <p className="font-orbitron text-[10px] uppercase tracking-[0.14em] text-muted">
                    Total Spend
                  </p>

                  <p
                    className="mt-1 truncate text-lg font-black text-negative tabular-nums"
                    title={formatCurrency(
                      totalSpending,
                    )}
                  >
                    {formatCurrency(
                      totalSpending,
                    )}
                  </p>
                </div>
              </div>
            </div>

            {largestCategory && (
              <div className="mx-auto -mt-2 max-w-xs border border-border bg-surface-elevated/60 px-4 py-3 text-center">
                <p className="text-[10px] uppercase tracking-[0.14em] text-muted">
                  Largest Category
                </p>

                <p
                  className="mt-1 truncate text-sm font-semibold text-foreground"
                  title={
                    largestCategory.category
                  }
                >
                  {
                    largestCategory.category
                  }
                </p>

                <p className="mt-1 text-[10px] uppercase tracking-[0.1em] text-muted tabular-nums">
                  {formatCurrency(
                    largestCategory.amount,
                  )}
                  {" "}
                  {"//"}
                  {" "}
                  {largestCategoryPercentage.toFixed(
                    1,
                  )}
                  %
                </p>
              </div>
            )}
          </div>

          <div className="min-w-0 space-y-4">
            <div className="border-b border-border pb-4">
              <div className="flex items-center justify-between gap-4">
                <p className="ascend-micro-label">
                  Expense Allocation
                </p>

                <span
                  className="ascend-panel-id"
                  aria-hidden="true"
                >
                  LIVE
                </span>
              </div>

              <p
                className="mt-3 truncate text-2xl font-black text-negative tabular-nums"
                title={formatCurrency(
                  totalSpending,
                )}
              >
                {formatCurrency(
                  totalSpending,
                )}
              </p>

              <p className="mt-1 text-xs uppercase tracking-[0.1em] text-muted">
                Total recorded expenses
              </p>
            </div>

            <div
              className="space-y-2"
              role="list"
              aria-label="Expense categories"
            >
              {spendingByCategory.map(
                (
                  item,
                  index,
                ) => {
                  const percentage =
                    totalSpending > 0
                      ? (
                          item.amount /
                          totalSpending
                        ) * 100
                      : 0;

                  const color =
                    chartColors[
                      index %
                        chartColors.length
                    ];

                  return (
                    <div
                      key={
                        item.category
                      }
                      role="listitem"
                      className="group border border-transparent px-2 py-2 transition hover:border-border hover:bg-accent-subtle"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className="h-2 w-2 shrink-0"
                            style={{
                              backgroundColor:
                                color,
                            }}
                            aria-hidden="true"
                          />

                          <p
                            className="truncate text-sm font-medium text-secondary"
                            title={
                              item.category
                            }
                          >
                            {
                              item.category
                            }
                          </p>
                        </div>

                        <div className="min-w-0 shrink-0 text-right">
                          <p
                            className="max-w-[140px] truncate text-sm font-semibold text-foreground tabular-nums"
                            title={formatCurrency(
                              item.amount,
                            )}
                          >
                            {formatCurrency(
                              item.amount,
                            )}
                          </p>

                          <p className="text-xs text-muted tabular-nums">
                            {percentage.toFixed(
                              1,
                            )}
                            %
                          </p>
                        </div>
                      </div>

                      <div
                        className="mt-2 h-px overflow-hidden bg-border"
                        role="progressbar"
                        aria-label={`${item.category} share of spending`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.round(
                          percentage,
                        )}
                        aria-valuetext={`${percentage.toFixed(
                          1,
                        )} percent`}
                      >
                        <div
                          className="h-full"
                          style={{
                            width:
                              `${percentage}%`,
                            backgroundColor:
                              color,
                          }}
                        />
                      </div>
                    </div>
                  );
                },
              )}
            </div>
          </div>
        </div>
      )}
    </ChartCard>
  );
}
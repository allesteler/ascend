"use client";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import AppPageShell from "@/components/Layout/AppPageShell";
import IncomeExpenseChart from "@/components/dashboard/charts/IncomeExpenseChart";
import NetWorthHistoryChart from "@/components/dashboard/charts/NetWorthHistoryChart";
import SpendingByCategoryChart from "@/components/dashboard/charts/SpendingByCategoryChart";
import { useFinance } from "@/context/FinanceContext";
import { calculateNetWorth } from "@/lib/finance";
import {
  getInvestments,
  type DatabaseInvestment,
} from "@/lib/services/investments";

function formatCurrency(
  value: number,
) {
  return value.toLocaleString(
    "en-US",
    {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    },
  );
}

function finiteNumber(
  value: unknown,
) {
  const numericValue = Number(value);

  return Number.isFinite(numericValue)
    ? numericValue
    : 0;
}

export default function AnalyticsPageClient() {
  const {
    isFinanceLoading,
    accounts = [],
    transactions = [],
  } = useFinance();

  const [
    investments,
    setInvestments,
  ] =
    useState<
      DatabaseInvestment[]
    >([]);

  const [
    isInvestmentsLoading,
    setIsInvestmentsLoading,
  ] = useState(true);

  const [
    investmentError,
    setInvestmentError,
  ] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function loadInvestmentValue() {
      try {
        if (isMounted) {
          setIsInvestmentsLoading(true);
          setInvestmentError("");
        }

        const rows =
          await getInvestments();

        if (isMounted) {
          setInvestments(rows);
        }
      } catch (error) {
        console.error(
          "Failed to load investments for Analytics:",
          error,
        );

        if (isMounted) {
          setInvestments([]);
          setInvestmentError(
            "Investment data could not be loaded. Net worth may be incomplete.",
          );
        }
      } finally {
        if (isMounted) {
          setIsInvestmentsLoading(false);
        }
      }
    }

    void loadInvestmentValue();

    return () => {
      isMounted = false;
    };
  }, []);

  const investmentValue =
    useMemo(
      () =>
        investments.reduce(
          (
            total,
            investment,
          ) =>
            total +
            finiteNumber(
              investment.current_value,
            ),
          0,
        ),
      [investments],
    );

  const netWorth =
    finiteNumber(
      calculateNetWorth(
        accounts,
      ),
    ) + investmentValue;

  const totalIncome =
    transactions
      .filter(
        (transaction) =>
          transaction.transactionType ===
          "income",
      )
      .reduce(
        (
          total,
          transaction,
        ) =>
          total +
          finiteNumber(
            transaction.amountValue,
          ),
        0,
      );

  const totalExpenses =
    transactions
      .filter(
        (transaction) =>
          transaction.transactionType ===
          "expense",
      )
      .reduce(
        (
          total,
          transaction,
        ) =>
          total +
          finiteNumber(
            transaction.amountValue,
          ),
        0,
      );

  const netCashFlow =
    totalIncome -
    totalExpenses;

  const rawSavingsRate =
    totalIncome > 0
      ? (netCashFlow /
          totalIncome) *
        100
      : 0;

  const savingsRate =
    Number.isFinite(
      rawSavingsRate,
    )
      ? rawSavingsRate
      : 0;

  const savingsRateBarWidth =
    Math.max(
      0,
      Math.min(
        100,
        savingsRate,
      ),
    );

  const isPageLoading =
    isFinanceLoading ||
    isInvestmentsLoading;

  return (
    <AppPageShell
      eyebrow="Financial Intelligence"
      title="Analytics"
      description="Analyze your net worth, spending, income, expenses, and overall cash flow."
    >
      {investmentError && (
        <section className="ascend-panel-negative mb-6 px-5 py-4">
          <p className="text-sm text-negative">
            {investmentError}
          </p>
        </section>
      )}

      {isPageLoading ? (
        <section className="ascend-panel ascend-hud-corners p-6">
          <div className="flex min-h-32 items-center justify-center text-center">
            <div>
              <p className="ascend-micro-label">
                Syncing Analytics
              </p>

              <p className="mt-3 text-sm text-muted">
                Calculating your net worth,
                cash flow, and savings rate...
              </p>
            </div>
          </div>
        </section>
      ) : (
        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="ascend-panel ascend-hud-corners p-5">
            <div className="flex items-start justify-between gap-4">
              <p className="ascend-micro-label">
                Net Worth
              </p>
              <span className="ascend-panel-id">
                01
              </span>
            </div>

            <p
              className={`mt-4 text-3xl font-black tracking-tight ${
                netWorth >= 0
                  ? "text-foreground"
                  : "text-negative"
              }`}
            >
              {formatCurrency(
                netWorth,
              )}
            </p>

            <div className="ascend-divider mt-4" />

            <p className="mt-3 text-xs uppercase tracking-[0.1em] text-muted">
              Current financial position
            </p>
          </div>

          <div className="ascend-panel ascend-hud-corners p-5">
            <div className="flex items-start justify-between gap-4">
              <p className="ascend-micro-label">
                Income
              </p>
              <span className="ascend-panel-id">
                02
              </span>
            </div>

            <p className="mt-4 text-3xl font-black tracking-tight text-positive">
              {formatCurrency(
                totalIncome,
              )}
            </p>

            <div className="ascend-divider mt-4" />

            <p className="mt-3 text-xs uppercase tracking-[0.1em] text-muted">
              Recorded positive cash flow
            </p>
          </div>

          <div className="ascend-panel ascend-hud-corners p-5">
            <div className="flex items-start justify-between gap-4">
              <p className="ascend-micro-label">
                Expenses
              </p>
              <span className="ascend-panel-id">
                03
              </span>
            </div>

            <p className="mt-4 text-3xl font-black tracking-tight text-negative">
              {formatCurrency(
                totalExpenses,
              )}
            </p>

            <div className="ascend-divider mt-4" />

            <p className="mt-3 text-xs uppercase tracking-[0.1em] text-muted">
              Recorded outgoing cash flow
            </p>
          </div>

          <div className="ascend-panel ascend-hud-corners border-accent/40 p-5">
            <div className="flex items-start justify-between gap-4">
              <p className="ascend-micro-label">
                Savings Rate
              </p>
              <span className="ascend-panel-id text-accent">
                04
              </span>
            </div>

            <div className="mt-4 flex items-end justify-between gap-4">
              <p
                className={`text-3xl font-black tracking-tight ${
                  netCashFlow >= 0
                    ? "text-positive"
                    : "text-negative"
                }`}
              >
                {savingsRate.toFixed(
                  1,
                )}
                %
              </p>

              <span
                className={`mb-1 text-xs font-semibold uppercase tracking-[0.12em] ${
                  netCashFlow >= 0
                    ? "text-positive"
                    : "text-negative"
                }`}
              >
                {netCashFlow >= 0
                  ? "Positive"
                  : "Negative"}
              </span>
            </div>

            <div className="mt-4 h-1.5 overflow-hidden bg-border">
              <div
                className="h-full bg-accent transition-[width] duration-500"
                style={{
                  width:
                    `${savingsRateBarWidth}%`,
                }}
              />
            </div>

            <p className="mt-3 text-xs uppercase tracking-[0.1em] text-muted">
              {netCashFlow >= 0
                ? `${formatCurrency(
                    netCashFlow,
                  )} retained`
                : `${formatCurrency(
                    Math.abs(
                      netCashFlow,
                    ),
                  )} deficit`}
            </p>
          </div>
        </section>
      )}

      <section className="mt-6">
        <div className="mb-3 flex items-center gap-3">
          <span className="ascend-micro-label">
            Net Worth Intelligence
          </span>
          <span className="h-px flex-1 bg-border" />
          <span className="ascend-panel-id">
            05
          </span>
        </div>

        {isPageLoading ? (
          <div className="ascend-panel ascend-hud-corners flex min-h-64 items-center justify-center p-8 text-center">
            <div>
              <p className="ascend-micro-label">
                Syncing
              </p>
              <p className="mt-3 text-sm text-muted">
                Preparing net worth analytics...
              </p>
            </div>
          </div>
        ) : (
          <NetWorthHistoryChart
            currentNetWorth={
              netWorth
            }
          />
        )}
      </section>

      <section className="mt-6">
        <div className="mb-3 flex items-center gap-3">
          <span className="ascend-micro-label">
            Cash Flow Analysis
          </span>
          <span className="h-px flex-1 bg-border" />
          <span className="ascend-panel-id">
            06 / 07
          </span>
        </div>

        {isPageLoading ? (
          <div className="ascend-panel ascend-hud-corners flex min-h-64 items-center justify-center p-8 text-center">
            <div>
              <p className="ascend-micro-label">
                Syncing
              </p>
              <p className="mt-3 text-sm text-muted">
                Preparing cash flow analytics...
              </p>
            </div>
          </div>
        ) : (
          <div className="grid gap-6 xl:grid-cols-2">
            <IncomeExpenseChart
              transactions={
                transactions
              }
            />

            <SpendingByCategoryChart
              transactions={
                transactions
              }
            />
          </div>
        )}
      </section>
    </AppPageShell>
  );
}

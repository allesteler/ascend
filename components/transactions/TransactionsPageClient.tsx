"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import TransactionModal from "@/components/dashboard/TransactionModal";
import AppPageShell from "@/components/Layout/AppPageShell";
import { useFinance } from "@/context/FinanceContext";

import {
  formatTransactionAmount,
  parseCurrencyString,
} from "@/lib/utils/financeFormatters";

import {
  createTransaction,
  deleteTransaction,
  getTransactions,
  updateTransaction,
  type DatabaseTransaction,
} from "@/lib/services/transactions";

import {
  getAccounts,
  type DatabaseAccount,
} from "@/lib/services/accounts";

import { createClient } from "@/lib/supabase/client";

import type { Transaction } from "@/types/Transaction";

type ViewMode =
  | "all"
  | "monthly"
  | "yearly";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

function databaseTransactionToTransaction(
  transaction: DatabaseTransaction,
): Transaction {
  const formattedDate = new Date(
    `${transaction.transaction_date}T00:00:00`,
  ).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
  });

  const numericAmount = Math.abs(
    Number(transaction.amount),
  );

  const amount =
    transaction.transaction_type === "transfer"
      ? formatCurrency(numericAmount)
      : formatTransactionAmount(
          numericAmount,
          transaction.transaction_type === "income"
            ? "Income"
            : transaction.category,
        );

  return {
    name: transaction.name,
    category: transaction.category,
    date: formattedDate,
    transactionDate:
      transaction.transaction_date,
    amount,
    amountValue: numericAmount,
    transactionType:
      transaction.transaction_type,
  };
}

function formatCurrency(value: number) {
  return value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function transactionYear(
  transaction: DatabaseTransaction,
) {
  return new Date(
    `${transaction.transaction_date}T00:00:00`,
  ).getFullYear();
}

function transactionMonth(
  transaction: DatabaseTransaction,
) {
  return new Date(
    `${transaction.transaction_date}T00:00:00`,
  ).getMonth();
}

export default function TransactionsPageClient() {
  const {
    setTransactions,
  } = useFinance();

  const [
    databaseTransactions,
    setDatabaseTransactions,
  ] = useState<DatabaseTransaction[]>([]);

  const [
    databaseAccounts,
    setDatabaseAccounts,
  ] = useState<DatabaseAccount[]>([]);

  const [
    isLoading,
    setIsLoading,
  ] = useState(true);

  const [
    isAccountsLoading,
    setIsAccountsLoading,
  ] = useState(true);

  const [
    isSaving,
    setIsSaving,
  ] = useState(false);

  const [
    errorMessage,
    setErrorMessage,
  ] = useState("");

  const [
    isTransactionFormOpen,
    setIsTransactionFormOpen,
  ] = useState(false);

  const [
    selectedTransaction,
    setSelectedTransaction,
  ] = useState<Transaction | null>(null);

  const [
    selectedTransactionId,
    setSelectedTransactionId,
  ] = useState<string | null>(null);

  const [
    transactionName,
    setTransactionName,
  ] = useState("");

  const [
    transactionAmount,
    setTransactionAmount,
  ] = useState("");

  const [
    transactionCategory,
    setTransactionCategory,
  ] = useState("Income");

  const [
    transactionDate,
    setTransactionDate,
  ] = useState("");

  const [
    selectedAccountId,
    setSelectedAccountId,
  ] = useState("");

  const [
    selectedToAccountId,
    setSelectedToAccountId,
  ] = useState("");

  const [
    transactionType,
    setTransactionType,
  ] = useState<
    "income" | "expense" | "transfer"
  >("income");

  const [
    viewMode,
    setViewMode,
  ] = useState<ViewMode>("all");

  const [
    selectedYear,
    setSelectedYear,
  ] = useState(
    String(new Date().getFullYear()),
  );

  const [
    selectedMonth,
    setSelectedMonth,
  ] = useState(
    String(new Date().getMonth()),
  );

  const [
    selectedCategory,
    setSelectedCategory,
  ] = useState("all");

  const [
    selectedMerchant,
    setSelectedMerchant,
  ] = useState("all");

  const availableYears =
    useMemo(() => {
      const years = Array.from(
        new Set(
          databaseTransactions.map(
            transactionYear,
          ),
        ),
      ).sort((a, b) => b - a);

      const currentYear =
        new Date().getFullYear();

      if (!years.includes(currentYear)) {
        years.unshift(currentYear);
      }

      return years;
    }, [databaseTransactions]);

  const categories =
    useMemo(
      () =>
        Array.from(
          new Set(
            databaseTransactions.map(
              (transaction) =>
                transaction.category,
            ),
          ),
        ).sort((a, b) =>
          a.localeCompare(b),
        ),
      [databaseTransactions],
    );

  const merchants =
    useMemo(
      () =>
        Array.from(
          new Set(
            databaseTransactions.map(
              (transaction) =>
                transaction.name,
            ),
          ),
        ).sort((a, b) =>
          a.localeCompare(b),
        ),
      [databaseTransactions],
    );

  const filteredDatabaseTransactions =
    useMemo(
      () =>
        databaseTransactions.filter(
          (transaction) => {
            const year =
              transactionYear(
                transaction,
              );

            const month =
              transactionMonth(
                transaction,
              );

            if (
              viewMode === "yearly" &&
              year !==
                Number(selectedYear)
            ) {
              return false;
            }

            if (
              viewMode === "monthly" &&
              (year !==
                Number(selectedYear) ||
                month !==
                  Number(
                    selectedMonth,
                  ))
            ) {
              return false;
            }

            if (
              selectedCategory !==
                "all" &&
              transaction.category !==
                selectedCategory
            ) {
              return false;
            }

            if (
              selectedMerchant !==
                "all" &&
              transaction.name !==
                selectedMerchant
            ) {
              return false;
            }

            return true;
          },
        ),
      [
        databaseTransactions,
        selectedCategory,
        selectedMerchant,
        selectedMonth,
        selectedYear,
        viewMode,
      ],
    );

  const totalIncome =
    filteredDatabaseTransactions
      .filter(
        (transaction) =>
          transaction.transaction_type ===
          "income",
      )
      .reduce(
        (total, transaction) =>
          total +
          Math.abs(
            Number(
              transaction.amount,
            ),
          ),
        0,
      );

  const totalExpenses =
    filteredDatabaseTransactions
      .filter(
        (transaction) =>
          transaction.transaction_type ===
          "expense",
      )
      .reduce(
        (total, transaction) =>
          total +
          Math.abs(
            Number(
              transaction.amount,
            ),
          ),
        0,
      );

  const netCashFlow =
    totalIncome - totalExpenses;

  const annualTrend =
    useMemo(() => {
      if (
        viewMode !== "yearly"
      ) {
        return [];
      }

      const year =
        Number(selectedYear);

      return MONTHS.map(
        (monthName, monthIndex) => {
          const matching =
            databaseTransactions.filter(
              (transaction) => {
                if (
                  transactionYear(
                    transaction,
                  ) !== year
                ) {
                  return false;
                }

                if (
                  transactionMonth(
                    transaction,
                  ) !== monthIndex
                ) {
                  return false;
                }

                if (
                  selectedCategory !==
                    "all" &&
                  transaction.category !==
                    selectedCategory
                ) {
                  return false;
                }

                if (
                  selectedMerchant !==
                    "all" &&
                  transaction.name !==
                    selectedMerchant
                ) {
                  return false;
                }

                return true;
              },
            );

          const income =
            matching
              .filter(
                (transaction) =>
                  transaction.transaction_type ===
                  "income",
              )
              .reduce(
                (total, transaction) =>
                  total +
                  Math.abs(
                    Number(
                      transaction.amount,
                    ),
                  ),
                0,
              );

          const expenses =
            matching
              .filter(
                (transaction) =>
                  transaction.transaction_type ===
                  "expense",
              )
              .reduce(
                (total, transaction) =>
                  total +
                  Math.abs(
                    Number(
                      transaction.amount,
                    ),
                  ),
                0,
              );

          const total =
            matching
              .filter(
                (transaction) =>
                  transaction.transaction_type !==
                  "transfer",
              )
              .reduce(
                (sum, transaction) =>
                  sum +
                  Math.abs(
                    Number(
                      transaction.amount,
                    ),
                  ),
                0,
              );

          return {
            monthName,
            monthIndex,
            income,
            expenses,
            total,
            count: matching.length,
          };
        },
      );
    }, [
      databaseTransactions,
      selectedCategory,
      selectedMerchant,
      selectedYear,
      viewMode,
    ]);

  const annualMax =
    useMemo(
      () =>
        Math.max(
          0,
          ...annualTrend.map(
            (month) => month.total,
          ),
        ),
      [annualTrend],
    );

  const annualTotal =
    annualTrend.reduce(
      (total, month) =>
        total + month.total,
      0,
    );

  const activeMonths =
    annualTrend.filter(
      (month) => month.total > 0,
    ).length;

  const annualAverage =
    activeMonths > 0
      ? annualTotal / activeMonths
      : 0;

  const comparisonLabel =
    selectedMerchant !== "all"
      ? selectedMerchant
      : selectedCategory !== "all"
        ? selectedCategory
        : "All Transactions";

  const loadAccounts =
    useCallback(async () => {
      setIsAccountsLoading(true);

      try {
        const rows =
          await getAccounts();

        setDatabaseAccounts(rows);
      } catch (error) {
        console.error(
          "Failed to load accounts for transactions:",
          error,
        );

        setErrorMessage(
          "Could not load your accounts.",
        );
      } finally {
        setIsAccountsLoading(false);
      }
    }, []);

  const loadTransactions =
    useCallback(async () => {
      try {
        setErrorMessage("");

        const rows =
          await getTransactions();

        setDatabaseTransactions(rows);

        setTransactions(
          rows.map(
            databaseTransactionToTransaction,
          ),
        );
      } catch (error) {
        console.error(
          "Failed to load transactions:",
          error,
        );

        setErrorMessage(
          "Could not load your transactions.",
        );
      } finally {
        setIsLoading(false);
      }
    }, [setTransactions]);

  useEffect(() => {
    const timeoutId =
      window.setTimeout(() => {
        void loadTransactions();
        void loadAccounts();
      }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [
    loadTransactions,
    loadAccounts,
  ]);

  function resetTransactionForm() {
    setTransactionName("");
    setTransactionAmount("");
    setTransactionCategory(
      "Income",
    );
    setTransactionDate("");
    setSelectedAccountId("");
    setSelectedToAccountId("");
    setTransactionType("income");

    setSelectedTransaction(null);
    setSelectedTransactionId(null);
  }

  function handleOpenAddTransaction() {
    resetTransactionForm();
    setIsTransactionFormOpen(true);
  }

  function handleOpenEditTransaction(
    databaseTransaction:
      DatabaseTransaction,
  ) {
    const transaction =
      databaseTransactionToTransaction(
        databaseTransaction,
      );

    setSelectedTransaction(
      transaction,
    );

    setSelectedTransactionId(
      databaseTransaction.id,
    );

    setTransactionName(
      databaseTransaction.name,
    );

    setTransactionAmount(
      Math.abs(
        Number(
          databaseTransaction.amount,
        ),
      ).toString(),
    );

    setTransactionCategory(
      databaseTransaction.category,
    );

    setTransactionDate(
      databaseTransaction.transaction_date,
    );

    setSelectedAccountId(
      databaseTransaction.account_id ??
        "",
    );

    setSelectedToAccountId(
      databaseTransaction.to_account_id ??
        "",
    );

    setTransactionType(
      databaseTransaction.transaction_type ??
        (databaseTransaction.category === "Income"
          ? "income"
          : "expense"),
    );

    setIsTransactionFormOpen(true);
  }

  function handleCloseTransactionModal() {
    if (isSaving) {
      return;
    }

    setIsTransactionFormOpen(false);
    resetTransactionForm();
  }

  async function handleSaveTransaction() {
    if (
      !transactionName.trim() ||
      !transactionAmount.trim() ||
      !transactionDate
    ) {
      return;
    }

    const numericAmount =
      parseCurrencyString(
        transactionAmount,
      );

    if (
      !Number.isFinite(
        numericAmount,
      ) ||
      numericAmount <= 0
    ) {
      setErrorMessage(
        "Enter a valid transaction amount greater than $0.",
      );

      return;
    }

    if (
      transactionType === "transfer" &&
      (!selectedAccountId ||
        !selectedToAccountId ||
        selectedAccountId ===
          selectedToAccountId)
    ) {
      setErrorMessage(
        "Choose two different accounts for the transfer.",
      );
      return;
    }

    const normalizedCategory =
      transactionType === "income"
        ? "Income"
        : transactionType === "transfer"
          ? "Transfer"
          : transactionCategory === "Income" ||
              transactionCategory === "Transfer"
            ? "Other"
            : transactionCategory;

    setIsSaving(true);
    setErrorMessage("");

    try {
      if (selectedTransactionId) {
        await updateTransaction(
          selectedTransactionId,
          {
            name:
              transactionName.trim(),

            category:
              normalizedCategory,

            transaction_type:
              transactionType,

            amount:
              Math.abs(
                numericAmount,
              ),

            transaction_date:
              transactionDate,

            account_id:
              selectedAccountId ||
              null,

            to_account_id:
              transactionType ===
              "transfer"
                ? selectedToAccountId ||
                  null
                : null,
          },
        );
      } else {
        const supabase =
          createClient();

        const {
          data: userData,
          error: userError,
        } =
          await supabase.auth.getUser();

        if (
          userError ||
          !userData.user
        ) {
          throw new Error(
            "You must be signed in to add a transaction.",
          );
        }

        await createTransaction({
          user_id:
            userData.user.id,

          name:
            transactionName.trim(),

          category:
            normalizedCategory,

          transaction_type:
            transactionType,

          amount:
            Math.abs(
              numericAmount,
            ),

          transaction_date:
            transactionDate,

          account_id:
            selectedAccountId ||
            null,

          to_account_id:
            transactionType ===
            "transfer"
              ? selectedToAccountId ||
                null
              : null,
        });
      }

      await loadTransactions();

      setIsTransactionFormOpen(
        false,
      );

      resetTransactionForm();
    } catch (error) {
      console.error(
        "Failed to save transaction:",
        error,
      );

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Could not save your transaction.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDeleteTransaction() {
    if (
      !selectedTransactionId ||
      !selectedTransaction
    ) {
      return;
    }

    const confirmed =
      window.confirm(
        `Are you sure you want to delete "${selectedTransaction.name}"?`,
      );

    if (!confirmed) {
      return;
    }

    setIsSaving(true);
    setErrorMessage("");

    try {
      await deleteTransaction(
        selectedTransactionId,
      );

      await loadTransactions();

      setIsTransactionFormOpen(
        false,
      );

      resetTransactionForm();
    } catch (error) {
      console.error(
        "Failed to delete transaction:",
        error,
      );

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Could not delete your transaction.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  function resetFilters() {
    setViewMode("all");
    setSelectedYear(
      String(
        new Date().getFullYear(),
      ),
    );
    setSelectedMonth(
      String(
        new Date().getMonth(),
      ),
    );
    setSelectedCategory("all");
    setSelectedMerchant("all");
  }

  return (
    <>
      <AppPageShell
        eyebrow="Financial Activity"
        title="Transactions"
        description="Record activity, review cash flow, and compare your spending across months, years, categories, and merchants."
      >
        {errorMessage && (
          <section className="ascend-panel-negative mb-6 px-5 py-4">
            <p className="text-sm text-negative">
              {errorMessage}
            </p>
          </section>
        )}

        <section className="ascend-panel ascend-hud-corners mb-6 p-5 sm:p-6">
          <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
            <div>
              <div className="flex items-center gap-3">
                <span className="ascend-micro-label">
                  Transaction Intelligence
                </span>

                <span className="h-px w-10 bg-accent/60" />

                <span className="ascend-panel-id">
                  FILTER_SYS
                </span>
              </div>

              <h2 className="mt-3 font-orbitron text-xl font-black uppercase tracking-tight text-foreground">
                View & Compare
              </h2>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
                Switch between your full ledger, a single month, or a full year.
                Narrow the results by category or transaction name to compare recurring bills.
              </p>
            </div>

            <button
              type="button"
              onClick={resetFilters}
              className="ascend-action-outline self-start px-4 py-2.5 text-[10px] xl:self-auto"
            >
              Reset Filters
            </button>
          </div>

          <div className="mt-5 grid gap-3 lg:grid-cols-[auto_1fr_1fr_1fr_1fr]">
            <div className="grid grid-cols-3 border border-border-strong">
              {(
                [
                  ["all", "All"],
                  [
                    "monthly",
                    "Monthly",
                  ],
                  [
                    "yearly",
                    "Yearly",
                  ],
                ] as const
              ).map(
                ([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() =>
                      setViewMode(mode)
                    }
                    className={`min-h-11 border-r border-border-strong px-4 font-orbitron text-[10px] font-bold uppercase tracking-[0.12em] transition last:border-r-0 ${
                      viewMode === mode
                        ? "bg-accent text-black"
                        : "bg-surface text-muted hover:bg-accent-subtle hover:text-accent"
                    }`}
                  >
                    {label}
                  </button>
                ),
              )}
            </div>

            <div
              className={
                viewMode === "all"
                  ? "hidden"
                  : "relative"
              }
            >
              <select
                value={selectedYear}
                onChange={(event) =>
                  setSelectedYear(
                    event.target.value,
                  )
                }
                className="h-11 w-full appearance-none border border-border-strong bg-surface px-4 pr-10 text-sm text-foreground outline-none transition focus:border-accent"
              >
                {availableYears.map(
                  (year) => (
                    <option
                      key={year}
                      value={year}
                    >
                      {year}
                    </option>
                  ),
                )}
              </select>

              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted">
                ▾
              </span>
            </div>

            <div
              className={
                viewMode === "monthly"
                  ? "relative"
                  : "hidden"
              }
            >
              <select
                value={selectedMonth}
                onChange={(event) =>
                  setSelectedMonth(
                    event.target.value,
                  )
                }
                className="h-11 w-full appearance-none border border-border-strong bg-surface px-4 pr-10 text-sm text-foreground outline-none transition focus:border-accent"
              >
                {MONTHS.map(
                  (month, index) => (
                    <option
                      key={month}
                      value={index}
                    >
                      {month}
                    </option>
                  ),
                )}
              </select>

              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted">
                ▾
              </span>
            </div>

            <div className="relative">
              <select
                value={
                  selectedCategory
                }
                onChange={(event) =>
                  setSelectedCategory(
                    event.target.value,
                  )
                }
                className="h-11 w-full appearance-none border border-border-strong bg-surface px-4 pr-10 text-sm text-foreground outline-none transition focus:border-accent"
              >
                <option value="all">
                  All Categories
                </option>

                {categories.map(
                  (category) => (
                    <option
                      key={category}
                      value={category}
                    >
                      {category}
                    </option>
                  ),
                )}
              </select>

              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted">
                ▾
              </span>
            </div>

            <div className="relative">
              <select
                value={
                  selectedMerchant
                }
                onChange={(event) =>
                  setSelectedMerchant(
                    event.target.value,
                  )
                }
                className="h-11 w-full appearance-none border border-border-strong bg-surface px-4 pr-10 text-sm text-foreground outline-none transition focus:border-accent"
              >
                <option value="all">
                  All Transactions
                </option>

                {merchants.map(
                  (merchant) => (
                    <option
                      key={merchant}
                      value={merchant}
                    >
                      {merchant}
                    </option>
                  ),
                )}
              </select>

              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted">
                ▾
              </span>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-4">
            <span className="ascend-panel-id">
              Showing
            </span>

            <span className="font-orbitron text-[10px] font-bold uppercase tracking-[0.12em] text-accent">
              {filteredDatabaseTransactions.length} Transactions
            </span>

            {viewMode === "monthly" && (
              <span className="text-xs text-muted">
                {MONTHS[
                  Number(
                    selectedMonth,
                  )
                ]}{" "}
                {selectedYear}
              </span>
            )}

            {viewMode === "yearly" && (
              <span className="text-xs text-muted">
                Year {selectedYear}
              </span>
            )}

            {selectedCategory !== "all" && (
              <span className="text-xs text-muted">
                Category //{" "}
                {selectedCategory}
              </span>
            )}

            {selectedMerchant !== "all" && (
              <span className="text-xs text-muted">
                Name //{" "}
                {selectedMerchant}
              </span>
            )}
          </div>
        </section>

        {isLoading ? (
          <section className="ascend-panel ascend-hud-corners p-6">
            <div className="flex min-h-32 items-center justify-center text-center">
              <div>
                <p className="ascend-micro-label">
                  Syncing Transactions
                </p>

                <p className="mt-3 text-sm text-muted">
                  Calculating your income,
                  expenses, and net cash
                  flow...
                </p>
              </div>
            </div>
          </section>
        ) : (
          <section className="grid gap-4 md:grid-cols-3">
            <div className="ascend-panel ascend-hud-corners p-5">
              <div className="flex items-start justify-between gap-4">
                <p className="ascend-micro-label">
                  Income
                </p>

                <span className="ascend-panel-id">
                  01
                </span>
              </div>

              <p className="mt-4 text-3xl font-black tracking-tight text-positive">
                {formatCurrency(
                  totalIncome,
                )}
              </p>

              <p className="mt-3 text-xs uppercase tracking-[0.1em] text-muted">
                Filtered positive activity
              </p>
            </div>

            <div className="ascend-panel ascend-hud-corners p-5">
              <div className="flex items-start justify-between gap-4">
                <p className="ascend-micro-label">
                  Expenses
                </p>

                <span className="ascend-panel-id">
                  02
                </span>
              </div>

              <p className="mt-4 text-3xl font-black tracking-tight text-negative">
                {formatCurrency(
                  totalExpenses,
                )}
              </p>

              <p className="mt-3 text-xs uppercase tracking-[0.1em] text-muted">
                Filtered outgoing activity
              </p>
            </div>

            <div className="ascend-panel ascend-hud-corners border-accent/40 p-5">
              <div className="flex items-start justify-between gap-4">
                <p className="ascend-micro-label">
                  Net Cash Flow
                </p>

                <span className="ascend-panel-id text-accent">
                  03
                </span>
              </div>

              <p
                className={`mt-4 text-3xl font-black tracking-tight ${
                  netCashFlow >= 0
                    ? "text-positive"
                    : "text-negative"
                }`}
              >
                {netCashFlow >= 0
                  ? "+"
                  : "-"}
                {formatCurrency(
                  Math.abs(
                    netCashFlow,
                  ),
                )}
              </p>

              <p className="mt-3 text-xs uppercase tracking-[0.1em] text-muted">
                Income minus expenses
              </p>
            </div>
          </section>
        )}

        {viewMode === "yearly" && (
          <section className="ascend-panel ascend-hud-corners mt-6 overflow-hidden">
            <div className="border-b border-border px-5 py-5 sm:px-6">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <div className="flex items-center gap-3">
                    <span className="ascend-micro-label">
                      Annual Comparison
                    </span>

                    <span className="h-px w-10 bg-accent/60" />

                    <span className="ascend-panel-id">
                      TREND_04
                    </span>
                  </div>

                  <h2 className="mt-3 font-orbitron text-xl font-black uppercase tracking-tight text-foreground">
                    {comparisonLabel}
                    <span className="ml-2 text-xs font-medium tracking-[0.12em] text-muted">
                      {"//"}{" "}
                      {selectedYear}
                    </span>
                  </h2>

                  <p className="mt-2 text-sm text-muted">
                    Compare the same bill, merchant, or category across every month of the year.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <div className="border border-border px-4 py-3">
                    <p className="ascend-panel-id">
                      Annual Total
                    </p>

                    <p className="mt-1 font-bold text-foreground">
                      {formatCurrency(
                        annualTotal,
                      )}
                    </p>
                  </div>

                  <div className="border border-border px-4 py-3">
                    <p className="ascend-panel-id">
                      Avg / Active Mo.
                    </p>

                    <p className="mt-1 font-bold text-foreground">
                      {formatCurrency(
                        annualAverage,
                      )}
                    </p>
                  </div>

                  <div className="hidden border border-border px-4 py-3 sm:block">
                    <p className="ascend-panel-id">
                      Active Months
                    </p>

                    <p className="mt-1 font-bold text-accent">
                      {activeMonths} / 12
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-2 px-5 py-5 sm:px-6">
              {annualTrend.map(
                (month) => {
                  const width =
                    annualMax > 0
                      ? Math.max(
                          0,
                          Math.min(
                            100,
                            (month.total /
                              annualMax) *
                              100,
                          ),
                        )
                      : 0;

                  return (
                    <div
                      key={
                        month.monthName
                      }
                      className="grid grid-cols-[52px_minmax(0,1fr)_92px] items-center gap-3 sm:grid-cols-[76px_minmax(0,1fr)_110px]"
                    >
                      <span className="font-orbitron text-[10px] font-bold uppercase tracking-[0.12em] text-muted">
                        {month.monthName.slice(
                          0,
                          3,
                        )}
                      </span>

                      <div className="relative h-8 overflow-hidden border border-border bg-surface-elevated/40">
                        <div
                          className="h-full bg-accent/80 transition-[width] duration-500"
                          style={{
                            width: `${width}%`,
                          }}
                        />

                        {month.total === 0 && (
                          <span className="absolute inset-y-0 left-3 flex items-center font-orbitron text-[9px] uppercase tracking-[0.12em] text-muted">
                            No Data
                          </span>
                        )}
                      </div>

                      <div className="text-right">
                        <p className="font-orbitron text-[11px] font-bold text-foreground">
                          {formatCurrency(
                            month.total,
                          )}
                        </p>

                        {month.count > 1 && (
                          <p className="mt-0.5 text-[9px] uppercase tracking-[0.1em] text-muted">
                            {month.count} entries
                          </p>
                        )}
                      </div>
                    </div>
                  );
                },
              )}
            </div>

            <div className="ascend-divider mx-5 mb-4 sm:mx-6" />
          </section>
        )}

        <section className="ascend-panel ascend-hud-corners mt-6">
          <div className="flex flex-col justify-between gap-4 border-b border-border px-6 py-5 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-3">
                <span className="ascend-micro-label">
                  Activity Feed
                </span>

                <span className="h-px w-10 bg-accent/60" />
              </div>

              <h2 className="mt-3 font-orbitron text-xl font-black uppercase tracking-tight text-foreground">
                Filtered Transactions
                <span className="ml-2 text-xs font-medium tracking-[0.12em] text-muted">
                  _05
                </span>
              </h2>

              <p className="mt-2 text-sm text-muted">
                Select any transaction to review or edit its details.
              </p>
            </div>

            <button
              type="button"
              onClick={
                handleOpenAddTransaction
              }
              disabled={
                isLoading ||
                isAccountsLoading ||
                isSaving
              }
              className="ascend-action disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span>
                + Add Transaction
              </span>

              <span className="text-xs">
                ›
              </span>
            </button>
          </div>

          {isLoading ? (
            <div className="flex min-h-48 items-center justify-center p-8 text-center">
              <div>
                <p className="ascend-micro-label">
                  Syncing
                </p>

                <p className="mt-3 text-sm text-muted">
                  Loading your transactions...
                </p>
              </div>
            </div>
          ) : filteredDatabaseTransactions.length ===
            0 ? (
            <div className="p-5 sm:p-6">
              <div className="flex min-h-[150px] items-center justify-center border border-border bg-surface-elevated/30 p-6 text-center">
                <div>
                  <p className="ascend-micro-label">
                    No Matching Data
                  </p>

                  <p className="mt-3 font-semibold text-foreground">
                    No transactions match these filters.
                  </p>

                  <p className="mt-2 text-sm text-muted">
                    Change the period, category, or transaction name to broaden the view.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div>
              <div className="hidden grid-cols-[42px_minmax(0,1.45fr)_minmax(130px,0.8fr)_minmax(130px,0.7fr)_160px] gap-4 border-b border-border px-6 py-3 sm:grid">
                <span className="ascend-panel-id">
                  ID
                </span>

                <span className="ascend-panel-id">
                  Transaction
                </span>

                <span className="ascend-panel-id">
                  Category
                </span>

                <span className="ascend-panel-id">
                  Date
                </span>

                <span className="ascend-panel-id w-[160px] justify-self-end pr-6 text-right">
                  Amount
                </span>
              </div>

              {filteredDatabaseTransactions.map(
                (
                  databaseTransaction,
                  index,
                ) => {
                  const transaction =
                    databaseTransactionToTransaction(
                      databaseTransaction,
                    );

                  const isIncome =
                    databaseTransaction.transaction_type ===
                    "income";

                  const isTransfer =
                    databaseTransaction.transaction_type ===
                    "transfer";

                  return (
                    <button
                      key={
                        databaseTransaction.id
                      }
                      type="button"
                      onClick={() =>
                        handleOpenEditTransaction(
                          databaseTransaction,
                        )
                      }
                      className="group grid w-full gap-2 border-b border-border px-6 py-5 text-left transition last:border-b-0 hover:bg-accent-subtle sm:grid-cols-[42px_minmax(0,1.45fr)_minmax(130px,0.8fr)_minmax(130px,0.7fr)_160px] sm:items-center sm:gap-4"
                    >
                      <span className="hidden font-orbitron text-[10px] tracking-[0.14em] text-muted sm:block">
                        {String(
                          index + 1,
                        ).padStart(
                          2,
                          "0",
                        )}
                      </span>

                      <div className="flex items-center gap-3">
                        <span
                          className={`h-1.5 w-1.5 shrink-0 ${
                            isTransfer
                              ? "bg-info"
                              : isIncome
                                ? "bg-positive"
                                : "bg-negative"
                          }`}
                        />

                        <p className="font-semibold text-foreground">
                          {
                            transaction.name
                          }
                        </p>
                      </div>

                      <p className="text-sm text-muted">
                        {
                          transaction.category
                        }
                      </p>

                      <p className="text-sm text-muted">
                        {
                          transaction.date
                        }
                      </p>

                      <div className="relative flex items-center justify-between gap-4 sm:w-[160px] sm:justify-self-end sm:justify-end">
                        <p
                          className={`w-full text-right font-semibold sm:pr-6 ${
                            isTransfer
                              ? "text-info"
                              : isIncome
                                ? "text-positive"
                                : "text-negative"
                          }`}
                        >
                          {isTransfer
                            ? `↔ ${transaction.amount}`
                            : transaction.amount}
                        </p>

                        <span className="text-lg text-accent opacity-0 transition group-hover:translate-x-1 group-hover:opacity-100 sm:absolute sm:right-0">
                          ›
                        </span>
                      </div>
                    </button>
                  );
                },
              )}
            </div>
          )}
        </section>
      </AppPageShell>

      <TransactionModal
        isOpen={
          isTransactionFormOpen
        }
        onClose={
          handleCloseTransactionModal
        }
        transactionName={
          transactionName
        }
        setTransactionName={
          setTransactionName
        }
        transactionAmount={
          transactionAmount
        }
        setTransactionAmount={
          setTransactionAmount
        }
        transactionCategory={
          transactionCategory
        }
        setTransactionCategory={
          setTransactionCategory
        }
        transactionDate={
          transactionDate
        }
        setTransactionDate={
          setTransactionDate
        }
        accounts={databaseAccounts.map(
          (account) => ({
            id: account.id,
            name: account.name,
          }),
        )}
        selectedAccountId={
          selectedAccountId
        }
        setSelectedAccountId={
          setSelectedAccountId
        }
        selectedToAccountId={
          selectedToAccountId
        }
        setSelectedToAccountId={
          setSelectedToAccountId
        }
        transactionType={
          transactionType
        }
        setTransactionType={
          setTransactionType
        }
        onSave={
          handleSaveTransaction
        }
        onDelete={
          handleDeleteTransaction
        }
        selectedTransaction={
          selectedTransaction
        }
      />
    </>
  );
}

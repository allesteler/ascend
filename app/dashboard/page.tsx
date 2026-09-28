"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import AccountGrid from "@/components/dashboard/AccountGrid";
import AccountModal from "@/components/dashboard/AccountModal";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import FinancialHealth from "@/components/dashboard/FinancialHealth";
import NetWorthCard from "@/components/dashboard/NetWorthCard";
import TopNavbar from "@/components/dashboard/TopNavbar";
import TransactionTable from "@/components/dashboard/TransactionTable";

import NetWorthHistoryChart from "@/components/dashboard/charts/NetWorthHistoryChart";
import SpendingByCategoryChart from "@/components/dashboard/charts/SpendingByCategoryChart";

import { useFinance } from "@/context/FinanceContext";

import {
  calculateNetWorth,
  type FinancialAccount,
} from "@/lib/finance";

import {
  createAccount,
  deleteAccount,
  getAccounts,
  updateAccount,
  type DatabaseAccount,
} from "@/lib/services/accounts";

import {
  getInvestmentAccounts,
  type DatabaseInvestmentAccount,
} from "@/lib/services/investmentAccounts";

import {
  getInvestments,
  type DatabaseInvestment,
} from "@/lib/services/investments";

import {
  getTransactions,
  type DatabaseTransaction,
} from "@/lib/services/transactions";

import {
  upsertNetWorthSnapshot,
} from "@/lib/services/netWorthSnapshots";

import { createClient } from "@/lib/supabase/client";

import {
  parseCurrencyString,
} from "@/lib/utils/financeFormatters";

import type { Transaction } from "@/types/Transaction";

type DashboardSource =
  | "accounts"
  | "investment accounts"
  | "investments"
  | "transactions";

function DashboardUnavailablePanel({
  title,
  description,
  className = "",
}: {
  title: string;
  description: string;
  className?: string;
}) {
  return (
    <section
      className={`ascend-panel px-5 py-5 ${className}`}
    >
      <p className="ascend-micro-label">
        Data Unavailable
      </p>
      <p className="mt-2 font-semibold text-foreground">
        {title}
      </p>
      <p className="mt-2 text-sm text-muted">
        {description}
      </p>
    </section>
  );
}

function databaseAccountToFinancialAccount(
  account: DatabaseAccount,
): FinancialAccount {
  return {
    name: account.name,
    type: account.account_type,
    balance: Number(account.balance),
    change:
      account.change_text ??
      "Recently updated",
  };
}

function databaseTransactionToTransaction(
  transaction: DatabaseTransaction,
): Transaction {
  const amount = Math.abs(
    Number(transaction.amount),
  );

  const formattedDate = new Date(
    `${transaction.transaction_date}T00:00:00`,
  ).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
  });

  const formattedCurrency =
    amount.toLocaleString("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  let formattedAmount: string;

  if (
    transaction.transaction_type ===
    "income"
  ) {
    formattedAmount = `+${formattedCurrency}`;
  } else if (
    transaction.transaction_type ===
    "expense"
  ) {
    formattedAmount = `-${formattedCurrency}`;
  } else {
    // Transfers are intentionally neutral.
    // This prevents them from being counted
    // as income or expenses.
    formattedAmount = formattedCurrency;
  }

  return {
    name: transaction.name,
    category: transaction.category,
    date: formattedDate,
    transactionDate:
      transaction.transaction_date,
    amount: formattedAmount,
    amountValue: amount,
    transactionType:
      transaction.transaction_type,
  };
}

export default function DashboardPage() {
  const {
    accounts,
    setAccounts,
    transactions,
    setTransactions,
  } = useFinance();

  const [
    databaseAccounts,
    setDatabaseAccounts,
  ] = useState<DatabaseAccount[]>([]);

  const [
    investmentAccounts,
    setInvestmentAccounts,
  ] = useState<
    DatabaseInvestmentAccount[]
  >([]);

  const [
    investments,
    setInvestments,
  ] = useState<DatabaseInvestment[]>([]);

  const [
    isDashboardLoading,
    setIsDashboardLoading,
  ] = useState(true);

  const [
    dashboardLoadError,
    setDashboardLoadError,
  ] = useState("");

  const [
    accountActionError,
    setAccountActionError,
  ] = useState("");

  const [
    failedDashboardSources,
    setFailedDashboardSources,
  ] = useState<DashboardSource[]>([]);

  const [
    isAccountFormOpen,
    setIsAccountFormOpen,
  ] = useState(false);

  const [
    selectedAccount,
    setSelectedAccount,
  ] =
    useState<FinancialAccount | null>(
      null,
    );

  const [
    selectedAccountId,
    setSelectedAccountId,
  ] = useState<string | null>(null);

  const [
    isAccountSaving,
    setIsAccountSaving,
  ] = useState(false);

  const [
    accountName,
    setAccountName,
  ] = useState("");

  const [
    accountType,
    setAccountType,
  ] =
    useState<"asset" | "debt">(
      "asset",
    );

  const [
    accountBalance,
    setAccountBalance,
  ] = useState("");

  const [
    accountChange,
    setAccountChange,
  ] = useState("");

  const syncedInvestmentAccounts =
    useMemo<FinancialAccount[]>(
      () =>
        investmentAccounts.map(
          (investmentAccount) => {
            const balance =
              investments
                .filter(
                  (investment) =>
                    investment.investment_account_id ===
                    investmentAccount.id,
                )
                .reduce(
                  (
                    total,
                    investment,
                  ) =>
                    total +
                    Number(
                      investment.current_value,
                    ),
                  0,
                );

            return {
              name: investmentAccount.name,
              type: "asset",
              balance,
              change:
                "Synced from Investments",
            };
          },
        ),
      [
        investmentAccounts,
        investments,
      ],
    );

  const unassignedInvestmentBalance =
    useMemo(
      () =>
        investments
          .filter(
            (investment) =>
              !investment.investment_account_id,
          )
          .reduce(
            (
              total,
              investment,
            ) =>
              total +
              Number(
                investment.current_value,
              ),
            0,
          ),
      [investments],
    );

  const dashboardAccounts =
    useMemo<FinancialAccount[]>(
      () => {
        const combined = [
          ...accounts,
          ...syncedInvestmentAccounts,
        ];

        if (
          unassignedInvestmentBalance >
          0
        ) {
          combined.push({
            name:
              "Unassigned Investments",
            type: "asset",
            balance:
              unassignedInvestmentBalance,
            change:
              "Assign holdings in Investments",
          });
        }

        return combined;
      },
      [
        accounts,
        syncedInvestmentAccounts,
        unassignedInvestmentBalance,
      ],
    );

  const netWorth =
    calculateNetWorth(
      dashboardAccounts,
    );

  const totalAssets =
    dashboardAccounts
      .filter(
        (account) =>
          account.type === "asset",
      )
      .reduce(
        (total, account) =>
          total + account.balance,
        0,
      );

  const totalDebt =
    dashboardAccounts
      .filter(
        (account) =>
          account.type === "debt",
      )
      .reduce(
        (total, account) =>
          total + account.balance,
        0,
      );

  const investmentValue =
    useMemo(
      () =>
        investments.reduce(
          (total, investment) =>
            total +
            Number(
              investment.current_value,
            ),
          0,
        ),
      [investments],
    );

  const balanceDataAvailable =
    !failedDashboardSources.some(
      (source) =>
        source === "accounts" ||
        source ===
          "investment accounts" ||
        source === "investments",
    );

  const transactionDataAvailable =
    !failedDashboardSources.includes(
      "transactions",
    );

  const loadDashboardData =
    useCallback(async () => {
      setDashboardLoadError("");
      setFailedDashboardSources([]);
      setIsDashboardLoading(true);

      try {
        const [
          accountsResult,
          investmentAccountsResult,
          investmentsResult,
          transactionsResult,
        ] =
          await Promise.allSettled([
            getAccounts(),
            getInvestmentAccounts(),
            getInvestments(),
            getTransactions(),
          ]);

        const failedSources:
          DashboardSource[] = [];

        if (
          accountsResult.status ===
          "fulfilled"
        ) {
          setDatabaseAccounts(
            accountsResult.value,
          );

          setAccounts(
            accountsResult.value.map(
              databaseAccountToFinancialAccount,
            ),
          );
        } else {
          failedSources.push(
            "accounts",
          );

          setDatabaseAccounts([]);
          setAccounts([]);

          console.error(
            "Failed to load accounts:",
            accountsResult.reason,
          );
        }

        if (
          investmentAccountsResult.status ===
          "fulfilled"
        ) {
          setInvestmentAccounts(
            investmentAccountsResult.value,
          );
        } else {
          failedSources.push(
            "investment accounts",
          );

          setInvestmentAccounts([]);

          console.error(
            "Failed to load investment accounts:",
            investmentAccountsResult.reason,
          );
        }

        if (
          investmentsResult.status ===
          "fulfilled"
        ) {
          setInvestments(
            investmentsResult.value,
          );
        } else {
          failedSources.push(
            "investments",
          );

          setInvestments([]);

          console.error(
            "Failed to load investments:",
            investmentsResult.reason,
          );
        }

        if (
          transactionsResult.status ===
          "fulfilled"
        ) {
          setTransactions(
            transactionsResult.value.map(
              databaseTransactionToTransaction,
            ),
          );
        } else {
          failedSources.push(
            "transactions",
          );

          setTransactions([]);

          console.error(
            "Failed to load transactions:",
            transactionsResult.reason,
          );
        }

        setFailedDashboardSources(
          failedSources,
        );

        if (failedSources.length > 0) {
          setDashboardLoadError(
            `Some dashboard data could not be loaded: ${failedSources.join(
              ", ",
            )}. Retry to sync the missing data.`,
          );
        }
      } catch (error) {
        console.error(
          "Unexpected dashboard loading error:",
          error,
        );

        setDatabaseAccounts([]);
        setAccounts([]);
        setInvestmentAccounts([]);
        setInvestments([]);
        setTransactions([]);

        setFailedDashboardSources([
          "accounts",
          "investment accounts",
          "investments",
          "transactions",
        ]);

        setDashboardLoadError(
          error instanceof Error
            ? error.message
            : "Could not load your dashboard.",
        );
      } finally {
        setIsDashboardLoading(
          false,
        );
      }
    }, [
      setAccounts,
      setTransactions,
    ]);

  useEffect(() => {
    const timeoutId =
      window.setTimeout(() => {
        void loadDashboardData();
      }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [loadDashboardData]);

  useEffect(() => {
    if (
      isDashboardLoading ||
      !balanceDataAvailable
    ) {
      return;
    }

    async function saveTodayNetWorthSnapshot() {
      try {
        await upsertNetWorthSnapshot({
          total_assets:
            totalAssets,
          total_debt:
            totalDebt,
          net_worth:
            netWorth,
        });
      } catch (error) {
        console.error(
          "Failed to save today's net worth snapshot:",
          error,
        );
      }
    }

    void saveTodayNetWorthSnapshot();
  }, [
    isDashboardLoading,
    balanceDataAvailable,
    totalAssets,
    totalDebt,
    netWorth,
  ]);

  function resetAccountForm() {
    setAccountName("");
    setAccountType("asset");
    setAccountBalance("");
    setAccountChange("");
    setSelectedAccount(null);
    setSelectedAccountId(null);
  }

  function handleOpenAddAccount() {
    setAccountActionError("");
    resetAccountForm();

    setIsAccountFormOpen(true);
  }

  function handleOpenEditAccount(
    account: FinancialAccount,
  ) {
    const accountIndex =
      accounts.findIndex(
        (manualAccount) =>
          manualAccount === account,
      );

    if (accountIndex === -1) {
      setAccountActionError(
        "Synced investment accounts are managed from the Investments page.",
      );
      return;
    }

    const databaseAccount =
      databaseAccounts[accountIndex];

    if (!databaseAccount) {
      setAccountActionError(
        "Could not identify this account in Supabase. Refresh the dashboard and try again.",
      );
      return;
    }

    setAccountActionError("");

    setSelectedAccount(account);

    setSelectedAccountId(
      databaseAccount.id,
    );

    setAccountName(
      databaseAccount.name,
    );

    setAccountType(
      databaseAccount.account_type,
    );

    setAccountBalance(
      Number(
        databaseAccount.balance,
      ).toString(),
    );

    setAccountChange(
      databaseAccount.change_text ??
        "",
    );

    setIsAccountFormOpen(true);
  }

  function handleCloseAccountModal() {
    if (isAccountSaving) {
      return;
    }

    setIsAccountFormOpen(false);

    resetAccountForm();
  }

  async function refreshManualAccounts() {
    const rows =
      await getAccounts();

    setDatabaseAccounts(rows);

    setAccounts(
      rows.map(
        databaseAccountToFinancialAccount,
      ),
    );
  }

  async function handleSaveAccount() {
    if (
      !accountName.trim() ||
      !accountBalance.trim() ||
      isAccountSaving
    ) {
      return;
    }

    const numericBalance =
      parseCurrencyString(
        accountBalance,
      );

    if (
      !Number.isFinite(
        numericBalance,
      ) ||
      numericBalance < 0
    ) {
      setAccountActionError(
        "Enter a valid account balance of $0 or more.",
      );
      return;
    }

    setIsAccountSaving(true);
    setAccountActionError("");

    try {
      if (selectedAccountId) {
        await updateAccount(
          selectedAccountId,
          {
            name:
              accountName.trim(),

            account_type:
              accountType,

            balance:
              Math.abs(
                numericBalance,
              ),

            change_text:
              accountChange.trim() ||
              "Recently updated",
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
            "You must be signed in to add an account.",
          );
        }

        await createAccount({
          user_id:
            userData.user.id,

          name:
            accountName.trim(),

          account_type:
            accountType,

          balance:
            Math.abs(
              numericBalance,
            ),

          change_text:
            accountChange.trim() ||
            "Recently added",
        });
      }

      await refreshManualAccounts();

      setIsAccountFormOpen(false);

      resetAccountForm();
    } catch (error) {
      console.error(
        "Failed to save account:",
        error,
      );

      setAccountActionError(
        error instanceof Error
          ? error.message
          : "Could not save your account.",
      );
    } finally {
      setIsAccountSaving(false);
    }
  }

  async function handleDeleteAccount() {
    if (
      !selectedAccountId ||
      !selectedAccount ||
      isAccountSaving
    ) {
      return;
    }

    const confirmed =
      window.confirm(
        `Are you sure you want to delete "${selectedAccount.name}"?`,
      );

    if (!confirmed) {
      return;
    }

    setIsAccountSaving(true);
    setAccountActionError("");

    try {
      await deleteAccount(
        selectedAccountId,
      );

      await refreshManualAccounts();

      setIsAccountFormOpen(false);

      resetAccountForm();
    } catch (error) {
      console.error(
        "Failed to delete account:",
        error,
      );

      setAccountActionError(
        error instanceof Error
          ? error.message
          : "Could not delete your account.",
      );
    } finally {
      setIsAccountSaving(false);
    }
  }


  return (
    <main className="min-h-screen text-foreground">
      <div className="relative mx-auto max-w-[1500px] px-5 py-6 md:px-8">
        <TopNavbar />

        <DashboardHeader />

        {dashboardLoadError && (
          <section className="ascend-panel-negative mt-6 px-5 py-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-negative">
                {dashboardLoadError}
              </p>

              <button
                type="button"
                onClick={() =>
                  void loadDashboardData()
                }
                disabled={isDashboardLoading}
                className="ascend-action-outline shrink-0 px-4 py-2 text-xs disabled:cursor-not-allowed disabled:opacity-50"
              >
                Retry Sync
              </button>
            </div>
          </section>
        )}

        {accountActionError && (
          <section className="ascend-panel-negative mt-6 px-5 py-4">
            <p className="text-sm text-negative">
              {accountActionError}
            </p>
          </section>
        )}

        {isDashboardLoading ? (
          <section className="ascend-panel mt-6 px-5 py-5">
            <p className="ascend-micro-label">
              Syncing Dashboard
            </p>

            <p className="mt-2 text-sm text-muted">
              Loading your accounts,
              investments, and
              transactions...
            </p>
          </section>
        ) : (
          <>
            {balanceDataAvailable ? (
              <AccountGrid
                accounts={
                  dashboardAccounts
                }
                onAddAccount={
                  handleOpenAddAccount
                }
                onEditAccount={
                  handleOpenEditAccount
                }
              />
            ) : (
              <DashboardUnavailablePanel
                title="Account overview unavailable"
                description="One or more account or investment sources did not load, so Ascend is hiding the combined account view until those sources sync successfully."
                className="mt-6"
              />
            )}

            <section className="mt-6 grid items-start gap-6 xl:grid-cols-[1.4fr_0.6fr]">
              {balanceDataAvailable ? (
                <NetWorthCard
                  netWorth={netWorth}
                  totalAssets={
                    totalAssets
                  }
                  totalDebt={
                    totalDebt
                  }
                />
              ) : (
                <DashboardUnavailablePanel
                  title="Net worth unavailable"
                  description="Net worth requires accounts, investment accounts, and holdings to load successfully."
                />
              )}

              {
                balanceDataAvailable &&
                transactionDataAvailable
              ? (
                <FinancialHealth
                  transactions={
                    transactions
                  }
                  totalAssets={
                    totalAssets
                  }
                  totalDebt={
                    totalDebt
                  }
                  investmentValue={
                    investmentValue
                  }
                />
              ) : (
                <DashboardUnavailablePanel
                  title="Financial health unavailable"
                  description="Financial health needs both balance data and transaction data to calculate a reliable score."
                />
              )}
            </section>

            {balanceDataAvailable ? (
              <NetWorthHistoryChart
                currentNetWorth={
                  netWorth
                }
              />
            ) : (
              <DashboardUnavailablePanel
                title="Net worth history paused"
                description="Historical snapshots are preserved, but the live point is hidden until the current balance data is complete."
                className="mt-6"
              />
            )}

            <section className="mt-6">
              {transactionDataAvailable ? (
                <SpendingByCategoryChart
                  transactions={
                    transactions
                  }
                />
              ) : (
                <DashboardUnavailablePanel
                  title="Spending analysis unavailable"
                  description="Transaction data did not load, so spending totals are hidden rather than showing an incorrect $0."
                />
              )}
            </section>

            {transactionDataAvailable ? (
              <TransactionTable
                transactions={
                  transactions
                }
              />
            ) : (
              <DashboardUnavailablePanel
                title="Recent transactions unavailable"
                description="Retry the dashboard sync to load your transaction history."
                className="mt-6"
              />
            )}
          </>
        )}
      </div>

      <AccountModal
        isOpen={
          isAccountFormOpen
        }
        onClose={
          handleCloseAccountModal
        }
        accountName={
          accountName
        }
        setAccountName={
          setAccountName
        }
        accountType={
          accountType
        }
        setAccountType={
          setAccountType
        }
        accountBalance={
          accountBalance
        }
        setAccountBalance={
          setAccountBalance
        }
        accountChange={
          accountChange
        }
        setAccountChange={
          setAccountChange
        }
        onSave={
          handleSaveAccount
        }
        onDelete={
          handleDeleteAccount
        }
        selectedAccount={
          selectedAccount
        }
      />
    </main>
  );
}
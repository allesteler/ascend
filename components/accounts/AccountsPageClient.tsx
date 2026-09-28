"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import AccountModal from "@/components/dashboard/AccountModal";
import AppPageShell from "@/components/Layout/AppPageShell";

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

import { createClient } from "@/lib/supabase/client";

import {
  formatCurrency,
  parseCurrencyString,
} from "@/lib/utils/financeFormatters";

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

type InvestmentAccountSummary = {
  id: string;
  name: string;
  accountType: string;
  balance: number;
  holdingCount: number;
  isUnassigned?: boolean;
};

type AccountsPageData = {
  accountRows: DatabaseAccount[];
  investmentAccountRows: DatabaseInvestmentAccount[];
  investmentRows: DatabaseInvestment[];
};

async function fetchAccountsPageData(): Promise<AccountsPageData> {
  const [
    accountRows,
    investmentAccountRows,
    investmentRows,
  ] = await Promise.all([
    getAccounts(),
    getInvestmentAccounts(),
    getInvestments(),
  ]);

  return {
    accountRows,
    investmentAccountRows,
    investmentRows,
  };
}

export default function AccountsPageClient() {
  const {
    accounts,
    setAccounts,
  } = useFinance();

  const [
    databaseAccounts,
    setDatabaseAccounts,
  ] = useState<DatabaseAccount[]>([]);

  const [
    investmentAccounts,
    setInvestmentAccounts,
  ] =
    useState<DatabaseInvestmentAccount[]>(
      [],
    );

  const [
    investments,
    setInvestments,
  ] = useState<DatabaseInvestment[]>([]);

  const [
    isLoading,
    setIsLoading,
  ] = useState(true);

  const [
    errorMessage,
    setErrorMessage,
  ] = useState("");

  const [
    isSaving,
    setIsSaving,
  ] = useState(false);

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
  ] =
    useState<string | null>(null);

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

  const investmentAccountSummaries =
    useMemo<InvestmentAccountSummary[]>(
      () => {
        const summaries: InvestmentAccountSummary[] =
          investmentAccounts.map(
            (investmentAccount) => {
              const accountHoldings =
                investments.filter(
                  (investment) =>
                    investment.investment_account_id ===
                    investmentAccount.id,
                );

              const balance =
                accountHoldings.reduce(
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
                id: investmentAccount.id,
                name:
                  investmentAccount.name,
                accountType:
                  investmentAccount.account_type,
                balance,
                holdingCount:
                  accountHoldings.length,
              };
            },
          );

        const unassignedHoldings =
          investments.filter(
            (investment) =>
              !investment.investment_account_id,
          );

        if (
          unassignedHoldings.length > 0
        ) {
          summaries.push({
            id: "unassigned-investments",
            name:
              "Unassigned Investments",
            accountType: "Unassigned",

            balance:
              unassignedHoldings.reduce(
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

            holdingCount:
              unassignedHoldings.length,

            isUnassigned: true,
          });
        }

        return summaries;
      },
      [
        investmentAccounts,
        investments,
      ],
    );

  const investmentAssets =
    investmentAccountSummaries.reduce(
      (total, account) =>
        total + account.balance,
      0,
    );

  const manualAssets =
    accounts
      .filter(
        (account) =>
          account.type === "asset",
      )
      .reduce(
        (total, account) =>
          total + account.balance,
        0,
      );

  const totalAssets =
    manualAssets +
    investmentAssets;

  const totalDebt =
    accounts
      .filter(
        (account) =>
          account.type === "debt",
      )
      .reduce(
        (total, account) =>
          total + account.balance,
        0,
      );

  const investmentFinancialAccounts =
    investmentAccountSummaries.map(
      (
        investmentAccount,
      ): FinancialAccount => ({
        name:
          investmentAccount.name,

        type: "asset",

        balance:
          investmentAccount.balance,

        change:
          "Synced from Investments",
      }),
    );

  const netWorth =
    calculateNetWorth([
      ...accounts,
      ...investmentFinancialAccounts,
    ]);

  const applyAccountsPageData =
    useCallback(
      (
        data: AccountsPageData,
      ) => {
        setDatabaseAccounts(
          data.accountRows,
        );

        setInvestmentAccounts(
          data.investmentAccountRows,
        );

        setInvestments(
          data.investmentRows,
        );

        setAccounts(
          data.accountRows.map(
            databaseAccountToFinancialAccount,
          ),
        );
      },
      [setAccounts],
    );

  const loadAccounts =
    useCallback(async () => {
      setErrorMessage("");
      setIsLoading(true);

      try {
        const data =
          await fetchAccountsPageData();

        applyAccountsPageData(
          data,
        );
      } catch (error) {
        console.error(
          "Failed to load accounts:",
          error,
        );

        setErrorMessage(
          "Could not load your accounts.",
        );
      } finally {
        setIsLoading(false);
      }
    }, [applyAccountsPageData]);

  useEffect(() => {
    let isCancelled = false;

    fetchAccountsPageData()
      .then((data) => {
        if (isCancelled) {
          return;
        }

        applyAccountsPageData(
          data,
        );
      })
      .catch((error) => {
        console.error(
          "Failed to load accounts:",
          error,
        );

        if (!isCancelled) {
          setErrorMessage(
            "Could not load your accounts.",
          );
        }
      })
      .finally(() => {
        if (!isCancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [applyAccountsPageData]);

  function resetAccountForm() {
    setAccountName("");
    setAccountType("asset");
    setAccountBalance("");
    setAccountChange("");

    setSelectedAccount(null);
    setSelectedAccountId(null);
  }

  function handleOpenAddAccount() {
    resetAccountForm();

    setIsAccountFormOpen(true);
  }

  function handleOpenEditAccount(
    databaseAccount: DatabaseAccount,
  ) {
    const account =
      databaseAccountToFinancialAccount(
        databaseAccount,
      );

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
    if (isSaving) {
      return;
    }

    setIsAccountFormOpen(false);

    resetAccountForm();
  }

  async function handleSaveAccount() {
    if (
      !accountName.trim() ||
      !accountBalance.trim()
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
      setErrorMessage(
        "Enter a valid account balance of $0 or more.",
      );

      return;
    }

    setIsSaving(true);
    setErrorMessage("");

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

      await loadAccounts();

      setIsAccountFormOpen(
        false,
      );

      resetAccountForm();
    } catch (error) {
      console.error(
        "Failed to save account:",
        error,
      );

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Could not save your account.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDeleteAccount() {
    if (
      !selectedAccountId ||
      !selectedAccount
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

    setIsSaving(true);
    setErrorMessage("");

    try {
      await deleteAccount(
        selectedAccountId,
      );

      await loadAccounts();

      setIsAccountFormOpen(
        false,
      );

      resetAccountForm();
    } catch (error) {
      console.error(
        "Failed to delete account:",
        error,
      );

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Could not delete your account.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <>
      <AppPageShell
        eyebrow="Account Management"
        title="Accounts"
        description="See where your money lives. Investment balances are synced automatically from your holdings."
      >
        {errorMessage && (
          <section className="ascend-panel-negative mb-6 px-5 py-4">
            <p className="text-sm text-negative">
              {errorMessage}
            </p>
          </section>
        )}

        {isLoading ? (
          <section className="ascend-panel ascend-hud-corners p-6">
            <div className="flex min-h-32 items-center justify-center text-center">
              <div>
                <p className="ascend-micro-label">
                  Syncing Accounts
                </p>

                <p className="mt-3 text-sm text-muted">
                  Calculating your assets,
                  debt, and net worth...
                </p>
              </div>
            </div>
          </section>
        ) : (
          <section className="grid gap-4 md:grid-cols-3">
            <div className="ascend-panel ascend-hud-corners p-5">
              <div className="flex items-start justify-between gap-4">
                <p className="ascend-micro-label">
                  Total Assets
                </p>

                <span className="ascend-panel-id">
                  01
                </span>
              </div>

              <p className="mt-4 text-3xl font-black tracking-tight text-positive">
                {formatCurrency(
                  totalAssets,
                )}
              </p>

              <p className="mt-3 text-xs uppercase tracking-[0.1em] text-muted">
                Includes synced investment
                holdings
              </p>
            </div>

            <div className="ascend-panel ascend-hud-corners p-5">
              <div className="flex items-start justify-between gap-4">
                <p className="ascend-micro-label">
                  Total Debt
                </p>

                <span className="ascend-panel-id">
                  02
                </span>
              </div>

              <p
                className={`mt-4 text-3xl font-black tracking-tight ${
                  totalDebt > 0
                    ? "text-negative"
                    : "text-foreground"
                }`}
              >
                {formatCurrency(
                  totalDebt,
                )}
              </p>

              <p className="mt-3 text-xs uppercase tracking-[0.1em] text-muted">
                Loans, cards, and
                liabilities
              </p>
            </div>

            <div className="ascend-panel ascend-hud-corners border-accent/40 p-5">
              <div className="flex items-start justify-between gap-4">
                <p className="ascend-micro-label">
                  Net Worth
                </p>

                <span className="ascend-panel-id text-accent">
                  03
                </span>
              </div>

              <p className="mt-4 text-3xl font-black tracking-tight text-foreground">
                {formatCurrency(
                  netWorth,
                )}
              </p>

              <p className="mt-3 text-xs uppercase tracking-[0.1em] text-muted">
                Total assets minus total
                debt
              </p>
            </div>
          </section>
        )}

        <section className="ascend-panel ascend-hud-corners mt-6">
          <div className="flex flex-col justify-between gap-4 border-b border-border px-6 py-5 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-3">
                <span className="ascend-micro-label">
                  Investments
                </span>

                <span className="h-px w-10 bg-accent/60" />
              </div>

              <h2 className="mt-3 font-orbitron text-xl font-black uppercase tracking-tight text-foreground">
                Connected Investment
                Accounts

                <span className="ml-2 text-xs font-medium tracking-[0.12em] text-muted">
                  _04
                </span>
              </h2>

              <p className="mt-2 max-w-2xl text-sm text-muted">
                These balances are
                calculated automatically
                from the holdings on your
                Investments page.
              </p>
            </div>

            <div className="text-left sm:text-right">
              <p className="ascend-panel-id">
                Total Investments
              </p>

              <p className="mt-2 font-orbitron text-xl font-bold text-positive">
                {formatCurrency(
                  investmentAssets,
                )}
              </p>
            </div>
          </div>

          {isLoading ? (
            <div className="flex min-h-48 items-center justify-center p-8 text-center">
              <div>
                <p className="ascend-micro-label">
                  Syncing
                </p>

                <p className="mt-3 text-sm text-muted">
                  Loading investment
                  accounts...
                </p>
              </div>
            </div>
          ) : investmentAccountSummaries.length ===
            0 ? (
            <div className="flex min-h-48 items-center justify-center p-8 text-center">
              <div>
                <p className="font-semibold text-foreground">
                  No investment accounts
                  yet
                </p>

                <p className="mt-2 max-w-md text-sm text-muted">
                  Create investment
                  accounts and assign
                  holdings on the
                  Investments page. Their
                  balances will appear
                  here automatically.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid gap-4 p-6 md:grid-cols-2 xl:grid-cols-3">
              {investmentAccountSummaries.map(
                (
                  investmentAccount,
                  index,
                ) => (
                  <div
                    key={
                      investmentAccount.id
                    }
                    className={`ascend-panel p-5 ${
                      investmentAccount.isUnassigned
                        ? "border-warning/50"
                        : ""
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p
                          className={`font-orbitron text-[10px] font-bold uppercase tracking-[0.16em] ${
                            investmentAccount.isUnassigned
                              ? "text-warning"
                              : "text-accent"
                          }`}
                        >
                          {
                            investmentAccount.accountType
                          }
                        </p>

                        <h3 className="mt-2 text-xl font-bold text-foreground">
                          {
                            investmentAccount.name
                          }
                        </h3>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="h-1.5 w-1.5 bg-accent shadow-[0_0_8px_var(--accent-glow)]" />

                        <span className="ascend-panel-id">
                          {String(
                            index + 1,
                          ).padStart(
                            2,
                            "0",
                          )}
                          {" // Synced"}
                        </span>
                      </div>
                    </div>

                    <p className="mt-5 text-3xl font-black tracking-tight text-foreground">
                      {formatCurrency(
                        investmentAccount.balance,
                      )}
                    </p>

                    <p className="mt-3 text-sm text-muted">
                      {
                        investmentAccount.holdingCount
                      }{" "}
                      {investmentAccount.holdingCount ===
                      1
                        ? "holding"
                        : "holdings"}
                      {" • "}
                      Managed in Investments
                    </p>

                    {investmentAccount.isUnassigned && (
                      <p className="mt-3 text-xs text-warning">
                        Assign these
                        holdings to an
                        investment account
                        for cleaner
                        tracking.
                      </p>
                    )}

                    <div className="ascend-divider mt-5" />
                  </div>
                ),
              )}
            </div>
          )}
        </section>

        <section className="ascend-panel ascend-hud-corners mt-6">
          <div className="flex flex-col justify-between gap-4 border-b border-border px-6 py-5 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-3">
                <span className="ascend-micro-label">
                  Banking & Debt
                </span>

                <span className="h-px w-10 bg-accent/60" />
              </div>

              <h2 className="mt-3 font-orbitron text-xl font-black uppercase tracking-tight text-foreground">
                Manual Accounts

                <span className="ml-2 text-xs font-medium tracking-[0.12em] text-muted">
                  _05
                </span>
              </h2>

              <p className="mt-2 max-w-2xl text-sm text-muted">
                Use these for checking,
                savings, cash, credit
                cards, loans, and other
                accounts that are not
                driven by investment
                holdings.
              </p>
            </div>

            <button
              type="button"
              onClick={
                handleOpenAddAccount
              }
              disabled={
                isLoading ||
                isSaving
              }
              className="ascend-action disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span>
                + Add Account
              </span>

              <span className="text-xs">
                ›
              </span>
            </button>
          </div>

          {isLoading ? (
            <div className="flex min-h-64 items-center justify-center p-8 text-center">
              <div>
                <p className="ascend-micro-label">
                  Syncing
                </p>

                <p className="mt-3 text-sm text-muted">
                  Loading your
                  accounts...
                </p>
              </div>
            </div>
          ) : databaseAccounts.length ===
            0 ? (
            <div className="flex min-h-64 items-center justify-center p-8 text-center">
              <div>
                <p className="font-semibold text-foreground">
                  No manual accounts yet
                </p>

                <p className="mt-2 text-sm text-muted">
                  Add checking, savings,
                  cash, or debt accounts
                  here.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid gap-4 p-6 md:grid-cols-2 xl:grid-cols-3">
              {databaseAccounts.map(
                (
                  databaseAccount,
                  index,
                ) => {
                  const isDebt =
                    databaseAccount.account_type ===
                    "debt";

                  return (
                    <button
                      key={
                        databaseAccount.id
                      }
                      type="button"
                      onClick={() =>
                        handleOpenEditAccount(
                          databaseAccount,
                        )
                      }
                      className={`ascend-panel group p-5 text-left ${
                        isDebt
                          ? "ascend-panel-negative"
                          : ""
                      }`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p
                            className={`font-orbitron text-[10px] font-bold uppercase tracking-[0.16em] ${
                              isDebt
                                ? "text-negative"
                                : "text-accent"
                            }`}
                          >
                            {isDebt
                              ? "Debt"
                              : "Asset"}
                          </p>

                          <h3 className="mt-2 text-xl font-bold text-foreground">
                            {
                              databaseAccount.name
                            }
                          </h3>
                        </div>

                        <span
                          className={`ascend-panel-id ${
                            isDebt
                              ? "text-negative"
                              : ""
                          }`}
                        >
                          {String(
                            index + 1,
                          ).padStart(
                            2,
                            "0",
                          )}
                          {" // Edit"}
                        </span>
                      </div>

                      <p
                        className={`mt-5 text-3xl font-black tracking-tight ${
                          isDebt
                            ? "text-negative"
                            : "text-foreground"
                        }`}
                      >
                        {formatCurrency(
                          Number(
                            databaseAccount.balance,
                          ),
                        )}
                      </p>

                      <p className="mt-3 text-sm text-muted">
                        {databaseAccount.change_text ??
                          "Recently updated"}
                      </p>

                      <div className="mt-5 flex items-center justify-between">
                        <span className="ascend-panel-id">
                          Manual Account
                        </span>

                        <span
                          className={`text-lg transition-transform duration-200 group-hover:translate-x-1 ${
                            isDebt
                              ? "text-negative"
                              : "text-accent"
                          }`}
                        >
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
    </>
  );
}
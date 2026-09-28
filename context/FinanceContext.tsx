"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import {
  getAccounts,
  type DatabaseAccount,
} from "@/lib/services/accounts";

import {
  getInvestments,
  type DatabaseInvestment,
} from "@/lib/services/investments";

import {
  getTransactions,
  type DatabaseTransaction,
} from "@/lib/services/transactions";

import { createClient } from "@/lib/supabase/client";

import type { FinancialAccount } from "@/lib/finance";

import type { Transaction } from "@/types/Transaction";

export type BudgetCategory = {
  name: string;
  limit: number;
};

export type SavingsGoal = {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
};

export type InvestmentHolding = {
  id: string;
  name: string;
  ticker: string;
  value: number;
  costBasis: number;
  shares: number | null;
  averagePurchasePrice: number | null;
  type:
    | "Stock"
    | "ETF"
    | "Crypto"
    | "Retirement"
    | "Cash";
};

const initialAccounts: FinancialAccount[] = [];
const initialTransactions: Transaction[] = [];
const initialBudgets: BudgetCategory[] = [];
const initialGoals: SavingsGoal[] = [];
const initialHoldings: InvestmentHolding[] = [];

type FinanceContextType = {
  isFinanceLoading: boolean;

  accounts: FinancialAccount[];
  setAccounts: React.Dispatch<
    React.SetStateAction<FinancialAccount[]>
  >;

  transactions: Transaction[];
  setTransactions: React.Dispatch<
    React.SetStateAction<Transaction[]>
  >;

  budgets: BudgetCategory[];
  setBudgets: React.Dispatch<
    React.SetStateAction<BudgetCategory[]>
  >;

  goals: SavingsGoal[];
  setGoals: React.Dispatch<
    React.SetStateAction<SavingsGoal[]>
  >;

  holdings: InvestmentHolding[];
  setHoldings: React.Dispatch<
    React.SetStateAction<InvestmentHolding[]>
  >;
};

const FinanceContext =
  createContext<FinanceContextType | null>(
    null,
  );

type FinanceProviderProps = {
  children: ReactNode;
};

function finiteNumber(
  value: unknown,
  fallback = 0,
) {
  const numericValue =
    Number(value);

  return Number.isFinite(
    numericValue,
  )
    ? numericValue
    : fallback;
}

function nullableFiniteNumber(
  value: unknown,
) {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return null;
  }

  const numericValue =
    Number(value);

  return Number.isFinite(
    numericValue,
  )
    ? numericValue
    : null;
}

function databaseAccountToFinancialAccount(
  account: DatabaseAccount,
): FinancialAccount {
  return {
    name: account.name,
    type: account.account_type,

    balance: finiteNumber(
      account.balance,
    ),

    change:
      account.change_text ??
      "Recently updated",
  };
}

function databaseTransactionToTransaction(
  transaction: DatabaseTransaction,
): Transaction {
  const amount =
    Math.abs(
      finiteNumber(
        transaction.amount,
      ),
    );

  const formattedDate =
    new Date(
      `${transaction.transaction_date}T00:00:00`,
    ).toLocaleDateString(
      "en-US",
      {
        month: "long",
        day: "numeric",
      },
    );

  const formattedCurrency =
    amount.toLocaleString(
      "en-US",
      {
        style: "currency",
        currency: "USD",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      },
    );

  let formattedAmount: string;

  if (
    transaction.transaction_type ===
    "income"
  ) {
    formattedAmount =
      `+${formattedCurrency}`;
  } else if (
    transaction.transaction_type ===
    "expense"
  ) {
    formattedAmount =
      `-${formattedCurrency}`;
  } else {
    formattedAmount =
      formattedCurrency;
  }

  return {
    name: transaction.name,

    category:
      transaction.category,

    date: formattedDate,

    transactionDate:
      transaction.transaction_date,

    amount: formattedAmount,

    amountValue: amount,

    transactionType:
      transaction.transaction_type,
  };
}

function databaseInvestmentToHolding(
  investment: DatabaseInvestment,
): InvestmentHolding {
  return {
    id: investment.id,

    name: investment.name,

    ticker:
      investment.ticker ?? "",

    value: finiteNumber(
      investment.current_value,
    ),

    costBasis: finiteNumber(
      investment.cost_basis,
    ),

    shares:
      nullableFiniteNumber(
        investment.shares,
      ),

    averagePurchasePrice:
      nullableFiniteNumber(
        investment.average_purchase_price,
      ),

    type:
      investment.investment_type,
  };
}

export function FinanceProvider({
  children,
}: FinanceProviderProps) {
  const [
    isFinanceLoading,
    setIsFinanceLoading,
  ] = useState(true);

  const [
    accounts,
    setAccounts,
  ] =
    useState<FinancialAccount[]>(
      initialAccounts,
    );

  const [
    transactions,
    setTransactions,
  ] =
    useState<Transaction[]>(
      initialTransactions,
    );

  const [
    budgets,
    setBudgets,
  ] =
    useState<BudgetCategory[]>(
      initialBudgets,
    );

  const [
    goals,
    setGoals,
  ] =
    useState<SavingsGoal[]>(
      initialGoals,
    );

  const [
    holdings,
    setHoldings,
  ] =
    useState<InvestmentHolding[]>(
      initialHoldings,
    );

  /*
   * Keeps track of which user's
   * finance data is currently loaded.
   */
  const activeUserIdRef =
    useRef<string | null>(
      null,
    );

  /*
   * Prevents an older async request
   * from overwriting a newer request.
   */
  const loadVersionRef =
    useRef(0);

  useEffect(() => {
    const supabase =
      createClient();

    let isCancelled = false;

    function clearFinanceState() {
      activeUserIdRef.current =
        null;

      setAccounts([]);
      setTransactions([]);
      setBudgets([]);
      setGoals([]);
      setHoldings([]);
    }

    async function loadFinanceData(
      userId: string,
      showLoading = false,
    ) {
      const loadVersion =
        ++loadVersionRef.current;

      if (showLoading) {
        setIsFinanceLoading(true);
      }

      const [
        accountsResult,
        transactionsResult,
        investmentsResult,
      ] =
        await Promise.allSettled([
          getAccounts(),
          getTransactions(),
          getInvestments(),
        ]);

      /*
       * Ignore stale requests.
       */
      if (
        isCancelled ||
        loadVersion !==
          loadVersionRef.current ||
        activeUserIdRef.current !==
          userId
      ) {
        return;
      }

      /*
       * ACCOUNTS
       */
      if (
        accountsResult.status ===
        "fulfilled"
      ) {
        setAccounts(
          accountsResult.value.map(
            databaseAccountToFinancialAccount,
          ),
        );
      } else {
        setAccounts([]);

        console.error(
          "FinanceProvider failed to load accounts:",
          accountsResult.reason,
        );
      }

      /*
       * TRANSACTIONS
       */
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
        setTransactions([]);

        console.error(
          "FinanceProvider failed to load transactions:",
          transactionsResult.reason,
        );
      }

      /*
       * INVESTMENTS
       */
      if (
        investmentsResult.status ===
        "fulfilled"
      ) {
        setHoldings(
          investmentsResult.value.map(
            databaseInvestmentToHolding,
          ),
        );
      } else {
        setHoldings([]);

        console.error(
          "FinanceProvider failed to load investments:",
          investmentsResult.reason,
        );
      }

      /*
       * Any current-user load can finish
       * the initial loading state.
       *
       * This is intentionally not limited
       * to showLoading === true because a
       * newer silent refresh can supersede
       * the original initial request.
       */
      setIsFinanceLoading(false);
    }

    async function initializeFinanceData() {
      const {
        data: userData,
        error: userError,
      } =
        await supabase.auth.getUser();

      if (isCancelled) {
        return;
      }

      if (
        userError ||
        !userData.user
      ) {
        loadVersionRef.current += 1;

        clearFinanceState();
        setIsFinanceLoading(false);

        return;
      }

      activeUserIdRef.current =
        userData.user.id;

      void loadFinanceData(
        userData.user.id,
        true,
      );
    }

    void initializeFinanceData();

    const {
      data: authListener,
    } =
      supabase.auth.onAuthStateChange(
        (event, session) => {
          if (isCancelled) {
            return;
          }

          /*
           * initializeFinanceData()
           * handles the initial session.
           */
          if (
            event ===
            "INITIAL_SESSION"
          ) {
            return;
          }

          /*
           * User signed out.
           */
          if (!session?.user) {
            loadVersionRef.current += 1;

            clearFinanceState();
            setIsFinanceLoading(false);

            return;
          }

          const nextUserId =
            session.user.id;

          /*
           * Supabase can emit SIGNED_IN
           * again when the browser tab
           * regains focus.
           *
           * If this is still the same
           * user, keep the current data
           * visible and refresh silently.
           */
          if (
            activeUserIdRef.current ===
            nextUserId
          ) {
            if (
              event === "SIGNED_IN" ||
              event ===
                "TOKEN_REFRESHED" ||
              event ===
                "USER_UPDATED"
            ) {
              window.setTimeout(() => {
                if (
                  !isCancelled &&
                  activeUserIdRef.current ===
                    nextUserId
                ) {
                  void loadFinanceData(
                    nextUserId,
                  );
                }
              }, 0);
            }

            return;
          }

          /*
           * A genuinely different user
           * authenticated.
           *
           * Clear the previous user's
           * financial information before
           * loading the new user's data.
           */
          loadVersionRef.current += 1;

          setAccounts([]);
          setTransactions([]);
          setBudgets([]);
          setGoals([]);
          setHoldings([]);

          setIsFinanceLoading(true);

          activeUserIdRef.current =
            nextUserId;

          window.setTimeout(() => {
            if (
              !isCancelled &&
              activeUserIdRef.current ===
                nextUserId
            ) {
              void loadFinanceData(
                nextUserId,
                true,
              );
            }
          }, 0);
        },
      );

    return () => {
      isCancelled = true;

      loadVersionRef.current += 1;

      authListener.subscription.unsubscribe();
    };
  }, []);

  return (
    <FinanceContext.Provider
      value={{
        isFinanceLoading,

        accounts,
        setAccounts,

        transactions,
        setTransactions,

        budgets,
        setBudgets,

        goals,
        setGoals,

        holdings,
        setHoldings,
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
}

export function useFinance() {
  const context =
    useContext(
      FinanceContext,
    );

  if (!context) {
    throw new Error(
      "useFinance must be used inside FinanceProvider",
    );
  }

  return context;
}
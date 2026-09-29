"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import AppPageShell from "@/components/Layout/AppPageShell";

import {
  useFinance,
  type InvestmentHolding,
} from "@/context/FinanceContext";

import {
  createInvestment,
  deleteInvestment,
  getInvestments,
  updateInvestment,
  type DatabaseInvestment,
  type InvestmentType,
} from "@/lib/services/investments";

import {
  createInvestmentAccount,
  deleteInvestmentAccount,
  getInvestmentAccounts,
  type DatabaseInvestmentAccount,
  type InvestmentAccountType,
} from "@/lib/services/investmentAccounts";

import { createClient } from "@/lib/supabase/client";

import {
  formatCurrency,
  parseCurrencyString,
} from "@/lib/utils/financeFormatters";

type MarketPricesResponse = {
  prices?: Record<string, number>;
  failedSymbols?: string[];
  error?: string;
};

type AllocationView =
  | "account"
  | "asset"
  | "holding";

const donutPalette = [
  "#f59e0b", // amber
  "#22d3ee", // cyan
  "#10e89a", // Ascend emerald
  "#6366f1", // indigo
  "#14b8a6", // teal
  "#38bdf8", // sky
  "#84cc16", // lime
  "#a78bfa", // violet
  "#94a3b8", // slate
];

function SelectChevron() {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 font-orbitron text-[10px] text-muted"
    >
      ⌄
    </span>
  );
}

function databaseInvestmentToHolding(
  investment: DatabaseInvestment,
): InvestmentHolding {
  return {
    id: investment.id,
    name: investment.name,
    ticker: investment.ticker,

    value: Number(
      investment.current_value,
    ),

    costBasis: Number(
      investment.cost_basis,
    ),

    shares:
      investment.shares === null
        ? null
        : Number(
            investment.shares,
          ),

    averagePurchasePrice:
      investment.average_purchase_price === null
        ? null
        : Number(
            investment.average_purchase_price,
          ),

    type:
      investment.investment_type,
  };
}

function usesShareTracking(
  type: InvestmentType,
) {
  return (
    type === "Stock" ||
    type === "ETF"
  );
}

function getErrorMessage(
  error: unknown,
  fallback: string,
) {
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error
  ) {
    return String(
      (
        error as {
          message: unknown;
        }
      ).message,
    );
  }

  if (error instanceof Error) {
    return error.message;
  }

  return fallback;
}

export default function InvestmentsPageClient() {
  const {
    holdings,
    setHoldings,
  } = useFinance();

  const [
    databaseInvestments,
    setDatabaseInvestments,
  ] =
    useState<
      DatabaseInvestment[]
    >([]);

  const [
    investmentAccounts,
    setInvestmentAccounts,
  ] =
    useState<
      DatabaseInvestmentAccount[]
    >([]);

  const [
    accountName,
    setAccountName,
  ] = useState("");

  const [
    accountType,
    setAccountType,
  ] =
    useState<InvestmentAccountType>(
      "Individual Brokerage",
    );

  const [
    selectedInvestmentAccountId,
    setSelectedInvestmentAccountId,
  ] = useState("");

  const [
    editingInvestmentAccountId,
    setEditingInvestmentAccountId,
  ] = useState("");

  const [
    isLoading,
    setIsLoading,
  ] = useState(true);

  const [
    isInvestmentAccountsLoading,
    setIsInvestmentAccountsLoading,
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
    pendingAccountDeletion,
    setPendingAccountDeletion,
  ] =
    useState<DatabaseInvestmentAccount | null>(
      null,
    );

  const [
    isUpdatingPrices,
    setIsUpdatingPrices,
  ] = useState(false);

  const [
    updatingInvestmentId,
    setUpdatingInvestmentId,
  ] = useState<string | null>(
    null,
  );

  const [
    lastUpdated,
    setLastUpdated,
  ] =
    useState<Date | null>(
      null,
    );

  const [
    priceUpdateMessage,
    setPriceUpdateMessage,
  ] = useState("");

  const [
    allocationView,
    setAllocationView,
  ] =
    useState<AllocationView>(
      "account",
    );

  const [
    selectedAllocationLabel,
    setSelectedAllocationLabel,
  ] = useState<string | null>(
    null,
  );

  const [
    hoveredAllocationLabel,
    setHoveredAllocationLabel,
  ] = useState<string | null>(
    null,
  );

  const [
    isPortfolioMotionPaused,
    setIsPortfolioMotionPaused,
  ] = useState(false);

  const [
    name,
    setName,
  ] = useState("");

  const [
    ticker,
    setTicker,
  ] = useState("");

  const [
    type,
    setType,
  ] =
    useState<InvestmentType>(
      "Stock",
    );

  const [
    shares,
    setShares,
  ] = useState("");

  const [
    averagePurchasePrice,
    setAveragePurchasePrice,
  ] = useState("");

  const [
    manualValue,
    setManualValue,
  ] = useState("");

  const [
    manualCostBasis,
    setManualCostBasis,
  ] = useState("");

  const [
    editingInvestmentId,
    setEditingInvestmentId,
  ] =
    useState<string | null>(
      null,
    );

  const [
    editingName,
    setEditingName,
  ] = useState("");

  const [
    editingTicker,
    setEditingTicker,
  ] = useState("");

  const [
    editingType,
    setEditingType,
  ] =
    useState<InvestmentType>(
      "Stock",
    );

  const [
    editingShares,
    setEditingShares,
  ] = useState("");

  const [
    editingAveragePurchasePrice,
    setEditingAveragePurchasePrice,
  ] = useState("");

  const [
    editingValue,
    setEditingValue,
  ] = useState("");

  const [
    editingCostBasis,
    setEditingCostBasis,
  ] = useState("");

  const isPortfolioLoading =
    isLoading ||
    isInvestmentAccountsLoading;

  const totalValue =
    holdings.reduce(
      (
        total,
        holding,
      ) =>
        total +
        holding.value,
      0,
    );

  const totalCostBasis =
    holdings.reduce(
      (
        total,
        holding,
      ) =>
        total +
        holding.costBasis,
      0,
    );

  const totalGain =
    totalValue -
    totalCostBasis;

  const totalGainPercent =
    totalCostBasis > 0
      ? (totalGain /
          totalCostBasis) *
        100
      : 0;

  const allocation = useMemo(() => {
    const items: {
      label: string;
      amount: number;
    }[] = [];

    if (allocationView === "account") {
      for (const account of investmentAccounts) {
        const amount =
          databaseInvestments
            .filter(
              (investment) =>
                investment.investment_account_id ===
                account.id,
            )
            .reduce(
              (sum, investment) =>
                sum +
                Number(
                  investment.current_value,
                ),
              0,
            );

        if (amount > 0) {
          items.push({
            label: account.name,
            amount,
          });
        }
      }

      const unassignedAmount =
        databaseInvestments
          .filter(
            (investment) =>
              !investment.investment_account_id,
          )
          .reduce(
            (sum, investment) =>
              sum +
              Number(
                investment.current_value,
              ),
            0,
          );

      if (unassignedAmount > 0) {
        items.push({
          label: "Unassigned",
          amount:
            unassignedAmount,
        });
      }
    }

    if (allocationView === "asset") {
      const totals =
        holdings.reduce<
          Record<string, number>
        >(
          (
            result,
            holding,
          ) => {
            result[
              holding.type
            ] =
              (result[
                holding.type
              ] ?? 0) +
              holding.value;

            return result;
          },
          {},
        );

      for (
        const [
          label,
          amount,
        ] of Object.entries(
          totals,
        )
      ) {
        if (amount > 0) {
          items.push({
            label,
            amount,
          });
        }
      }
    }

    if (allocationView === "holding") {
      for (
        const investment of databaseInvestments
      ) {
        const amount =
          Number(
            investment.current_value,
          );

        if (amount > 0) {
          items.push({
            label:
              investment.ticker ||
              investment.name,
            amount,
          });
        }
      }
    }

    const allocationTotal =
      items.reduce(
        (sum, item) =>
          sum + item.amount,
        0,
      );

    const colorKeys = [
      ...new Set(
        items
          .map((item) => item.label)
          .sort((a, b) =>
            a.localeCompare(b),
          ),
      ),
    ];

    const colorByLabel =
      new Map<string, string>(
        colorKeys.map(
          (label, index) => [
            label,
            donutPalette[
              index %
                donutPalette.length
            ],
          ],
        ),
      );

    return items
      .map((item) => ({
        ...item,
        percentage:
          allocationTotal > 0
            ? (item.amount /
                allocationTotal) *
              100
            : 0,
        color:
          colorByLabel.get(
            item.label,
          ) ?? donutPalette[0],
      }))
      .sort(
        (a, b) =>
          b.amount -
          a.amount,
      );
  }, [
    allocationView,
    investmentAccounts,
    databaseInvestments,
    holdings,
  ]);

  const activeAllocationLabel =
    hoveredAllocationLabel ??
    selectedAllocationLabel;

  const donutSegments =
    useMemo(() => {
      let offset = 0;

      return allocation.map(
        (item) => {
          const segment = {
            ...item,
            offset,
          };

          offset += item.percentage;

          return segment;
        },
      );
    }, [allocation]);

  const activeAllocationColor =
    activeAllocationLabel
      ? allocation.find(
          (item) =>
            item.label ===
            activeAllocationLabel,
        )?.color ?? "#10e89a"
      : "#10e89a";

  const loadInvestments =
    useCallback(
      async () => {
        try {
          setErrorMessage(
            "",
          );

          const rows =
            await getInvestments();

          setDatabaseInvestments(
            rows,
          );

          const latestMarketUpdate =
            rows
              .map(
                (investment) =>
                  investment.market_updated_at,
              )
              .filter(
                (
                  value,
                ): value is string =>
                  Boolean(value),
              )
              .sort()
              .at(-1);

          setLastUpdated(
            latestMarketUpdate
              ? new Date(
                  latestMarketUpdate,
                )
              : null,
          );

          setHoldings(
            rows.map(
              databaseInvestmentToHolding,
            ),
          );
        } catch (error) {
          console.error(
            "Failed to load investments:",
            error,
          );

          setErrorMessage(
            getErrorMessage(
              error,
              "Could not load your investments.",
            ),
          );
        } finally {
          setIsLoading(
            false,
          );
        }
      },
      [setHoldings],
    );

  const loadInvestmentAccounts =
    useCallback(
      async () => {
        try {
          const rows =
            await getInvestmentAccounts();

          setInvestmentAccounts(
            rows,
          );
        } catch (error) {
          console.error(
            "Failed to load investment accounts:",
            error,
          );

          setErrorMessage(
            getErrorMessage(
              error,
              "Could not load your investment accounts.",
            ),
          );
        } finally {
          setIsInvestmentAccountsLoading(
            false,
          );
        }
      },
      [],
    );

  useEffect(() => {
    const timeoutId =
      window.setTimeout(() => {
        void loadInvestments();
        void loadInvestmentAccounts();
      }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [
    loadInvestments,
    loadInvestmentAccounts,
  ]);

  async function handleAddInvestmentAccount() {
    if (!accountName.trim()) {
      setErrorMessage(
        "Enter an investment account name.",
      );
      return;
    }

    setIsSaving(true);
    setErrorMessage("");

    try {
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
          "You must be signed in to add an investment account.",
        );
      }

      const created =
        await createInvestmentAccount(
          {
            user_id:
              userData.user.id,
            name:
              accountName.trim(),
            account_type:
              accountType,
          },
        );

      await loadInvestmentAccounts();

      setSelectedInvestmentAccountId(
        created.id,
      );

      setAccountName("");
      setAccountType(
        "Individual Brokerage",
      );
    } catch (error) {
      console.error(
        "Failed to create investment account:",
        error,
      );

      setErrorMessage(
        getErrorMessage(
          error,
          "Could not create your investment account.",
        ),
      );
    } finally {
      setIsSaving(false);
    }
  }

  function handleDeleteInvestmentAccount(
    account: DatabaseInvestmentAccount,
  ) {
    setErrorMessage("");
    setPendingAccountDeletion(
      account,
    );
  }

  function closeAccountDeleteDialog() {
    if (isSaving) {
      return;
    }

    setPendingAccountDeletion(
      null,
    );
  }

  function handleManageHoldingsManually() {
    const account =
      pendingAccountDeletion;

    setPendingAccountDeletion(
      null,
    );

    if (!account) {
      return;
    }

    window.setTimeout(() => {
      document
        .getElementById(
          "investment-holdings-section",
        )
        ?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
    }, 0);
  }

  async function confirmDeleteInvestmentAccount(
    deleteHoldings: boolean,
  ) {
    const account =
      pendingAccountDeletion;

    if (!account || isSaving) {
      return;
    }

    const linkedHoldings =
      databaseInvestments.filter(
        (investment) =>
          investment.investment_account_id ===
          account.id,
      );

    if (
      linkedHoldings.length > 0 &&
      !deleteHoldings
    ) {
      return;
    }

    setIsSaving(true);
    setErrorMessage("");

    try {
      if (deleteHoldings) {
        for (
          const investment
          of linkedHoldings
        ) {
          await deleteInvestment(
            investment.id,
          );
        }
      }

      await deleteInvestmentAccount(
        account.id,
      );

      if (
        selectedInvestmentAccountId ===
        account.id
      ) {
        setSelectedInvestmentAccountId(
          "",
        );
      }

      if (
        editingInvestmentAccountId ===
        account.id
      ) {
        setEditingInvestmentAccountId(
          "",
        );
      }

      if (
        editingInvestmentId &&
        linkedHoldings.some(
          (investment) =>
            investment.id ===
            editingInvestmentId,
        )
      ) {
        handleCancelEdit();
      }

      setPendingAccountDeletion(
        null,
      );

      await Promise.all([
        loadInvestments(),
        loadInvestmentAccounts(),
      ]);
    } catch (error) {
      console.error(
        "Failed to delete investment account:",
        error,
      );

      setErrorMessage(
        getErrorMessage(
          error,
          deleteHoldings
            ? "Could not delete the investment account and its holdings."
            : "Could not delete your investment account.",
        ),
      );

      await Promise.allSettled([
        loadInvestments(),
        loadInvestmentAccounts(),
      ]);
    } finally {
      setIsSaving(false);
    }
  }

  function resetAddForm() {
    setName("");
    setTicker("");
    setType("Stock");
    setShares("");

    setAveragePurchasePrice(
      "",
    );

    setManualValue("");
    setManualCostBasis("");
  }

  async function handleAddHolding() {
    if (!name.trim()) {
      setErrorMessage(
        "Enter a holding name.",
      );

      return;
    }

    setIsSaving(true);

    setErrorMessage("");

    setPriceUpdateMessage(
      "",
    );

    try {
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
          "You must be signed in to add an investment.",
        );
      }

      if (
        usesShareTracking(
          type,
        )
      ) {
        if (
          !ticker.trim() ||
          !shares.trim() ||
          !averagePurchasePrice.trim()
        ) {
          throw new Error(
            "Enter a ticker, number of shares, and average purchase price.",
          );
        }

        const numericShares =
          parseCurrencyString(
            shares,
          );

        const numericAveragePrice =
          parseCurrencyString(
            averagePurchasePrice,
          );

        if (
          !Number.isFinite(
            numericShares,
          ) ||
          numericShares <= 0
        ) {
          throw new Error(
            "Shares must be a valid number greater than zero.",
          );
        }

        if (
          !Number.isFinite(
            numericAveragePrice,
          ) ||
          numericAveragePrice <
            0
        ) {
          throw new Error(
            "Average purchase price must be a valid number of zero or more.",
          );
        }

        const calculatedCostBasis =
          numericShares *
          numericAveragePrice;

        await createInvestment(
          {
            user_id:
              userData
                .user.id,

            name:
              name.trim(),

            ticker:
              ticker
                .trim()
                .toUpperCase(),

            current_value:
              calculatedCostBasis,

            cost_basis:
              calculatedCostBasis,

            investment_type:
              type,

            shares:
              numericShares,

            average_purchase_price:
              numericAveragePrice,

            investment_account_id:
              selectedInvestmentAccountId ||
              null,
          },
        );
      } else {
        if (
          !manualValue.trim()
        ) {
          throw new Error(
            "Enter the current value.",
          );
        }

        const numericValue =
          parseCurrencyString(
            manualValue,
          );

        const numericCostBasis =
          manualCostBasis.trim()
            ? parseCurrencyString(
                manualCostBasis,
              )
            : numericValue;

        if (
          !Number.isFinite(
            numericValue,
          ) ||
          !Number.isFinite(
            numericCostBasis,
          ) ||
          numericValue < 0 ||
          numericCostBasis < 0
        ) {
          throw new Error(
            "Current value and cost basis must be valid numbers of zero or more.",
          );
        }

        await createInvestment(
          {
            user_id:
              userData
                .user.id,

            name:
              name.trim(),

            ticker:
              ticker
                .trim()
                .toUpperCase(),

            current_value:
              numericValue,

            cost_basis:
              numericCostBasis,

            investment_type:
              type,

            shares:
              null,

            average_purchase_price:
              null,

            investment_account_id:
              selectedInvestmentAccountId ||
              null,
          },
        );
      }

      await loadInvestments();

      resetAddForm();
    } catch (error) {
      console.error(
        "Failed to create investment:",
        error,
      );

      setErrorMessage(
        getErrorMessage(
          error,
          "Could not create your investment.",
        ),
      );
    } finally {
      setIsSaving(false);
    }
  }

  function handleStartEdit(
    investment:
      DatabaseInvestment,
  ) {
    setEditingInvestmentId(
      investment.id,
    );

    setEditingName(
      investment.name,
    );

    setEditingTicker(
      investment.ticker,
    );

    setEditingType(
      investment.investment_type,
    );

    setEditingInvestmentAccountId(
      investment.investment_account_id ??
      "",
    );

    setEditingShares(
      investment.shares ===
        null
        ? ""
        : Number(
            investment.shares,
          ).toString(),
    );

    setEditingAveragePurchasePrice(
      investment.average_purchase_price ===
        null
        ? ""
        : Number(
            investment.average_purchase_price,
          ).toString(),
    );

    setEditingValue(
      Number(
        investment.current_value,
      ).toString(),
    );

    setEditingCostBasis(
      Number(
        investment.cost_basis,
      ).toString(),
    );
  }

  function handleCancelEdit() {
    setEditingInvestmentId(
      null,
    );

    setEditingName("");

    setEditingTicker("");

    setEditingType(
      "Stock",
    );

    setEditingInvestmentAccountId(
      "",
    );

    setEditingShares(
      "",
    );

    setEditingAveragePurchasePrice(
      "",
    );

    setEditingValue("");

    setEditingCostBasis(
      "",
    );
  }

  async function handleSaveEdit() {
    if (
      !editingInvestmentId ||
      !editingName.trim()
    ) {
      return;
    }

    setIsSaving(true);

    setErrorMessage("");

    setPriceUpdateMessage(
      "",
    );

    try {
      if (
        usesShareTracking(
          editingType,
        )
      ) {
        if (
          !editingTicker.trim() ||
          !editingShares.trim() ||
          !editingAveragePurchasePrice.trim()
        ) {
          throw new Error(
            "Enter a ticker, shares, and average purchase price.",
          );
        }

        const numericShares =
          parseCurrencyString(
            editingShares,
          );

        const numericAveragePrice =
          parseCurrencyString(
            editingAveragePurchasePrice,
          );

        if (
          !Number.isFinite(
            numericShares,
          ) ||
          numericShares <= 0
        ) {
          throw new Error(
            "Shares must be a valid number greater than zero.",
          );
        }

        if (
          !Number.isFinite(
            numericAveragePrice,
          ) ||
          numericAveragePrice <
            0
        ) {
          throw new Error(
            "Average purchase price must be a valid number of zero or more.",
          );
        }

        const calculatedCostBasis =
          numericShares *
          numericAveragePrice;

        const existingInvestment =
          databaseInvestments.find(
            (investment) =>
              investment.id ===
              editingInvestmentId,
          );

        const existingShares =
          existingInvestment?.shares ===
          null ||
          existingInvestment?.shares ===
          undefined
            ? 0
            : Number(
                existingInvestment.shares,
              );

        const existingCurrentValue =
          existingInvestment
            ? Number(
                existingInvestment.current_value,
              )
            : 0;

        const impliedMarketPrice =
          Number.isFinite(
            existingShares,
          ) &&
          existingShares > 0 &&
          Number.isFinite(
            existingCurrentValue,
          )
            ? existingCurrentValue /
              existingShares
            : null;

        const preservedCurrentValue =
          impliedMarketPrice !== null
            ? numericShares *
              impliedMarketPrice
            : calculatedCostBasis;

        await updateInvestment(
          editingInvestmentId,
          {
            name:
              editingName.trim(),

            ticker:
              editingTicker
                .trim()
                .toUpperCase(),

            investment_type:
              editingType,

            shares:
              numericShares,

            average_purchase_price:
              numericAveragePrice,

            cost_basis:
              calculatedCostBasis,

            current_value:
              preservedCurrentValue,

            investment_account_id:
              editingInvestmentAccountId ||
              null,
          },
        );
      } else {
        const numericValue =
          parseCurrencyString(
            editingValue,
          );

        const numericCostBasis =
          parseCurrencyString(
            editingCostBasis,
          );

        if (
          !Number.isFinite(
            numericValue,
          ) ||
          !Number.isFinite(
            numericCostBasis,
          ) ||
          numericValue < 0 ||
          numericCostBasis < 0
        ) {
          throw new Error(
            "Current value and cost basis must be valid numbers of zero or more.",
          );
        }

        await updateInvestment(
          editingInvestmentId,
          {
            name:
              editingName.trim(),

            ticker:
              editingTicker
                .trim()
                .toUpperCase(),

            investment_type:
              editingType,

            current_value:
              numericValue,

            cost_basis:
              numericCostBasis,

            shares:
              null,

            average_purchase_price:
              null,

            investment_account_id:
              editingInvestmentAccountId ||
              null,
          },
        );
      }

      await loadInvestments();

      handleCancelEdit();
    } catch (error) {
      console.error(
        "Failed to update investment:",
        error,
      );

      setErrorMessage(
        getErrorMessage(
          error,
          "Could not update your investment.",
        ),
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDeleteHolding(
    id: string,
    holdingName: string,
  ) {
    const confirmed =
      window.confirm(
        `Delete "${holdingName}" from your portfolio?`,
      );

    if (!confirmed) {
      return;
    }

    setIsSaving(true);

    setErrorMessage("");

    setPriceUpdateMessage(
      "",
    );

    try {
      await deleteInvestment(
        id,
      );

      await loadInvestments();

      if (
        editingInvestmentId ===
        id
      ) {
        handleCancelEdit();
      }
    } catch (error) {
      console.error(
        "Failed to delete investment:",
        error,
      );

      setErrorMessage(
        getErrorMessage(
          error,
          "Could not delete your investment.",
        ),
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleUpdateSinglePrice(
    investment: DatabaseInvestment,
  ) {
    if (
      investment.investment_type !==
        "Stock" &&
      investment.investment_type !==
        "ETF"
    ) {
      setErrorMessage(
        "Live price updates are available for Stock and ETF holdings.",
      );
      return;
    }

    const symbol =
      investment.ticker
        .trim()
        .toUpperCase();

    if (!symbol) {
      setErrorMessage(
        "Add a ticker symbol before updating this holding.",
      );
      return;
    }

    if (
      investment.shares ===
      null
    ) {
      setErrorMessage(
        "Add the number of shares before updating this holding.",
      );
      return;
    }

    const numberOfShares =
      Number(
        investment.shares,
      );

    if (
      !Number.isFinite(
        numberOfShares,
      ) ||
      numberOfShares <= 0
    ) {
      setErrorMessage(
        "This holding needs a valid share count before its market price can be updated.",
      );
      return;
    }

    setUpdatingInvestmentId(
      investment.id,
    );

    setErrorMessage("");

    setPriceUpdateMessage(
      "",
    );

    try {
      const response =
        await fetch(
          "/api/market-prices",
          {
            method:
              "POST",

            headers: {
              "Content-Type":
                "application/json",
            },

            body:
              JSON.stringify(
                {
                  symbols: [
                    symbol,
                  ],
                },
              ),
          },
        );

      const result =
        (await response.json()) as MarketPricesResponse;

      if (!response.ok) {
        throw new Error(
          result.error ??
            `Could not update ${symbol}.`,
        );
      }

      const latestPrice =
        result.prices?.[
          symbol
        ];

      if (
        latestPrice ===
          undefined ||
        !Number.isFinite(
          latestPrice,
        ) ||
        latestPrice <= 0
      ) {
        throw new Error(
          `No valid market price was returned for ${symbol}.`,
        );
      }

      const marketUpdatedAt =
        new Date().toISOString();

      await updateInvestment(
        investment.id,
        {
          current_value:
            numberOfShares *
            latestPrice,

          market_updated_at:
            marketUpdatedAt,
        },
      );

      await loadInvestments();

      setPriceUpdateMessage(
        `${symbol} updated to ${formatCurrency(
          latestPrice,
        )} per share.`,
      );
    } catch (error) {
      console.error(
        `Failed to update ${symbol}:`,
        error,
      );

      setErrorMessage(
        getErrorMessage(
          error,
          `Could not update ${symbol}.`,
        ),
      );
    } finally {
      setUpdatingInvestmentId(
        null,
      );
    }
  }

  async function handleUpdateAllPrices() {
    const marketInvestments =
      databaseInvestments.filter(
        (investment) =>
          (investment.investment_type ===
            "Stock" ||
            investment.investment_type ===
              "ETF") &&
          investment.ticker
            .trim()
            .length > 0 &&
          investment.shares !==
            null,
      );

    if (
      marketInvestments.length ===
      0
    ) {
      setPriceUpdateMessage(
        "No Stock or ETF holdings with tickers are available to update.",
      );

      return;
    }

    const symbols =
      Array.from(
        new Set(
          marketInvestments.map(
            (investment) =>
              investment.ticker
                .trim()
                .toUpperCase(),
          ),
        ),
      );

    if (
      symbols.length > 8
    ) {
      setErrorMessage(
        "Update All can refresh up to 8 unique stock or ETF tickers at once. Use the Update button on individual holdings to refresh the rest.",
      );

      return;
    }

    setIsUpdatingPrices(
      true,
    );

    setErrorMessage("");

    setPriceUpdateMessage(
      "",
    );

    try {
      const response =
        await fetch(
          "/api/market-prices",
          {
            method:
              "POST",

            headers: {
              "Content-Type":
                "application/json",
            },

            body:
              JSON.stringify(
                {
                  symbols,
                },
              ),
          },
        );

      const result =
        (await response.json()) as MarketPricesResponse;

      if (!response.ok) {
        throw new Error(
          result.error ??
            "Could not update market prices.",
        );
      }

      const prices =
        result.prices ??
        {};

      const failedSymbols =
        result.failedSymbols ??
        [];

      let updatedCount =
        0;

      const marketUpdatedAt =
        new Date().toISOString();

      for (
        const investment of marketInvestments
      ) {
        const symbol =
          investment.ticker
            .trim()
            .toUpperCase();

        const latestPrice =
          prices[symbol];

        if (
          latestPrice ===
            undefined ||
          !Number.isFinite(
            latestPrice,
          ) ||
          latestPrice <= 0 ||
          investment.shares ===
            null
        ) {
          continue;
        }

        const numberOfShares =
          Number(
            investment.shares,
          );

        if (
          !Number.isFinite(
            numberOfShares,
          ) ||
          numberOfShares <= 0
        ) {
          continue;
        }

        const updatedCurrentValue =
          numberOfShares *
          latestPrice;

        await updateInvestment(
          investment.id,
          {
            current_value:
              updatedCurrentValue,

            market_updated_at:
              marketUpdatedAt,
          },
        );

        updatedCount +=
          1;
      }

      await loadInvestments();

      if (
        failedSymbols.length >
        0
      ) {
        setPriceUpdateMessage(
          `Updated ${updatedCount} holding${
            updatedCount === 1
              ? ""
              : "s"
          }. Could not update: ${failedSymbols.join(
            ", ",
          )}.`,
        );
      } else {
        setPriceUpdateMessage(
          `Updated ${updatedCount} holding${
            updatedCount === 1
              ? ""
              : "s"
          }.`,
        );
      }
    } catch (error) {
      console.error(
        "Failed to update market prices:",
        error,
      );

      setErrorMessage(
        getErrorMessage(
          error,
          "Could not update market prices.",
        ),
      );
    } finally {
      setIsUpdatingPrices(
        false,
      );
    }
  }

  const accountTotals =
    investmentAccounts.map(
      (account) => {
        const total =
          databaseInvestments
            .filter(
              (investment) =>
                investment.investment_account_id ===
                account.id,
            )
            .reduce(
              (
                sum,
                investment,
              ) =>
                sum +
                Number(
                  investment.current_value,
                ),
              0,
            );

        return {
          account,
          total,
        };
      },
    );

  const pendingAccountHoldings =
    pendingAccountDeletion
      ? databaseInvestments.filter(
          (investment) =>
            investment.investment_account_id ===
            pendingAccountDeletion.id,
        )
      : [];

  const pendingAccountValue =
    pendingAccountHoldings.reduce(
      (total, investment) =>
        total +
        Number(
          investment.current_value,
        ),
      0,
    );

  const unassignedInvestments =
    databaseInvestments.filter(
      (investment) =>
        !investment.investment_account_id,
    );

  function renderHoldingRow(
    investment: DatabaseInvestment,
  ) {
    const holding =
      databaseInvestmentToHolding(
        investment,
      );

    const gain =
      holding.value -
      holding.costBasis;

    const gainPercent =
      holding.costBasis > 0
        ? (gain /
            holding.costBasis) *
          100
        : 0;

    const isEditing =
      editingInvestmentId ===
      investment.id;

    const canUpdateMarketPrice =
      (investment.investment_type ===
        "Stock" ||
        investment.investment_type ===
          "ETF") &&
      investment.ticker
        .trim()
        .length > 0 &&
      investment.shares !==
        null;

    const isUpdatingThisHolding =
      updatingInvestmentId ===
      investment.id;

    const holdingMarketUpdatedAt =
      investment.market_updated_at
        ? new Date(
            investment.market_updated_at,
          )
        : null;

    const holdingMarketUpdatedLabel =
      holdingMarketUpdatedAt &&
      !Number.isNaN(
        holdingMarketUpdatedAt.getTime(),
      )
        ? holdingMarketUpdatedAt.toLocaleString(
            "en-US",
          )
        : null;

    return (
      <div
        key={investment.id}
        className="border-b border-border px-4 py-4 last:border-b-0 sm:px-5 md:px-6 md:py-5"
      >
        {isEditing ? (
          <div className="grid gap-3 md:grid-cols-2">
            <input
              type="text"
              value={editingName}
              onChange={(event) =>
                setEditingName(
                  event.target.value,
                )
              }
              placeholder="Name"
              className="border border-border-strong bg-surface px-3 py-2 text-foreground outline-none focus:border-accent"
            />

            <div className="relative">
              <select
                value={
                  editingInvestmentAccountId
                }
                onChange={(event) =>
                  setEditingInvestmentAccountId(
                    event.target.value,
                  )
                }
                disabled={
                  isSaving ||
                  isInvestmentAccountsLoading
                }
                className="w-full appearance-none border border-border-strong bg-surface px-3 py-2 pr-10 text-foreground outline-none focus:border-accent disabled:opacity-50"
              >
                <option value="">
                  Unassigned
                </option>

                {investmentAccounts.map(
                  (account) => (
                    <option
                      key={account.id}
                      value={account.id}
                    >
                      {account.name} —{" "}
                      {account.account_type}
                    </option>
                  ),
                )}
              </select>
              <SelectChevron />
            </div>

            <div className="relative">
              <select
                value={editingType}
                onChange={(event) =>
                  setEditingType(
                    event.target
                      .value as InvestmentType,
                  )
                }
                className="w-full appearance-none border border-border-strong bg-surface px-3 py-2 pr-10 text-foreground outline-none focus:border-accent"
              >
                <option value="Stock">
                  Stock
                </option>
                <option value="ETF">
                  ETF
                </option>
                <option value="Crypto">
                  Crypto
                </option>
                <option value="Retirement">
                  Retirement
                </option>
                <option value="Cash">
                  Cash
                </option>
              </select>
              <SelectChevron />
            </div>

            {usesShareTracking(
              editingType,
            ) ? (
              <>
                <input
                  type="text"
                  value={
                    editingTicker
                  }
                  onChange={(
                    event,
                  ) =>
                    setEditingTicker(
                      event.target.value,
                    )
                  }
                  placeholder="Ticker"
                  className="border border-border-strong bg-surface px-3 py-2 uppercase text-foreground outline-none focus:border-accent"
                />

                <input
                  type="number"
                  min="0"
                  step="any"
                  value={
                    editingShares
                  }
                  onChange={(
                    event,
                  ) =>
                    setEditingShares(
                      event.target.value,
                    )
                  }
                  placeholder="Shares"
                  className="border border-border-strong bg-surface px-3 py-2 text-foreground outline-none focus:border-accent"
                />

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={
                    editingAveragePurchasePrice
                  }
                  onChange={(
                    event,
                  ) =>
                    setEditingAveragePurchasePrice(
                      event.target.value,
                    )
                  }
                  placeholder="Average purchase price"
                  className="border border-border-strong bg-surface px-3 py-2 text-foreground outline-none focus:border-accent"
                />
              </>
            ) : (
              <>
                <input
                  type="text"
                  value={
                    editingTicker
                  }
                  onChange={(
                    event,
                  ) =>
                    setEditingTicker(
                      event.target.value,
                    )
                  }
                  placeholder="Ticker / label"
                  className="border border-border-strong bg-surface px-3 py-2 text-foreground outline-none focus:border-accent"
                />

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={
                    editingValue
                  }
                  onChange={(
                    event,
                  ) =>
                    setEditingValue(
                      event.target.value,
                    )
                  }
                  placeholder="Current value"
                  className="border border-border-strong bg-surface px-3 py-2 text-foreground outline-none focus:border-accent"
                />

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={
                    editingCostBasis
                  }
                  onChange={(
                    event,
                  ) =>
                    setEditingCostBasis(
                      event.target.value,
                    )
                  }
                  placeholder="Cost basis"
                  className="border border-border-strong bg-surface px-3 py-2 text-foreground outline-none focus:border-accent"
                />
              </>
            )}

            <div className="flex gap-3 md:col-span-2">
              <button
                type="button"
                onClick={
                  handleSaveEdit
                }
                disabled={
                  isSaving
                }
                className="border border-accent bg-accent px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[var(--accent-contrast)] disabled:opacity-50"
              >
                Save
              </button>

              <button
                type="button"
                onClick={
                  handleCancelEdit
                }
                disabled={
                  isSaving
                }
                className="border border-border-strong px-4 py-2 text-xs uppercase text-secondary disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="md:hidden">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-foreground">
                    {holding.name}
                  </p>

                  <p className="mt-1 text-[11px] uppercase tracking-wider text-muted">
                    {holding.ticker ||
                      "No ticker"}{" "}
                    • {holding.type}
                  </p>
                </div>

                <div className="flex shrink-0 gap-3">
                  {canUpdateMarketPrice && (
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateSinglePrice(
                          investment,
                        )
                      }
                      disabled={
                        isSaving ||
                        isUpdatingPrices ||
                        updatingInvestmentId !==
                          null
                      }
                      className="text-[10px] uppercase tracking-wider text-accent transition hover:text-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isUpdatingThisHolding
                        ? "Updating..."
                        : "Update"}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      handleStartEdit(
                        investment,
                      )
                    }
                    className="text-[10px] uppercase tracking-wider text-muted transition hover:text-accent"
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      handleDeleteHolding(
                        investment.id,
                        investment.name,
                      )
                    }
                    className="text-[10px] uppercase tracking-wider text-muted transition hover:text-negative"
                  >
                    Delete
                  </button>
                </div>
              </div>

              {holding.shares !== null && (
                <p className="mt-1.5 text-xs text-muted">
                  {holding.shares}{" "}
                  shares @{" "}
                  {formatCurrency(
                    holding.averagePurchasePrice ??
                      0,
                  )}
                </p>
              )}

              {holdingMarketUpdatedLabel && (
                <p className="mt-1 text-[10px] uppercase tracking-[0.08em] text-muted">
                  Price updated{" "}
                  {holdingMarketUpdatedLabel}
                </p>
              )}

              <div className="mt-3 grid grid-cols-3 gap-2 border-t border-border pt-3">
                <div className="min-w-0">
                  <p className="text-[9px] uppercase tracking-[0.12em] text-muted">
                    Value
                  </p>
                  <p className="mt-1 truncate text-[13px] font-semibold text-foreground">
                    {formatCurrency(
                      holding.value,
                    )}
                  </p>
                </div>

                <div className="min-w-0">
                  <p className="text-[9px] uppercase tracking-[0.12em] text-muted">
                    Cost
                  </p>
                  <p className="mt-1 truncate text-[13px] font-semibold text-foreground">
                    {formatCurrency(
                      holding.costBasis,
                    )}
                  </p>
                </div>

                <div className="min-w-0">
                  <p className="text-[9px] uppercase tracking-[0.12em] text-muted">
                    Gain
                  </p>
                  <p
                    className={`mt-1 truncate text-[13px] font-semibold ${
                      gain >= 0
                        ? "text-positive"
                        : "text-negative"
                    }`}
                  >
                    {gain >= 0 ? "+" : "-"}
                    {formatCurrency(
                      Math.abs(gain),
                    )}
                  </p>
                  <p className="mt-0.5 text-[10px] text-muted">
                    {gainPercent >= 0 ? "+" : ""}
                    {gainPercent.toFixed(2)}%
                  </p>
                </div>
              </div>
            </div>

            <div className="hidden gap-4 md:grid md:grid-cols-[1.3fr_0.8fr_0.8fr_0.8fr_auto] md:items-center">
              <div>
                <p className="font-semibold text-foreground">
                  {holding.name}
                </p>

                <p className="mt-1 text-xs uppercase tracking-wider text-muted">
                  {holding.ticker ||
                    "No ticker"}{" "}
                  • {holding.type}
                </p>

                {holding.shares !==
                  null && (
                  <p className="mt-1 text-xs text-muted">
                    {holding.shares}{" "}
                    shares @{" "}
                    {formatCurrency(
                      holding.averagePurchasePrice ??
                        0,
                    )}
                  </p>
                )}

                {holdingMarketUpdatedLabel && (
                  <p className="mt-1 text-[10px] uppercase tracking-[0.08em] text-muted">
                    Price updated{" "}
                    {holdingMarketUpdatedLabel}
                  </p>
                )}
              </div>

              <div>
                <p className="text-xs uppercase tracking-wider text-muted">
                  Value
                </p>
                <p className="mt-1 font-semibold text-foreground">
                  {formatCurrency(
                    holding.value,
                  )}
                </p>
              </div>

              <div>
                <p className="text-xs uppercase tracking-wider text-muted">
                  Cost
                </p>
                <p className="mt-1 font-semibold text-foreground">
                  {formatCurrency(
                    holding.costBasis,
                  )}
                </p>
              </div>

              <div>
                <p className="text-xs uppercase tracking-wider text-muted">
                  Gain
                </p>
                <p
                  className={`mt-1 font-semibold ${
                    gain >= 0
                      ? "text-positive"
                      : "text-negative"
                  }`}
                >
                  {gain >= 0 ? "+" : "-"}
                  {formatCurrency(
                    Math.abs(gain),
                  )}
                </p>
                <p className="mt-1 text-xs text-muted">
                  {gainPercent >= 0 ? "+" : ""}
                  {gainPercent.toFixed(2)}%
                </p>
              </div>

              <div className="flex gap-3">
                {canUpdateMarketPrice && (
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateSinglePrice(
                        investment,
                      )
                    }
                    disabled={
                      isSaving ||
                      isUpdatingPrices ||
                      updatingInvestmentId !==
                        null
                    }
                    className="text-xs uppercase tracking-wider text-accent transition hover:text-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isUpdatingThisHolding
                      ? "Updating..."
                      : "Update"}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() =>
                    handleStartEdit(
                      investment,
                    )
                  }
                  className="text-xs uppercase tracking-wider text-muted transition hover:text-accent"
                >
                  Edit
                </button>

                <button
                  type="button"
                  onClick={() =>
                    handleDeleteHolding(
                      investment.id,
                      investment.name,
                    )
                  }
                  className="text-xs uppercase tracking-wider text-muted transition hover:text-negative"
                >
                  Delete
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <AppPageShell
      eyebrow="Portfolio Overview"
      title="Investments"
      description="Track your portfolio, positions, cost basis, and investment performance."
    >
      {errorMessage && (
        <section className="mb-6 border border-negative/40 bg-negative-subtle px-5 py-4">
          <p className="text-sm font-medium text-negative">
            {errorMessage}
          </p>
        </section>
      )}

      <section className="mb-6 ascend-panel ascend-hud-corners overflow-hidden p-5 sm:p-6">
        <style>{`
          @keyframes ascendPortfolioScan {
            from {
              transform: rotate(0deg);
            }

            to {
              transform: rotate(360deg);
            }
          }

          @keyframes ascendPortfolioStatusPulse {
            0%, 100% {
              opacity: 0.5;
              transform: scale(0.9);
            }

            50% {
              opacity: 1;
              transform: scale(1.15);
            }
          }

          @keyframes cozyPortfolioSettle {
            0% {
              opacity: 0;
              transform: translateY(8px) scale(0.975);
            }

            70% {
              opacity: 1;
              transform: translateY(-1px) scale(1.004);
            }

            100% {
              opacity: 1;
              transform: translateY(0) scale(1);
            }
          }

          @keyframes cozyPortfolioFloat {
            0%, 100% {
              transform: translateY(0);
            }

            50% {
              transform: translateY(-2px);
            }
          }

          .portfolio-copy-cozy,
          .portfolio-cozy-only {
            display: none;
          }

          .portfolio-scanner {
            animation: ascendPortfolioScan 8s linear infinite;
          }

          .portfolio-motion-dot {
            animation: ascendPortfolioStatusPulse 2.4s ease-in-out infinite;
          }

          .portfolio-motion-paused {
            animation: none !important;
          }

          .portfolio-center {
            box-shadow:
              inset 0 0 28px rgb(var(--accent-rgb) / 0.05);
          }

          .portfolio-center-value {
            text-shadow:
              0 0 3px rgba(255, 255, 255, 0.2),
              0 0 14px var(--accent-glow);
          }

          .portfolio-donut-segment {
            transition:
              opacity 180ms ease,
              stroke-width 180ms ease,
              filter 180ms ease;
          }

          html[data-style="cozy"] .portfolio-copy-ascend,
          html[data-style="cozy"] .portfolio-ascend-only {
            display: none;
          }

          html[data-style="cozy"] .portfolio-copy-cozy {
            display: inline;
          }

          html[data-style="cozy"] .portfolio-cozy-only {
            display: block;
          }

          html[data-style="cozy"] .portfolio-donut-shell:not(.portfolio-motion-paused) {
            animation:
              cozyPortfolioSettle 700ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
          }

          html[data-style="cozy"] .portfolio-motion-dot:not(.portfolio-motion-paused) {
            animation:
              cozyPortfolioFloat 3.6s ease-in-out infinite;
            border-radius: 999px;
            box-shadow: none !important;
          }

          html[data-style="cozy"] .portfolio-view-tabs {
            overflow: hidden;
            border-radius: 10px;
            background: rgba(255, 249, 230, 0.55);
          }

          html[data-style="cozy"] .portfolio-view-tab {
            text-transform: none;
            letter-spacing: 0.025em;
          }

          html[data-style="cozy"] .portfolio-donut-frame {
            border-color: rgba(129, 80, 38, 0.45);
            box-shadow:
              0 4px 0 rgba(105, 68, 31, 0.12),
              inset 0 0 0 1px rgba(255, 249, 226, 0.5);
          }

          html[data-style="cozy"] .portfolio-donut-segment {
            filter: none !important;
          }

          html[data-style="cozy"] .portfolio-center {
            border-width: 2px;
            border-color: rgba(129, 80, 38, 0.45);
            box-shadow:
              0 4px 0 rgba(105, 68, 31, 0.12),
              inset 0 0 0 1px rgba(255, 249, 226, 0.62);
          }

          html[data-style="cozy"] .portfolio-center-value {
            text-shadow: none;
          }

          html[data-style="cozy"] .portfolio-allocation-row:hover,
          html[data-style="cozy"] .portfolio-allocation-row:focus-visible {
            transform: translateX(3px);
          }

          html[data-style="cozy"] .portfolio-legend-swatch {
            border-radius: 999px;
            box-shadow: none !important;
          }

          @media (prefers-reduced-motion: reduce) {
            .ascend-portfolio-motion,
            .portfolio-donut-shell,
            .portfolio-motion-dot,
            .portfolio-scanner {
              animation: none !important;
              transition-duration: 0.01ms !important;
            }
          }
        `}</style>

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-orbitron text-xs uppercase tracking-wider text-accent">
                Allocation
              </span>

              <span className="h-px w-8 bg-accent/60" />

              <span className="ascend-panel-id text-accent">
                <span className="portfolio-copy-ascend">
                  HUD // LIVE
                </span>
                <span className="portfolio-copy-cozy">
                  Portfolio View
                </span>
              </span>

              <span
                className={`portfolio-motion-dot h-1.5 w-1.5 bg-accent shadow-[0_0_10px_var(--accent-glow)] ${
                  isPortfolioMotionPaused
                    ? "portfolio-motion-paused"
                    : ""
                }`}
              />
            </div>

            <h2 className="mt-2 font-orbitron text-2xl font-black uppercase tracking-tight text-foreground">
              Portfolio Mix
            </h2>

            <p className="mt-2 max-w-xl text-sm text-muted">
              <span className="portfolio-copy-ascend">
                Live portfolio allocation with interactive account isolation and motion.
              </span>
              <span className="portfolio-copy-cozy">
                See how your portfolio is divided, then hover or select an account to explore it.
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              setIsPortfolioMotionPaused(
                (current) => !current,
              )
            }
            className="ascend-action-outline shrink-0 px-3 py-2 text-[10px]"
          >
            <span className="portfolio-copy-ascend">
              Motion //{" "}
              {isPortfolioMotionPaused
                ? "Off"
                : "On"}
            </span>
            <span className="portfolio-copy-cozy">
              Motion{" "}
              {isPortfolioMotionPaused
                ? "Off"
                : "On"}
            </span>
          </button>
        </div>

        <div className="portfolio-view-tabs mt-5 grid grid-cols-3 border border-border bg-surface">
          <button
            type="button"
            onClick={() => {
              setAllocationView(
                "account",
              );
              setSelectedAllocationLabel(
                null,
              );
              setHoveredAllocationLabel(
                null,
              );
            }}
            className={`portfolio-view-tab px-2 py-2.5 text-[10px] font-semibold uppercase tracking-wider transition sm:px-3 sm:text-xs ${
              allocationView ===
              "account"
                ? "bg-accent text-[var(--accent-contrast)]"
                : "text-muted hover:text-foreground"
            }`}
          >
            By Account
          </button>

          <button
            type="button"
            onClick={() => {
              setAllocationView(
                "asset",
              );
              setSelectedAllocationLabel(
                null,
              );
              setHoveredAllocationLabel(
                null,
              );
            }}
            className={`portfolio-view-tab border-x border-border px-2 py-2.5 text-[10px] font-semibold uppercase tracking-wider transition sm:px-3 sm:text-xs ${
              allocationView ===
              "asset"
                ? "bg-accent text-[var(--accent-contrast)]"
                : "text-muted hover:text-foreground"
            }`}
          >
            By Type
          </button>

          <button
            type="button"
            onClick={() => {
              setAllocationView(
                "holding",
              );
              setSelectedAllocationLabel(
                null,
              );
              setHoveredAllocationLabel(
                null,
              );
            }}
            className={`portfolio-view-tab px-2 py-2.5 text-[10px] font-semibold uppercase tracking-wider transition sm:px-3 sm:text-xs ${
              allocationView ===
              "holding"
                ? "bg-accent text-[var(--accent-contrast)]"
                : "text-muted hover:text-foreground"
            }`}
          >
            By Holding
          </button>
        </div>

        {isPortfolioLoading ? (
          <div className="mt-6 flex min-h-[160px] items-center justify-center border border-border bg-surface-elevated/35 px-5 text-center">
            <div>
              <p className="ascend-micro-label">
                Syncing Portfolio
              </p>

              <p className="mt-3 max-w-xs text-sm leading-5 text-muted">
                Loading your holdings and investment accounts...
              </p>
            </div>
          </div>
        ) : allocation.length === 0 ? (
          <div className="mt-6 flex min-h-[160px] items-center justify-center border border-border bg-surface-elevated/35 px-5 text-center">
            <div>
              <p className="ascend-micro-label">
                <span className="portfolio-copy-ascend">
                  Allocation Offline
                </span>
                <span className="portfolio-copy-cozy">
                  No Allocation Yet
                </span>
              </p>

              <p className="mt-3 max-w-xs text-sm leading-5 text-muted">
                <span className="portfolio-copy-ascend">
                  Add holdings and assign them to investment accounts to activate your portfolio view.
                </span>
                <span className="portfolio-copy-cozy">
                  Add holdings and assign them to accounts to build your portfolio mix.
                </span>
              </p>
            </div>
          </div>
        ) : (
          <div className="mt-7 grid gap-8 lg:grid-cols-[430px_1fr] lg:items-center">
            <div className="flex justify-center">
              <div
                className={`portfolio-donut-shell relative h-80 w-80 max-w-full shrink-0 sm:h-96 sm:w-96 ${
                  isPortfolioMotionPaused
                    ? "portfolio-motion-paused"
                    : ""
                }`}
                onMouseLeave={() =>
                  setHoveredAllocationLabel(
                    null,
                  )
                }
              >
                <div className="portfolio-ascend-only pointer-events-none absolute inset-0 rounded-full border border-border/80" />
                <div className="portfolio-ascend-only pointer-events-none absolute inset-5 rounded-full border border-accent/15" />
                <div className="portfolio-ascend-only pointer-events-none absolute inset-12 rounded-full border border-border/60" />

                <div
                  className={`portfolio-ascend-only portfolio-scanner pointer-events-none absolute inset-0 rounded-full ${
                    isPortfolioMotionPaused
                      ? "portfolio-motion-paused"
                      : ""
                  }`}
                  style={{
                    background:
                      "conic-gradient(from 0deg, transparent 0deg 326deg, rgb(var(--accent-rgb) / 0.06) 334deg, rgb(var(--accent-rgb) / 0.62) 350deg, transparent 360deg)",
                    WebkitMask:
                      "radial-gradient(circle, transparent 0 65%, #000 69% 86%, transparent 90%)",
                    mask:
                      "radial-gradient(circle, transparent 0 44%, #000 48% 77%, transparent 81%)",
                  }}
                />

                <div className="portfolio-cozy-only portfolio-donut-frame pointer-events-none absolute inset-2 rounded-full border-2 border-border bg-surface/25" />

                <svg
                  className="absolute inset-3 h-[calc(100%_-_1.5rem)] w-[calc(100%_-_1.5rem)] overflow-visible"
                  viewBox="0 0 100 100"
                  role="img"
                  aria-label="Portfolio allocation donut chart"
                  shapeRendering="geometricPrecision"
                >
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    pathLength="100"
                    fill="none"
                    stroke="var(--border)"
                    strokeWidth="14"
                    opacity="0.55"
                  />

                  {donutSegments.map(
                    (item) => {
                      const isActive =
                        activeAllocationLabel ===
                        item.label;

                      const isDimmed =
                        activeAllocationLabel !==
                          null &&
                        !isActive;

                      const visibleLength =
                        Math.max(
                          item.percentage -
                            0.35,
                          0.15,
                        );

                      return (
                        <circle
                          key={item.label}
                          cx="50"
                          cy="50"
                          r="42"
                          pathLength="100"
                          fill="none"
                          stroke={item.color}
                          strokeWidth={
                            isActive
                              ? 15.5
                              : 14
                          }
                          strokeLinecap="butt"
                          strokeDasharray={`${visibleLength} ${100 - visibleLength}`}
                          strokeDashoffset={
                            -item.offset
                          }
                          transform="rotate(-90 50 50)"
                          className="portfolio-donut-segment cursor-pointer outline-none"
                          style={{
                            opacity:
                              isDimmed
                                ? 0.18
                                : 1,
                            filter:
                              isActive
                                ? `drop-shadow(0 0 4px ${item.color})`
                                : "none",
                          }}
                          tabIndex={0}
                          role="button"
                          aria-label={`${item.label}: ${item.percentage.toFixed(1)}%`}
                          aria-pressed={
                            selectedAllocationLabel ===
                            item.label
                          }
                          onMouseEnter={() =>
                            setHoveredAllocationLabel(
                              item.label,
                            )
                          }
                          onMouseLeave={() =>
                            setHoveredAllocationLabel(
                              null,
                            )
                          }
                          onFocus={() =>
                            setHoveredAllocationLabel(
                              item.label,
                            )
                          }
                          onBlur={() =>
                            setHoveredAllocationLabel(
                              null,
                            )
                          }
                          onClick={() =>
                            setSelectedAllocationLabel(
                              (current) =>
                                current ===
                                item.label
                                  ? null
                                  : item.label,
                            )
                          }
                          onKeyDown={(event) => {
                            if (
                              event.key ===
                                "Enter" ||
                              event.key === " "
                            ) {
                              event.preventDefault();
                              setSelectedAllocationLabel(
                                (current) =>
                                  current ===
                                  item.label
                                    ? null
                                    : item.label,
                              );
                            }
                          }}
                        />
                      );
                    },
                  )}
                </svg>

                <div className="portfolio-ascend-only pointer-events-none absolute left-1/2 top-0 h-4 w-px -translate-x-1/2 bg-border-strong" />
                <div className="portfolio-ascend-only pointer-events-none absolute bottom-0 left-1/2 h-4 w-px -translate-x-1/2 bg-border-strong" />
                <div className="portfolio-ascend-only pointer-events-none absolute left-0 top-1/2 h-px w-4 -translate-y-1/2 bg-border-strong" />
                <div className="portfolio-ascend-only pointer-events-none absolute right-0 top-1/2 h-px w-4 -translate-y-1/2 bg-border-strong" />

                <div className="portfolio-center absolute inset-[50px] flex flex-col items-center justify-center rounded-full border border-border-strong bg-surface px-4 text-center sm:inset-[56px]">
                  <p className="font-orbitron text-[11px] font-semibold uppercase tracking-[0.22em] text-muted sm:text-xs">
                    Portfolio
                  </p>

                  <span className="mt-2 h-px w-12 bg-accent shadow-[0_0_8px_var(--accent-glow)]" />

                  <p className="portfolio-center-value mt-3 whitespace-nowrap text-[28px] font-black leading-none text-foreground sm:text-[32px]">
                    {formatCurrency(
                      totalValue,
                    )}
                  </p>

                  {activeAllocationLabel && (
                    <p
                      className="mt-3 max-w-[170px] truncate font-orbitron text-[10px] font-semibold uppercase tracking-[0.16em]"
                      style={{
                        color:
                          activeAllocationColor,
                      }}
                    >
                      {activeAllocationLabel}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-1">
              {allocation.map(
                (item) => {
                  const isActive =
                    activeAllocationLabel ===
                    item.label;

                  const isDimmed =
                    activeAllocationLabel !==
                      null &&
                    !isActive;

                  return (
                    <button
                      key={
                        item.label
                      }
                      type="button"
                      aria-pressed={
                        selectedAllocationLabel ===
                        item.label
                      }
                      onMouseEnter={() =>
                        setHoveredAllocationLabel(
                          item.label,
                        )
                      }
                      onMouseLeave={() =>
                        setHoveredAllocationLabel(
                          null,
                        )
                      }
                      onFocus={() =>
                        setHoveredAllocationLabel(
                          item.label,
                        )
                      }
                      onBlur={() =>
                        setHoveredAllocationLabel(
                          null,
                        )
                      }
                      onClick={() =>
                        setSelectedAllocationLabel(
                          (current) =>
                            current ===
                            item.label
                              ? null
                              : item.label,
                        )
                      }
                      className={`portfolio-allocation-row group flex w-full items-center justify-between gap-4 border-b border-border px-2 py-3 text-left transition-all duration-200 last:border-b-0 ${
                        isActive
                          ? "bg-surface-elevated/80"
                          : "hover:bg-surface-elevated/45"
                      } ${
                        isDimmed
                          ? "opacity-40"
                          : "opacity-100"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`portfolio-legend-swatch h-3 w-3 shrink-0 rounded-sm transition-transform duration-200 ${
                            isActive
                              ? "scale-125"
                              : "group-hover:scale-110"
                          }`}
                          style={{
                            backgroundColor:
                              item.color,
                            boxShadow:
                              isActive
                                ? `0 0 12px ${item.color}`
                                : "none",
                          }}
                        />

                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="truncate text-sm font-semibold text-foreground">
                              {item.label}
                            </p>

                            {isActive ? (
                              <span
                                className="ascend-panel-id"
                                style={{
                                  color:
                                    item.color,
                                }}
                              >
                                <span className="portfolio-copy-ascend">
                                  ACTIVE
                                </span>
                                <span className="portfolio-copy-cozy">
                                  Selected
                                </span>
                              </span>
                            ) : null}
                          </div>

                          <p className="mt-1 text-xs text-muted">
                            {formatCurrency(
                              item.amount,
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        <p className="font-orbitron text-xs font-bold text-secondary">
                          {item.percentage.toFixed(
                            1,
                          )}
                          %
                        </p>

                        <p
                          className={`mt-1 text-[8px] uppercase tracking-[0.12em] transition ${
                            isActive
                              ? "opacity-100"
                              : "opacity-0 group-hover:opacity-100"
                          }`}
                          style={{
                            color:
                              item.color,
                          }}
                        >
                          <span className="portfolio-copy-ascend">
                            Isolate ›
                          </span>
                          <span className="portfolio-copy-cozy">
                            Explore ›
                          </span>
                        </p>
                      </div>
                    </button>
                  );
                },
              )}
            </div>
          </div>
        )}

        <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-border pt-4">
          <span className="ascend-panel-id">
            <span className="portfolio-copy-ascend">
              01 // Vector Allocation
            </span>
            <span className="portfolio-copy-cozy">
              Hover to explore
            </span>
          </span>

          <span className="ascend-panel-id">
            <span className="portfolio-copy-ascend">
              02 // Scanner Sweep
            </span>
            <span className="portfolio-copy-cozy">
              Click to focus
            </span>
          </span>

          <span className="ascend-panel-id">
            <span className="portfolio-copy-ascend">
              03 // Tap to Isolate
            </span>
            <span className="portfolio-copy-cozy">
              Gentle motion
            </span>
          </span>
        </div>
      </section>

      <section className="mb-6 ascend-panel ascend-hud-corners p-5">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="font-orbitron text-xs uppercase tracking-wider text-accent">
              Market Data
            </p>

            <h2 className="mt-2 text-xl font-bold">
              Stock & ETF Prices
            </h2>

            <p className="mt-2 text-sm text-muted">
              Use the Update button on
              any Stock or ETF holding
              to refresh it individually.
              Update All remains available
              for portfolios with up to
              8 unique tickers.
            </p>

            {lastUpdated && (
              <p className="mt-2 text-xs text-muted">
                Last updated:{" "}
                {lastUpdated.toLocaleString(
                  "en-US",
                )}
              </p>
            )}

            {priceUpdateMessage && (
              <p className="mt-2 text-sm text-secondary">
                {
                  priceUpdateMessage
                }
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={
              handleUpdateAllPrices
            }
            disabled={
              isUpdatingPrices ||
              updatingInvestmentId !==
                null ||
              isLoading ||
              isSaving
            }
            className="border border-accent bg-accent px-5 py-3 font-orbitron text-xs font-bold uppercase tracking-wider text-[var(--accent-contrast)] transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isUpdatingPrices
              ? "Updating Prices..."
              : "Update All Prices"}
          </button>
        </div>
      </section>

      {isLoading ? (
        <section className="ascend-panel ascend-hud-corners p-6">
          <div className="flex min-h-32 items-center justify-center text-center">
            <div>
              <p className="ascend-micro-label">
                Syncing Investments
              </p>

              <p className="mt-3 text-sm text-muted">
                Calculating portfolio value, cost basis, and returns...
              </p>
            </div>
          </div>
        </section>
      ) : (
        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="ascend-panel ascend-hud-corners p-5">
            <p className="font-orbitron text-xs uppercase tracking-wider text-accent">
              Portfolio Value
            </p>

            <p className="mt-3 text-3xl font-bold">
              {formatCurrency(
                totalValue,
              )}
            </p>
          </div>

          <div className="ascend-panel ascend-hud-corners p-5">
            <p className="font-orbitron text-xs uppercase tracking-wider text-accent">
              Cost Basis
            </p>

            <p className="mt-3 text-3xl font-bold">
              {formatCurrency(
                totalCostBasis,
              )}
            </p>
          </div>

          <div className="ascend-panel ascend-hud-corners p-5">
            <p className="font-orbitron text-xs uppercase tracking-wider text-accent">
              Total Gain
            </p>

            <p
              className={`mt-3 text-3xl font-bold ${
                totalGain >= 0
                  ? "text-positive"
                  : "text-negative"
              }`}
            >
              {totalGain >= 0
                ? "+"
                : "-"}

              {formatCurrency(
                Math.abs(
                  totalGain,
                ),
              )}
            </p>
          </div>

          <div className="ascend-panel ascend-hud-corners p-5">
            <p className="font-orbitron text-xs uppercase tracking-wider text-accent">
              Return
            </p>

            <p
              className={`mt-3 text-3xl font-bold ${
                totalGainPercent >=
                0
                  ? "text-positive"
                  : "text-negative"
              }`}
            >
              {totalGainPercent >=
              0
                ? "+"
                : ""}

              {totalGainPercent.toFixed(
                2,
              )}
              %
            </p>
          </div>
        </section>
      )}

      <section className="mt-6 ascend-panel ascend-hud-corners p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <p className="font-orbitron text-xs uppercase tracking-wider text-accent">
              Investment Accounts
            </p>

            <h2 className="mt-2 text-2xl font-bold">
              Organize Your Portfolio
            </h2>

            <p className="mt-2 max-w-2xl text-sm text-muted">
              Keep Individual Brokerage, Roth IRA, 401(k), HSA, ESPP, and other accounts separate while still tracking your total portfolio.
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_0.8fr_auto]">
          <input
            type="text"
            value={accountName}
            onChange={(event) =>
              setAccountName(
                event.target.value,
              )
            }
            placeholder="Account name (ex: Fidelity Roth IRA)"
            disabled={
              isSaving ||
              isInvestmentAccountsLoading
            }
            className="border border-border-strong bg-surface px-4 py-3 text-foreground outline-none transition focus:border-accent disabled:opacity-50"
          />

          <div className="relative">
            <select
              value={accountType}
              onChange={(event) =>
                setAccountType(
                  event.target
                    .value as InvestmentAccountType,
                )
              }
              disabled={
                isSaving ||
                isInvestmentAccountsLoading
              }
              className="w-full appearance-none border border-border-strong bg-surface px-4 py-3 pr-11 text-foreground outline-none transition focus:border-accent disabled:opacity-50"
            >
              <option value="Individual Brokerage">
                Individual Brokerage
              </option>
              <option value="Roth IRA">
                Roth IRA
              </option>
              <option value="Traditional IRA">
                Traditional IRA
              </option>
              <option value="401(k)">
                401(k)
              </option>
              <option value="403(b)">
                403(b)
              </option>
              <option value="HSA">
                HSA
              </option>
              <option value="ESPP">
                ESPP
              </option>
              <option value="Crypto">
                Crypto
              </option>
              <option value="Other">
                Other
              </option>
            </select>
            <SelectChevron />
          </div>

          <button
            type="button"
            onClick={
              handleAddInvestmentAccount
            }
            disabled={
              isSaving ||
              isInvestmentAccountsLoading
            }
            className="border border-accent bg-accent px-5 py-3 font-orbitron text-xs font-bold uppercase tracking-wider text-[var(--accent-contrast)] transition hover:bg-accent-hover disabled:opacity-50"
          >
            + Add Account
          </button>
        </div>

        {isInvestmentAccountsLoading ? (
          <div className="mt-6 border border-border bg-surface-elevated/30 p-5 text-center">
            <p className="ascend-micro-label">
              Syncing Accounts
            </p>

            <p className="mt-2 text-sm text-muted">
              Loading your investment accounts...
            </p>
          </div>
        ) : investmentAccounts.length > 0 ? (
          <div className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {accountTotals.map(
              ({ account, total }) => (
                <div
                  key={account.id}
                  className="ascend-panel p-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="font-semibold text-foreground">
                        {account.name}
                      </p>
                      <p className="mt-1 text-xs uppercase tracking-wider text-accent">
                        {account.account_type}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        handleDeleteInvestmentAccount(
                          account,
                        )
                      }
                      className="text-xs uppercase tracking-wider text-muted transition hover:text-accent"
                    >
                      Delete
                    </button>
                  </div>

                  <p className="mt-4 text-xl font-bold text-foreground">
                    {formatCurrency(
                      total,
                    )}
                  </p>
                </div>
              ),
            )}
          </div>
        ) : null}
      </section>

      <section className="mt-6">
        <div className="ascend-panel ascend-hud-corners p-6">
          <p className="font-orbitron text-xs uppercase tracking-wider text-accent">
            New Position
          </p>

          <h2 className="mt-2 text-2xl font-bold">
            Add Holding
          </h2>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <input
              type="text"
              value={name}
              onChange={(event) =>
                setName(
                  event.target
                    .value,
                )
              }
              placeholder="Holding name"
              disabled={
                isSaving
              }
              className="border border-border-strong bg-surface px-4 py-3 text-foreground outline-none transition focus:border-accent disabled:opacity-50"
            />

            <div className="relative">
              <select
                value={
                  selectedInvestmentAccountId
                }
                onChange={(event) =>
                  setSelectedInvestmentAccountId(
                    event.target.value,
                  )
                }
                disabled={
                  isSaving ||
                  isInvestmentAccountsLoading
                }
                className="w-full appearance-none border border-border-strong bg-surface px-4 py-3 pr-11 text-foreground outline-none transition focus:border-accent disabled:opacity-50"
              >
                <option value="">
                  Investment Account (optional)
                </option>

                {investmentAccounts.map(
                  (account) => (
                    <option
                      key={account.id}
                      value={account.id}
                    >
                      {account.name} —{" "}
                      {account.account_type}
                    </option>
                  ),
                )}
              </select>
              <SelectChevron />
            </div>

            <div className="relative">
              <select
                value={type}
                onChange={(event) =>
                  setType(
                    event.target
                      .value as InvestmentType,
                  )
                }
                disabled={
                  isSaving
                }
                className="w-full appearance-none border border-border-strong bg-surface px-4 py-3 pr-11 text-foreground outline-none transition focus:border-accent disabled:opacity-50"
              >
                <option value="Stock">
                  Stock
                </option>

                <option value="ETF">
                  ETF
                </option>

                <option value="Crypto">
                  Crypto
                </option>

                <option value="Retirement">
                  Retirement
                </option>

                <option value="Cash">
                  Cash
                </option>
              </select>
              <SelectChevron />
            </div>

            {usesShareTracking(
              type,
            ) ? (
              <>
                <input
                  type="text"
                  value={ticker}
                  onChange={(
                    event,
                  ) =>
                    setTicker(
                      event.target
                        .value,
                    )
                  }
                  placeholder="Ticker (ex: AAPL)"
                  disabled={
                    isSaving
                  }
                  className="border border-border-strong bg-surface px-4 py-3 uppercase text-foreground outline-none transition focus:border-accent disabled:opacity-50"
                />

                <input
                  type="number"
                  min="0"
                  step="any"
                  value={shares}
                  onChange={(
                    event,
                  ) =>
                    setShares(
                      event.target
                        .value,
                    )
                  }
                  placeholder="Number of shares"
                  disabled={
                    isSaving
                  }
                  className="border border-border-strong bg-surface px-4 py-3 text-foreground outline-none transition focus:border-accent disabled:opacity-50"
                />

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={
                    averagePurchasePrice
                  }
                  onChange={(
                    event,
                  ) =>
                    setAveragePurchasePrice(
                      event.target
                        .value,
                    )
                  }
                  placeholder="Average Purchase Price"
                  disabled={
                    isSaving
                  }
                  className="border border-border-strong bg-surface px-4 py-3 text-foreground outline-none transition focus:border-accent disabled:opacity-50"
                />

                <div className="border border-border bg-surface-elevated px-4 py-3">
                  <p className="text-xs uppercase tracking-wider text-muted">
                    Calculated Cost Basis
                  </p>

                  <p className="mt-1 font-semibold text-foreground">
                    {formatCurrency(
                      shares &&
                        averagePurchasePrice
                        ? parseCurrencyString(
                            shares,
                          ) *
                            parseCurrencyString(
                              averagePurchasePrice,
                            )
                        : 0,
                    )}
                  </p>
                </div>
              </>
            ) : (
              <>
                <input
                  type="text"
                  value={ticker}
                  onChange={(
                    event,
                  ) =>
                    setTicker(
                      event.target
                        .value,
                    )
                  }
                  placeholder="Ticker / label (optional)"
                  disabled={
                    isSaving
                  }
                  className="border border-border-strong bg-surface px-4 py-3 text-foreground outline-none transition focus:border-accent disabled:opacity-50"
                />

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={
                    manualValue
                  }
                  onChange={(
                    event,
                  ) =>
                    setManualValue(
                      event.target
                        .value,
                    )
                  }
                  placeholder="Current value"
                  disabled={
                    isSaving
                  }
                  className="border border-border-strong bg-surface px-4 py-3 text-foreground outline-none transition focus:border-accent disabled:opacity-50"
                />

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={
                    manualCostBasis
                  }
                  onChange={(
                    event,
                  ) =>
                    setManualCostBasis(
                      event.target
                        .value,
                    )
                  }
                  placeholder="Cost basis (optional)"
                  disabled={
                    isSaving
                  }
                  className="border border-border-strong bg-surface px-4 py-3 text-foreground outline-none transition focus:border-accent disabled:opacity-50"
                />
              </>
            )}

            <button
              type="button"
              onClick={
                handleAddHolding
              }
              disabled={
                isSaving ||
                isLoading ||
                isInvestmentAccountsLoading
              }
              className="border border-accent bg-accent px-5 py-3 font-orbitron text-xs font-bold uppercase tracking-wider text-[var(--accent-contrast)] transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSaving
                ? "Saving..."
                : "+ Add Holding"}
            </button>
          </div>
        </div>

      </section>

      <section
        id="investment-holdings-section"
        className="mt-6 ascend-panel"
      >
        <div className="border-b border-border px-4 py-4 sm:px-5 md:px-6 md:py-5">
          <p className="font-orbitron text-xs uppercase tracking-wider text-accent">
            Positions
          </p>

          <h2 className="mt-2 text-2xl font-bold">
            Holdings by Account
          </h2>
        </div>

        {isPortfolioLoading ? (
          <div className="p-8 text-center text-muted">
            Loading your investments...
          </div>
        ) : databaseInvestments.length === 0 ? (
          <div className="p-8 text-center text-muted">
            No investments yet.
          </div>
        ) : (
          <div className="space-y-4 p-3 sm:p-4 md:space-y-6 md:p-6">
            {investmentAccounts.map(
              (account) => {
                const accountInvestments =
                  databaseInvestments.filter(
                    (investment) =>
                      investment.investment_account_id ===
                      account.id,
                  );

                if (
                  accountInvestments.length === 0
                ) {
                  return null;
                }

                const accountValue =
                  accountInvestments.reduce(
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

                return (
                  <div
                    key={account.id}
                    className="border border-border bg-surface/50"
                  >
                    <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-3.5 sm:px-5 md:px-6 md:py-4">
                      <div>
                        <p className="font-semibold text-foreground">
                          {account.name}
                        </p>

                        <p className="mt-1 text-xs uppercase tracking-wider text-accent">
                          {account.account_type}
                        </p>
                      </div>

                      <p className="shrink-0 text-base font-bold text-foreground sm:text-lg">
                        {formatCurrency(
                          accountValue,
                        )}
                      </p>
                    </div>

                    <div>
                      {accountInvestments.map(
                        renderHoldingRow,
                      )}
                    </div>
                  </div>
                );
              },
            )}

            {unassignedInvestments.length >
              0 && (
              <div className="border border-border bg-surface/50">
                <div className="border-b border-border px-4 py-3.5 sm:px-5 md:px-6 md:py-4">
                  <p className="font-semibold text-foreground">
                    Unassigned Holdings
                  </p>

                  <p className="mt-1 text-xs text-muted">
                    Edit a holding to place it inside an investment account.
                  </p>
                </div>

                <div>
                  {unassignedInvestments.map(
                    renderHoldingRow,
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </section>
      {pendingAccountDeletion && (
        <div
          className="fixed inset-0 z-[70] overflow-y-auto bg-black/80 px-3 py-4 backdrop-blur-sm sm:px-4 sm:py-6"
          onMouseDown={() => {
            if (!isSaving) {
              closeAccountDeleteDialog();
            }
          }}
        >
          <div className="flex min-h-full items-center justify-center">
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="investment-account-delete-title"
              aria-describedby="investment-account-delete-description"
              className="relative w-full max-w-lg overflow-hidden border border-negative/45 bg-surface shadow-[0_0_36px_rgba(239,68,68,0.12)]"
              onMouseDown={(event) =>
                event.stopPropagation()
              }
              style={{
                clipPath:
                  "polygon(14px 0, 100% 0, 100% calc(100% - 14px), calc(100% - 14px) 100%, 0 100%, 0 14px)",
              }}
            >
              <div
                className="pointer-events-none absolute left-0 top-0 h-px w-1/3 bg-gradient-to-r from-negative/80 to-transparent"
                aria-hidden="true"
              />

              <div className="relative p-5 sm:p-6">
                <div className="border-b border-border pb-4">
                  <div className="flex items-center gap-3">
                    <span className="font-orbitron text-[10px] font-bold uppercase tracking-[0.14em] text-negative">
                      Delete Investment Account
                    </span>

                    <span
                      className="h-px w-8 bg-negative/60"
                      aria-hidden="true"
                    />
                  </div>

                  <h2
                    id="investment-account-delete-title"
                    className="mt-2.5 font-orbitron text-xl font-black uppercase tracking-tight text-foreground"
                  >
                    {pendingAccountDeletion.name}
                  </h2>

                  <p
                    id="investment-account-delete-description"
                    className="mt-2 text-sm leading-6 text-muted"
                  >
                    {pendingAccountHoldings.length > 0
                      ? `This account currently contains ${pendingAccountHoldings.length} holding${
                          pendingAccountHoldings.length === 1
                            ? ""
                            : "s"
                        } worth ${formatCurrency(
                          pendingAccountValue,
                        )}. Choose whether Ascend should delete those holdings with the account, or leave everything untouched so you can manage them manually.`
                      : "This account has no holdings. You can safely delete the account."}
                  </p>
                </div>

                {pendingAccountHoldings.length > 0 && (
                  <div className="mt-4 border border-negative/30 bg-negative-subtle px-4 py-3">
                    <p className="font-orbitron text-[10px] font-bold uppercase tracking-[0.12em] text-negative">
                      Permanent Action
                    </p>

                    <p className="mt-1.5 text-xs leading-5 text-muted">
                      Delete Account + Holdings permanently removes the account and every holding currently assigned to it. This cannot be undone.
                    </p>
                  </div>
                )}

                <div className="mt-5 grid gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      void confirmDeleteInvestmentAccount(
                        pendingAccountHoldings.length >
                          0,
                      )
                    }
                    disabled={isSaving}
                    className="border border-negative/60 bg-negative px-4 py-3 font-orbitron text-[11px] font-bold uppercase tracking-[0.08em] text-white transition hover:bg-negative/90 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isSaving
                      ? "Deleting..."
                      : pendingAccountHoldings.length >
                          0
                        ? `Delete Account + ${pendingAccountHoldings.length} Holding${
                            pendingAccountHoldings.length ===
                            1
                              ? ""
                              : "s"
                          }`
                        : "Delete Account"}
                  </button>

                  {pendingAccountHoldings.length > 0 && (
                    <button
                      type="button"
                      onClick={
                        handleManageHoldingsManually
                      }
                      disabled={isSaving}
                      className="ascend-action-outline justify-center px-4 py-3 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {"I\'ll Manage Holdings Manually"}
                      <span
                        className="ml-1"
                        aria-hidden="true"
                      >
                        ›
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={
                      closeAccountDeleteDialog
                    }
                    disabled={isSaving}
                    className="border border-border-strong px-4 py-3 font-orbitron text-[11px] font-bold uppercase tracking-[0.08em] text-secondary transition hover:border-accent hover:bg-accent-subtle hover:text-accent disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

    </AppPageShell>
  );
}
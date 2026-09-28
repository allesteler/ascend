"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import AppPageShell from "@/components/Layout/AppPageShell";
import { useFinance } from "@/context/FinanceContext";

import {
  createBudget,
  deleteBudget,
  getBudgets,
  updateBudget,
  type DatabaseBudget,
} from "@/lib/services/budget";

import { createClient } from "@/lib/supabase/client";

import {
  formatCurrency,
  parseCurrencyString,
} from "@/lib/utils/financeFormatters";

export default function BudgetPageClient() {
  const {
    isFinanceLoading,
    transactions,
    budgets,
    setBudgets,
  } = useFinance();

  const [
    databaseBudgets,
    setDatabaseBudgets,
  ] = useState<DatabaseBudget[]>([]);

  const [
    isLoading,
    setIsLoading,
  ] = useState(true);

  const [
    isSaving,
    setIsSaving,
  ] = useState(false);

  const [
    errorMessage,
    setErrorMessage,
  ] = useState("");

  const [newCategory, setNewCategory] = useState("");
  const [newLimit, setNewLimit] = useState("");

  const [
    editingBudgetId,
    setEditingBudgetId,
  ] = useState<string | null>(null);

  const [
    editingCategory,
    setEditingCategory,
  ] = useState("");

  const [
    editingLimit,
    setEditingLimit,
  ] = useState("");

  const spendingByCategory = useMemo(() => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;

    return transactions
      .filter((transaction) => {
        if (
          transaction.transactionType !==
          "expense"
        ) {
          return false;
        }

        const [year, month] =
          transaction.transactionDate
            .split("-")
            .map(Number);

        return (
          year === currentYear &&
          month === currentMonth
        );
      })
      .reduce<Record<string, number>>(
        (totals, transaction) => {
          const categoryKey =
            transaction.category
              .trim()
              .toLowerCase();

          const current =
            totals[categoryKey] ?? 0;

          totals[categoryKey] =
            current +
            transaction.amountValue;

          return totals;
        },
        {},
      );
  }, [transactions]);

  const totalBudget = budgets.reduce(
    (total, budget) =>
      total + budget.limit,
    0,
  );

  const totalSpent = budgets.reduce(
    (total, budget) =>
      total +
      (spendingByCategory[
        budget.name
          .trim()
          .toLowerCase()
      ] ?? 0),
    0,
  );

  const remainingBudget =
    totalBudget - totalSpent;

  const isPageLoading =
    isLoading || isFinanceLoading;

  const loadBudgets =
    useCallback(async () => {
      try {
        setErrorMessage("");

        const rows = await getBudgets();

        setDatabaseBudgets(rows);

        setBudgets(
          rows.map((budget) => ({
            name: budget.category,
            limit: Number(
              budget.monthly_limit,
            ),
          })),
        );
      } catch (error) {
        console.error(
          "Failed to load budgets:",
          error,
        );

        setErrorMessage(
          "Could not load your budgets.",
        );
      } finally {
        setIsLoading(false);
      }
    }, [setBudgets]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadBudgets();
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [loadBudgets]);

  async function handleAddBudget() {
    if (
      !newCategory.trim() ||
      !newLimit.trim()
    ) {
      return;
    }

    const numericLimit =
      parseCurrencyString(newLimit);

    if (
      !Number.isFinite(numericLimit) ||
      numericLimit <= 0
    ) {
      setErrorMessage(
        "Enter a valid monthly limit greater than $0.",
      );
      return;
    }

    const budgetExists = databaseBudgets.some(
      (budget) =>
        budget.category.toLowerCase() ===
        newCategory.trim().toLowerCase(),
    );

    if (budgetExists) {
      setErrorMessage(
        "A budget for that category already exists.",
      );
      return;
    }

    setIsSaving(true);
    setErrorMessage("");

    try {
      const supabase = createClient();

      const {
        data: userData,
        error: userError,
      } = await supabase.auth.getUser();

      if (
        userError ||
        !userData.user
      ) {
        throw new Error(
          "You must be signed in to add a budget.",
        );
      }

      await createBudget({
        user_id: userData.user.id,
        category: newCategory.trim(),
        monthly_limit: numericLimit,
      });

      await loadBudgets();

      setNewCategory("");
      setNewLimit("");
    } catch (error) {
      console.error(
        "Failed to create budget:",
        error,
      );

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Could not create your budget.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  function handleStartEdit(
    budget: DatabaseBudget,
  ) {
    setEditingBudgetId(
      budget.id,
    );

    setEditingCategory(
      budget.category,
    );

    setEditingLimit(
      Number(
        budget.monthly_limit,
      ).toString(),
    );
  }

  function handleCancelEdit() {
    setEditingBudgetId(null);
    setEditingCategory("");
    setEditingLimit("");
  }

  async function handleSaveEdit() {
    if (
      !editingBudgetId ||
      !editingCategory.trim() ||
      !editingLimit.trim()
    ) {
      return;
    }

    const numericLimit =
      parseCurrencyString(
        editingLimit,
      );

    if (
      !Number.isFinite(numericLimit) ||
      numericLimit <= 0
    ) {
      setErrorMessage(
        "Enter a valid monthly limit greater than $0.",
      );
      return;
    }

    const duplicateBudget =
      databaseBudgets.some(
        (budget) =>
          budget.id !== editingBudgetId &&
          budget.category
            .trim()
            .toLowerCase() ===
            editingCategory
              .trim()
              .toLowerCase(),
      );

    if (duplicateBudget) {
      setErrorMessage(
        "A budget for that category already exists.",
      );
      return;
    }

    setIsSaving(true);
    setErrorMessage("");

    try {
      await updateBudget(
        editingBudgetId,
        {
          category:
            editingCategory.trim(),
          monthly_limit:
            numericLimit,
        },
      );

      await loadBudgets();

      handleCancelEdit();
    } catch (error) {
      console.error(
        "Failed to update budget:",
        error,
      );

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Could not update your budget.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDeleteBudget(
    id: string,
    categoryName: string,
  ) {
    const confirmed =
      window.confirm(
        `Delete the "${categoryName}" budget?`,
      );

    if (!confirmed) {
      return;
    }

    setIsSaving(true);
    setErrorMessage("");

    try {
      await deleteBudget(id);

      await loadBudgets();

      if (
        editingBudgetId === id
      ) {
        handleCancelEdit();
      }
    } catch (error) {
      console.error(
        "Failed to delete budget:",
        error,
      );

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Could not delete your budget.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <AppPageShell
      eyebrow="Spending Control"
      title="Budget"
      description="Set monthly category limits and compare them against your actual spending."
    >
      {errorMessage && (
        <section className="ascend-panel-negative mb-6 px-5 py-4">
          <p className="text-sm text-negative">
            {errorMessage}
          </p>
        </section>
      )}

      {isPageLoading ? (
        <section className="ascend-panel ascend-hud-corners p-6">
          <div className="flex min-h-32 items-center justify-center text-center">
            <div>
              <p className="ascend-micro-label">
                Syncing Budget
              </p>

              <p className="mt-3 text-sm text-muted">
                Calculating your monthly budget,
                spending, and remaining balance...
              </p>
            </div>
          </div>
        </section>
      ) : (
        <section className="grid gap-4 md:grid-cols-3">
          <div className="ascend-panel ascend-hud-corners p-5">
            <div className="flex items-start justify-between gap-4">
              <p className="ascend-micro-label">
                Monthly Budget
              </p>
              <span className="ascend-panel-id">01</span>
            </div>

            <p className="mt-4 text-3xl font-black tracking-tight text-foreground">
              {formatCurrency(totalBudget)}
            </p>

            <p className="mt-3 text-xs uppercase tracking-[0.1em] text-muted">
              Total planned allocation
            </p>
          </div>

          <div className="ascend-panel ascend-hud-corners p-5">
            <div className="flex items-start justify-between gap-4">
              <p className="ascend-micro-label">
                Spent
              </p>
              <span className="ascend-panel-id">02</span>
            </div>

            <p className="mt-4 text-3xl font-black tracking-tight text-negative">
              {formatCurrency(totalSpent)}
            </p>

            <p className="mt-3 text-xs uppercase tracking-[0.1em] text-muted">
              Recorded budget spending
            </p>
          </div>

          <div className="ascend-panel ascend-hud-corners border-accent/40 p-5">
            <div className="flex items-start justify-between gap-4">
              <p className="ascend-micro-label">
                Remaining
              </p>
              <span className="ascend-panel-id text-accent">03</span>
            </div>

            <p
              className={`mt-4 text-3xl font-black tracking-tight ${
                remainingBudget >= 0
                  ? "text-positive"
                  : "text-negative"
              }`}
            >
              {remainingBudget < 0 ? "-" : ""}
              {formatCurrency(
                Math.abs(remainingBudget),
              )}
            </p>

            <p className="mt-3 text-xs uppercase tracking-[0.1em] text-muted">
              {remainingBudget >= 0
                ? "Available budget capacity"
                : "Monthly budget exceeded"}
            </p>
          </div>
        </section>
      )}

      <section className="ascend-panel ascend-hud-corners mt-6 p-6">
        <div className="flex items-center gap-3">
          <span className="ascend-micro-label">
            New Category
          </span>
          <span className="h-px w-10 bg-accent/60" />
          <span className="ascend-panel-id">04</span>
        </div>

        <h2 className="mt-3 font-orbitron text-xl font-black uppercase tracking-tight text-foreground">
          Add Budget
        </h2>

        <p className="mt-2 text-sm text-muted">
          Create a monthly spending limit for a transaction category.
        </p>

        <div className="mt-6 grid gap-4 md:grid-cols-[1fr_0.6fr_auto]">
          <input
            type="text"
            value={newCategory}
            onChange={(event) =>
              setNewCategory(
                event.target.value,
              )
            }
            placeholder="Ex: Shopping"
            disabled={
              isSaving ||
              isPageLoading
            }
            className="border border-border-strong bg-surface px-4 py-3 text-foreground outline-none transition placeholder:text-muted focus:border-accent disabled:opacity-50"
          />

          <input
            type="number"
            min="0"
            step="0.01"
            value={newLimit}
            onChange={(event) =>
              setNewLimit(
                event.target.value,
              )
            }
            placeholder="Monthly limit"
            disabled={
              isSaving ||
              isPageLoading
            }
            className="border border-border-strong bg-surface px-4 py-3 text-foreground outline-none transition placeholder:text-muted focus:border-accent disabled:opacity-50"
          />

          <button
            type="button"
            onClick={handleAddBudget}
            disabled={
              isSaving ||
              isPageLoading
            }
            className="ascend-action disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span>+ Add</span>
            <span>›</span>
          </button>
        </div>
      </section>

      <section className="ascend-panel ascend-hud-corners mt-6">
        <div className="border-b border-border px-6 py-5">
          <div className="flex items-center gap-3">
            <span className="ascend-micro-label">
              Monthly Limits
            </span>
            <span className="h-px w-10 bg-accent/60" />
            <span className="ascend-panel-id">05</span>
          </div>

          <h2 className="mt-3 font-orbitron text-xl font-black uppercase tracking-tight text-foreground">
            Budget Categories
          </h2>

          <p className="mt-2 text-sm text-muted">
            Track utilization and remaining capacity for each category.
          </p>
        </div>

        {isPageLoading ? (
          <div className="flex min-h-64 items-center justify-center p-8 text-center">
            <div>
              <p className="ascend-micro-label">
                Syncing
              </p>

              <p className="mt-3 text-sm text-muted">
                Loading your budgets...
              </p>
            </div>
          </div>
        ) : databaseBudgets.length === 0 ? (
          <div className="p-5 sm:p-6">
            <div className="flex min-h-[150px] items-center border border-border bg-surface-elevated/35 px-4 py-5 sm:min-h-[170px] sm:px-5">
              <div className="flex items-start gap-3">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-accent shadow-[0_0_8px_var(--accent-glow)]" />

                <div>
                  <p className="font-orbitron text-[10px] font-bold uppercase tracking-[0.14em] text-accent">
                    No Budget Data
                  </p>

                  <p className="mt-2 font-semibold text-foreground">
                    No budgets yet
                  </p>

                  <p className="mt-1.5 text-sm leading-5 text-muted">
                    Add your first budget category above to start tracking monthly spending limits.
                  </p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid gap-4 p-6 lg:grid-cols-2">
            {databaseBudgets.map(
              (budget, index) => {
                const limit = Number(
                  budget.monthly_limit,
                );

                const spent =
                  spendingByCategory[
                    budget.category
                      .trim()
                      .toLowerCase()
                  ] ?? 0;

                const percentage =
                  limit > 0
                    ? (spent / limit) * 100
                    : 0;

                const progressWidth =
                  Math.min(
                    percentage,
                    100,
                  );

                const overBudget =
                  spent > limit;

                const warningBudget =
                  !overBudget &&
                  percentage >= 80;

                const remaining =
                  limit - spent;

                const isEditing =
                  editingBudgetId ===
                  budget.id;

                const statusLabel =
                  overBudget
                    ? "Over Limit"
                    : warningBudget
                      ? "Watch"
                      : "On Track";

                const statusTextClass =
                  overBudget
                    ? "text-negative"
                    : warningBudget
                      ? "text-warning"
                      : "text-positive";

                const progressClass =
                  overBudget
                    ? "bg-negative"
                    : warningBudget
                      ? "bg-warning"
                      : "bg-positive";

                return (
                  <div
                    key={budget.id}
                    className={`relative border p-5 transition ${
                      overBudget
                        ? "border-negative/40 bg-negative-subtle"
                        : warningBudget
                          ? "border-warning/35 bg-warning-subtle"
                          : "border-border bg-surface-elevated/55"
                    }`}
                  >
                    <span className="absolute right-4 top-4 font-orbitron text-[10px] tracking-[0.14em] text-muted">
                      {String(index + 1).padStart(
                        2,
                        "0",
                      )}
                    </span>

                    {isEditing ? (
                      <>
                        <div className="grid gap-3 pr-10 sm:grid-cols-2">
                          <input
                            type="text"
                            value={
                              editingCategory
                            }
                            onChange={(
                              event,
                            ) =>
                              setEditingCategory(
                                event
                                  .target
                                  .value,
                              )
                            }
                            disabled={
                              isSaving
                            }
                            className="border border-border-strong bg-surface px-3 py-2 text-foreground outline-none transition focus:border-accent disabled:opacity-50"
                          />

                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={
                              editingLimit
                            }
                            onChange={(
                              event,
                            ) =>
                              setEditingLimit(
                                event
                                  .target
                                  .value,
                              )
                            }
                            disabled={
                              isSaving
                            }
                            className="border border-border-strong bg-surface px-3 py-2 text-foreground outline-none transition focus:border-accent disabled:opacity-50"
                          />
                        </div>

                        <div className="mt-4 flex gap-3">
                          <button
                            type="button"
                            onClick={
                              handleSaveEdit
                            }
                            disabled={
                              isSaving
                            }
                            className="ascend-action px-4 py-2 disabled:opacity-50"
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
                            className="ascend-action-outline px-4 py-2 disabled:opacity-50"
                          >
                            Cancel
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="flex items-start justify-between gap-4 pr-10">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-3">
                              <p className="truncate font-semibold text-foreground">
                                {
                                  budget.category
                                }
                              </p>

                              <span
                                className={`font-orbitron text-[9px] uppercase tracking-[0.14em] ${statusTextClass}`}
                              >
                                {statusLabel}
                              </span>
                            </div>

                            <p className="mt-2 text-sm text-muted">
                              {formatCurrency(
                                spent,
                              )}{" "}
                              of{" "}
                              {formatCurrency(
                                limit,
                              )}
                            </p>
                          </div>

                          <div className="flex gap-3">
                            <button
                              type="button"
                              onClick={() =>
                                handleStartEdit(
                                  budget,
                                )
                              }
                              className="text-xs uppercase tracking-wider text-muted transition hover:text-accent"
                            >
                              Edit
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                handleDeleteBudget(
                                  budget.id,
                                  budget.category,
                                )
                              }
                              className="text-xs uppercase tracking-wider text-muted transition hover:text-negative"
                            >
                              Delete
                            </button>
                          </div>
                        </div>

                        <div className="mt-5 h-1.5 overflow-hidden bg-border">
                          <div
                            className={`h-full transition-[width] duration-500 ${progressClass}`}
                            style={{
                              width: `${progressWidth}%`,
                            }}
                          />
                        </div>

                        <div className="mt-3 flex justify-between gap-4 text-xs">
                          <span
                            className={`font-semibold ${statusTextClass}`}
                          >
                            {percentage.toFixed(
                              1,
                            )}
                            %
                          </span>

                          <span
                            className={
                              overBudget
                                ? "text-negative"
                                : "text-muted"
                            }
                          >
                            {overBudget
                              ? `${formatCurrency(
                                  Math.abs(
                                    remaining,
                                  ),
                                )} over`
                              : `${formatCurrency(
                                  remaining,
                                )} left`}
                          </span>
                        </div>
                      </>
                    )}
                  </div>
                );
              },
            )}
          </div>
        )}
      </section>
    </AppPageShell>
  );
}
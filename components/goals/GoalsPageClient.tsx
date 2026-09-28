"use client";

import {
  useCallback,
  useEffect,
  useState,
} from "react";

import AppPageShell from "@/components/Layout/AppPageShell";
import { useFinance } from "@/context/FinanceContext";

import {
  createGoal,
  deleteGoal,
  getGoals,
  updateGoal,
  type DatabaseGoal,
} from "@/lib/services/goals";

import { createClient } from "@/lib/supabase/client";

import {
  formatCurrency,
  parseCurrencyString,
} from "@/lib/utils/financeFormatters";

export default function GoalsPageClient() {
  const {
    goals,
    setGoals,
  } = useFinance();

  const [
    databaseGoals,
    setDatabaseGoals,
  ] = useState<DatabaseGoal[]>([]);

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

  const [
    goalName,
    setGoalName,
  ] = useState("");

  const [
    goalTarget,
    setGoalTarget,
  ] = useState("");

  const [
    goalCurrent,
    setGoalCurrent,
  ] = useState("");

  const [
    editingGoalId,
    setEditingGoalId,
  ] = useState<string | null>(null);

  const [
    editingName,
    setEditingName,
  ] = useState("");

  const [
    editingTarget,
    setEditingTarget,
  ] = useState("");

  const [
    editingCurrent,
    setEditingCurrent,
  ] = useState("");

  const [
    customContributionGoalId,
    setCustomContributionGoalId,
  ] = useState<string | null>(null);

  const [
    customContributionAmount,
    setCustomContributionAmount,
  ] = useState("");

  const totalTarget = goals.reduce(
    (total, goal) =>
      total + goal.targetAmount,
    0,
  );

  const totalSaved = goals.reduce(
    (total, goal) =>
      total + goal.currentAmount,
    0,
  );

  const overallProgress =
    totalTarget > 0
      ? (totalSaved / totalTarget) * 100
      : 0;

  const loadGoals =
    useCallback(async () => {
      try {
        setErrorMessage("");

        const rows = await getGoals();

        setDatabaseGoals(rows);

        setGoals(
          rows.map((goal) => ({
            id: goal.id,
            name: goal.name,
            targetAmount: Number(
              goal.target_amount,
            ),
            currentAmount: Number(
              goal.current_amount,
            ),
          })),
        );
      } catch (error) {
        console.error(
          "Failed to load goals:",
          error,
        );

        setErrorMessage(
          "Could not load your goals.",
        );
      } finally {
        setIsLoading(false);
      }
    }, [setGoals]);

  useEffect(() => {
    const timeoutId =
      window.setTimeout(() => {
        void loadGoals();
      }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [loadGoals]);

  async function handleAddGoal() {
    if (
      !goalName.trim() ||
      !goalTarget.trim()
    ) {
      return;
    }

    const numericTarget =
      parseCurrencyString(
        goalTarget,
      );

    const numericCurrent =
      goalCurrent.trim()
        ? parseCurrencyString(
            goalCurrent,
          )
        : 0;

    if (
      !Number.isFinite(numericTarget) ||
      !Number.isFinite(numericCurrent) ||
      numericTarget <= 0 ||
      numericCurrent < 0
    ) {
      setErrorMessage(
        "Enter a valid target greater than $0 and a saved amount of $0 or more.",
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
          "You must be signed in to add a goal.",
        );
      }

      await createGoal({
        user_id: userData.user.id,
        name: goalName.trim(),
        target_amount: numericTarget,
        current_amount: Math.min(
          numericCurrent,
          numericTarget,
        ),
      });

      await loadGoals();

      setGoalName("");
      setGoalTarget("");
      setGoalCurrent("");
    } catch (error) {
      console.error(
        "Failed to create goal:",
        error,
      );

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Could not create your goal.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  function handleStartEdit(
    goal: DatabaseGoal,
  ) {
    setEditingGoalId(goal.id);

    setEditingName(goal.name);

    setEditingTarget(
      Number(
        goal.target_amount,
      ).toString(),
    );

    setEditingCurrent(
      Number(
        goal.current_amount,
      ).toString(),
    );

    setCustomContributionGoalId(
      null,
    );

    setCustomContributionAmount(
      "",
    );
  }

  function handleCancelEdit() {
    setEditingGoalId(null);
    setEditingName("");
    setEditingTarget("");
    setEditingCurrent("");
  }

  async function handleSaveEdit() {
    if (
      !editingGoalId ||
      !editingName.trim() ||
      !editingTarget.trim()
    ) {
      return;
    }

    const numericTarget =
      parseCurrencyString(
        editingTarget,
      );

    const numericCurrent =
      parseCurrencyString(
        editingCurrent,
      );

    if (
      !Number.isFinite(numericTarget) ||
      !Number.isFinite(numericCurrent) ||
      numericTarget <= 0 ||
      numericCurrent < 0
    ) {
      setErrorMessage(
        "Enter a valid target greater than $0 and a saved amount of $0 or more.",
      );
      return;
    }

    setIsSaving(true);
    setErrorMessage("");

    try {
      await updateGoal(
        editingGoalId,
        {
          name: editingName.trim(),
          target_amount: numericTarget,
          current_amount: Math.min(
            numericCurrent,
            numericTarget,
          ),
        },
      );

      await loadGoals();

      handleCancelEdit();
    } catch (error) {
      console.error(
        "Failed to update goal:",
        error,
      );

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Could not update your goal.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleAddContribution(
    goal: DatabaseGoal,
    amount: number,
  ) {
    if (
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      setErrorMessage(
        "Enter a contribution greater than $0.",
      );
      return;
    }

    const currentAmount = Number(
      goal.current_amount,
    );

    const targetAmount = Number(
      goal.target_amount,
    );

    if (
      !Number.isFinite(currentAmount) ||
      !Number.isFinite(targetAmount) ||
      currentAmount < 0 ||
      targetAmount <= 0
    ) {
      setErrorMessage(
        "This goal contains invalid saved or target values. Edit the goal and correct them before adding a contribution.",
      );
      return;
    }

    const updatedAmount = Math.min(
      currentAmount + amount,
      targetAmount,
    );

    setIsSaving(true);
    setErrorMessage("");

    try {
      await updateGoal(
        goal.id,
        {
          current_amount: updatedAmount,
        },
      );

      await loadGoals();

      setCustomContributionGoalId(
        null,
      );

      setCustomContributionAmount(
        "",
      );
    } catch (error) {
      console.error(
        "Failed to add contribution:",
        error,
      );

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Could not update your goal.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  function handleOpenCustomContribution(
    goalId: string,
  ) {
    setCustomContributionGoalId(
      goalId,
    );

    setCustomContributionAmount(
      "",
    );
  }

  function handleCancelCustomContribution() {
    setCustomContributionGoalId(
      null,
    );

    setCustomContributionAmount(
      "",
    );
  }

  async function handleSubmitCustomContribution(
    goal: DatabaseGoal,
  ) {
    const amount =
      parseCurrencyString(
        customContributionAmount,
      );

    if (
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      setErrorMessage(
        "Enter a contribution greater than $0.",
      );
      return;
    }

    await handleAddContribution(
      goal,
      amount,
    );
  }

  async function handleDeleteGoal(
    id: string,
    goalName: string,
  ) {
    const confirmed =
      window.confirm(
        `Delete the "${goalName}" goal?`,
      );

    if (!confirmed) {
      return;
    }

    setIsSaving(true);
    setErrorMessage("");

    try {
      await deleteGoal(id);

      await loadGoals();

      if (
        editingGoalId === id
      ) {
        handleCancelEdit();
      }

      if (
        customContributionGoalId ===
        id
      ) {
        handleCancelCustomContribution();
      }
    } catch (error) {
      console.error(
        "Failed to delete goal:",
        error,
      );

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Could not delete your goal.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <AppPageShell
      eyebrow="Future Planning"
      title="Goals"
      description="Track emergency funds, major purchases, vacations, and long-term savings targets."
    >
      {errorMessage && (
        <section className="ascend-panel-negative mb-6 px-5 py-4">
          <p className="text-sm text-negative">{errorMessage}</p>
        </section>
      )}

      {isLoading ? (
        <section className="ascend-panel ascend-hud-corners p-6">
          <div className="flex min-h-32 items-center justify-center text-center">
            <div>
              <p className="ascend-micro-label">
                Syncing Goals
              </p>

              <p className="mt-3 text-sm text-muted">
                Calculating your targets, savings, and overall progress...
              </p>
            </div>
          </div>
        </section>
      ) : (
        <section className="grid gap-4 md:grid-cols-3">
          <div className="ascend-panel ascend-hud-corners p-5">
            <div className="flex items-start justify-between gap-4">
              <p className="ascend-micro-label">
                Total Goal Value
              </p>
              <span className="ascend-panel-id">01</span>
            </div>

            <p className="mt-4 text-3xl font-black tracking-tight text-foreground">
              {formatCurrency(totalTarget)}
            </p>

            <p className="mt-3 text-xs uppercase tracking-[0.1em] text-muted">
              Combined savings targets
            </p>
          </div>

          <div className="ascend-panel ascend-hud-corners p-5">
            <div className="flex items-start justify-between gap-4">
              <p className="ascend-micro-label">
                Saved Toward Goals
              </p>
              <span className="ascend-panel-id">02</span>
            </div>

            <p className="mt-4 text-3xl font-black tracking-tight text-positive">
              {formatCurrency(totalSaved)}
            </p>

            <p className="mt-3 text-xs uppercase tracking-[0.1em] text-muted">
              Capital committed to objectives
            </p>
          </div>

          <div className="ascend-panel ascend-hud-corners border-accent/40 p-5">
            <div className="flex items-start justify-between gap-4">
              <p className="ascend-micro-label">
                Overall Progress
              </p>
              <span className="ascend-panel-id text-accent">03</span>
            </div>

            <p className="mt-4 text-3xl font-black tracking-tight text-positive">
              {overallProgress.toFixed(1)}%
            </p>

            <div className="mt-4 h-1.5 overflow-hidden bg-border">
              <div
                className="h-full bg-accent transition-[width] duration-500"
                style={{
                  width: `${Math.min(
                    overallProgress,
                    100,
                  )}%`,
                }}
              />
            </div>

            <p className="mt-3 text-xs uppercase tracking-[0.1em] text-muted">
              Portfolio goal completion
            </p>
          </div>
        </section>
      )}

      <section className="ascend-panel ascend-hud-corners mt-6 p-6">
        <div className="flex items-center gap-3">
          <span className="ascend-micro-label">New Target</span>
          <span className="h-px w-10 bg-accent/60" />
          <span className="ascend-panel-id">04</span>
        </div>

        <h2 className="mt-3 font-orbitron text-xl font-black uppercase tracking-tight text-foreground">
          Add Savings Goal
        </h2>

        <p className="mt-2 text-sm text-muted">
          Define a financial objective and begin tracking progress toward it.
        </p>

        <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_0.6fr_0.6fr_auto]">
          <input
            type="text"
            value={goalName}
            onChange={(event) => setGoalName(event.target.value)}
            placeholder="Ex: New Car"
            disabled={
              isSaving ||
              isLoading
            }
            className="border border-border-strong bg-surface px-4 py-3 text-foreground outline-none transition placeholder:text-muted focus:border-accent disabled:opacity-50"
          />
          <input
            type="number"
            min="0"
            step="0.01"
            value={goalTarget}
            onChange={(event) => setGoalTarget(event.target.value)}
            placeholder="Target amount"
            disabled={
              isSaving ||
              isLoading
            }
            className="border border-border-strong bg-surface px-4 py-3 text-foreground outline-none transition placeholder:text-muted focus:border-accent disabled:opacity-50"
          />
          <input
            type="number"
            min="0"
            step="0.01"
            value={goalCurrent}
            onChange={(event) => setGoalCurrent(event.target.value)}
            placeholder="Already saved"
            disabled={
              isSaving ||
              isLoading
            }
            className="border border-border-strong bg-surface px-4 py-3 text-foreground outline-none transition placeholder:text-muted focus:border-accent disabled:opacity-50"
          />
          <button
            type="button"
            onClick={handleAddGoal}
            disabled={
              isSaving ||
              isLoading
            }
            className="ascend-action disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span>+ Add Goal</span>
            <span>›</span>
          </button>
        </div>
      </section>

      <section className="ascend-panel ascend-hud-corners mt-6">
        <div className="border-b border-border px-6 py-5">
          <div className="flex items-center gap-3">
            <span className="ascend-micro-label">Savings Targets</span>
            <span className="h-px w-10 bg-accent/60" />
            <span className="ascend-panel-id">05</span>
          </div>
          <h2 className="mt-3 font-orbitron text-xl font-black uppercase tracking-tight text-foreground">
            Active Goals
          </h2>
          <p className="mt-2 text-sm text-muted">
            Track each objective, add contributions, and complete your financial missions.
          </p>
        </div>

        {isLoading ? (
          <div className="flex min-h-64 items-center justify-center p-8 text-center">
            <div>
              <p className="ascend-micro-label">Syncing</p>
              <p className="mt-3 text-sm text-muted">Loading your goals...</p>
            </div>
          </div>
        ) : databaseGoals.length === 0 ? (
          <div className="p-5 sm:p-6">
            <div className="flex min-h-[150px] items-center border border-border bg-surface-elevated/35 px-4 py-5 sm:min-h-[170px] sm:px-5">
              <div className="flex items-start gap-3">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-accent shadow-[0_0_8px_var(--accent-glow)]" />

                <div>
                  <p className="font-orbitron text-[10px] font-bold uppercase tracking-[0.14em] text-accent">
                    No Goal Data
                  </p>

                  <p className="mt-2 font-semibold text-foreground">
                    No goals yet
                  </p>

                  <p className="mt-1.5 text-sm leading-5 text-muted">
                    Add your first savings goal above to begin tracking progress toward a financial objective.
                  </p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid gap-4 p-6 lg:grid-cols-2">
            {databaseGoals.map((goal, index) => {
              const targetAmount = Number(goal.target_amount);
              const currentAmount = Number(goal.current_amount);
              const progress =
                targetAmount > 0 ? (currentAmount / targetAmount) * 100 : 0;
              const remaining = Math.max(targetAmount - currentAmount, 0);
              const isEditing = editingGoalId === goal.id;
              const isCustomContributionOpen =
                customContributionGoalId === goal.id;
              const isComplete = remaining <= 0;

              return (
                <div
                  key={goal.id}
                  className={`relative border p-5 transition ${
                    isComplete
                      ? "border-positive/40 bg-positive-subtle"
                      : "border-border bg-surface-elevated/55"
                  }`}
                >
                  <span className="absolute right-4 top-4 font-orbitron text-[10px] tracking-[0.14em] text-muted">
                    OBJ_{String(index + 1).padStart(2, "0")}
                  </span>

                  {isEditing ? (
                    <>
                      <div className="grid gap-3 pr-16">
                        <input
                          type="text"
                          value={editingName}
                          onChange={(event) => setEditingName(event.target.value)}
                          disabled={isSaving}
                          className="border border-border-strong bg-surface px-3 py-2 text-foreground outline-none transition focus:border-accent disabled:opacity-50"
                        />
                        <div className="grid gap-3 sm:grid-cols-2">
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={editingTarget}
                            onChange={(event) =>
                              setEditingTarget(event.target.value)
                            }
                            placeholder="Target"
                            disabled={isSaving}
                            className="border border-border-strong bg-surface px-3 py-2 text-foreground outline-none transition focus:border-accent disabled:opacity-50"
                          />
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={editingCurrent}
                            onChange={(event) =>
                              setEditingCurrent(event.target.value)
                            }
                            placeholder="Saved"
                            disabled={isSaving}
                            className="border border-border-strong bg-surface px-3 py-2 text-foreground outline-none transition focus:border-accent disabled:opacity-50"
                          />
                        </div>
                      </div>

                      <div className="mt-4 flex gap-3">
                        <button
                          type="button"
                          onClick={handleSaveEdit}
                          disabled={isSaving}
                          className="ascend-action px-4 py-2 disabled:opacity-50"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={handleCancelEdit}
                          disabled={isSaving}
                          className="ascend-action-outline px-4 py-2 disabled:opacity-50"
                        >
                          Cancel
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-4 pr-16">
                        <div>
                          <div className="flex flex-wrap items-center gap-3">
                            <p className="ascend-micro-label">
                              {isComplete ? "Objective Complete" : "Active Objective"}
                            </p>
                            <span
                              className={`h-1.5 w-1.5 ${
                                isComplete ? "bg-positive" : "bg-accent"
                              }`}
                            />
                          </div>
                          <h3 className="mt-2 text-xl font-bold text-foreground">
                            {goal.name}
                          </h3>
                        </div>

                        <div className="flex gap-3">
                          <button
                            type="button"
                            onClick={() => handleStartEdit(goal)}
                            className="text-xs uppercase tracking-wider text-muted transition hover:text-accent"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleDeleteGoal(goal.id, goal.name)
                            }
                            className="text-xs uppercase tracking-wider text-muted transition hover:text-negative"
                          >
                            Delete
                          </button>
                        </div>
                      </div>

                      <div className="mt-6 grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-xs uppercase tracking-[0.1em] text-muted">
                            Saved
                          </p>
                          <p className="mt-1 text-2xl font-black text-positive">
                            {formatCurrency(currentAmount)}
                          </p>
                        </div>

                        <div className="text-right">
                          <p className="text-xs uppercase tracking-[0.1em] text-muted">
                            Target
                          </p>
                          <p className="mt-1 font-semibold text-foreground">
                            {formatCurrency(targetAmount)}
                          </p>
                        </div>
                      </div>

                      <div className="mt-5 h-1.5 overflow-hidden bg-border">
                        <div
                          className={`h-full transition-[width] duration-500 ${
                            isComplete ? "bg-positive" : "bg-accent"
                          }`}
                          style={{
                            width: `${Math.min(progress, 100)}%`,
                          }}
                        />
                      </div>

                      <div className="mt-3 flex justify-between gap-4 text-xs">
                        <span
                          className={
                            isComplete ? "font-semibold text-positive" : "text-accent"
                          }
                        >
                          {progress.toFixed(1)}%
                        </span>
                        <span className="text-muted">
                          {formatCurrency(remaining)} remaining
                        </span>
                      </div>

                      {remaining > 0 ? (
                        <>
                          <div className="mt-5 flex flex-wrap gap-2">
                            {[100, 500, 1000].map((amount) => (
                              <button
                                key={amount}
                                type="button"
                                onClick={() =>
                                  handleAddContribution(goal, amount)
                                }
                                disabled={isSaving}
                                className="ascend-action-outline px-3 py-2 text-xs disabled:opacity-50"
                              >
                                + {formatCurrency(amount)}
                              </button>
                            ))}

                            <button
                              type="button"
                              onClick={() =>
                                handleOpenCustomContribution(goal.id)
                              }
                              disabled={isSaving}
                              className="border border-accent/40 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-accent transition hover:bg-accent-subtle disabled:opacity-50"
                            >
                              Custom
                            </button>
                          </div>

                          {isCustomContributionOpen && (
                            <div className="mt-4 border border-accent/25 bg-accent-subtle p-4">
                              <p className="ascend-micro-label">
                                Custom Contribution
                              </p>

                              <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                                <input
                                  type="number"
                                  min="0.01"
                                  step="0.01"
                                  value={customContributionAmount}
                                  onChange={(event) =>
                                    setCustomContributionAmount(
                                      event.target.value,
                                    )
                                  }
                                  placeholder="Enter amount"
                                  disabled={isSaving}
                                  className="min-w-0 flex-1 border border-border-strong bg-surface px-3 py-2 text-foreground outline-none transition placeholder:text-muted focus:border-accent disabled:opacity-50"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleSubmitCustomContribution(goal)
                                  }
                                  disabled={isSaving}
                                  className="ascend-action px-4 py-2 disabled:opacity-50"
                                >
                                  Add
                                </button>
                                <button
                                  type="button"
                                  onClick={handleCancelCustomContribution}
                                  disabled={isSaving}
                                  className="ascend-action-outline px-4 py-2 disabled:opacity-50"
                                >
                                  Cancel
                                </button>
                              </div>

                              <p className="mt-2 text-xs text-muted">
                                Remaining: {formatCurrency(remaining)}
                              </p>
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="mt-5 border border-positive/40 bg-positive-subtle px-4 py-3">
                          <div className="flex items-center justify-between gap-4">
                            <p className="font-orbitron text-xs font-bold uppercase tracking-wider text-positive">
                              Objective Complete ✓
                            </p>
                            <span className="ascend-panel-id text-positive">
                              100%
                            </span>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </AppPageShell>
  );
}
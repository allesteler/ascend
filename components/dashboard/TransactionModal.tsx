"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

import type { Transaction } from "@/types/Transaction";

type TransactionAccountOption = {
  id: string;
  name: string;
};

type TransactionType =
  | "income"
  | "expense"
  | "transfer";

type TransactionModalProps = {
  isOpen: boolean;
  onClose: () => void;
  transactionName: string;
  setTransactionName: (value: string) => void;
  transactionAmount: string;
  setTransactionAmount: (value: string) => void;
  transactionCategory: string;
  setTransactionCategory: (value: string) => void;
  transactionDate: string;
  setTransactionDate: (value: string) => void;
  accounts: TransactionAccountOption[];
  selectedAccountId: string;
  setSelectedAccountId: (value: string) => void;
  selectedToAccountId: string;
  setSelectedToAccountId: (value: string) => void;
  transactionType: TransactionType;
  setTransactionType: (value: TransactionType) => void;
  onSave: () => void | Promise<void>;
  onDelete: () => void | Promise<void>;
  selectedTransaction: Transaction | null;
};

export default function TransactionModal({
  isOpen,
  onClose,
  transactionName,
  setTransactionName,
  transactionAmount,
  setTransactionAmount,
  transactionCategory,
  setTransactionCategory,
  transactionDate,
  setTransactionDate,
  accounts,
  selectedAccountId,
  setSelectedAccountId,
  selectedToAccountId,
  setSelectedToAccountId,
  transactionType,
  setTransactionType,
  onSave,
  onDelete,
  selectedTransaction,
}: TransactionModalProps) {
  const dialogRef =
    useRef<HTMLDivElement>(null);

  const nameInputRef =
    useRef<HTMLInputElement>(null);

  const titleId = useId();
  const descriptionId = useId();
  const transactionTypeLabelId = useId();
  const nameId = useId();
  const amountId = useId();
  const categoryId = useId();
  const sourceAccountId = useId();
  const destinationAccountId = useId();
  const dateId = useId();

  const [
    pendingAction,
    setPendingAction,
  ] = useState<
    "save" | "delete" | null
  >(null);

  const isBusy =
    pendingAction !== null;

  const numericAmount =
    Number(transactionAmount);

  const hasValidBaseFields =
    transactionName.trim().length > 0 &&
    transactionDate.length > 0 &&
    Number.isFinite(numericAmount) &&
    numericAmount > 0;

  const hasValidTransferAccounts =
    transactionType !== "transfer" ||
    (
      selectedAccountId.length > 0 &&
      selectedToAccountId.length > 0 &&
      selectedAccountId !==
        selectedToAccountId
    );

  const canSave =
    hasValidBaseFields &&
    hasValidTransferAccounts &&
    !isBusy;

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow =
      "hidden";

    const focusTimer =
      window.setTimeout(() => {
        nameInputRef.current?.focus();
      }, 0);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow =
        previousOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function handleKeyDown(
      event: KeyboardEvent,
    ) {
      if (
        event.key === "Escape" &&
        !isBusy
      ) {
        event.preventDefault();
        onClose();
        return;
      }

      if (
        event.key !== "Tab" ||
        !dialogRef.current
      ) {
        return;
      }

      const focusableElements =
        Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
          ),
        );

      if (
        focusableElements.length === 0
      ) {
        return;
      }

      const firstElement =
        focusableElements[0];

      const lastElement =
        focusableElements[
          focusableElements.length - 1
        ];

      if (
        event.shiftKey &&
        document.activeElement ===
          firstElement
      ) {
        event.preventDefault();
        lastElement.focus();
        return;
      }

      if (
        !event.shiftKey &&
        document.activeElement ===
          lastElement
      ) {
        event.preventDefault();
        firstElement.focus();
      }
    }

    document.addEventListener(
      "keydown",
      handleKeyDown,
    );

    return () => {
      document.removeEventListener(
        "keydown",
        handleKeyDown,
      );
    };
  }, [
    isBusy,
    isOpen,
    onClose,
  ]);

  async function handleSaveAction() {
    if (!canSave) {
      return;
    }

    setPendingAction("save");

    try {
      await onSave();
    } catch (error) {
      console.error(
        "Transaction save action failed:",
        error,
      );
    } finally {
      setPendingAction(null);
    }
  }

  async function handleDeleteAction() {
    if (isBusy) {
      return;
    }

    setPendingAction("delete");

    try {
      await onDelete();
    } catch (error) {
      console.error(
        "Transaction delete action failed:",
        error,
      );
    } finally {
      setPendingAction(null);
    }
  }

  function handleTypeChange(
    nextType: TransactionType,
  ) {
    setTransactionType(nextType);

    if (nextType === "income") {
      setTransactionCategory("Income");
      setSelectedToAccountId("");
      return;
    }

    if (nextType === "transfer") {
      setTransactionCategory("Transfer");
      return;
    }

    setSelectedToAccountId("");

    if (
      transactionCategory === "Income" ||
      transactionCategory === "Transfer"
    ) {
      setTransactionCategory("Other");
    }
  }

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-black/75 px-3 py-4 backdrop-blur-sm sm:px-4 sm:py-6"
      onMouseDown={() => {
        if (!isBusy) {
          onClose();
        }
      }}
    >
      <div className="flex min-h-full items-center justify-center">
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          aria-describedby={descriptionId}
          className="relative w-full max-w-md overflow-hidden border border-accent/45 bg-surface shadow-[0_0_36px_rgba(16,232,154,0.12)]"
          onMouseDown={(event) =>
            event.stopPropagation()
          }
          style={{
            clipPath:
              "polygon(14px 0, 100% 0, 100% calc(100% - 14px), calc(100% - 14px) 100%, 0 100%, 0 14px)",
          }}
        >
          <div className="pointer-events-none absolute left-0 top-0 h-px w-1/3 bg-gradient-to-r from-accent/80 to-transparent" />
          <div className="pointer-events-none absolute bottom-0 right-0 h-px w-1/4 bg-gradient-to-l from-accent/55 to-transparent" />
          <div className="pointer-events-none absolute right-3 top-3 h-4 w-4 border-r border-t border-accent/65" />

          <div className="relative p-5 sm:p-6">
            <div className="mb-5 border-b border-border pb-4">
              <div className="flex items-center gap-3">
                <span className="ascend-micro-label">Transaction Control</span>
                <span className="h-px w-8 bg-accent/60" />
                <span className="ascend-panel-id">_TX</span>
              </div>

              <h2 id={titleId} className="mt-2.5 font-orbitron text-xl font-black uppercase tracking-tight text-foreground sm:text-2xl">
                {selectedTransaction
                  ? "Edit Transaction"
                  : "Add Transaction"}
              </h2>

              <p id={descriptionId} className="mt-1.5 text-sm leading-5 text-muted">
                {selectedTransaction
                  ? "Update your transaction details."
                  : "Create a new transaction."}
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <p id={transactionTypeLabelId} className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.1em] text-secondary">
                  Transaction Type
                </p>

                <div role="group" aria-labelledby={transactionTypeLabelId} className="grid grid-cols-3 border border-border-strong">
                  {(
                    [
                      ["income", "Income"],
                      ["expense", "Expense"],
                      ["transfer", "Transfer"],
                    ] as const
                  ).map(([type, label]) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() =>
                        handleTypeChange(type)
                      }
                      aria-pressed={
                        transactionType === type
                      }
                      disabled={isBusy}
                      className={`min-h-11 border-r border-border-strong px-2 font-orbitron text-[10px] font-bold uppercase tracking-[0.08em] transition last:border-r-0 ${
                        transactionType === type
                          ? "bg-accent text-black"
                          : "bg-background text-muted hover:bg-accent-subtle hover:text-accent"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor={nameId} className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.1em] text-secondary">
                  Transaction Name
                </label>

                <input
                  ref={nameInputRef}
                  id={nameId}
                  type="text"
                  autoComplete="off"
                  value={transactionName}
                  onChange={(e) =>
                    setTransactionName(e.target.value)
                  }
                  placeholder="Ex: Costco"
                  disabled={isBusy}
                  className="w-full border border-border-strong bg-background px-4 py-2.5 text-foreground outline-none transition placeholder:text-muted focus:border-accent focus:shadow-[0_0_0_1px_rgba(16,232,154,0.12)]"
                />
              </div>

              <div>
                <label htmlFor={amountId} className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.1em] text-secondary">
                  Amount
                </label>

                <input
                  id={amountId}
                  type="number"
                  min="0.01"
                  step="0.01"
                  inputMode="decimal"
                  value={transactionAmount}
                  onChange={(e) =>
                    setTransactionAmount(e.target.value)
                  }
                  placeholder="0.00"
                  disabled={isBusy}
                  className="w-full border border-border-strong bg-background px-4 py-2.5 text-foreground outline-none transition placeholder:text-muted focus:border-accent focus:shadow-[0_0_0_1px_rgba(16,232,154,0.12)]"
                />
              </div>

              {transactionType === "expense" && (
                <div>
                  <label htmlFor={categoryId} className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.1em] text-secondary">
                    Category
                  </label>

                  <div className="relative">
                    <select
                      id={categoryId}
                      value={transactionCategory}
                      onChange={(e) =>
                        setTransactionCategory(e.target.value)
                      }
                      disabled={isBusy}
                      className="w-full appearance-none border border-border-strong bg-background px-4 py-2.5 pr-11 text-foreground outline-none transition focus:border-accent focus:shadow-[0_0_0_1px_rgba(16,232,154,0.12)] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <option>Housing</option>
                      <option>Groceries</option>
                      <option>Transportation</option>
                      <option>Entertainment</option>
                      <option>Investing</option>
                      <option>Utilities</option>
                      <option>Healthcare</option>
                      <option>Shopping</option>
                      <option>Dining</option>
                      <option>Travel</option>
                      <option>Other</option>
                    </select>

                    <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 font-orbitron text-[10px] text-muted">
                      ⌄
                    </span>
                  </div>
                </div>
              )}

              <div>
                <label htmlFor={sourceAccountId} className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.1em] text-secondary">
                  {transactionType === "transfer"
                    ? "From Account"
                    : "Account"}
                </label>

                <div className="relative">
                  <select
                    id={sourceAccountId}
                    value={selectedAccountId}
                    onChange={(e) => {
                      const nextAccountId =
                        e.target.value;

                      setSelectedAccountId(
                        nextAccountId,
                      );

                      if (
                        transactionType ===
                          "transfer" &&
                        nextAccountId ===
                          selectedToAccountId
                      ) {
                        setSelectedToAccountId(
                          "",
                        );
                      }
                    }}
                    disabled={isBusy}
                    className="w-full appearance-none border border-border-strong bg-background px-4 py-2.5 pr-11 text-foreground outline-none transition focus:border-accent focus:shadow-[0_0_0_1px_rgba(16,232,154,0.12)] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <option value="">
                      {transactionType === "transfer"
                        ? "Select source account"
                        : "Unassigned / No Account"}
                    </option>

                    {accounts.map(
                      (account) => (
                        <option
                          key={account.id}
                          value={account.id}
                        >
                          {account.name}
                        </option>
                      ),
                    )}
                  </select>

                  <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 font-orbitron text-[10px] text-muted">
                    ⌄
                  </span>
                </div>

                <p className="mt-1.5 text-[10px] uppercase tracking-[0.08em] text-muted">
                  {transactionType === "transfer"
                    ? "Money leaves this account."
                    : "Links this activity to one of your Ascend accounts."}
                </p>
              </div>

              {transactionType === "transfer" && (
                <div>
                  <label htmlFor={destinationAccountId} className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.1em] text-secondary">
                    To Account
                  </label>

                  <div className="relative">
                    <select
                      id={destinationAccountId}
                      value={selectedToAccountId}
                      onChange={(e) =>
                        setSelectedToAccountId(
                          e.target.value,
                        )
                      }
                      disabled={isBusy}
                      className="w-full appearance-none border border-border-strong bg-background px-4 py-2.5 pr-11 text-foreground outline-none transition focus:border-accent focus:shadow-[0_0_0_1px_rgba(16,232,154,0.12)] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <option value="">
                        Select destination account
                      </option>

                      {accounts.map(
                        (account) => (
                          <option
                            key={account.id}
                            value={account.id}
                            disabled={
                              account.id ===
                              selectedAccountId
                            }
                          >
                            {account.name}
                          </option>
                        ),
                      )}
                    </select>

                    <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 font-orbitron text-[10px] text-muted">
                      ⌄
                    </span>
                  </div>

                  <p className="mt-1.5 text-[10px] uppercase tracking-[0.08em] text-muted">
                    Money enters this account. Transfers do not count as income or expenses.
                  </p>
                </div>
              )}

              <div>
                <label htmlFor={dateId} className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.1em] text-secondary">
                  Date
                </label>

                <input
                  id={dateId}
                  type="date"
                  value={transactionDate}
                  onChange={(e) =>
                    setTransactionDate(e.target.value)
                  }
                  disabled={isBusy}
                  className="w-full border border-border-strong bg-background px-4 py-2.5 text-foreground outline-none transition focus:border-accent focus:shadow-[0_0_0_1px_rgba(16,232,154,0.12)] disabled:cursor-not-allowed disabled:opacity-60"
                />
              </div>
            </div>

            <div className="mt-5 border-t border-border pt-4">
              {!hasValidBaseFields && (
                <p className="mb-3 text-xs text-muted">
                  Enter a name, a positive amount, and a date to continue.
                </p>
              )}

              {hasValidBaseFields &&
                transactionType ===
                  "transfer" &&
                !hasValidTransferAccounts && (
                  <p className="mb-3 text-xs text-muted">
                    Choose two different accounts for the transfer.
                  </p>
                )}

              <div
                className={`grid gap-2.5 ${
                  selectedTransaction
                    ? "sm:grid-cols-[auto_1fr_auto]"
                    : "sm:grid-cols-[1fr_auto]"
                }`}
              >
                {selectedTransaction ? (
                  <button
                    type="button"
                    onClick={() =>
                      void handleDeleteAction()
                    }
                    disabled={isBusy}
                    className="order-3 border border-negative/45 px-4 py-2.5 font-orbitron text-[11px] font-bold uppercase tracking-[0.08em] text-negative transition hover:border-negative hover:bg-negative-subtle disabled:cursor-not-allowed disabled:opacity-50 sm:order-1"
                  >
                    {pendingAction ===
                    "delete"
                      ? "Deleting..."
                      : "Delete"}
                  </button>
                ) : null}

                <button
                  type="button"
                  onClick={onClose}
                  disabled={isBusy}
                  className="border border-border-strong px-4 py-2.5 font-orbitron text-[11px] font-bold uppercase tracking-[0.08em] text-secondary transition hover:border-accent hover:bg-accent-subtle hover:text-accent disabled:cursor-not-allowed disabled:opacity-50 sm:justify-self-end"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={() =>
                    void handleSaveAction()
                  }
                  disabled={!canSave}
                  aria-disabled={!canSave}
                  className="ascend-action justify-center px-5 py-2.5 disabled:cursor-not-allowed disabled:opacity-50 sm:justify-start"
                >
                  <span>
                    {pendingAction ===
                    "save"
                      ? "Saving..."
                      : selectedTransaction
                        ? "Save Changes"
                        : "Add Transaction"}
                  </span>
                  <span className="ml-1 text-xs">›</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

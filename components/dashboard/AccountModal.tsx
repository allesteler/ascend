"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

import type { FinancialAccount } from "@/lib/finance";

type AccountModalProps = {
  isOpen: boolean;
  onClose: () => void;
  accountName: string;
  setAccountName: (value: string) => void;
  accountType: "asset" | "debt";
  setAccountType: (
    value: "asset" | "debt",
  ) => void;
  accountBalance: string;
  setAccountBalance: (value: string) => void;
  accountChange: string;
  setAccountChange: (value: string) => void;
  onSave: () => void | Promise<void>;
  onDelete: () => void | Promise<void>;
  selectedAccount: FinancialAccount | null;
};

export default function AccountModal({
  isOpen,
  onClose,
  accountName,
  setAccountName,
  accountType,
  setAccountType,
  accountBalance,
  setAccountBalance,
  accountChange,
  setAccountChange,
  onSave,
  onDelete,
  selectedAccount,
}: AccountModalProps) {
  const dialogRef =
    useRef<HTMLDivElement>(null);

  const nameInputRef =
    useRef<HTMLInputElement>(null);

  const titleId = useId();
  const descriptionId = useId();
  const nameId = useId();
  const typeId = useId();
  const balanceId = useId();
  const changeId = useId();

  const [
    pendingAction,
    setPendingAction,
  ] = useState<
    "save" | "delete" | null
  >(null);

  const isBusy =
    pendingAction !== null;

  const numericBalance =
    Number(accountBalance);

  const hasValidName =
    accountName.trim().length > 0;

  const hasValidBalance =
    accountBalance.trim().length > 0 &&
    Number.isFinite(numericBalance) &&
    numericBalance >= 0;

  const canSave =
    hasValidName &&
    hasValidBalance &&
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

  if (!isOpen) {
    return null;
  }

  async function handleSaveAction() {
    if (!canSave) {
      return;
    }

    setPendingAction("save");

    try {
      await onSave();
    } catch (error) {
      console.error(
        "Account save action failed:",
        error,
      );
    } finally {
      setPendingAction(null);
    }
  }

  async function handleDeleteAction() {
    if (
      !selectedAccount ||
      isBusy
    ) {
      return;
    }

    setPendingAction("delete");

    try {
      await onDelete();
    } catch (error) {
      console.error(
        "Account delete action failed:",
        error,
      );
    } finally {
      setPendingAction(null);
    }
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

          <form
            className="relative p-5 sm:p-6"
            onSubmit={(event) => {
              event.preventDefault();
              void handleSaveAction();
            }}
          >
            <div className="mb-5 border-b border-border pb-4">
              <div className="flex items-center gap-3">
                <span className="ascend-micro-label">
                  Account Control
                </span>
                <span className="h-px w-8 bg-accent/60" />
                <span className="ascend-panel-id">
                  AC_01
                </span>
              </div>

              <h2
                id={titleId}
                className="mt-2.5 font-orbitron text-xl font-black uppercase tracking-tight text-foreground sm:text-2xl"
              >
                {selectedAccount
                  ? "Edit Account"
                  : "Add Account"}
              </h2>

              <p
                id={descriptionId}
                className="mt-1.5 text-sm leading-5 text-muted"
              >
                {selectedAccount
                  ? "Update your account information."
                  : "Create a new financial account."}
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label
                  htmlFor={nameId}
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.1em] text-secondary"
                >
                  Account Name
                </label>

                <input
                  ref={nameInputRef}
                  id={nameId}
                  type="text"
                  autoComplete="off"
                  value={accountName}
                  onChange={(event) =>
                    setAccountName(
                      event.target.value,
                    )
                  }
                  placeholder="Ex: Chase Checking"
                  disabled={isBusy}
                  aria-invalid={
                    accountName.length > 0 &&
                    !hasValidName
                  }
                  className="w-full border border-border-strong bg-background px-4 py-2.5 text-foreground outline-none transition placeholder:text-muted focus:border-accent focus:shadow-[0_0_0_1px_rgba(16,232,154,0.12)] disabled:cursor-not-allowed disabled:opacity-60"
                />
              </div>

              <div>
                <label
                  htmlFor={typeId}
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.1em] text-secondary"
                >
                  Account Type
                </label>

                <div className="relative">
                  <select
                    id={typeId}
                    value={accountType}
                    onChange={(event) =>
                      setAccountType(
                        event.target.value as
                          | "asset"
                          | "debt",
                      )
                    }
                    disabled={isBusy}
                    className="w-full appearance-none border border-border-strong bg-background px-4 py-2.5 pr-11 text-foreground outline-none transition focus:border-accent focus:shadow-[0_0_0_1px_rgba(16,232,154,0.12)] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <option value="asset">
                      Asset
                    </option>
                    <option value="debt">
                      Debt
                    </option>
                  </select>

                  <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 font-orbitron text-[10px] text-muted">
                    ⌄
                  </span>
                </div>
              </div>

              <div>
                <label
                  htmlFor={balanceId}
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.1em] text-secondary"
                >
                  Balance
                </label>

                <input
                  id={balanceId}
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  value={accountBalance}
                  onChange={(event) =>
                    setAccountBalance(
                      event.target.value,
                    )
                  }
                  placeholder="0.00"
                  disabled={isBusy}
                  aria-invalid={
                    accountBalance.length > 0 &&
                    !hasValidBalance
                  }
                  className="w-full border border-border-strong bg-background px-4 py-2.5 text-foreground outline-none transition placeholder:text-muted focus:border-accent focus:shadow-[0_0_0_1px_rgba(16,232,154,0.12)] disabled:cursor-not-allowed disabled:opacity-60"
                />

                <p className="mt-1.5 text-[10px] uppercase tracking-[0.08em] text-muted">
                  Enter the current balance as a positive amount.
                </p>
              </div>

              <div>
                <label
                  htmlFor={changeId}
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.1em] text-secondary"
                >
                  Monthly Change
                  <span className="ml-2 normal-case tracking-normal text-muted">
                    Optional
                  </span>
                </label>

                <input
                  id={changeId}
                  type="text"
                  autoComplete="off"
                  value={accountChange}
                  onChange={(event) =>
                    setAccountChange(
                      event.target.value,
                    )
                  }
                  placeholder="+$250 this month"
                  disabled={isBusy}
                  className="w-full border border-border-strong bg-background px-4 py-2.5 text-foreground outline-none transition placeholder:text-muted focus:border-accent focus:shadow-[0_0_0_1px_rgba(16,232,154,0.12)] disabled:cursor-not-allowed disabled:opacity-60"
                />
              </div>
            </div>

            <div className="mt-5 border-t border-border pt-4">
              {!hasValidName && (
                <p className="mb-3 text-xs text-muted">
                  Enter an account name to continue.
                </p>
              )}

              {hasValidName &&
                !hasValidBalance && (
                  <p className="mb-3 text-xs text-muted">
                    Enter a valid balance of $0 or more.
                  </p>
                )}

              <div
                className={`grid gap-2.5 ${
                  selectedAccount
                    ? "sm:grid-cols-[auto_1fr_auto]"
                    : "sm:grid-cols-[1fr_auto]"
                }`}
              >
                {selectedAccount ? (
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
                  type="submit"
                  disabled={!canSave}
                  aria-disabled={!canSave}
                  className="ascend-action justify-center px-5 py-2.5 disabled:cursor-not-allowed disabled:opacity-50 sm:justify-start"
                >
                  <span>
                    {pendingAction ===
                    "save"
                      ? "Saving..."
                      : selectedAccount
                        ? "Save Changes"
                        : "Add Account"}
                  </span>

                  <span className="ml-1 text-xs">
                    ›
                  </span>
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

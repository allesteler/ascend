import type { FinancialAccount } from "@/lib/finance";

import {
  formatCurrency,
} from "@/lib/utils/financeFormatters";

type AccountGridProps = {
  accounts: FinancialAccount[];
  onAddAccount: () => void;
  onEditAccount: (
    account: FinancialAccount,
  ) => void;
};

function formatPanelId(index: number) {
  return String(index + 1).padStart(
    2,
    "0",
  );
}

export default function AccountGrid({
  accounts,
  onAddAccount,
  onEditAccount,
}: AccountGridProps) {
  const hasAccounts =
    accounts.length > 0;

  return (
    <section
      className="mt-6"
      aria-labelledby="dashboard-accounts-heading"
    >
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <span className="ascend-micro-label">
              Account Overview
            </span>

            <span className="h-px w-8 bg-accent/60" />
          </div>

          <h2
            id="dashboard-accounts-heading"
            className="mt-1.5 font-orbitron text-xl font-black uppercase tracking-tight text-foreground sm:text-[1.35rem]"
          >
            Accounts
          </h2>
        </div>

        <button
          type="button"
          onClick={onAddAccount}
          className="ascend-action-outline px-4 py-2.5"
          aria-label="Add financial account"
        >
          <span>+ Add Account</span>
          <span
            className="ml-1 text-xs"
            aria-hidden="true"
          >
            ›
          </span>
        </button>
      </div>

      {!hasAccounts ? (
        <div className="ascend-panel ascend-hud-corners flex min-h-[180px] flex-col items-center justify-center px-5 py-8 text-center">
          <p className="ascend-micro-label">
            No Accounts Yet
          </p>

          <p className="mt-3 max-w-md text-sm leading-6 text-muted">
            Add an asset or liability to start
            building your account overview and
            net worth.
          </p>

          <button
            type="button"
            onClick={onAddAccount}
            className="ascend-action mt-5 justify-center px-5 py-2.5"
          >
            <span>+ Add First Account</span>
            <span
              className="ml-1 text-xs"
              aria-hidden="true"
            >
              ›
            </span>
          </button>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {accounts.map(
            (account, index) => {
              const isDebt =
                account.type === "debt";

              const formattedBalance =
                formatCurrency(
                  account.balance,
                );

              return (
                <button
                  key={`${account.name}-${account.type}-${index}`}
                  type="button"
                  onClick={() =>
                    onEditAccount(account)
                  }
                  aria-label={`Open ${account.name} account`}
                  className={`ascend-panel ascend-hud-corners group min-h-[138px] min-w-0 p-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70 focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
                    isDebt
                      ? "ascend-panel-negative"
                      : ""
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <p
                        className={`truncate pl-3 font-orbitron text-[11px] font-bold uppercase tracking-[0.13em] ${
                          isDebt
                            ? "text-negative"
                            : "text-accent"
                        }`}
                        title={account.name}
                      >
                        {account.name}
                      </p>

                      <p
                        className="mt-2.5 truncate text-[1.45rem] font-bold leading-none tracking-tight text-foreground tabular-nums sm:text-[1.55rem] 2xl:text-[1.65rem]"
                        title={
                          formattedBalance
                        }
                      >
                        {formattedBalance}
                      </p>
                    </div>

                    <span
                      className={`ascend-panel-id shrink-0 ${
                        isDebt
                          ? "text-negative"
                          : ""
                      }`}
                      aria-hidden="true"
                    >
                      {formatPanelId(
                        index,
                      )}
                    </span>
                  </div>

                  <div className="mt-6 flex items-end justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <p
                        className="line-clamp-2 break-words text-[13px] font-medium leading-5 text-secondary"
                        title={
                          account.change
                        }
                      >
                        {account.change}
                      </p>

                      <p className="mt-1 text-[10px] uppercase tracking-[0.14em] text-muted">
                        {isDebt
                          ? "Liability"
                          : "Asset"}
                      </p>
                    </div>

                    <span
                      className={`shrink-0 text-base transition-transform duration-200 group-hover:translate-x-1 ${
                        isDebt
                          ? "text-negative"
                          : "text-accent"
                      }`}
                      aria-hidden="true"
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
  );
}

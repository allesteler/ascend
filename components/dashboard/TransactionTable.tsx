import Link from "next/link";

import type {
  Transaction,
  TransactionType,
} from "@/types/Transaction";

type TransactionTableProps = {
  transactions: Transaction[];
};

const MAX_RECENT_TRANSACTIONS = 8;

function formatRowId(index: number) {
  return String(index + 1).padStart(
    2,
    "0",
  );
}

function getTransactionTone(
  transactionType: TransactionType,
) {
  if (transactionType === "income") {
    return {
      dot: "bg-positive",
      amount: "text-positive",
      label: "Income",
    };
  }

  if (transactionType === "expense") {
    return {
      dot: "bg-negative",
      amount: "text-negative",
      label: "Expense",
    };
  }

  return {
    dot: "bg-info",
    amount: "text-info",
    label: "Transfer",
  };
}

export default function TransactionTable({
  transactions,
}: TransactionTableProps) {
  const recentTransactions =
    transactions.slice(
      0,
      MAX_RECENT_TRANSACTIONS,
    );

  const hiddenTransactionCount =
    Math.max(
      transactions.length -
        recentTransactions.length,
      0,
    );

  return (
    <section
      className="ascend-panel ascend-hud-corners mt-5 min-w-0 overflow-hidden"
      aria-labelledby="recent-transactions-heading"
    >
      <div className="flex flex-col gap-3 border-b border-border px-5 py-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <span className="ascend-micro-label">
              Activity Feed
            </span>

            <span
              className="h-px w-8 bg-accent/60"
              aria-hidden="true"
            />
          </div>

          <h2
            id="recent-transactions-heading"
            className="mt-2 font-orbitron text-lg font-black uppercase tracking-tight text-foreground"
          >
            Recent Transactions

            <span
              className="ml-2 text-[10px] font-medium tracking-[0.12em] text-muted"
              aria-hidden="true"
            >
              _09
            </span>
          </h2>

          <p className="mt-1.5 text-xs text-muted">
            Read-only activity from your
            Transactions command center.
          </p>
        </div>

        <Link
          href="/transactions"
          className="ascend-action-outline shrink-0 px-3.5 py-2 text-[10px]"
          aria-label="View and manage all transactions"
        >
          View Transactions

          <span
            className="ml-1"
            aria-hidden="true"
          >
            ›
          </span>
        </Link>
      </div>

      {recentTransactions.length > 0 && (
        <div
          className="hidden border-b border-border bg-surface-elevated/55 px-5 py-2.5 md:grid md:grid-cols-[56px_minmax(0,1.45fr)_minmax(130px,0.8fr)_minmax(130px,0.7fr)_160px] md:items-center md:gap-4"
          aria-hidden="true"
        >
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

          <span className="ascend-panel-id text-right">
            Amount
          </span>
        </div>
      )}

      {recentTransactions.length === 0 ? (
        <div className="px-5 py-8">
          <div className="border border-border bg-surface-elevated/35 px-4 py-5">
            <div className="flex items-start gap-3">
              <span
                className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-accent shadow-[0_0_8px_var(--accent-glow)]"
                aria-hidden="true"
              />

              <div className="min-w-0">
                <p className="font-orbitron text-[10px] font-bold uppercase tracking-[0.14em] text-accent">
                  No Transaction Data
                </p>

                <p className="mt-2 max-w-lg text-sm leading-5 text-muted">
                  Add income, expenses, or
                  transfers from the Transactions
                  page and they will appear here.
                </p>

                <Link
                  href="/transactions"
                  className="ascend-action mt-4 inline-flex justify-center px-4 py-2.5 text-[10px]"
                >
                  Add First Transaction

                  <span
                    className="ml-1"
                    aria-hidden="true"
                  >
                    ›
                  </span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div
          role="list"
          aria-label="Recent transactions"
        >
          {recentTransactions.map(
            (
              transaction,
              index,
            ) => {
              const tone =
                getTransactionTone(
                  transaction.transactionType,
                );

              return (
                <div
                  key={`${transaction.name}-${transaction.transactionDate}-${transaction.category}-${transaction.amount}-${index}`}
                  role="listitem"
                  className="grid w-full min-w-0 gap-2.5 border-b border-border px-5 py-4 text-left last:border-b-0 md:grid-cols-[56px_minmax(0,1.45fr)_minmax(130px,0.8fr)_minmax(130px,0.7fr)_160px] md:items-center md:gap-4"
                >
                  <div className="hidden md:block">
                    <span
                      className="ascend-panel-id"
                      aria-hidden="true"
                    >
                      {formatRowId(
                        index,
                      )}
                    </span>
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`h-1.5 w-1.5 shrink-0 ${tone.dot}`}
                        aria-hidden="true"
                      />

                      <p
                        className="truncate text-sm font-semibold text-foreground"
                        title={
                          transaction.name
                        }
                      >
                        {
                          transaction.name
                        }
                      </p>
                    </div>

                    <p
                      className="mt-1 truncate text-[10px] uppercase tracking-[0.12em] text-muted md:hidden"
                      title={`${transaction.category} // ${transaction.date}`}
                    >
                      {
                        transaction.category
                      }
                      {" "}
                      {"//"}
                      {" "}
                      {
                        transaction.date
                      }
                    </p>
                  </div>

                  <p
                    className="hidden min-w-0 truncate text-sm text-muted md:block"
                    title={
                      transaction.category
                    }
                  >
                    {
                      transaction.category
                    }
                  </p>

                  <p className="hidden whitespace-nowrap text-sm text-muted md:block">
                    {transaction.date}
                  </p>

                  <div className="min-w-0 text-right md:w-[160px] md:justify-self-end">
                    <p
                      className={`truncate whitespace-nowrap font-orbitron text-[13px] font-bold tabular-nums ${tone.amount}`}
                      title={
                        transaction.amount
                      }
                    >
                      {
                        transaction.amount
                      }
                    </p>

                    <p
                      className={`mt-1 text-[8px] font-semibold uppercase tracking-[0.12em] ${tone.amount}`}
                    >
                      {tone.label}
                    </p>
                  </div>
                </div>
              );
            },
          )}
        </div>
      )}

      {hiddenTransactionCount > 0 && (
        <div className="border-t border-border bg-surface-elevated/30 px-5 py-3">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <p className="text-[10px] uppercase tracking-[0.12em] text-muted">
              Showing latest{" "}
              {
                recentTransactions.length
              }{" "}
              of {transactions.length}
            </p>

            <Link
              href="/transactions"
              className="font-orbitron text-[9px] font-bold uppercase tracking-[0.14em] text-accent transition hover:text-accent-hover"
            >
              View {hiddenTransactionCount} more

              <span
                className="ml-1"
                aria-hidden="true"
              >
                ›
              </span>
            </Link>
          </div>
        </div>
      )}

      <div
        className="ascend-divider mx-5 mb-4"
        aria-hidden="true"
      />
    </section>
  );
}
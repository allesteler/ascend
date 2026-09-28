import Link from "next/link";

const chartPoints = [
  { month: "Jan", value: 18 },
  { month: "Feb", value: 32 },
  { month: "Mar", value: 24 },
  { month: "Apr", value: 45 },
  { month: "May", value: 34 },
  { month: "Jun", value: 51 },
  { month: "Jul", value: 65 },
  { month: "Aug", value: 48 },
  { month: "Sep", value: 69 },
  { month: "Oct", value: 82 },
  { month: "Nov", value: 74 },
  { month: "Dec", value: 96 },
];

const accounts = [
  {
    name: "Cash",
    value: "$21,430.25",
    icon: "▣",
  },
  {
    name: "Investments",
    value: "$48,271.93",
    icon: "↗",
  },
  {
    name: "Income",
    value: "$8,942.00",
    icon: "▢",
  },
  {
    name: "Debt",
    value: "$4,802.00",
    icon: "−",
  },
];

const features = [
  {
    icon: "◇",
    title: "Accounts & Net Worth",
    description:
      "Keep cash, debt, and investment balances together in one financial overview.",
  },
  {
    icon: "ϟ",
    title: "Transactions",
    description:
      "Record income, expenses, and transfers, then filter activity by month, year, category, or name.",
  },
  {
    icon: "◉",
    title: "Investments",
    description:
      "Track holdings, cost basis, account allocation, and portfolio value in one place.",
  },
  {
    icon: "▥",
    title: "Budgets & Goals",
    description:
      "Set monthly spending limits and savings targets, then follow your progress over time.",
  },
];

export default function Home() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-background text-foreground">
      <div
        className="pointer-events-none fixed inset-0"
        aria-hidden="true"
      >
        <div
          className="absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              "linear-gradient(color-mix(in srgb, var(--accent) 7%, transparent) 1px, transparent 1px), linear-gradient(90deg, color-mix(in srgb, var(--accent) 7%, transparent) 1px, transparent 1px)",
            backgroundSize: "42px 42px",
          }}
        />

        <div className="absolute left-[-160px] top-[140px] h-[420px] w-[420px] rounded-full bg-accent/5 blur-[140px]" />

        <div className="absolute right-[-120px] top-[260px] h-[460px] w-[460px] rounded-full bg-accent/5 blur-[160px]" />
      </div>

      <header className="relative z-20 px-4 pt-4 md:px-8">
        <nav className="mx-auto flex max-w-[1500px] items-center justify-between border border-border bg-surface/90 px-5 py-4 backdrop-blur-xl md:px-8">
          <Link
            href="/"
            className="font-orbitron text-2xl font-black italic tracking-tight text-foreground sm:text-3xl md:text-4xl"
          >
            ASCEND
          </Link>

          <div className="hidden items-center gap-8 text-sm font-semibold uppercase tracking-wider text-secondary lg:flex">
            <a
              className="transition hover:text-accent"
              href="#features"
            >
              Features
            </a>

            <a
              className="transition hover:text-accent"
              href="#preview"
            >
              Preview
            </a>

            <Link
              className="transition hover:text-accent"
              href="/dashboard"
            >
              Dashboard
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/auth/login"
              className="hidden px-4 py-3 text-sm font-bold uppercase tracking-wider text-accent transition hover:text-accent-hover sm:block"
            >
              Log in
            </Link>

            <Link
              href="/auth/signup"
              className="ascend-action px-4 py-3 sm:px-6"
            >
              Get Started

              <span
                className="ml-1"
                aria-hidden="true"
              >
                →
              </span>
            </Link>
          </div>
        </nav>
      </header>

      <section
        id="preview"
        className="relative z-10 mx-auto grid max-w-[1500px] items-center gap-14 px-6 py-20 lg:grid-cols-[0.85fr_1.15fr] lg:px-10 lg:py-24"
      >
        <div>
          <div className="mb-8 flex items-center gap-3">
            <div
              className="flex gap-1"
              aria-hidden="true"
            >
              <span className="h-2 w-7 -skew-x-12 bg-accent" />
              <span className="h-2 w-3 -skew-x-12 bg-accent/70" />
              <span className="h-2 w-3 -skew-x-12 bg-accent/40" />
            </div>

            <p className="ascend-micro-label">
              Personal Finance, Organized
            </p>
          </div>

          <h1 className="font-orbitron text-5xl font-black italic uppercase leading-[0.95] tracking-tight sm:text-6xl xl:text-7xl">
            See your money
            <span className="mt-3 block text-accent">
              in one place.
            </span>
          </h1>

          <p className="mt-8 max-w-xl text-base leading-8 text-secondary sm:text-lg">
            Track spending, investments, income, savings,
            debt, and net worth from one clear dashboard.
          </p>

          <div className="mt-10 flex flex-col gap-4 sm:flex-row">
            <Link
              href="/auth/signup"
              className="ascend-action justify-center px-8 py-4"
            >
              Start Tracking

              <span
                className="ml-1"
                aria-hidden="true"
              >
                →
              </span>
            </Link>

            <a
              href="#features"
              className="ascend-action-outline justify-center px-8 py-4"
            >
              Explore Features
            </a>
          </div>

          <div className="mt-10 flex flex-wrap gap-x-7 gap-y-4 text-xs font-semibold uppercase tracking-wider text-secondary">
            <span className="flex items-center gap-2">
              <span className="text-accent">
                ▣
              </span>
              Accounts
            </span>

            <span className="flex items-center gap-2">
              <span className="text-accent">
                ϟ
              </span>
              Transactions
            </span>

            <span className="flex items-center gap-2">
              <span className="text-accent">
                ◇
              </span>
              Investments
            </span>
          </div>
        </div>

        <div className="relative">
          <div
            className="absolute -inset-10 bg-accent/5 blur-[100px]"
            aria-hidden="true"
          />

          <div className="ascend-panel ascend-hud-corners relative overflow-hidden p-5 sm:p-7">
            <div className="relative">
              <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
                <div>
                  <p className="ascend-micro-label">
                    Net Worth
                  </p>

                  <h2 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">
                    $76,842.18
                  </h2>

                  <p className="mt-3 font-semibold text-positive">
                    +$4,912.35 (6.82%)
                  </p>
                </div>

                <span className="ascend-panel-id border border-border-strong bg-surface px-4 py-3">
                  This Month
                </span>
              </div>

              <div className="mt-10">
                <div className="relative flex h-64 items-end gap-2 border-b border-border px-2 sm:gap-3">
                  <div
                    className="absolute inset-0 opacity-40"
                    style={{
                      backgroundImage:
                        "linear-gradient(color-mix(in srgb, var(--foreground) 7%, transparent) 1px, transparent 1px)",
                      backgroundSize: "100% 40px",
                    }}
                    aria-hidden="true"
                  />

                  {chartPoints.map((point) => (
                    <div
                      key={point.month}
                      className="relative z-10 flex h-full flex-1 flex-col justify-end"
                    >
                      <div
                        className="relative w-full border-t-2 border-accent bg-gradient-to-t from-accent/20 to-accent/5 shadow-[0_-3px_10px_var(--accent-glow)]"
                        style={{
                          height: `${point.value}%`,
                        }}
                      >
                        <div className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full border-2 border-background bg-accent shadow-[0_0_12px_var(--accent-glow)]" />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-3 grid grid-cols-12 text-center text-[9px] uppercase text-muted sm:text-xs">
                  {chartPoints.map((point) => (
                    <span key={point.month}>
                      {point.month}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-8 grid grid-cols-2 gap-3 xl:grid-cols-4">
                {accounts.map((account) => (
                  <div
                    key={account.name}
                    className="group border border-border bg-surface-elevated/70 p-4 transition hover:border-accent/60 hover:bg-accent-subtle"
                  >
                    <div className="font-orbitron text-2xl text-accent">
                      {account.icon}
                    </div>

                    <p className="mt-5 text-xs uppercase tracking-wider text-muted">
                      {account.name}
                    </p>

                    <p className="mt-2 text-lg font-semibold text-foreground">
                      {account.value}
                    </p>

                    <div className="mt-4 h-1 bg-gradient-to-r from-accent via-accent/60 to-transparent opacity-50 transition group-hover:opacity-100" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        id="features"
        className="relative z-10 mx-auto max-w-[1500px] px-4 pb-14 md:px-8"
      >
        <div className="mb-5 flex items-end justify-between gap-6">
          <div>
            <p className="ascend-micro-label">
              What Ascend Tracks
            </p>

            <h2 className="mt-2 font-orbitron text-2xl font-black uppercase tracking-tight text-foreground sm:text-3xl">
              Built around the full picture.
            </h2>
          </div>

          <span
            className="ascend-panel-id hidden sm:block"
            aria-hidden="true"
          >
            _01
          </span>
        </div>

        <div className="grid border border-border bg-surface/85 md:grid-cols-2 xl:grid-cols-4">
          {features.map((feature, index) => (
            <div
              key={feature.title}
              className="group border-b border-border p-7 transition hover:bg-accent-subtle md:border-r xl:border-b-0"
            >
              <div className="flex gap-5">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-accent/50 font-orbitron text-2xl text-accent shadow-[0_0_18px_var(--accent-glow)]">
                  {feature.icon}
                </div>

                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-orbitron text-sm font-bold uppercase tracking-wider text-accent">
                      {feature.title}
                    </h3>

                    <span
                      className="ascend-panel-id"
                      aria-hidden="true"
                    >
                      {String(index + 1).padStart(
                        2,
                        "0",
                      )}
                    </span>
                  </div>

                  <p className="mt-3 text-sm leading-6 text-muted">
                    {feature.description}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}

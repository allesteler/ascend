"use client";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import ChartCard from "./ChartCard";

import {
  getNetWorthSnapshots,
  type DatabaseNetWorthSnapshot,
} from "@/lib/services/netWorthSnapshots";

type NetWorthHistoryChartProps = {
  currentNetWorth: number;
};

type NetWorthDotProps = {
  cx?: number;
  cy?: number;
  isCurrent?: boolean;
  reduceMotion?: boolean;
};

type NetWorthHistoryPoint = {
  date: string;
  label: string;
  value: number;
};

type NetWorthRange =
  | "1M"
  | "3M"
  | "6M"
  | "1Y"
  | "2Y"
  | "3Y"
  | "4Y"
  | "5Y"
  | "ALL";

const netWorthRanges: NetWorthRange[] = [
  "1M",
  "3M",
  "6M",
  "1Y",
  "2Y",
  "3Y",
  "4Y",
  "5Y",
  "ALL",
];

const rangeMonths: Partial<
  Record<NetWorthRange, number>
> = {
  "1M": 1,
  "3M": 3,
  "6M": 6,
  "1Y": 12,
  "2Y": 24,
  "3Y": 36,
  "4Y": 48,
  "5Y": 60,
};

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatSignedCurrency(
  value: number,
) {
  const sign =
    value > 0
      ? "+"
      : value < 0
        ? "-"
        : "";

  return `${sign}${formatCurrency(
    Math.abs(value),
  )}`;
}

function getLocalDateString(
  date = new Date(),
) {
  const year = date.getFullYear();

  const month = String(
    date.getMonth() + 1,
  ).padStart(2, "0");

  const day = String(
    date.getDate(),
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatSnapshotDate(
  snapshotDate: string,
) {
  const [
    year,
    month,
    day,
  ] = snapshotDate
    .split("-")
    .map(Number);

  if (
    !year ||
    !month ||
    !day
  ) {
    return snapshotDate;
  }

  return new Date(
    Date.UTC(
      year,
      month - 1,
      day,
    ),
  ).toLocaleDateString(
    "en-US",
    {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    },
  );
}

function snapshotToPoint(
  snapshot: DatabaseNetWorthSnapshot,
): NetWorthHistoryPoint | null {
  const value =
    Number(snapshot.net_worth);

  if (
    !Number.isFinite(value) ||
    !snapshot.snapshot_date
  ) {
    return null;
  }

  return {
    date: snapshot.snapshot_date,
    label: formatSnapshotDate(
      snapshot.snapshot_date,
    ),
    value,
  };
}

function NetWorthDot({
  cx,
  cy,
  isCurrent,
  reduceMotion,
}: NetWorthDotProps) {
  if (
    typeof cx !== "number" ||
    typeof cy !== "number"
  ) {
    return null;
  }

  if (!isCurrent) {
    return (
      <circle
        cx={cx}
        cy={cy}
        r={2.5}
        fill="#10e89a"
        stroke="#030706"
        strokeWidth={1.5}
      />
    );
  }

  if (reduceMotion) {
    return (
      <circle
        cx={cx}
        cy={cy}
        r={4.5}
        fill="#10e89a"
        stroke="#030706"
        strokeWidth={2}
      />
    );
  }

  return (
    <g>
      <circle
        cx={cx}
        cy={cy}
        r={5}
        fill="none"
        stroke="#10e89a"
        strokeWidth={1.5}
        opacity={0.75}
      >
        <animate
          attributeName="r"
          values="5;14;5"
          dur="1.8s"
          repeatCount="indefinite"
        />

        <animate
          attributeName="opacity"
          values="0.75;0;0.75"
          dur="1.8s"
          repeatCount="indefinite"
        />
      </circle>

      <circle
        cx={cx}
        cy={cy}
        r={8}
        fill="#10e89a"
        opacity={0.12}
      >
        <animate
          attributeName="r"
          values="7;10;7"
          dur="1.8s"
          repeatCount="indefinite"
        />

        <animate
          attributeName="opacity"
          values="0.16;0.06;0.16"
          dur="1.8s"
          repeatCount="indefinite"
        />
      </circle>

      <circle
        cx={cx}
        cy={cy}
        r={4.5}
        fill="#10e89a"
        stroke="#030706"
        strokeWidth={2}
      />
    </g>
  );
}

export default function NetWorthHistoryChart({
  currentNetWorth,
}: NetWorthHistoryChartProps) {
  const [
    snapshots,
    setSnapshots,
  ] = useState<
    DatabaseNetWorthSnapshot[]
  >([]);

  const [
    isLoading,
    setIsLoading,
  ] = useState(true);

  const [
    loadError,
    setLoadError,
  ] = useState("");

  const [
    selectedRange,
    setSelectedRange,
  ] = useState<NetWorthRange>("6M");

  const [
    reloadKey,
    setReloadKey,
  ] = useState(0);

  const [
    prefersReducedMotion,
    setPrefersReducedMotion,
  ] = useState(false);

  useEffect(() => {
    const mediaQuery =
      window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      );

    function syncMotionPreference() {
      setPrefersReducedMotion(
        mediaQuery.matches,
      );
    }

    syncMotionPreference();

    mediaQuery.addEventListener(
      "change",
      syncMotionPreference,
    );

    return () => {
      mediaQuery.removeEventListener(
        "change",
        syncMotionPreference,
      );
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function loadSnapshots() {
      setIsLoading(true);
      setLoadError("");

      try {
        const rows =
          await getNetWorthSnapshots();

        if (isMounted) {
          setSnapshots(rows);
        }
      } catch (error) {
        console.error(
          "Failed to load net worth snapshots:",
          error,
        );

        if (isMounted) {
          setSnapshots([]);
          setLoadError(
            "Could not load recorded net worth history.",
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void loadSnapshots();

    return () => {
      isMounted = false;
    };
  }, [reloadKey]);

  const today =
    getLocalDateString();

  const safeCurrentNetWorth =
    Number.isFinite(currentNetWorth)
      ? currentNetWorth
      : 0;

  const recordedPoints =
    useMemo<
      NetWorthHistoryPoint[]
    >(
      () =>
        snapshots
          .map(snapshotToPoint)
          .filter(
            (
              point,
            ): point is NetWorthHistoryPoint =>
              point !== null &&
              point.date <= today,
          )
          .sort((a, b) =>
            a.date.localeCompare(
              b.date,
            ),
          ),
      [
        snapshots,
        today,
      ],
    );

  const allNetWorthHistory =
    useMemo<
      NetWorthHistoryPoint[]
    >(() => {
      const pointsByDate =
        new Map<
          string,
          NetWorthHistoryPoint
        >();

      for (const point of recordedPoints) {
        pointsByDate.set(
          point.date,
          point,
        );
      }

      pointsByDate.set(today, {
        date: today,
        label:
          formatSnapshotDate(today),
        value:
          safeCurrentNetWorth,
      });

      return Array.from(
        pointsByDate.values(),
      ).sort((a, b) =>
        a.date.localeCompare(
          b.date,
        ),
      );
    }, [
      recordedPoints,
      safeCurrentNetWorth,
      today,
    ]);

  const netWorthHistory =
    useMemo(() => {
      if (
        selectedRange === "ALL"
      ) {
        return allNetWorthHistory;
      }

      const months =
        rangeMonths[selectedRange];

      if (!months) {
        return allNetWorthHistory;
      }

      const cutoff = new Date();
      cutoff.setHours(0, 0, 0, 0);
      cutoff.setMonth(
        cutoff.getMonth() - months,
      );

      const cutoffDate =
        getLocalDateString(cutoff);

      return allNetWorthHistory.filter(
        (point) =>
          point.date >= cutoffDate &&
          point.date <= today,
      );
    }, [
      allNetWorthHistory,
      selectedRange,
      today,
    ]);

  const hasComparisonPoint =
    netWorthHistory.length >= 2;

  const startingValue =
    hasComparisonPoint
      ? netWorthHistory[0].value
      : null;

  const endingValue =
    netWorthHistory.at(-1)?.value ??
    safeCurrentNetWorth;

  const change =
    startingValue === null
      ? null
      : endingValue -
        startingValue;

  const changePercent =
    startingValue === null
      ? null
      : startingValue !== 0
        ? ((endingValue -
              startingValue) /
            Math.abs(
              startingValue,
            )) *
          100
        : endingValue === 0
          ? 0
          : null;

  const currentPointIndex =
    netWorthHistory.findIndex(
      (point) =>
        point.date === today,
    );

  const chartSummary =
    hasComparisonPoint &&
    change !== null
      ? `Net worth history for ${selectedRange}. Current net worth ${formatCurrency(
          safeCurrentNetWorth,
        )}. Change ${formatSignedCurrency(
          change,
        )}.`
      : `Net worth history for ${selectedRange}. Current net worth ${formatCurrency(
          safeCurrentNetWorth,
        )}. No historical comparison is available yet.`;

  return (
    <ChartCard
      eyebrow="Wealth Trend"
      title="Net Worth History"
      description="Your recorded daily net worth history from Ascend snapshots."
      className="mt-6"
    >
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <div className="min-w-0 border border-border bg-surface-elevated/70 p-4">
          <p className="text-xs uppercase tracking-wider text-muted">
            Current
          </p>

          <p
            className="mt-2 truncate text-xl font-bold text-foreground tabular-nums"
            title={formatCurrency(
              safeCurrentNetWorth,
            )}
          >
            {formatCurrency(
              safeCurrentNetWorth,
            )}
          </p>
        </div>

        <div className="min-w-0 border border-border bg-surface-elevated/70 p-4">
          <p className="text-xs uppercase tracking-wider text-muted">
            {selectedRange} Change
          </p>

          <p
            className={`mt-2 truncate text-xl font-bold tabular-nums ${
              change === null
                ? "text-muted"
                : change >= 0
                  ? "text-positive"
                  : "text-negative"
            }`}
            title={
              change === null
                ? "Not enough history"
                : formatSignedCurrency(
                    change,
                  )
            }
          >
            {change === null
              ? "—"
              : formatSignedCurrency(
                  change,
                )}
          </p>
        </div>

        <div className="min-w-0 border border-border bg-surface-elevated/70 p-4">
          <p className="text-xs uppercase tracking-wider text-muted">
            Trend
          </p>

          <p
            className={`mt-2 text-xl font-bold tabular-nums ${
              changePercent === null
                ? "text-muted"
                : changePercent >= 0
                  ? "text-positive"
                  : "text-negative"
            }`}
          >
            {changePercent === null
              ? "—"
              : `${
                  changePercent > 0
                    ? "+"
                    : ""
                }${changePercent.toFixed(
                  1,
                )}%`}
          </p>
        </div>
      </div>

      <div
        className="mb-4 flex flex-wrap gap-2"
        role="group"
        aria-label="Net worth history range"
      >
        {netWorthRanges.map(
          (range) => {
            const isActive =
              selectedRange === range;

            return (
              <button
                key={range}
                type="button"
                onClick={() =>
                  setSelectedRange(
                    range,
                  )
                }
                aria-pressed={
                  isActive
                }
                className={`border px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70 ${
                  isActive
                    ? "border-accent bg-accent/10 text-accent shadow-[0_0_14px_rgba(16,232,154,0.12)]"
                    : "border-border bg-surface-elevated/70 text-muted hover:border-accent/50 hover:text-foreground"
                }`}
              >
                {range}
              </button>
            );
          },
        )}
      </div>

      {isLoading ? (
        <div
          className="flex h-[300px] items-center justify-center border border-border bg-surface-elevated/30 px-5 text-center sm:h-[320px]"
          role="status"
          aria-live="polite"
        >
          <div>
            <p className="ascend-micro-label">
              Loading History
            </p>

            <p className="mt-2 text-sm text-muted">
              Syncing recorded net worth
              snapshots...
            </p>
          </div>
        </div>
      ) : loadError ? (
        <div
          className="flex min-h-[220px] items-center justify-center border border-negative/30 bg-negative-subtle px-5 py-8 text-center"
          role="alert"
        >
          <div>
            <p className="font-orbitron text-[10px] font-bold uppercase tracking-[0.14em] text-negative">
              History Unavailable
            </p>

            <p className="mt-2 max-w-md text-sm leading-5 text-muted">
              {loadError} Your current
              balance is still shown above.
            </p>

            <button
              type="button"
              onClick={() =>
                setReloadKey(
                  (current) =>
                    current + 1,
                )
              }
              className="ascend-action-outline mt-4 px-4 py-2.5"
            >
              Retry History
              <span
                className="ml-1"
                aria-hidden="true"
              >
                ›
              </span>
            </button>
          </div>
        </div>
      ) : (
        <>
          <div
            className="h-[300px] w-full min-w-0 sm:h-[320px]"
            role="img"
            aria-label={chartSummary}
          >
            <ResponsiveContainer
              width="100%"
              height="100%"
            >
              <AreaChart
                data={netWorthHistory}
                margin={{
                  top: 18,
                  right: 12,
                  left: 0,
                  bottom: 0,
                }}
              >
                <defs>
                  <linearGradient
                    id="netWorthGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="5%"
                      stopColor="#10e89a"
                      stopOpacity={0.32}
                    />
                    <stop
                      offset="55%"
                      stopColor="#10e89a"
                      stopOpacity={0.08}
                    />
                    <stop
                      offset="100%"
                      stopColor="#10e89a"
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  stroke="rgba(161, 161, 170, 0.12)"
                  strokeDasharray="3 6"
                  vertical={false}
                />

                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tickMargin={8}
                  interval="preserveStartEnd"
                  minTickGap={24}
                  tick={{
                    fill: "#a1a1aa",
                    fontSize: 12,
                  }}
                />

                <YAxis
                  axisLine={false}
                  tickLine={false}
                  width={54}
                  tickMargin={4}
                  domain={[
                    "auto",
                    "auto",
                  ]}
                  tick={{
                    fill: "#71717a",
                    fontSize: 11,
                  }}
                  tickFormatter={(
                    value,
                  ) => {
                    const numericValue =
                      Number(value);

                    if (
                      Math.abs(
                        numericValue,
                      ) >= 1000
                    ) {
                      return `$${(
                        numericValue /
                        1000
                      ).toFixed(
                        Math.abs(
                          numericValue,
                        ) < 10000
                          ? 1
                          : 0,
                      )}k`;
                    }

                    return `$${Math.round(
                      numericValue,
                    )}`;
                  }}
                />

                <Tooltip
                  cursor={{
                    stroke: "#10e89a",
                    strokeDasharray:
                      "4 4",
                    strokeOpacity: 0.55,
                  }}
                  contentStyle={{
                    backgroundColor:
                      "#07100d",
                    border:
                      "1px solid rgba(16, 232, 154, 0.35)",
                    borderRadius: "0px",
                    boxShadow:
                      "0 0 22px rgba(16, 232, 154, 0.08)",
                  }}
                  labelStyle={{
                    color: "#a1a1aa",
                  }}
                  itemStyle={{
                    color: "#ffffff",
                  }}
                  formatter={(value) => [
                    formatCurrency(
                      Number(value),
                    ),
                    "Net Worth",
                  ]}
                />

                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="#10e89a"
                  strokeWidth={2.5}
                  fill="url(#netWorthGradient)"
                  isAnimationActive={
                    !prefersReducedMotion
                  }
                  activeDot={{
                    r: 5,
                    fill: "#10e89a",
                    stroke: "#030706",
                    strokeWidth: 2,
                  }}
                  dot={(props) => (
                    <NetWorthDot
                      cx={props.cx}
                      cy={props.cy}
                      isCurrent={
                        props.index ===
                        currentPointIndex
                      }
                      reduceMotion={
                        prefersReducedMotion
                      }
                    />
                  )}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {!hasComparisonPoint && (
            <div className="mt-3 border border-border bg-surface-elevated/35 px-4 py-3">
              <p className="text-xs leading-5 text-muted">
                Your current balance is
                recorded. More daily snapshots
                are needed before Ascend can
                calculate a historical change.
              </p>
            </div>
          )}
        </>
      )}

      <div className="mt-4 flex flex-col justify-between gap-2 border-t border-border pt-3 sm:flex-row sm:items-center">
        <p className="text-xs leading-5 text-muted">
          {isLoading
            ? "Loading recorded net worth snapshots..."
            : loadError
              ? "Recorded history could not be loaded."
              : `${recordedPoints.length} valid recorded daily snapshot${
                  recordedPoints.length === 1
                    ? ""
                    : "s"
                } loaded from Supabase.`}
        </p>

        {!isLoading &&
          !loadError && (
            <p className="ascend-panel-id shrink-0">
              Range // {selectedRange}
            </p>
          )}
      </div>
    </ChartCard>
  );
}

import { createClient } from "@/lib/supabase/client";

export type DatabaseNetWorthSnapshot = {
  id: string;
  user_id: string;
  snapshot_date: string;
  total_assets: number | string;
  total_debt: number | string;
  net_worth: number | string;
  created_at: string;
  updated_at: string;
};

export type NetWorthSnapshotInput = {
  total_assets: number;
  total_debt: number;
  net_worth: number;
  snapshot_date?: string;
};

const NET_WORTH_SNAPSHOT_COLUMNS =
  "id, user_id, snapshot_date, total_assets, total_debt, net_worth, created_at, updated_at";

function getLocalDateString(
  date = new Date(),
) {
  const year =
    date.getFullYear();

  const month = String(
    date.getMonth() + 1,
  ).padStart(2, "0");

  const day = String(
    date.getDate(),
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function normalizeSnapshotDate(
  value?: string,
) {
  const normalized =
    value?.trim() ||
    getLocalDateString();

  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(
      normalized,
    )
  ) {
    throw new Error(
      "Snapshot date must use YYYY-MM-DD format.",
    );
  }

  const [
    year,
    month,
    day,
  ] =
    normalized
      .split("-")
      .map(Number);

  const parsedDate =
    new Date(
      Date.UTC(
        year,
        month - 1,
        day,
      ),
    );

  if (
    parsedDate.getUTCFullYear() !==
      year ||
    parsedDate.getUTCMonth() !==
      month - 1 ||
    parsedDate.getUTCDate() !== day
  ) {
    throw new Error(
      "Snapshot date is invalid.",
    );
  }

  return normalized;
}

function normalizeNonNegativeMoney(
  value: number,
  label: string,
) {
  const numericValue =
    Number(value);

  if (
    !Number.isFinite(
      numericValue,
    ) ||
    numericValue < 0
  ) {
    throw new Error(
      `${label} must be a valid amount of $0 or more.`,
    );
  }

  return numericValue;
}

function normalizeNetWorth(
  value: number,
) {
  const numericValue =
    Number(value);

  if (
    !Number.isFinite(
      numericValue,
    )
  ) {
    throw new Error(
      "Net worth must be a valid number.",
    );
  }

  return numericValue;
}

function roundToCents(
  value: number,
) {
  return (
    Math.round(
      (value +
        Number.EPSILON) *
        100,
    ) / 100
  );
}

async function getAuthenticatedUser() {
  const supabase =
    createClient();

  const {
    data,
    error,
  } =
    await supabase.auth.getUser();

  if (
    error ||
    !data.user
  ) {
    throw new Error(
      "You must be signed in to access net worth history.",
    );
  }

  return {
    supabase,
    userId: data.user.id,
  };
}

export async function getNetWorthSnapshots() {
  const {
    supabase,
    userId,
  } =
    await getAuthenticatedUser();

  const {
    data,
    error,
  } =
    await supabase
      .from("net_worth_snapshots")
      .select(
        NET_WORTH_SNAPSHOT_COLUMNS,
      )
      .eq("user_id", userId)
      .order("snapshot_date", {
        ascending: true,
      });

  if (error) {
    throw error;
  }

  return (
    data ?? []
  ) as DatabaseNetWorthSnapshot[];
}

export async function getLatestNetWorthSnapshot() {
  const {
    supabase,
    userId,
  } =
    await getAuthenticatedUser();

  const {
    data,
    error,
  } =
    await supabase
      .from("net_worth_snapshots")
      .select(
        NET_WORTH_SNAPSHOT_COLUMNS,
      )
      .eq("user_id", userId)
      .order("snapshot_date", {
        ascending: false,
      })
      .limit(1)
      .maybeSingle();

  if (error) {
    throw error;
  }

  return (
    data as
      | DatabaseNetWorthSnapshot
      | null
  );
}

export async function upsertNetWorthSnapshot(
  input: NetWorthSnapshotInput,
) {
  const {
    supabase,
    userId,
  } =
    await getAuthenticatedUser();

  const totalAssets =
    normalizeNonNegativeMoney(
      input.total_assets,
      "Total assets",
    );

  const totalDebt =
    normalizeNonNegativeMoney(
      input.total_debt,
      "Total debt",
    );

  const suppliedNetWorth =
    normalizeNetWorth(
      input.net_worth,
    );

  const calculatedNetWorth =
    roundToCents(
      totalAssets -
        totalDebt,
    );

  /*
   * Net worth is derived from assets and debt.
   * Keep the caller-provided value as a consistency
   * check, but persist the canonical calculation.
   */
  if (
    Math.abs(
      roundToCents(
        suppliedNetWorth,
      ) -
        calculatedNetWorth,
    ) > 0.01
  ) {
    throw new Error(
      "Net worth must equal total assets minus total debt.",
    );
  }

  const snapshotDate =
    normalizeSnapshotDate(
      input.snapshot_date,
    );

  const {
    data,
    error,
  } =
    await supabase
      .from("net_worth_snapshots")
      .upsert(
        {
          user_id: userId,
          snapshot_date:
            snapshotDate,
          total_assets:
            roundToCents(
              totalAssets,
            ),
          total_debt:
            roundToCents(
              totalDebt,
            ),
          net_worth:
            calculatedNetWorth,
          updated_at:
            new Date().toISOString(),
        },
        {
          onConflict:
            "user_id,snapshot_date",
        },
      )
      .select(
        NET_WORTH_SNAPSHOT_COLUMNS,
      )
      .single();

  if (error) {
    throw error;
  }

  return data as DatabaseNetWorthSnapshot;
}

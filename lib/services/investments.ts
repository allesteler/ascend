import { createClient } from "@/lib/supabase/client";

export type InvestmentType =
  | "Stock"
  | "ETF"
  | "Crypto"
  | "Retirement"
  | "Cash";

export type DatabaseInvestment = {
  id: string;
  user_id: string;
  name: string;
  ticker: string;
  current_value: number;
  cost_basis: number;
  investment_type: InvestmentType;
  shares: number | null;
  average_purchase_price: number | null;
  market_updated_at: string | null;
  investment_account_id: string | null;
  created_at: string;
  updated_at: string;
};

export type NewDatabaseInvestment = {
  /**
   * Kept optional for backwards compatibility with
   * existing callers. createInvestment() always uses
   * the authenticated user's ID.
   */
  user_id?: string;
  name: string;
  ticker: string;
  current_value: number;
  cost_basis: number;
  investment_type: InvestmentType;
  shares?: number | null;
  average_purchase_price?: number | null;
  market_updated_at?: string | null;
  investment_account_id?: string | null;
};

export type InvestmentUpdates = Partial<
  Pick<
    DatabaseInvestment,
    | "name"
    | "ticker"
    | "current_value"
    | "cost_basis"
    | "investment_type"
    | "shares"
    | "average_purchase_price"
    | "market_updated_at"
    | "investment_account_id"
  >
>;

type EditableInvestmentState = {
  name: string;
  ticker: string;
  current_value: number;
  cost_basis: number;
  investment_type: InvestmentType;
  shares: number | null;
  average_purchase_price: number | null;
  market_updated_at: string | null;
  investment_account_id: string | null;
};

const INVESTMENT_COLUMNS =
  "id, user_id, name, ticker, current_value, cost_basis, investment_type, shares, average_purchase_price, market_updated_at, investment_account_id, created_at, updated_at";

function assertValidInvestmentId(
  id: string,
) {
  if (!id.trim()) {
    throw new Error(
      "A valid investment ID is required.",
    );
  }
}

function normalizeRequiredText(
  value: string,
  label: string,
) {
  const normalized =
    value.trim();

  if (!normalized) {
    throw new Error(
      `${label} is required.`,
    );
  }

  return normalized;
}

function normalizeTicker(
  value: string,
) {
  return value
    .trim()
    .toUpperCase();
}

function normalizeNonNegativeNumber(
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

function normalizeNullableNonNegativeNumber(
  value: number | null,
  label: string,
) {
  if (value === null) {
    return null;
  }

  const numericValue =
    Number(value);

  if (
    !Number.isFinite(
      numericValue,
    ) ||
    numericValue < 0
  ) {
    throw new Error(
      `${label} must be a valid value of 0 or more.`,
    );
  }

  return numericValue;
}

function normalizeNullableId(
  value:
    | string
    | null
    | undefined,
) {
  if (
    value === null ||
    value === undefined
  ) {
    return null;
  }

  const normalized =
    value.trim();

  return normalized || null;
}

function normalizeNullableTimestamp(
  value:
    | string
    | null
    | undefined,
) {
  if (
    value === null ||
    value === undefined ||
    value.trim() === ""
  ) {
    return null;
  }

  const parsed =
    new Date(value);

  if (
    Number.isNaN(
      parsed.getTime(),
    )
  ) {
    throw new Error(
      "Market update time is invalid.",
    );
  }

  return parsed.toISOString();
}

function assertValidInvestmentType(
  value: InvestmentType,
) {
  if (
    value !== "Stock" &&
    value !== "ETF" &&
    value !== "Crypto" &&
    value !== "Retirement" &&
    value !== "Cash"
  ) {
    throw new Error(
      "Investment type is invalid.",
    );
  }
}

function isMarketTrackedType(
  value: InvestmentType,
) {
  return (
    value === "Stock" ||
    value === "ETF"
  );
}

function normalizeInvestmentState(
  state: EditableInvestmentState,
): EditableInvestmentState {
  assertValidInvestmentType(
    state.investment_type,
  );

  const normalizedTicker =
    normalizeTicker(
      state.ticker,
    );

  if (
    isMarketTrackedType(
      state.investment_type,
    ) &&
    !normalizedTicker
  ) {
    throw new Error(
      "Stock and ETF holdings require a ticker symbol.",
    );
  }

  const normalizedShares =
    normalizeNullableNonNegativeNumber(
      state.shares,
      "Shares",
    );

  const normalizedAveragePurchasePrice =
    normalizeNullableNonNegativeNumber(
      state.average_purchase_price,
      "Average purchase price",
    );

  if (
    isMarketTrackedType(
      state.investment_type,
    )
  ) {
    if (
      normalizedShares === null ||
      normalizedShares <= 0
    ) {
      throw new Error(
        "Stock and ETF holdings require shares greater than 0.",
      );
    }

    if (
      normalizedAveragePurchasePrice ===
        null ||
      normalizedAveragePurchasePrice <
        0
    ) {
      throw new Error(
        "Stock and ETF holdings require a valid average purchase price.",
      );
    }
  }

  return {
    name:
      normalizeRequiredText(
        state.name,
        "Investment name",
      ),
    ticker:
      normalizedTicker,
    current_value:
      normalizeNonNegativeNumber(
        state.current_value,
        "Current value",
      ),
    cost_basis:
      normalizeNonNegativeNumber(
        state.cost_basis,
        "Cost basis",
      ),
    investment_type:
      state.investment_type,
    shares:
      normalizedShares,
    average_purchase_price:
      normalizedAveragePurchasePrice,
    market_updated_at:
      normalizeNullableTimestamp(
        state.market_updated_at,
      ),
    investment_account_id:
      normalizeNullableId(
        state.investment_account_id,
      ),
  };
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
      "You must be signed in to manage investments.",
    );
  }

  return {
    supabase,
    userId: data.user.id,
  };
}

async function assertOwnedInvestmentAccount(
  supabase: ReturnType<
    typeof createClient
  >,
  userId: string,
  investmentAccountId:
    | string
    | null,
) {
  if (!investmentAccountId) {
    return;
  }

  const {
    data,
    error,
  } =
    await supabase
      .from("investment_accounts")
      .select("id")
      .eq(
        "id",
        investmentAccountId,
      )
      .eq("user_id", userId)
      .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    throw new Error(
      "The selected investment account was not found.",
    );
  }
}

async function getInvestmentForUser(
  id: string,
) {
  assertValidInvestmentId(id);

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
      .from("investments")
      .select(INVESTMENT_COLUMNS)
      .eq("id", id)
      .eq("user_id", userId)
      .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    throw new Error(
      "Investment was not found.",
    );
  }

  return {
    supabase,
    userId,
    investment:
      data as DatabaseInvestment,
  };
}

export async function getInvestments() {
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
      .from("investments")
      .select(INVESTMENT_COLUMNS)
      .eq("user_id", userId)
      .order("created_at", {
        ascending: true,
      });

  if (error) {
    throw error;
  }

  return (
    data ?? []
  ) as DatabaseInvestment[];
}

export async function createInvestment(
  investment: NewDatabaseInvestment,
) {
  const {
    supabase,
    userId,
  } =
    await getAuthenticatedUser();

  const normalized =
    normalizeInvestmentState({
      name: investment.name,
      ticker:
        investment.ticker,
      current_value:
        investment.current_value,
      cost_basis:
        investment.cost_basis,
      investment_type:
        investment.investment_type,
      shares:
        investment.shares ?? null,
      average_purchase_price:
        investment.average_purchase_price ??
        null,
      market_updated_at:
        investment.market_updated_at ??
        null,
      investment_account_id:
        investment.investment_account_id ??
        null,
    });

  await assertOwnedInvestmentAccount(
    supabase,
    userId,
    normalized.investment_account_id,
  );

  const {
    data,
    error,
  } =
    await supabase
      .from("investments")
      .insert({
        user_id: userId,
        ...normalized,
      })
      .select(INVESTMENT_COLUMNS)
      .single();

  if (error) {
    throw error;
  }

  return data as DatabaseInvestment;
}

export async function updateInvestment(
  id: string,
  updates: InvestmentUpdates,
) {
  const {
    supabase,
    userId,
    investment,
  } =
    await getInvestmentForUser(id);

  const mergedState =
    normalizeInvestmentState({
      name:
        updates.name ??
        investment.name,
      ticker:
        updates.ticker ??
        investment.ticker,
      current_value:
        updates.current_value ===
        undefined
          ? Number(
              investment.current_value,
            )
          : updates.current_value,
      cost_basis:
        updates.cost_basis ===
        undefined
          ? Number(
              investment.cost_basis,
            )
          : updates.cost_basis,
      investment_type:
        updates.investment_type ??
        investment.investment_type,
      shares:
        updates.shares ===
        undefined
          ? investment.shares
          : updates.shares,
      average_purchase_price:
        updates.average_purchase_price ===
        undefined
          ? investment.average_purchase_price
          : updates.average_purchase_price,
      market_updated_at:
        updates.market_updated_at ===
        undefined
          ? investment.market_updated_at
          : updates.market_updated_at,
      investment_account_id:
        updates.investment_account_id ===
        undefined
          ? investment.investment_account_id
          : updates.investment_account_id,
    });

  await assertOwnedInvestmentAccount(
    supabase,
    userId,
    mergedState.investment_account_id,
  );

  const payload:
    InvestmentUpdates & {
      updated_at: string;
    } = {
    updated_at:
      new Date().toISOString(),
  };

  if (
    updates.name !== undefined
  ) {
    payload.name =
      mergedState.name;
  }

  if (
    updates.ticker !== undefined
  ) {
    payload.ticker =
      mergedState.ticker;
  }

  if (
    updates.current_value !==
    undefined
  ) {
    payload.current_value =
      mergedState.current_value;
  }

  if (
    updates.cost_basis !==
    undefined
  ) {
    payload.cost_basis =
      mergedState.cost_basis;
  }

  if (
    updates.investment_type !==
    undefined
  ) {
    payload.investment_type =
      mergedState.investment_type;
  }

  if (
    updates.shares !== undefined
  ) {
    payload.shares =
      mergedState.shares;
  }

  if (
    updates.average_purchase_price !==
    undefined
  ) {
    payload.average_purchase_price =
      mergedState.average_purchase_price;
  }

  if (
    updates.market_updated_at !==
    undefined
  ) {
    payload.market_updated_at =
      mergedState.market_updated_at;
  }

  if (
    updates.investment_account_id !==
    undefined
  ) {
    payload.investment_account_id =
      mergedState.investment_account_id;
  }

  if (
    Object.keys(updates).length ===
    0
  ) {
    return investment;
  }

  const {
    data,
    error,
  } =
    await supabase
      .from("investments")
      .update(payload)
      .eq("id", id)
      .eq("user_id", userId)
      .select(INVESTMENT_COLUMNS)
      .single();

  if (error) {
    throw error;
  }

  return data as DatabaseInvestment;
}

export async function deleteInvestment(
  id: string,
) {
  assertValidInvestmentId(id);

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
      .from("investments")
      .delete()
      .eq("id", id)
      .eq("user_id", userId)
      .select("id")
      .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    throw new Error(
      "Investment was not found or could not be deleted.",
    );
  }
}

import { createClient } from "@/lib/supabase/client";

export type InvestmentAccountType =
  | "Individual Brokerage"
  | "Roth IRA"
  | "Traditional IRA"
  | "401(k)"
  | "403(b)"
  | "HSA"
  | "ESPP"
  | "Crypto"
  | "Other";

export type DatabaseInvestmentAccount = {
  id: string;
  user_id: string;
  name: string;
  account_type: InvestmentAccountType;
  created_at: string;
  updated_at: string;
};

export type NewInvestmentAccount = {
  /**
   * Kept optional for backwards compatibility with
   * existing callers. createInvestmentAccount() always
   * uses the authenticated user's ID.
   */
  user_id?: string;
  name: string;
  account_type: InvestmentAccountType;
};

export type InvestmentAccountUpdates = Partial<
  Pick<
    DatabaseInvestmentAccount,
    "name" | "account_type"
  >
>;

const INVESTMENT_ACCOUNT_COLUMNS =
  "id, user_id, name, account_type, created_at, updated_at";

function assertValidInvestmentAccountId(
  id: string,
) {
  if (!id.trim()) {
    throw new Error(
      "A valid investment account ID is required.",
    );
  }
}

function normalizeAccountName(
  name: string,
) {
  const normalized =
    name.trim();

  if (!normalized) {
    throw new Error(
      "Investment account name is required.",
    );
  }

  return normalized;
}

function assertValidInvestmentAccountType(
  accountType: InvestmentAccountType,
) {
  const validTypes: InvestmentAccountType[] = [
    "Individual Brokerage",
    "Roth IRA",
    "Traditional IRA",
    "401(k)",
    "403(b)",
    "HSA",
    "ESPP",
    "Crypto",
    "Other",
  ];

  if (
    !validTypes.includes(
      accountType,
    )
  ) {
    throw new Error(
      "Investment account type is invalid.",
    );
  }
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
      "You must be signed in to manage investment accounts.",
    );
  }

  return {
    supabase,
    userId: data.user.id,
  };
}

async function getInvestmentAccountForUser(
  id: string,
) {
  assertValidInvestmentAccountId(
    id,
  );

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
      .from("investment_accounts")
      .select(
        INVESTMENT_ACCOUNT_COLUMNS,
      )
      .eq("id", id)
      .eq("user_id", userId)
      .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    throw new Error(
      "Investment account was not found.",
    );
  }

  return {
    supabase,
    userId,
    account:
      data as DatabaseInvestmentAccount,
  };
}

export async function getInvestmentAccounts() {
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
      .from("investment_accounts")
      .select(
        INVESTMENT_ACCOUNT_COLUMNS,
      )
      .eq("user_id", userId)
      .order("created_at", {
        ascending: true,
      });

  if (error) {
    throw error;
  }

  return (
    data ?? []
  ) as DatabaseInvestmentAccount[];
}

export async function createInvestmentAccount(
  account: NewInvestmentAccount,
) {
  const {
    supabase,
    userId,
  } =
    await getAuthenticatedUser();

  assertValidInvestmentAccountType(
    account.account_type,
  );

  const payload = {
    user_id: userId,
    name: normalizeAccountName(
      account.name,
    ),
    account_type:
      account.account_type,
  };

  const {
    data,
    error,
  } =
    await supabase
      .from("investment_accounts")
      .insert(payload)
      .select(
        INVESTMENT_ACCOUNT_COLUMNS,
      )
      .single();

  if (error) {
    throw error;
  }

  return data as DatabaseInvestmentAccount;
}

export async function updateInvestmentAccount(
  id: string,
  updates: InvestmentAccountUpdates,
) {
  const {
    supabase,
    userId,
    account,
  } =
    await getInvestmentAccountForUser(
      id,
    );

  if (
    Object.keys(updates).length ===
    0
  ) {
    return account;
  }

  const payload:
    InvestmentAccountUpdates & {
      updated_at: string;
    } = {
    updated_at:
      new Date().toISOString(),
  };

  if (
    updates.name !== undefined
  ) {
    payload.name =
      normalizeAccountName(
        updates.name,
      );
  }

  if (
    updates.account_type !==
    undefined
  ) {
    assertValidInvestmentAccountType(
      updates.account_type,
    );

    payload.account_type =
      updates.account_type;
  }

  const {
    data,
    error,
  } =
    await supabase
      .from("investment_accounts")
      .update(payload)
      .eq("id", id)
      .eq("user_id", userId)
      .select(
        INVESTMENT_ACCOUNT_COLUMNS,
      )
      .single();

  if (error) {
    throw error;
  }

  return data as DatabaseInvestmentAccount;
}

export async function deleteInvestmentAccount(
  id: string,
) {
  const {
    supabase,
    userId,
  } =
    await getInvestmentAccountForUser(
      id,
    );

  const {
    data: assignedHoldings,
    error: holdingsError,
  } =
    await supabase
      .from("investments")
      .select("id")
      .eq(
        "investment_account_id",
        id,
      )
      .eq("user_id", userId)
      .limit(1);

  if (holdingsError) {
    throw holdingsError;
  }

  if (
    assignedHoldings &&
    assignedHoldings.length > 0
  ) {
    throw new Error(
      "Move or delete the holdings assigned to this investment account before deleting it.",
    );
  }

  const {
    data,
    error,
  } =
    await supabase
      .from("investment_accounts")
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
      "Investment account was not found or could not be deleted.",
    );
  }
}

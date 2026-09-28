import { createClient } from "@/lib/supabase/client";

export type AccountType =
  | "asset"
  | "debt";

export type DatabaseAccount = {
  id: string;
  user_id: string;
  name: string;
  account_type: AccountType;
  balance: number;
  change_text: string | null;
  created_at: string;
  updated_at: string;
};

export type NewDatabaseAccount = {
  /**
   * Kept optional for backwards compatibility with
   * existing callers. The authenticated user's ID is
   * always used by createAccount().
   */
  user_id?: string;
  name: string;
  account_type: AccountType;
  balance: number;
  change_text?: string | null;
};

export type AccountUpdates = Partial<
  Pick<
    DatabaseAccount,
    | "name"
    | "account_type"
    | "balance"
    | "change_text"
  >
>;

const ACCOUNT_COLUMNS =
  "id, user_id, name, account_type, balance, change_text, created_at, updated_at";

function assertValidAccountId(
  id: string,
) {
  if (!id.trim()) {
    throw new Error(
      "A valid account ID is required.",
    );
  }
}

function assertValidAccountType(
  accountType: AccountType,
) {
  if (
    accountType !== "asset" &&
    accountType !== "debt"
  ) {
    throw new Error(
      "Account type must be asset or debt.",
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
      "Account name is required.",
    );
  }

  return normalized;
}

function normalizeBalance(
  balance: number,
) {
  const numericBalance =
    Number(balance);

  if (
    !Number.isFinite(
      numericBalance,
    ) ||
    numericBalance < 0
  ) {
    throw new Error(
      "Account balance must be a valid amount of $0 or more.",
    );
  }

  return numericBalance;
}

function normalizeChangeText(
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

async function getAuthenticatedUserId() {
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
      "You must be signed in to manage accounts.",
    );
  }

  return {
    supabase,
    userId: data.user.id,
  };
}

export async function getAccounts() {
  const {
    supabase,
    userId,
  } =
    await getAuthenticatedUserId();

  const {
    data,
    error,
  } =
    await supabase
      .from("accounts")
      .select(ACCOUNT_COLUMNS)
      .eq("user_id", userId)
      .order("created_at", {
        ascending: true,
      });

  if (error) {
    throw error;
  }

  return (
    data ?? []
  ) as DatabaseAccount[];
}

export async function createAccount(
  account: NewDatabaseAccount,
) {
  const {
    supabase,
    userId,
  } =
    await getAuthenticatedUserId();

  assertValidAccountType(
    account.account_type,
  );

  const payload = {
    user_id: userId,
    name: normalizeAccountName(
      account.name,
    ),
    account_type:
      account.account_type,
    balance: normalizeBalance(
      account.balance,
    ),
    change_text:
      normalizeChangeText(
        account.change_text,
      ),
  };

  const {
    data,
    error,
  } =
    await supabase
      .from("accounts")
      .insert(payload)
      .select(ACCOUNT_COLUMNS)
      .single();

  if (error) {
    throw error;
  }

  return data as DatabaseAccount;
}

export async function updateAccount(
  id: string,
  updates: AccountUpdates,
) {
  assertValidAccountId(id);

  const {
    supabase,
    userId,
  } =
    await getAuthenticatedUserId();

  const payload: AccountUpdates & {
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
    assertValidAccountType(
      updates.account_type,
    );

    payload.account_type =
      updates.account_type;
  }

  if (
    updates.balance !==
    undefined
  ) {
    payload.balance =
      normalizeBalance(
        updates.balance,
      );
  }

  if (
    updates.change_text !==
    undefined
  ) {
    payload.change_text =
      normalizeChangeText(
        updates.change_text,
      );
  }

  const {
    data,
    error,
  } =
    await supabase
      .from("accounts")
      .update(payload)
      .eq("id", id)
      .eq("user_id", userId)
      .select(ACCOUNT_COLUMNS)
      .single();

  if (error) {
    throw error;
  }

  return data as DatabaseAccount;
}

export async function deleteAccount(
  id: string,
) {
  assertValidAccountId(id);

  const {
    supabase,
    userId,
  } =
    await getAuthenticatedUserId();

  const {
    data,
    error,
  } =
    await supabase
      .from("accounts")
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
      "Account was not found or could not be deleted.",
    );
  }
}

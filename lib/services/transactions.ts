import { createClient } from "@/lib/supabase/client";

import type {
  TransactionType as SharedTransactionType,
} from "@/types/Transaction";

export type TransactionType =
  SharedTransactionType;

export type DatabaseTransaction = {
  id: string;
  user_id: string;
  name: string;
  category: string;
  amount: number | string;
  transaction_date: string;
  account_id: string | null;
  to_account_id: string | null;
  transaction_type: TransactionType;
  balance_applied: boolean;
  created_at: string;
  updated_at?: string | null;
};

export type CreateTransactionInput = {
  /**
   * Kept optional for backwards compatibility with
   * existing callers. createTransaction() always uses
   * the currently authenticated user's ID.
   */
  user_id?: string;
  name: string;
  category: string;
  amount: number;
  transaction_date: string;
  account_id?: string | null;
  to_account_id?: string | null;
  transaction_type: TransactionType;
};

export type UpdateTransactionInput = {
  name?: string;
  category?: string;
  amount?: number;
  transaction_date?: string;
  account_id?: string | null;
  to_account_id?: string | null;
  transaction_type?: TransactionType;
};

type EditableTransactionState = {
  name: string;
  category: string;
  amount: number;
  transaction_date: string;
  account_id: string | null;
  to_account_id: string | null;
  transaction_type: TransactionType;
};

const TRANSACTION_COLUMNS =
  "id, user_id, name, category, amount, transaction_date, account_id, to_account_id, transaction_type, balance_applied, created_at, updated_at";

function assertValidTransactionId(
  id: string,
) {
  if (!id.trim()) {
    throw new Error(
      "A valid transaction ID is required.",
    );
  }
}

function normalizeRequiredText(
  value: string,
  fieldLabel: string,
) {
  const normalized =
    value.trim();

  if (!normalized) {
    throw new Error(
      `${fieldLabel} is required.`,
    );
  }

  return normalized;
}

function normalizeAmount(
  amount: number,
) {
  const numericAmount =
    Number(amount);

  if (
    !Number.isFinite(
      numericAmount,
    ) ||
    numericAmount <= 0
  ) {
    throw new Error(
      "Transaction amount must be greater than $0.",
    );
  }

  return numericAmount;
}

function normalizeTransactionDate(
  value: string,
) {
  const normalized =
    value.trim();

  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(
      normalized,
    )
  ) {
    throw new Error(
      "Transaction date must use YYYY-MM-DD format.",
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
      "Transaction date is invalid.",
    );
  }

  return normalized;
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

function assertValidTransactionType(
  value: TransactionType,
) {
  if (
    value !== "income" &&
    value !== "expense" &&
    value !== "transfer"
  ) {
    throw new Error(
      "Transaction type must be income, expense, or transfer.",
    );
  }
}

function normalizeTransactionState(
  state: EditableTransactionState,
): EditableTransactionState {
  assertValidTransactionType(
    state.transaction_type,
  );

  const accountId =
    normalizeNullableId(
      state.account_id,
    );

  let toAccountId =
    normalizeNullableId(
      state.to_account_id,
    );

  if (
    state.transaction_type ===
    "transfer"
  ) {
    if (
      !accountId ||
      !toAccountId
    ) {
      throw new Error(
        "Transfers require both a source account and a destination account.",
      );
    }

    if (
      accountId === toAccountId
    ) {
      throw new Error(
        "Transfer source and destination accounts must be different.",
      );
    }
  } else {
    // Destination accounts only apply to transfers.
    toAccountId = null;
  }

  return {
    name:
      normalizeRequiredText(
        state.name,
        "Transaction name",
      ),
    category:
      normalizeRequiredText(
        state.category,
        "Transaction category",
      ),
    amount:
      normalizeAmount(
        state.amount,
      ),
    transaction_date:
      normalizeTransactionDate(
        state.transaction_date,
      ),
    account_id: accountId,
    to_account_id:
      toAccountId,
    transaction_type:
      state.transaction_type,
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
      "You must be signed in to manage transactions.",
    );
  }

  return {
    supabase,
    userId: data.user.id,
  };
}

async function getTransactionForUser(
  id: string,
) {
  assertValidTransactionId(id);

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
      .from("transactions")
      .select(TRANSACTION_COLUMNS)
      .eq("id", id)
      .eq("user_id", userId)
      .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    throw new Error(
      "Transaction was not found.",
    );
  }

  return {
    supabase,
    userId,
    transaction:
      data as DatabaseTransaction,
  };
}

export async function getTransactions() {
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
      .from("transactions")
      .select(TRANSACTION_COLUMNS)
      .eq("user_id", userId)
      .order("transaction_date", {
        ascending: false,
      })
      .order("created_at", {
        ascending: false,
      });

  if (error) {
    throw error;
  }

  return (
    data ?? []
  ) as DatabaseTransaction[];
}

export async function createTransaction(
  input: CreateTransactionInput,
) {
  const {
    supabase,
    userId,
  } =
    await getAuthenticatedUser();

  const normalized =
    normalizeTransactionState({
      name: input.name,
      category:
        input.category,
      amount: input.amount,
      transaction_date:
        input.transaction_date,
      account_id:
        input.account_id ?? null,
      to_account_id:
        input.to_account_id ?? null,
      transaction_type:
        input.transaction_type,
    });

  const {
    data,
    error,
  } =
    await supabase
      .from("transactions")
      .insert({
        user_id: userId,
        ...normalized,
      })
      .select(TRANSACTION_COLUMNS)
      .single();

  if (error) {
    throw error;
  }

  return data as DatabaseTransaction;
}

export async function updateTransaction(
  id: string,
  input: UpdateTransactionInput,
) {
  const {
    supabase,
    userId,
    transaction,
  } =
    await getTransactionForUser(id);

  const mergedState =
    normalizeTransactionState({
      name:
        input.name ??
        transaction.name,
      category:
        input.category ??
        transaction.category,
      amount:
        input.amount ===
        undefined
          ? Number(
              transaction.amount,
            )
          : input.amount,
      transaction_date:
        input.transaction_date ??
        transaction.transaction_date,
      account_id:
        input.account_id ===
        undefined
          ? transaction.account_id
          : input.account_id,
      to_account_id:
        input.to_account_id ===
        undefined
          ? transaction.to_account_id
          : input.to_account_id,
      transaction_type:
        input.transaction_type ??
        transaction.transaction_type,
    });

  const payload:
    UpdateTransactionInput = {};

  if (
    input.name !== undefined
  ) {
    payload.name =
      mergedState.name;
  }

  if (
    input.category !== undefined
  ) {
    payload.category =
      mergedState.category;
  }

  if (
    input.amount !== undefined
  ) {
    payload.amount =
      mergedState.amount;
  }

  if (
    input.transaction_date !==
    undefined
  ) {
    payload.transaction_date =
      mergedState.transaction_date;
  }

  if (
    input.account_id !==
    undefined
  ) {
    payload.account_id =
      mergedState.account_id;
  }

  if (
    input.transaction_type !==
    undefined
  ) {
    payload.transaction_type =
      mergedState.transaction_type;
  }

  if (
    input.to_account_id !==
      undefined ||
    (
      input.transaction_type !==
        undefined &&
      mergedState.transaction_type !==
        "transfer"
    )
  ) {
    payload.to_account_id =
      mergedState.to_account_id;
  }

  if (
    Object.keys(payload).length ===
    0
  ) {
    return transaction;
  }

  const {
    data,
    error,
  } =
    await supabase
      .from("transactions")
      .update(payload)
      .eq("id", id)
      .eq("user_id", userId)
      .select(TRANSACTION_COLUMNS)
      .single();

  if (error) {
    throw error;
  }

  return data as DatabaseTransaction;
}

export async function deleteTransaction(
  id: string,
) {
  assertValidTransactionId(id);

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
      .from("transactions")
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
      "Transaction was not found or could not be deleted.",
    );
  }
}

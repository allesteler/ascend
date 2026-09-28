import { createClient } from "@/lib/supabase/client";

export type DatabaseBudget = {
  id: string;
  user_id: string;
  category: string;
  monthly_limit: number;
  created_at: string;
  updated_at: string;
};

export type NewDatabaseBudget = {
  /**
   * Kept optional for backwards compatibility with
   * existing callers. createBudget() always uses the
   * authenticated user's ID.
   */
  user_id?: string;
  category: string;
  monthly_limit: number;
};

export type BudgetUpdates = Partial<
  Pick<
    DatabaseBudget,
    "category" | "monthly_limit"
  >
>;

const BUDGET_COLUMNS =
  "id, user_id, category, monthly_limit, created_at, updated_at";

function assertValidBudgetId(
  id: string,
) {
  if (!id.trim()) {
    throw new Error(
      "A valid budget ID is required.",
    );
  }
}

function normalizeCategory(
  category: string,
) {
  const normalized =
    category.trim();

  if (!normalized) {
    throw new Error(
      "Budget category is required.",
    );
  }

  return normalized;
}

function normalizeMonthlyLimit(
  value: number,
) {
  const numericValue =
    Number(value);

  if (
    !Number.isFinite(
      numericValue,
    ) ||
    numericValue <= 0
  ) {
    throw new Error(
      "Monthly budget limit must be greater than $0.",
    );
  }

  return numericValue;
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
      "You must be signed in to manage budgets.",
    );
  }

  return {
    supabase,
    userId: data.user.id,
  };
}

async function assertUniqueBudgetCategory(
  supabase: ReturnType<
    typeof createClient
  >,
  userId: string,
  category: string,
  excludeBudgetId?: string,
) {
  const {
    data,
    error,
  } =
    await supabase
      .from("budgets")
      .select("id, category")
      .eq("user_id", userId);

  if (error) {
    throw error;
  }

  const normalizedTarget =
    category
      .trim()
      .toLowerCase();

  const duplicate =
    (data ?? []).find(
      (budget) =>
        budget.id !==
          excludeBudgetId &&
        String(
          budget.category,
        )
          .trim()
          .toLowerCase() ===
          normalizedTarget,
    );

  if (duplicate) {
    throw new Error(
      `A budget already exists for "${category}".`,
    );
  }
}

async function getBudgetForUser(
  id: string,
) {
  assertValidBudgetId(id);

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
      .from("budgets")
      .select(BUDGET_COLUMNS)
      .eq("id", id)
      .eq("user_id", userId)
      .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    throw new Error(
      "Budget was not found.",
    );
  }

  return {
    supabase,
    userId,
    budget:
      data as DatabaseBudget,
  };
}

export async function getBudgets() {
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
      .from("budgets")
      .select(BUDGET_COLUMNS)
      .eq("user_id", userId)
      .order("created_at", {
        ascending: true,
      });

  if (error) {
    throw error;
  }

  return (
    data ?? []
  ) as DatabaseBudget[];
}

export async function createBudget(
  budget: NewDatabaseBudget,
) {
  const {
    supabase,
    userId,
  } =
    await getAuthenticatedUser();

  const category =
    normalizeCategory(
      budget.category,
    );

  const monthlyLimit =
    normalizeMonthlyLimit(
      budget.monthly_limit,
    );

  await assertUniqueBudgetCategory(
    supabase,
    userId,
    category,
  );

  const {
    data,
    error,
  } =
    await supabase
      .from("budgets")
      .insert({
        user_id: userId,
        category,
        monthly_limit:
          monthlyLimit,
      })
      .select(BUDGET_COLUMNS)
      .single();

  if (error) {
    throw error;
  }

  return data as DatabaseBudget;
}

export async function updateBudget(
  id: string,
  updates: BudgetUpdates,
) {
  const {
    supabase,
    userId,
    budget,
  } =
    await getBudgetForUser(id);

  if (
    Object.keys(updates).length ===
    0
  ) {
    return budget;
  }

  const payload:
    BudgetUpdates & {
      updated_at: string;
    } = {
    updated_at:
      new Date().toISOString(),
  };

  if (
    updates.category !== undefined
  ) {
    const category =
      normalizeCategory(
        updates.category,
      );

    await assertUniqueBudgetCategory(
      supabase,
      userId,
      category,
      id,
    );

    payload.category =
      category;
  }

  if (
    updates.monthly_limit !==
    undefined
  ) {
    payload.monthly_limit =
      normalizeMonthlyLimit(
        updates.monthly_limit,
      );
  }

  const {
    data,
    error,
  } =
    await supabase
      .from("budgets")
      .update(payload)
      .eq("id", id)
      .eq("user_id", userId)
      .select(BUDGET_COLUMNS)
      .single();

  if (error) {
    throw error;
  }

  return data as DatabaseBudget;
}

export async function deleteBudget(
  id: string,
) {
  assertValidBudgetId(id);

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
      .from("budgets")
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
      "Budget was not found or could not be deleted.",
    );
  }
}

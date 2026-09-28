import { createClient } from "@/lib/supabase/client";

export type DatabaseGoal = {
  id: string;
  user_id: string;
  name: string;
  target_amount: number;
  current_amount: number;
  created_at: string;
  updated_at: string;
};

export type NewDatabaseGoal = {
  /**
   * Kept optional for backwards compatibility with
   * existing callers. createGoal() always uses the
   * authenticated user's ID.
   */
  user_id?: string;
  name: string;
  target_amount: number;
  current_amount: number;
};

export type GoalUpdates = Partial<
  Pick<
    DatabaseGoal,
    | "name"
    | "target_amount"
    | "current_amount"
  >
>;

const GOAL_COLUMNS =
  "id, user_id, name, target_amount, current_amount, created_at, updated_at";

function assertValidGoalId(
  id: string,
) {
  if (!id.trim()) {
    throw new Error(
      "A valid goal ID is required.",
    );
  }
}

function normalizeGoalName(
  name: string,
) {
  const normalized =
    name.trim();

  if (!normalized) {
    throw new Error(
      "Goal name is required.",
    );
  }

  return normalized;
}

function normalizeTargetAmount(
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
      "Goal target amount must be greater than $0.",
    );
  }

  return numericValue;
}

function normalizeCurrentAmount(
  value: number,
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
      "Goal current amount must be $0 or more.",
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
      "You must be signed in to manage goals.",
    );
  }

  return {
    supabase,
    userId: data.user.id,
  };
}

async function getGoalForUser(
  id: string,
) {
  assertValidGoalId(id);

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
      .from("goals")
      .select(GOAL_COLUMNS)
      .eq("id", id)
      .eq("user_id", userId)
      .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    throw new Error(
      "Goal was not found.",
    );
  }

  return {
    supabase,
    userId,
    goal:
      data as DatabaseGoal,
  };
}

export async function getGoals() {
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
      .from("goals")
      .select(GOAL_COLUMNS)
      .eq("user_id", userId)
      .order("created_at", {
        ascending: true,
      });

  if (error) {
    throw error;
  }

  return (
    data ?? []
  ) as DatabaseGoal[];
}

export async function createGoal(
  goal: NewDatabaseGoal,
) {
  const {
    supabase,
    userId,
  } =
    await getAuthenticatedUser();

  const payload = {
    user_id: userId,
    name: normalizeGoalName(
      goal.name,
    ),
    target_amount:
      normalizeTargetAmount(
        goal.target_amount,
      ),
    current_amount:
      normalizeCurrentAmount(
        goal.current_amount,
      ),
  };

  const {
    data,
    error,
  } =
    await supabase
      .from("goals")
      .insert(payload)
      .select(GOAL_COLUMNS)
      .single();

  if (error) {
    throw error;
  }

  return data as DatabaseGoal;
}

export async function updateGoal(
  id: string,
  updates: GoalUpdates,
) {
  const {
    supabase,
    userId,
    goal,
  } =
    await getGoalForUser(id);

  if (
    Object.keys(updates).length ===
    0
  ) {
    return goal;
  }

  const payload:
    GoalUpdates & {
      updated_at: string;
    } = {
    updated_at:
      new Date().toISOString(),
  };

  if (
    updates.name !== undefined
  ) {
    payload.name =
      normalizeGoalName(
        updates.name,
      );
  }

  if (
    updates.target_amount !==
    undefined
  ) {
    payload.target_amount =
      normalizeTargetAmount(
        updates.target_amount,
      );
  }

  if (
    updates.current_amount !==
    undefined
  ) {
    payload.current_amount =
      normalizeCurrentAmount(
        updates.current_amount,
      );
  }

  const {
    data,
    error,
  } =
    await supabase
      .from("goals")
      .update(payload)
      .eq("id", id)
      .eq("user_id", userId)
      .select(GOAL_COLUMNS)
      .single();

  if (error) {
    throw error;
  }

  return data as DatabaseGoal;
}

export async function deleteGoal(
  id: string,
) {
  assertValidGoalId(id);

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
      .from("goals")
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
      "Goal was not found or could not be deleted.",
    );
  }
}

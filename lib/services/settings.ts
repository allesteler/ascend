import { createClient } from "@/lib/supabase/client";

export type Currency =
  | "USD"
  | "CAD"
  | "EUR"
  | "GBP"
  | "JPY";

export type Theme =
  | "emerald"
  | "crimson"
  | "cobalt"
  | "violet"
  | "amber";

export type Style =
  | "ascend"
  | "cozy"
  | "pixel";

export type DatabaseUserSettings = {
  user_id: string;
  display_name: string;
  currency: Currency;
  theme: Theme;
  style: Style;
  created_at: string;
  updated_at: string;
};

export type UserSettingsUpdates = {
  display_name: string;
  currency: Currency;
  theme: Theme;
  style?: Style;
};

const USER_SETTINGS_COLUMNS =
  "user_id, display_name, currency, theme, style, created_at, updated_at";

const VALID_CURRENCIES: Currency[] = [
  "USD",
  "CAD",
  "EUR",
  "GBP",
  "JPY",
];

const VALID_THEMES: Theme[] = [
  "emerald",
  "crimson",
  "cobalt",
  "violet",
  "amber",
];

const VALID_STYLES: Style[] = [
  "ascend",
  "cozy",
  "pixel",
];

async function getAuthenticatedUser() {
  const supabase = createClient();

  const {
    data,
    error,
  } = await supabase.auth.getUser();

  if (
    error ||
    !data.user
  ) {
    throw new Error(
      "You must be signed in to manage settings.",
    );
  }

  return {
    supabase,
    user: data.user,
  };
}

function normalizeDisplayName(
  value: string,
) {
  const normalized =
    value.trim();

  if (normalized.length > 80) {
    throw new Error(
      "Display name must be 80 characters or fewer.",
    );
  }

  return normalized;
}

function assertValidCurrency(
  value: Currency,
) {
  if (
    !VALID_CURRENCIES.includes(value)
  ) {
    throw new Error(
      "Unsupported currency.",
    );
  }
}

function assertValidTheme(
  value: Theme,
) {
  if (
    !VALID_THEMES.includes(value)
  ) {
    throw new Error(
      "Unsupported theme.",
    );
  }
}

function assertValidStyle(
  value: Style,
) {
  if (
    !VALID_STYLES.includes(value)
  ) {
    throw new Error(
      "Unsupported style.",
    );
  }
}

function normalizeStoredTheme(
  value: unknown,
): Theme {
  if (
    typeof value === "string" &&
    VALID_THEMES.includes(
      value as Theme,
    )
  ) {
    return value as Theme;
  }

  return "emerald";
}

function normalizeStoredStyle(
  value: unknown,
): Style {
  if (
    typeof value === "string" &&
    VALID_STYLES.includes(
      value as Style,
    )
  ) {
    return value as Style;
  }

  return "ascend";
}

export async function getUserSettings() {
  const {
    supabase,
    user,
  } = await getAuthenticatedUser();

  const {
    data,
    error,
  } =
    await supabase
      .from("user_settings")
      .select(USER_SETTINGS_COLUMNS)
      .eq("user_id", user.id)
      .maybeSingle();

  if (error) {
    console.error(
      "Settings database error:",
      {
        message: error.message,
        code: error.code,
        details: error.details,
        hint: error.hint,
      },
    );

    throw new Error(
      `${error.code}: ${error.message}${
        error.details
          ? ` — ${error.details}`
          : ""
      }${
        error.hint
          ? ` — Hint: ${error.hint}`
          : ""
      }`,
    );
  }

  const settings = data
    ? {
        ...data,

        theme:
          normalizeStoredTheme(
            data.theme,
          ),

        style:
          normalizeStoredStyle(
            data.style,
          ),
      } as DatabaseUserSettings
    : null;

  return {
    settings,

    email:
      user.email ?? "",

    defaultDisplayName:
      typeof user.user_metadata
        ?.display_name === "string"
        ? user.user_metadata
            .display_name
        : typeof user.user_metadata
              ?.full_name === "string"
          ? user.user_metadata
              .full_name
          : "",
  };
}

export async function saveUserSettings(
  settings: UserSettingsUpdates,
) {
  const {
    supabase,
    user,
  } = await getAuthenticatedUser();

  assertValidCurrency(
    settings.currency,
  );

  assertValidTheme(
    settings.theme,
  );

  if (settings.style) {
    assertValidStyle(
      settings.style,
    );
  }

  const payload = {
    user_id:
      user.id,

    display_name:
      normalizeDisplayName(
        settings.display_name,
      ),

    currency:
      settings.currency,

    theme:
      settings.theme,

    ...(settings.style
      ? {
          style:
            settings.style,
        }
      : {}),

    updated_at:
      new Date().toISOString(),
  };

  const {
    data,
    error,
  } =
    await supabase
      .from("user_settings")
      .upsert(
        payload,
        {
          onConflict:
            "user_id",
        },
      )
      .select(
        USER_SETTINGS_COLUMNS,
      )
      .single();

  if (error) {
    console.error(
      "Settings save error:",
      {
        message:
          error.message,
        code:
          error.code,
        details:
          error.details,
        hint:
          error.hint,
      },
    );

    throw new Error(
      `${error.code}: ${error.message}${
        error.details
          ? ` — ${error.details}`
          : ""
      }${
        error.hint
          ? ` — Hint: ${error.hint}`
          : ""
      }`,
    );
  }

  return {
    ...data,

    theme:
      normalizeStoredTheme(
        data.theme,
      ),

    style:
      normalizeStoredStyle(
        data.style,
      ),
  } as DatabaseUserSettings;
}
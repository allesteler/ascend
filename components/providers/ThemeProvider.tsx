"use client";

import {
  useEffect,
  type ReactNode,
} from "react";

import {
  createClient,
} from "@/lib/supabase/client";

import {
  getUserSettings,
  type Style,
  type Theme,
} from "@/lib/services/settings";

const STYLE_STORAGE_KEY =
  "ascend-style";

const THEME_STORAGE_KEY =
  "ascend-theme";

const DEFAULT_STYLE: Style =
  "ascend";

const DEFAULT_THEME: Theme =
  "emerald";

const VALID_STYLES: Style[] = [
  "ascend",
  "cozy",
  "pixel",
];

const VALID_THEMES: Theme[] = [
  "emerald",
  "crimson",
  "cobalt",
  "violet",
  "amber",
];

function isStyle(
  value: string | undefined | null,
): value is Style {
  return (
    typeof value === "string" &&
    VALID_STYLES.includes(
      value as Style,
    )
  );
}

function isTheme(
  value: string | undefined | null,
): value is Theme {
  return (
    typeof value === "string" &&
    VALID_THEMES.includes(
      value as Theme,
    )
  );
}

function applyAppearance(
  style: Style,
  theme: Theme,
  persist: boolean,
) {
  document.documentElement.dataset.style =
    style;

  document.documentElement.dataset.theme =
    theme;

  if (persist) {
    window.localStorage.setItem(
      STYLE_STORAGE_KEY,
      style,
    );

    window.localStorage.setItem(
      THEME_STORAGE_KEY,
      theme,
    );
  }
}

function resetAppearance() {
  applyAppearance(
    DEFAULT_STYLE,
    DEFAULT_THEME,
    true,
  );
}

type ThemeProviderProps = {
  children: ReactNode;
};

export default function ThemeProvider({
  children,
}: ThemeProviderProps) {
  useEffect(() => {
    const supabase =
      createClient();

    let isActive = true;

    async function syncAppearanceFromAccount() {
      const {
        data,
        error,
      } =
        await supabase.auth.getUser();

      if (!isActive) {
        return;
      }

      if (
        error ||
        !data.user
      ) {
        resetAppearance();
        return;
      }

      try {
        const {
          settings,
        } =
          await getUserSettings();

        if (!isActive) {
          return;
        }

        const accountStyle =
          settings?.style ??
          DEFAULT_STYLE;

        const accountTheme =
          settings?.theme ??
          DEFAULT_THEME;

        applyAppearance(
          accountStyle,
          accountTheme,
          true,
        );
      } catch (error) {
        console.error(
          "Failed to load saved appearance:",
          error,
        );
      }
    }

    function handleSettingsUpdated() {
      const currentStyle =
        document.documentElement
          .dataset.style;

      const currentTheme =
        document.documentElement
          .dataset.theme;

      if (
        isStyle(currentStyle) &&
        isTheme(currentTheme)
      ) {
        applyAppearance(
          currentStyle,
          currentTheme,
          true,
        );
      }
    }

    void syncAppearanceFromAccount();

    const {
      data: {
        subscription,
      },
    } =
      supabase.auth.onAuthStateChange(
        (event, session) => {
          if (!isActive) {
            return;
          }

          /*
           * Clear account-specific appearance
           * when the user signs out.
           */
          if (
            event === "SIGNED_OUT" ||
            !session?.user
          ) {
            resetAppearance();
            return;
          }

          /*
           * Supabase may emit several auth
           * events for the same signed-in user.
           * Refresh their saved appearance
           * without blocking the auth callback.
           */
          window.setTimeout(() => {
            if (isActive) {
              void syncAppearanceFromAccount();
            }
          }, 0);
        },
      );

    window.addEventListener(
      "ascend:settings-updated",
      handleSettingsUpdated,
    );

    return () => {
      isActive = false;

      subscription.unsubscribe();

      window.removeEventListener(
        "ascend:settings-updated",
        handleSettingsUpdated,
      );
    };
  }, []);

  return children;
}
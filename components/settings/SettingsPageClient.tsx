"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import AppPageShell from "@/components/Layout/AppPageShell";

import {
  getUserSettings,
  saveUserSettings,
  type Currency,
  type Style,
  type Theme,
} from "@/lib/services/settings";

const STYLE_OPTIONS: {
  value: Style;
  label: string;
  description: string;
}[] = [
  {
    value: "ascend",
    label: "Ascend",
    description:
      "Sharp HUD panels, dark surfaces, neon accents, and a futuristic interface.",
  },
  {
    value: "cozy",
    label: "Cozy",
    description:
      "Warm parchment surfaces, softer shapes, natural colors, and a relaxed illustrated feel.",
  },
  {
    value: "pixel",
    label: "Pixel",
    description:
      "Pixel-art scenery, neon city glow, crisp retro panels, and animated ambient details.",
  },
];

const THEME_OPTIONS: {
  value: Theme;
  label: string;
  description: string;
  accent: string;
}[] = [
  {
    value: "emerald",
    label: "Emerald",
    description: "Fresh green.",
    accent: "#10e89a",
  },
  {
    value: "crimson",
    label: "Crimson",
    description: "Deep red.",
    accent: "#ff334f",
  },
  {
    value: "cobalt",
    label: "Cobalt",
    description: "Cool blue.",
    accent: "#3b82f6",
  },
  {
    value: "violet",
    label: "Violet",
    description: "Soft purple.",
    accent: "#a78bfa",
  },
  {
    value: "amber",
    label: "Amber",
    description: "Warm gold.",
    accent: "#f59e0b",
  },
];

function applyAppearance(
  style: Style,
  theme: Theme,
) {
  document.documentElement.dataset.style =
    style;

  document.documentElement.dataset.theme =
    theme;
}

export default function SettingsPageClient() {
  const [displayName, setDisplayName] =
    useState("");

  const [email, setEmail] =
    useState("");

  const [currency, setCurrency] =
    useState<Currency>("USD");

  const [style, setStyle] =
    useState<Style>("ascend");

  const [theme, setTheme] =
    useState<Theme>("emerald");

  const [isLoading, setIsLoading] =
    useState(true);

  const [isSaving, setIsSaving] =
    useState(false);

  const [saved, setSaved] =
    useState(false);

  const [
    errorMessage,
    setErrorMessage,
  ] = useState("");

  const savedTimeoutRef =
    useRef<number | null>(null);

  useEffect(() => {
    let isCancelled = false;

    async function loadSettings() {
      try {
        const {
          settings,
          email: userEmail,
          defaultDisplayName,
        } = await getUserSettings();

        if (isCancelled) {
          return;
        }

        setEmail(userEmail);

        if (settings) {
          setDisplayName(
            settings.display_name,
          );

          setCurrency(
            settings.currency,
          );

          setStyle(
            settings.style,
          );

          setTheme(
            settings.theme,
          );

          applyAppearance(
            settings.style,
            settings.theme,
          );
        } else {
          setDisplayName(
            defaultDisplayName,
          );

          setCurrency("USD");
          setStyle("ascend");
          setTheme("emerald");

          applyAppearance(
            "ascend",
            "emerald",
          );
        }
      } catch (error) {
        console.error(
          "Failed to load settings:",
          error,
        );

        if (!isCancelled) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Could not load your settings.",
          );
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadSettings();

    return () => {
      isCancelled = true;

      if (
        savedTimeoutRef.current !== null
      ) {
        window.clearTimeout(
          savedTimeoutRef.current,
        );
      }
    };
  }, []);

  useEffect(() => {
    if (isLoading) {
      return;
    }

    applyAppearance(
      style,
      theme,
    );
  }, [
    isLoading,
    style,
    theme,
  ]);

  async function handleSaveSettings() {
    if (isSaving || isLoading) {
      return;
    }

    setIsSaving(true);
    setSaved(false);
    setErrorMessage("");

    try {
      const savedSettings =
        await saveUserSettings({
          display_name:
            displayName,
          currency,
          style,
          theme,
        });

      setDisplayName(
        savedSettings.display_name,
      );

      setCurrency(
        savedSettings.currency,
      );

      setStyle(
        savedSettings.style,
      );

      setTheme(
        savedSettings.theme,
      );

      applyAppearance(
        savedSettings.style,
        savedSettings.theme,
      );

      window.localStorage.setItem(
        "ascend-style",
        savedSettings.style,
      );

      window.localStorage.setItem(
        "ascend-theme",
        savedSettings.theme,
      );

      window.dispatchEvent(
        new Event(
          "ascend:settings-updated",
        ),
      );

      setSaved(true);

      if (
        savedTimeoutRef.current !== null
      ) {
        window.clearTimeout(
          savedTimeoutRef.current,
        );
      }

      savedTimeoutRef.current =
        window.setTimeout(() => {
          setSaved(false);
          savedTimeoutRef.current =
            null;
        }, 2000);
    } catch (error) {
      console.error(
        "Failed to save settings:",
        error,
      );

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Could not save your settings.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  const inputClassName =
    "w-full border border-border-strong bg-surface px-4 py-3 text-foreground outline-none transition placeholder:text-muted focus:border-accent";

  return (
    <AppPageShell
      eyebrow="Account Preferences"
      title="Settings"
      description="Manage your profile, display preferences, and visual style."
    >
      {errorMessage && (
        <section className="ascend-panel-negative mb-6 px-5 py-4">
          <p className="text-sm text-negative">
            {errorMessage}
          </p>
        </section>
      )}

      {isLoading ? (
        <section className="ascend-panel ascend-hud-corners p-8">
          <div className="flex min-h-48 items-center justify-center text-center">
            <div>
              <p className="ascend-micro-label">
                Loading
              </p>

              <p className="mt-3 text-sm text-muted">
                Loading your settings...
              </p>
            </div>
          </div>
        </section>
      ) : (
        <>
          <section className="grid gap-6 xl:grid-cols-[1fr_0.7fr]">
            <div className="ascend-panel ascend-hud-corners p-6">
              <div className="flex items-center gap-3">
                <span className="ascend-micro-label">
                  Profile
                </span>

                <span className="h-px w-10 bg-accent/60" />

                <span className="ascend-panel-id">
                  01
                </span>
              </div>

              <h2 className="mt-3 font-orbitron text-xl font-black uppercase tracking-tight text-foreground">
                Personal Information
              </h2>

              <p className="mt-2 text-sm text-muted">
                Update the name shown throughout Ascend.
              </p>

              <div className="ascend-divider mt-5" />

              <div className="mt-6 space-y-5">
                <div>
                  <label
                    htmlFor="display-name"
                    className="mb-2 block text-xs font-semibold uppercase tracking-[0.1em] text-secondary"
                  >
                    Display Name
                  </label>

                  <input
                    id="display-name"
                    type="text"
                    maxLength={80}
                    value={displayName}
                    onChange={(event) =>
                      setDisplayName(
                        event.target.value,
                      )
                    }
                    className={
                      inputClassName
                    }
                  />
                </div>

                <div>
                  <label
                    htmlFor="email"
                    className="mb-2 block text-xs font-semibold uppercase tracking-[0.1em] text-secondary"
                  >
                    Email
                  </label>

                  <input
                    id="email"
                    type="email"
                    value={email}
                    readOnly
                    className={`${inputClassName} cursor-not-allowed opacity-60`}
                  />

                  <p className="mt-2 text-[10px] uppercase tracking-[0.1em] text-muted">
                    Your email is managed through your sign-in account.
                  </p>
                </div>
              </div>
            </div>

            <div className="ascend-panel ascend-hud-corners p-6">
              <div className="flex items-center gap-3">
                <span className="ascend-micro-label">
                  Preferences
                </span>

                <span className="h-px w-10 bg-accent/60" />

                <span className="ascend-panel-id">
                  02
                </span>
              </div>

              <h2 className="mt-3 font-orbitron text-xl font-black uppercase tracking-tight text-foreground">
                Display Settings
              </h2>

              <p className="mt-2 text-sm text-muted">
                Choose how Ascend displays financial information.
              </p>

              <div className="ascend-divider mt-5" />

              <div className="mt-6">
                <label
                  htmlFor="currency"
                  className="mb-2 block text-xs font-semibold uppercase tracking-[0.1em] text-secondary"
                >
                  Currency
                </label>

                <select
                  id="currency"
                  value={currency}
                  onChange={(event) =>
                    setCurrency(
                      event.target
                        .value as Currency,
                    )
                  }
                  className={
                    inputClassName
                  }
                >
                  <option value="USD">
                    USD — US Dollar
                  </option>

                  <option value="CAD">
                    CAD — Canadian Dollar
                  </option>

                  <option value="EUR">
                    EUR — Euro
                  </option>

                  <option value="GBP">
                    GBP — British Pound
                  </option>

                  <option value="JPY">
                    JPY — Japanese Yen
                  </option>
                </select>
              </div>
            </div>
          </section>

          <section className="ascend-panel ascend-hud-corners mt-6 p-6">
            <div className="flex items-center gap-3">
              <span className="ascend-micro-label">
                Appearance
              </span>

              <span className="h-px w-10 bg-accent/60" />

              <span className="ascend-panel-id">
                03
              </span>
            </div>

            <h2 className="mt-3 font-orbitron text-xl font-black uppercase tracking-tight text-foreground">
              Visual Style
            </h2>

            <p className="mt-2 max-w-2xl text-sm text-muted">
              Choose the overall look of Ascend. Style changes preview immediately.
            </p>

            <div className="ascend-divider mt-5" />

            <div
              className="mt-6 grid gap-4 lg:grid-cols-3"
              role="radiogroup"
              aria-label="Ascend visual style"
            >
              {STYLE_OPTIONS.map(
                (option) => {
                  const isSelected =
                    style === option.value;

                  const isCozy =
                    option.value === "cozy";

                  const isPixel =
                    option.value === "pixel";

                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={
                        isSelected
                      }
                      onClick={() =>
                        setStyle(
                          option.value,
                        )
                      }
                      className={`relative overflow-hidden border p-4 text-left transition ${
                        isSelected
                          ? "border-accent bg-accent-subtle shadow-[0_0_18px_var(--accent-glow)]"
                          : "border-border bg-surface-elevated/50 hover:border-border-strong"
                      }`}
                    >
                      <div
                        className="h-36 overflow-hidden border"
                        style={
                          isCozy
                            ? {
                                borderColor:
                                  "#9a6838",
                                borderRadius:
                                  "12px",
                                background:
                                  "linear-gradient(180deg, #efdcb5 0%, #dfc28f 100%)",
                              }
                            : isPixel
                              ? {
                                  borderColor:
                                    "#5161b9",
                                  background:
                                    "radial-gradient(circle at 78% 18%, rgba(139,92,246,.34), transparent 38%), radial-gradient(circle at 16% 70%, rgba(255,79,216,.18), transparent 44%), #040817",
                                  boxShadow:
                                    "inset 0 0 0 2px #101a3b, inset 0 0 22px rgba(43,244,255,.08)",
                                }
                              : {
                                  borderColor:
                                    "#2c3a34",
                                  background:
                                    "radial-gradient(circle at 50% -20%, rgba(16,232,154,.12), transparent 65%), #030706",
                                  clipPath:
                                    "polygon(0 0, calc(100% - 14px) 0, 100% 14px, 100% 100%, 14px 100%, 0 calc(100% - 14px))",
                                }
                        }
                        aria-hidden="true"
                      >
                        {isCozy ? (
                          <div className="flex h-full gap-3 p-4">
                            <div className="w-14 rounded-lg border-2 border-[#8b5a30] bg-[#b9cf8d] p-2">
                              <div className="h-3 rounded bg-[#6e9a51]" />
                              <div className="mt-2 h-3 rounded bg-[#d6b46e]" />
                              <div className="mt-2 h-3 rounded bg-[#c7795c]" />
                            </div>

                            <div className="flex-1">
                              <div className="rounded-xl border-2 border-[#9a6838] bg-[#f7e6c2] p-3 shadow-[0_3px_0_rgba(105,68,31,0.18)]">
                                <div className="h-2 w-20 rounded bg-[#7f9f58]" />
                                <div className="mt-3 h-5 w-32 rounded bg-[#684a35]/20" />

                                <div className="mt-4 grid grid-cols-3 gap-2">
                                  <div className="h-8 rounded bg-[#d3ad67]/55" />
                                  <div className="h-8 rounded bg-[#8fb06e]/45" />
                                  <div className="h-8 rounded bg-[#cf8d70]/40" />
                                </div>
                              </div>
                            </div>
                          </div>
                        ) : isPixel ? (
                          <div className="relative h-full overflow-hidden bg-[#05091a]">
                            <div className="absolute inset-x-0 bottom-0 h-12 border-t-2 border-[#28396f] bg-[#0b1230]" />

                            <div className="absolute left-3 top-3 h-[102px] w-14 border-2 border-[#273765] bg-[#09132c] p-1.5 shadow-[0_0_10px_rgba(255,79,216,0.12)]">
                              <div className="flex items-end gap-1">
                                <div className="h-8 w-2 bg-[#7658d8]" />
                                <div className="h-11 w-2 bg-[#2f95a8]" />
                                <div className="h-7 w-2 bg-[#d35b8e]" />
                                <div className="h-9 w-2 bg-[#5577ea]" />
                              </div>

                              <div className="mt-2 h-[2px] bg-[#354777]" />

                              <div className="relative mt-3 h-8">
                                <div className="absolute left-1 top-1 h-5 w-5 bg-[#090b16]">
                                  <div className="absolute left-1 top-2 h-1 w-1 bg-[#dff9ff]" />
                                  <div className="absolute right-1 top-2 h-1 w-1 bg-[#dff9ff]" />
                                </div>

                                <div className="absolute bottom-0 right-1 h-6 w-3 bg-[#2c8b65]" />
                                <div className="absolute bottom-0 right-0 h-4 w-3 bg-[#1f6b52]" />
                              </div>
                            </div>

                            <div className="absolute right-3 top-3 h-[86px] w-[74px] border-[3px] border-[#253761] bg-gradient-to-b from-[#273f8e] via-[#73428c] to-[#e16774] shadow-[0_0_12px_rgba(90,92,255,0.18)]">
                              <div className="absolute bottom-0 left-1 h-8 w-3 bg-[#0a1027]" />
                              <div className="absolute bottom-0 left-5 h-12 w-4 bg-[#0b1230]" />
                              <div className="absolute bottom-0 left-10 h-7 w-3 bg-[#091026]" />
                              <div className="absolute bottom-0 right-2 h-10 w-4 bg-[#0b1230]" />
                              <div className="absolute left-1/2 top-0 h-full w-[3px] bg-[#18254a]" />
                            </div>

                            <div className="absolute left-[82px] right-[88px] top-4 border-2 border-[#26386d] bg-[#081329] p-2 shadow-[0_0_10px_rgba(43,244,255,0.08)]">
                              <div className="h-2 w-16 bg-[#2bf4ff]/80" />
                              <div className="mt-2 h-4 w-24 bg-white/10" />

                              <div className="mt-2 grid grid-cols-3 gap-1">
                                <div className="h-7 border border-[#33477c] bg-[#101d3a]" />
                                <div className="h-7 border border-[#33477c] bg-[#101d3a]" />
                                <div className="h-7 border border-[#33477c] bg-[#101d3a]" />
                              </div>
                            </div>

                            <div className="absolute bottom-3 right-6 h-7 w-9 border-2 border-[#6f6a83] bg-[#d6d4e3]">
                              <div className="absolute left-2 top-3 h-2 w-4 bg-[#080a15]" />
                              <div className="absolute -right-3 top-1 h-4 w-3 border-2 border-l-0 border-[#6f6a83]" />
                            </div>

                            <div className="absolute bottom-3 left-[84px] h-5 w-20 border border-[#31467b] bg-[#0b1530]">
                              <div className="mx-1 mt-1 grid grid-cols-6 gap-[2px]">
                                {Array.from({
                                  length: 12,
                                }).map(
                                  (
                                    _,
                                    index,
                                  ) => (
                                    <span
                                      key={
                                        index
                                      }
                                      className="h-[2px] bg-[#526da9]"
                                    />
                                  ),
                                )}
                              </div>
                            </div>

                            <div className="absolute inset-0 bg-[repeating-linear-gradient(0deg,rgba(255,255,255,0.035)_0,rgba(255,255,255,0.035)_1px,transparent_1px,transparent_4px)]" />
                          </div>
                        ) : (
                          <div className="flex h-full gap-3 p-4">
                            <div className="w-14 border border-[#1f2925] bg-[#07100d] p-2">
                              <div className="h-2 bg-[#10e89a]" />
                              <div className="mt-3 h-2 bg-[#1f2925]" />
                              <div className="mt-2 h-2 bg-[#1f2925]" />
                            </div>

                            <div className="flex-1 border border-[#1f2925] bg-[#07100d] p-3">
                              <div className="h-2 w-20 bg-[#10e89a]/70" />
                              <div className="mt-3 h-5 w-32 bg-white/10" />

                              <div className="mt-4 grid grid-cols-3 gap-2">
                                <div className="h-8 border border-[#1f2925] bg-[#0a1511]" />
                                <div className="h-8 border border-[#1f2925] bg-[#0a1511]" />
                                <div className="h-8 border border-[#1f2925] bg-[#0a1511]" />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="mt-4 flex items-start justify-between gap-4">
                        <div>
                          <p className="font-orbitron text-sm font-bold uppercase tracking-[0.1em] text-foreground">
                            {option.label}
                          </p>

                          <p className="mt-2 max-w-xl text-xs leading-5 text-muted">
                            {option.description}
                          </p>
                        </div>

                        {isSelected && (
                          <span className="shrink-0 font-orbitron text-[9px] font-bold uppercase tracking-[0.14em] text-accent">
                            Selected
                          </span>
                        )}
                      </div>
                    </button>
                  );
                },
              )}
            </div>

            <div className="ascend-divider mt-8" />

            <div className="mt-6">
              <h3 className="font-orbitron text-sm font-black uppercase tracking-[0.1em] text-foreground">
                Accent
              </h3>

              <p className="mt-2 text-sm text-muted">
                Choose the accent color used throughout the selected style.
              </p>

              <div
                className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-5"
                role="radiogroup"
                aria-label="Ascend accent color"
              >
                {THEME_OPTIONS.map(
                  (option) => {
                    const isSelected =
                      theme === option.value;

                    return (
                      <button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={
                          isSelected
                        }
                        onClick={() =>
                          setTheme(
                            option.value,
                          )
                        }
                        className={`relative min-h-[128px] overflow-hidden border p-4 text-left transition ${
                          isSelected
                            ? "border-accent bg-accent-subtle shadow-[0_0_18px_var(--accent-glow)]"
                            : "border-border bg-surface-elevated/50 hover:border-border-strong"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span
                            className="h-5 w-5 rounded-full border border-black/10"
                            style={{
                              backgroundColor:
                                option.accent,
                              boxShadow:
                                `0 0 12px ${option.accent}44`,
                            }}
                            aria-hidden="true"
                          />

                          {isSelected && (
                            <span className="font-orbitron text-[9px] font-bold uppercase tracking-[0.14em] text-accent">
                              Selected
                            </span>
                          )}
                        </div>

                        <p className="mt-5 font-orbitron text-xs font-bold uppercase tracking-[0.12em] text-foreground">
                          {option.label}
                        </p>

                        <p className="mt-2 text-xs leading-5 text-muted">
                          {option.description}
                        </p>
                      </button>
                    );
                  },
                )}
              </div>
            </div>
          </section>

          <section className="ascend-panel ascend-hud-corners mt-6 p-6">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-3">
                  <span className="ascend-micro-label">
                    Save
                  </span>

                  <span className="h-px w-10 bg-accent/60" />

                  <span className="ascend-panel-id">
                    04
                  </span>
                </div>

                <h2 className="mt-3 font-orbitron text-lg font-black uppercase tracking-tight text-foreground">
                  Save Settings
                </h2>

                <p className="mt-2 text-sm text-muted">
                  Your style, accent, and preferences are stored with your account.
                </p>
              </div>

              <button
                type="button"
                onClick={
                  handleSaveSettings
                }
                disabled={isSaving}
                className={`ascend-action min-w-[190px] disabled:cursor-not-allowed disabled:opacity-50 ${
                  saved
                    ? "border-positive bg-positive text-black"
                    : ""
                }`}
              >
                <span>
                  {isSaving
                    ? "Saving..."
                    : saved
                      ? "Saved ✓"
                      : "Save Settings"}
                </span>

                {!saved &&
                  !isSaving && (
                    <span>›</span>
                  )}
              </button>
            </div>
          </section>
        </>
      )}
    </AppPageShell>
  );
}

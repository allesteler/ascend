"use client";

import Link from "next/link";

import {
  usePathname,
} from "next/navigation";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  useFormStatus,
} from "react-dom";

import {
  getUserSettings,
} from "@/lib/services/settings";

const navigationItems = [
  {
    label: "Dashboard",
    href: "/dashboard",
  },
  {
    label: "Accounts",
    href: "/accounts",
  },
  {
    label: "Transactions",
    href: "/transactions",
  },
  {
    label: "Analytics",
    href: "/analytics",
  },
  {
    label: "Budget",
    href: "/budget",
  },
  {
    label: "Goals",
    href: "/goals",
  },
  {
    label: "Investments",
    href: "/investments",
  },
] as const;

function isPathActive(
  pathname: string,
  href: string,
) {
  return (
    pathname === href ||
    pathname.startsWith(`${href}/`)
  );
}

function getInitials(
  displayName: string,
  email: string,
) {
  const normalizedName =
    displayName.trim();

  if (normalizedName) {
    const parts =
      normalizedName
        .split(/\s+/)
        .filter(Boolean);

    if (parts.length === 1) {
      return parts[0]
        .slice(0, 2)
        .toUpperCase();
    }

    return `${parts[0][0]}${
      parts[parts.length - 1][0]
    }`.toUpperCase();
  }

  const emailName =
    email
      .split("@")[0]
      ?.trim();

  if (emailName) {
    return emailName
      .slice(0, 2)
      .toUpperCase();
  }

  return "";
}

function SettingsIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 15.25A3.25 3.25 0 1 0 12 8.75a3.25 3.25 0 0 0 0 6.5Z" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-1.9 1.9-.06-.06A1.7 1.7 0 0 0 15.96 18a1.7 1.7 0 0 0-1.03 1.56V20H12.2v-.09a1.7 1.7 0 0 0-1.09-1.57 1.7 1.7 0 0 0-1.88.34l-.06.06-1.9-1.9.06-.06A1.7 1.7 0 0 0 7.67 15a1.7 1.7 0 0 0-1.56-1.03H6v-2.7h.09a1.7 1.7 0 0 0 1.57-1.09 1.7 1.7 0 0 0-.34-1.88l-.06-.06 1.9-1.9.06.06A1.7 1.7 0 0 0 11.1 6.06 1.7 1.7 0 0 0 12.13 4.5V4h2.7v.09a1.7 1.7 0 0 0 1.09 1.57 1.7 1.7 0 0 0 1.88-.34l.06-.06 1.9 1.9-.06.06a1.7 1.7 0 0 0-.34 1.88 1.7 1.7 0 0 0 1.56 1.03H21v2.7h-.09A1.7 1.7 0 0 0 19.4 15Z" />
    </svg>
  );
}

type LogoutButtonProps = {
  className: string;
};

function LogoutButton({
  className,
}: LogoutButtonProps) {
  const { pending } =
    useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      aria-disabled={pending}
      className={`${className} disabled:cursor-not-allowed disabled:opacity-50`}
    >
      {pending
        ? "Logging out..."
        : "Logout"}

      <span
        className="ml-1 text-[10px]"
        aria-hidden="true"
      >
        ›
      </span>
    </button>
  );
}

type ProfileBadgeProps = {
  initials: string;
  isLoading: boolean;
};

function ProfileBadge({
  initials,
  isLoading,
}: ProfileBadgeProps) {
  return (
    <div
      className="flex h-9 min-w-9 items-center justify-center border border-border-strong bg-surface-elevated/60 px-2.5 font-orbitron text-[11px] font-bold uppercase tracking-wider text-foreground sm:h-10 sm:min-w-10 sm:px-3 sm:text-xs"
      aria-label={
        initials
          ? `Profile ${initials}`
          : "Profile"
      }
    >
      <span
        className={`transition-opacity duration-150 ${
          isLoading
            ? "opacity-0"
            : "opacity-100"
        }`}
      >
        {initials}
      </span>
    </div>
  );
}

export default function TopNavbar() {
  const pathname = usePathname();

  const [
    menuOpen,
    setMenuOpen,
  ] = useState(false);

  const [
    profileInitials,
    setProfileInitials,
  ] = useState<string | null>(
    null,
  );

  const headerRef =
    useRef<HTMLElement>(null);

  const menuButtonRef =
    useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let isCancelled = false;

    async function loadProfile() {
      try {
        const {
          settings,
          email,
          defaultDisplayName,
        } =
          await getUserSettings();

        if (isCancelled) {
          return;
        }

        const displayName =
          settings?.display_name ||
          defaultDisplayName;

        setProfileInitials(
          getInitials(
            displayName,
            email,
          ),
        );
      } catch (error) {
        console.error(
          "Failed to load navbar profile:",
          error,
        );

        if (!isCancelled) {
          setProfileInitials("");
        }
      }
    }

    void loadProfile();

    function handleSettingsUpdated() {
      void loadProfile();
    }

    window.addEventListener(
      "ascend:settings-updated",
      handleSettingsUpdated,
    );

    return () => {
      isCancelled = true;

      window.removeEventListener(
        "ascend:settings-updated",
        handleSettingsUpdated,
      );
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) {
      return;
    }

    function handleKeyDown(
      event: KeyboardEvent,
    ) {
      if (
        event.key !== "Escape"
      ) {
        return;
      }

      setMenuOpen(false);

      menuButtonRef.current?.focus();
    }

    function handlePointerDown(
      event: PointerEvent,
    ) {
      if (
        headerRef.current &&
        !headerRef.current.contains(
          event.target as Node,
        )
      ) {
        setMenuOpen(false);
      }
    }

    document.addEventListener(
      "keydown",
      handleKeyDown,
    );

    document.addEventListener(
      "pointerdown",
      handlePointerDown,
    );

    return () => {
      document.removeEventListener(
        "keydown",
        handleKeyDown,
      );

      document.removeEventListener(
        "pointerdown",
        handlePointerDown,
      );
    };
  }, [menuOpen]);

  const settingsActive =
    isPathActive(
      pathname,
      "/settings",
    );

  const initials =
    profileInitials ?? "";

  return (
    <header
      ref={headerRef}
      className="relative border border-border bg-surface/90 backdrop-blur-xl"
      style={{
        clipPath:
          "polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px)",
      }}
    >
      <div
        className="pointer-events-none absolute left-0 top-0 h-px w-1/3 bg-gradient-to-r from-accent/70 to-transparent"
        aria-hidden="true"
      />

      <div
        className="pointer-events-none absolute bottom-0 right-0 h-px w-1/4 bg-gradient-to-l from-accent/35 to-transparent"
        aria-hidden="true"
      />

      <div className="relative px-4 py-3 sm:px-5 xl:flex xl:items-center xl:justify-between xl:gap-5 xl:py-4">
        <div className="flex items-center justify-between gap-4 xl:contents">
          <div className="flex min-w-0 items-center gap-4">
            <Link
              href="/dashboard"
              onClick={() =>
                setMenuOpen(false)
              }
              className="shrink-0 font-orbitron text-2xl font-black italic tracking-tight text-foreground transition hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70 focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:text-3xl"
              aria-label="Ascend dashboard"
            >
              ASCEND
            </Link>

            <div
              className="hidden items-center gap-2 2xl:flex"
              aria-hidden="true"
            >
              <span className="h-px w-6 bg-border-strong" />

              <span className="ascend-panel-id text-accent">
                SYS // 01
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 xl:hidden">
            <Link
              href="/settings"
              aria-label="Open settings"
              aria-current={
                settingsActive
                  ? "page"
                  : undefined
              }
              onClick={() =>
                setMenuOpen(false)
              }
              className={`relative flex h-9 w-9 items-center justify-center border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70 focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:h-10 sm:w-10 ${
                settingsActive
                  ? "border-accent bg-accent text-[var(--accent-contrast)] shadow-[0_0_16px_var(--accent-glow)]"
                  : "border-border-strong bg-surface-elevated/50 text-secondary hover:border-accent hover:bg-accent-subtle hover:text-accent"
              }`}
            >
              <SettingsIcon />

              {settingsActive ? (
                <span
                  className="absolute -bottom-px left-2 right-2 h-px bg-foreground/70"
                  aria-hidden="true"
                />
              ) : null}
            </Link>

            <ProfileBadge
              initials={initials}
              isLoading={
                profileInitials === null
              }
            />

            <form
              action="/auth/signout"
              method="post"
              className="hidden sm:block"
            >
              <LogoutButton className="ascend-action-outline h-10 px-3" />
            </form>

            <button
              ref={menuButtonRef}
              type="button"
              aria-expanded={
                menuOpen
              }
              aria-controls="ascend-mobile-navigation"
              aria-label={
                menuOpen
                  ? "Close navigation menu"
                  : "Open navigation menu"
              }
              onClick={() =>
                setMenuOpen(
                  (current) =>
                    !current,
                )
              }
              className={`relative flex h-9 items-center gap-2 border px-3 font-orbitron text-[10px] font-bold uppercase tracking-[0.12em] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70 focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:h-10 sm:text-[11px] ${
                menuOpen
                  ? "border-accent bg-accent-subtle text-accent"
                  : "border-border-strong text-secondary hover:border-accent hover:bg-accent-subtle hover:text-accent"
              }`}
            >
              <span>
                Menu
              </span>

              <span
                className="text-[8px] text-muted"
                aria-hidden="true"
              >
                {"// 07"}
              </span>

              {menuOpen ? (
                <span
                  className="absolute inset-x-2 bottom-0 h-px bg-accent"
                  aria-hidden="true"
                />
              ) : null}
            </button>
          </div>
        </div>

        <nav
          className="hidden items-center gap-x-1 xl:flex"
          aria-label="Primary navigation"
        >
          {navigationItems.map(
            (
              item,
              index,
            ) => {
              const isActive =
                isPathActive(
                  pathname,
                  item.href,
                );

              const navId =
                String(
                  index + 1,
                ).padStart(
                  2,
                  "0",
                );

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={
                    isActive
                      ? "page"
                      : undefined
                  }
                  className={`group relative flex items-center gap-1.5 px-3 py-2 font-orbitron text-[11px] font-semibold uppercase tracking-[0.08em] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70 ${
                    isActive
                      ? "bg-accent-subtle text-accent"
                      : "text-secondary hover:bg-accent-subtle hover:text-accent"
                  }`}
                >
                  <span
                    className={`text-[8px] tracking-normal ${
                      isActive
                        ? "text-accent"
                        : "text-muted"
                    }`}
                    aria-hidden="true"
                  >
                    {navId}
                  </span>

                  <span>
                    {item.label}
                  </span>

                  {isActive ? (
                    <>
                      <span
                        className="absolute inset-x-2 bottom-0 h-px bg-accent"
                        aria-hidden="true"
                      />

                      <span
                        className="absolute left-0 top-0 h-2 w-px bg-accent"
                        aria-hidden="true"
                      />
                    </>
                  ) : null}
                </Link>
              );
            },
          )}
        </nav>

        <div className="hidden items-center gap-2 xl:flex">
          <Link
            href="/settings"
            aria-label="Open settings"
            aria-current={
              settingsActive
                ? "page"
                : undefined
            }
            className={`relative flex h-10 w-10 items-center justify-center border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70 focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
              settingsActive
                ? "border-accent bg-accent text-[var(--accent-contrast)] shadow-[0_0_16px_var(--accent-glow)]"
                : "border-border-strong bg-surface-elevated/50 text-secondary hover:border-accent hover:bg-accent-subtle hover:text-accent"
            }`}
          >
            <SettingsIcon />

            {settingsActive ? (
              <span
                className="absolute -bottom-px left-2 right-2 h-px bg-foreground/70"
                aria-hidden="true"
              />
            ) : null}
          </Link>

          <ProfileBadge
            initials={initials}
            isLoading={
              profileInitials === null
            }
          />

          <form
            action="/auth/signout"
            method="post"
          >
            <LogoutButton className="ascend-action-outline h-10" />
          </form>
        </div>

        {menuOpen ? (
          <div
            id="ascend-mobile-navigation"
            className="mt-2.5 border-t border-border pt-2.5 xl:hidden"
          >
            <nav
              className="grid gap-0.5 sm:grid-cols-2 lg:grid-cols-4"
              aria-label="Mobile primary navigation"
            >
              {navigationItems.map(
                (
                  item,
                  index,
                ) => {
                  const isActive =
                    isPathActive(
                      pathname,
                      item.href,
                    );

                  const navId =
                    String(
                      index + 1,
                    ).padStart(
                      2,
                      "0",
                    );

                  return (
                    <Link
                      key={item.href}
                      href={
                        item.href
                      }
                      aria-current={
                        isActive
                          ? "page"
                          : undefined
                      }
                      onClick={() =>
                        setMenuOpen(
                          false,
                        )
                      }
                      className={`group relative flex min-h-9 items-center gap-2 px-3 py-2 font-orbitron text-[11px] font-semibold uppercase tracking-[0.08em] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70 ${
                        isActive
                          ? "bg-accent-subtle text-accent"
                          : "text-secondary hover:bg-accent-subtle hover:text-accent"
                      }`}
                    >
                      <span
                        className={`text-[8px] tracking-normal ${
                          isActive
                            ? "text-accent"
                            : "text-muted"
                        }`}
                        aria-hidden="true"
                      >
                        {navId}
                      </span>

                      <span>
                        {item.label}
                      </span>

                      <span
                        className="ml-auto text-accent opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100 group-focus-visible:opacity-100"
                        aria-hidden="true"
                      >
                        ›
                      </span>

                      {isActive ? (
                        <>
                          <span
                            className="absolute inset-x-2 bottom-0 h-px bg-accent"
                            aria-hidden="true"
                          />

                          <span
                            className="absolute left-0 top-0 h-2 w-px bg-accent"
                            aria-hidden="true"
                          />
                        </>
                      ) : null}
                    </Link>
                  );
                },
              )}

              <Link
                href="/settings"
                aria-current={
                  settingsActive
                    ? "page"
                    : undefined
                }
                onClick={() =>
                  setMenuOpen(false)
                }
                className={`group relative flex min-h-9 items-center gap-2 px-3 py-2 font-orbitron text-[11px] font-semibold uppercase tracking-[0.08em] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70 ${
                  settingsActive
                    ? "bg-accent-subtle text-accent"
                    : "text-secondary hover:bg-accent-subtle hover:text-accent"
                }`}
              >
                <SettingsIcon />

                <span>
                  Settings
                </span>

                <span
                  className="ml-auto text-accent opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100 group-focus-visible:opacity-100"
                  aria-hidden="true"
                >
                  ›
                </span>
              </Link>
            </nav>

            <form
              action="/auth/signout"
              method="post"
              className="mt-2 sm:hidden"
            >
              <LogoutButton className="ascend-action-outline h-9 w-full justify-center" />
            </form>
          </div>
        ) : null}
      </div>
    </header>
  );
}

import type {
  Metadata,
} from "next";

import type {
  ReactNode,
} from "react";

import {
  Geist,
  Orbitron,
  Press_Start_2P,
} from "next/font/google";

import ThemeProvider from "@/components/providers/ThemeProvider";

import CozyBackdrop from "@/components/theme/CozyBackdrop";

import PixelBackdrop from "@/components/theme/PixelBackdrop";

import {
  FinanceProvider,
} from "@/context/FinanceContext";

import "./globals.css";

const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
});

const orbitron = Orbitron({
  variable: "--font-orbitron",
  subsets: ["latin"],
});

const pressStart = Press_Start_2P({
  variable: "--font-pixel",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  title: {
    default: "Ascend",
    template: "%s | Ascend",
  },

  description:
    "Track spending, investments, budgets, goals, and net worth in one place.",

  applicationName: "Ascend",
};

type RootLayoutProps = Readonly<{
  children: ReactNode;
}>;

const appearanceBootstrapScript = `
  (() => {
    try {
      const validStyles = new Set([
        "ascend",
        "cozy",
        "pixel"
      ]);

      const validThemes = new Set([
        "emerald",
        "crimson",
        "cobalt",
        "violet",
        "amber"
      ]);

      const savedStyle =
        localStorage.getItem(
          "ascend-style"
        );

      const savedTheme =
        localStorage.getItem(
          "ascend-theme"
        );

      const style =
        validStyles.has(savedStyle)
          ? savedStyle
          : "ascend";

      const theme =
        validThemes.has(savedTheme)
          ? savedTheme
          : "emerald";

      document.documentElement.dataset.style =
        style;

      document.documentElement.dataset.theme =
        theme;
    } catch {
      document.documentElement.dataset.style =
        "ascend";

      document.documentElement.dataset.theme =
        "emerald";
    }
  })();
`;

export default function RootLayout({
  children,
}: RootLayoutProps) {
  return (
    <html
      lang="en"
      data-style="ascend"
      data-theme="emerald"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              appearanceBootstrapScript,
          }}
        />
      </head>

      <body
        className={`
          ${geist.variable}
          ${orbitron.variable}
          ${pressStart.variable}
        `}
      >
        <CozyBackdrop />

        <PixelBackdrop />

        <div className="relative z-10">
          <ThemeProvider>
            <FinanceProvider>
              {children}
            </FinanceProvider>
          </ThemeProvider>
        </div>
      </body>
    </html>
  );
}
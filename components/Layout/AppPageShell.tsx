"use client";

import type { ReactNode } from "react";

import TopNavbar from "@/components/dashboard/TopNavbar";

type AppPageShellProps = {
  eyebrow: string;
  title: string;
  description: string;
  children?: ReactNode;
};

export default function AppPageShell({
  eyebrow,
  title,
  description,
  children,
}: AppPageShellProps) {
  return (
    <main className="min-h-screen text-foreground">
      <div className="relative mx-auto max-w-[1500px] px-5 py-6 md:px-8">
        <TopNavbar />

        <section className="relative mt-7 border-b border-border pb-6 pt-4">
          <div className="pointer-events-none absolute left-0 top-0 h-px w-44 bg-gradient-to-r from-accent via-accent/40 to-transparent" />

          <div className="flex items-center gap-3">
            <span className="ascend-micro-label">
              {eyebrow}
            </span>

            <span className="h-px w-10 bg-accent/60" />

            <span className="h-1.5 w-1.5 bg-accent shadow-[0_0_8px_var(--accent-glow)]" />
          </div>

          <h1 className="mt-5 pb-1 font-orbitron text-4xl font-black uppercase leading-[1.08] tracking-tight text-foreground sm:text-5xl">
            {title}
            <span className="ml-3 align-middle text-xs font-medium tracking-[0.16em] text-muted">
              _SYS
            </span>
          </h1>

          <div className="mt-4 flex items-start gap-3">
            <span className="mt-[9px] h-px w-6 shrink-0 bg-accent" />

            <p className="max-w-2xl text-sm leading-6 text-secondary">
              {description}
            </p>
          </div>

          <div className="ascend-divider mt-6" />
        </section>

        {children ? (
          <div className="mt-6">
            {children}
          </div>
        ) : (
          <section className="ascend-panel ascend-hud-corners mt-6 flex min-h-72 items-center justify-center p-8 text-center">
            <div>
              <p className="ascend-micro-label">
                Module Ready
              </p>

              <p className="mt-3 text-sm text-muted">
                This section is ready for its next feature.
              </p>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}

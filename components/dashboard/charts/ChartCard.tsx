import type { ReactNode } from "react";

type ChartCardProps = {
  eyebrow: string;
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
};

export default function ChartCard({
  eyebrow,
  title,
  description,
  children,
  className = "",
}: ChartCardProps) {
  return (
    <section
      className={`ascend-panel ascend-hud-corners p-6 ${className}`}
    >
      <div className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <span className="ascend-micro-label">
              {eyebrow}
            </span>

            <span className="h-px w-10 bg-accent/60" />
          </div>

          <h2 className="mt-3 font-orbitron text-xl font-black uppercase tracking-tight text-foreground">
            {title}
          </h2>

          {description ? (
            <p className="mt-2 max-w-xl text-sm text-muted">
              {description}
            </p>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 bg-accent shadow-[0_0_10px_var(--accent-glow)]" />
          <span className="ascend-panel-id text-accent">
            Live Data
          </span>
        </div>
      </div>

      <div className="relative mt-6">
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(16,232,154,0.025)_1px,transparent_1px)] bg-[size:100%_25%]" />

        <div className="relative">
          {children}
        </div>
      </div>

      <div className="ascend-divider mt-6" />
    </section>
  );
}

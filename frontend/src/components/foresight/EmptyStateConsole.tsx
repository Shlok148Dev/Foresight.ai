import { cn } from "@/lib/utils";
import { RadarArc } from "./PrimaryButton";
import type { ReactNode } from "react";

export function EmptyStateConsole({
  variant,
  title,
  hint,
  children,
  className,
}: {
  variant: "gathering" | "cta";
  title: string;
  hint?: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-4 rounded-lg border border-dashed border-border bg-surface/40 px-6 py-10 text-center",
        className,
      )}
    >
      {variant === "gathering" ? (
        <div className="relative flex h-16 w-16 items-center justify-center">
          <div className="absolute inset-0 rounded-full border border-border" />
          <RadarArc size={40} color="var(--accent-primary)" />
        </div>
      ) : (
        <div className="relative flex h-16 w-16 items-center justify-center">
          <div
            className="absolute inset-0 rounded-full"
            style={{
              background: "radial-gradient(circle, rgba(99,102,241,0.35), transparent 70%)",
              animation: "blip-pulse 2.4s ease-in-out infinite",
            }}
          />
          <div className="relative h-3 w-3 rounded-full bg-primary shadow-[0_0_16px_var(--accent-primary)]" />
        </div>
      )}
      <div>
        <div className="text-sm font-semibold text-text-primary">{title}</div>
        {hint && <div className="mt-1 text-xs text-text-secondary">{hint}</div>}
      </div>
      {children}
    </div>
  );
}

import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export type SignalStatus = "emerging" | "trending" | "steady" | "declining";

export const statusColor = (s: SignalStatus) =>
  s === "emerging"
    ? "var(--signal-emerging)"
    : s === "trending"
      ? "var(--signal-trending)"
      : s === "declining"
        ? "var(--signal-declining)"
        : "var(--accent-primary)";

export function StatusBadge({
  status,
  children,
  className,
}: {
  status: SignalStatus;
  children: ReactNode;
  className?: string;
}) {
  const color = statusColor(status);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[10px] tracking-wider uppercase",
        className,
      )}
      style={{
        color,
        borderColor: `${color}55`,
        background: `${color}12`,
      }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ background: color, boxShadow: `0 0 6px ${color}` }}
      />
      {children}
    </span>
  );
}

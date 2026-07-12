import { cn } from "@/lib/utils";

export function Wordmark({ className, showDot = true }: { className?: string; showDot?: boolean }) {
  return (
    <div className={cn("inline-flex items-center gap-2", className)}>
      {showDot && (
        <span
          className="relative inline-flex h-2 w-2 items-center justify-center rounded-full bg-signal-emerging"
          style={{ boxShadow: "0 0 8px var(--signal-emerging)" }}
        >
          <span
            aria-hidden
            className="absolute inset-0 rounded-full animate-dot-pulse"
            style={{ background: "var(--signal-emerging)" }}
          />
        </span>
      )}
      <span className="font-semibold tracking-tight text-text-primary">
        FORE<span className="gradient-text">SIGHT</span>
      </span>
    </div>
  );
}

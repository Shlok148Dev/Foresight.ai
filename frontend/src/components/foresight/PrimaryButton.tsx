import { cn } from "@/lib/utils";
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  loading?: boolean;
  children: ReactNode;
};

export const PrimaryButton = forwardRef<HTMLButtonElement, BtnProps>(function PrimaryButton(
  { children, className, loading, disabled, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        "group relative inline-flex items-center justify-center gap-2 rounded-md px-5 py-2.5 font-medium text-white transition-all",
        "bg-gradient-to-br from-[#6366f1] to-[#8b5cf6]",
        "shadow-[0_0_0_1px_rgba(139,92,246,0.4),0_8px_24px_-8px_rgba(99,102,241,0.6)]",
        "hover:shadow-[0_0_0_1px_rgba(139,92,246,0.6),0_12px_32px_-8px_rgba(99,102,241,0.8)]",
        "hover:-translate-y-0.5 active:translate-y-0",
        "disabled:opacity-60 disabled:cursor-not-allowed",
        className,
      )}
      {...rest}
    >
      {loading && <RadarArc size={14} />}
      <span className={loading ? "opacity-80" : ""}>{children}</span>
    </button>
  );
});

export const GhostButton = forwardRef<HTMLButtonElement, BtnProps>(function GhostButton(
  { children, className, loading, disabled, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-md border border-border bg-surface/40 px-5 py-2.5 font-medium text-text-primary transition-all",
        "hover:border-border-active hover:bg-surface hover:-translate-y-0.5",
        "disabled:opacity-60 disabled:cursor-not-allowed",
        className,
      )}
      {...rest}
    >
      {loading && <RadarArc size={14} />}
      <span>{children}</span>
    </button>
  );
});

export function RadarArc({ size = 16, color = "currentColor" }: { size?: number; color?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      className="animate-arc-spin"
      style={{ color }}
    >
      <circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" strokeOpacity="0.2" strokeWidth="1.5" />
      <path
        d="M 10 2 A 8 8 0 0 1 17.6 12.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

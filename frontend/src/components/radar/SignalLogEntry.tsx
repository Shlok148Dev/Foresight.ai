import { cn } from "@/lib/utils";
import { statusColor, type SignalStatus } from "@/lib/mock-data";
import { StatusBadge } from "./StatusBadge";

type Props = {
  timestamp: string;
  name: string;
  description?: string;
  status: SignalStatus;
  statusLabel: string;
  momentum: number;
  selected?: boolean;
  onClick?: () => void;
  compact?: boolean;
  className?: string;
  index?: number;
};

export function SignalLogEntry({
  timestamp,
  name,
  description,
  status,
  statusLabel,
  momentum,
  selected,
  onClick,
  compact,
  className,
  index = 0,
}: Props) {
  const color = statusColor(status);
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group animate-fade-rise relative w-full overflow-hidden rounded-lg border bg-surface/60 px-4 py-3 text-left transition-all",
        "hover:border-border-active hover:-translate-y-0.5 hover:bg-surface/90",
        selected
          ? "border-border-active bg-elevated"
          : "border-border",
        className,
      )}
      style={{
        animationDelay: `${index * 60}ms`,
      }}
    >
      {/* pulsing left border */}
      <span
        aria-hidden
        className="absolute left-0 top-0 h-full w-[3px]"
        style={{
          background: color,
          boxShadow: `0 0 12px ${color}, 0 0 4px ${color}`,
          animation: "dot-pulse 2.4s ease-in-out infinite",
        }}
      />

      <div className="flex items-start gap-3 pl-1">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] tracking-wider text-text-muted">
              {timestamp}
            </span>
            <StatusBadge status={status}>{statusLabel}</StatusBadge>
          </div>
          <div className={cn("mt-1 truncate font-semibold text-text-primary", compact ? "text-sm" : "text-[15px]")}>
            {name}
          </div>
          {description && !compact && (
            <div className="mt-0.5 line-clamp-2 text-xs text-text-secondary">
              {description}
            </div>
          )}
        </div>
        <div className="shrink-0 text-right">
          <div className="mono-label" style={{ color }}>
            MOM {momentum}
          </div>
          <div className="mt-1 h-1 w-16 overflow-hidden rounded-full bg-overlay">
            <div
              className="h-full rounded-full"
              style={{
                width: `${momentum}%`,
                background: `linear-gradient(90deg, ${color}, ${color}cc)`,
                boxShadow: `0 0 6px ${color}`,
              }}
            />
          </div>
        </div>
      </div>
    </button>
  );
}

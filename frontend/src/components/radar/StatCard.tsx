import { cn } from "@/lib/utils";
import { useEffect, useRef, useState } from "react";

type Props = {
  label: string;
  value: number;
  suffix?: string;
  delta?: string;
  tone?: "up" | "down" | "flat";
  className?: string;
  index?: number;
};

export function StatCard({ label, value, suffix = "", delta, tone = "flat", className, index = 0 }: Props) {
  const [display, setDisplay] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting && !started.current) {
          started.current = true;
          const start = performance.now();
          const duration = 900;
          const tick = (now: number) => {
            const t = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - t, 3);
            setDisplay(Math.round(value * eased));
            if (t < 1) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }
      });
    });
    io.observe(el);
    return () => io.disconnect();
  }, [value]);

  const toneColor =
    tone === "up" ? "var(--signal-emerging)" : tone === "down" ? "var(--signal-declining)" : "var(--text-secondary)";

  return (
    <div
      ref={ref}
      className={cn(
        "hud-frame animate-fade-rise console-panel noise-overlay relative overflow-hidden p-5",
        className,
      )}
      style={{ animationDelay: `${index * 90}ms` }}
    >
      <span className="hud-tl" />
      <span className="hud-tr" />
      <span className="hud-bl" />
      <span className="hud-br" />
      <span
        aria-hidden
        className="absolute left-0 top-0 h-full w-[3px]"
        style={{
          background: "linear-gradient(180deg, var(--accent-primary), var(--accent-secondary))",
          boxShadow: "0 0 12px rgba(99,102,241,0.6)",
        }}
      />
      <div className="mono-label">{label}</div>
      <div className="mt-2 flex items-baseline gap-1">
        <span className="font-mono text-4xl font-semibold tracking-tight text-text-primary tabular-nums">
          {display}
          {suffix}
        </span>
      </div>
      {delta && (
        <div className="mt-2 font-mono text-[11px]" style={{ color: toneColor }}>
          {delta}
        </div>
      )}
    </div>
  );
}

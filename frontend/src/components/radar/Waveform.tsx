import { cn } from "@/lib/utils";
import { useEffect, useRef, useState } from "react";

type Props = {
  history: number[];
  prediction?: number[];
  height?: number;
  showBand?: boolean;
  className?: string;
  color?: string;
  bandLabel?: string;
};

export function Waveform({
  history,
  prediction = [],
  height = 160,
  showBand = true,
  className,
  color = "#8b5cf6",
  bandLabel,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setInView(true)),
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const W = 800;
  const H = height;
  const all = [...history, ...prediction];
  const step = W / Math.max(all.length - 1, 1);

  const toPath = (arr: number[], startIdx: number) =>
    arr
      .map((v, i) => {
        const x = (startIdx + i) * step;
        const y = H - v * (H - 20) - 10;
        return `${i === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`;
      })
      .join(" ");

  const historyPath = toPath(history, 0);
  const predictionPath = prediction.length
    ? toPath([history[history.length - 1], ...prediction], history.length - 1)
    : "";

  // build band polygon around prediction
  const bandPath = (() => {
    if (!showBand || !prediction.length) return "";
    const spread = 0.14;
    const top = prediction.map((v, i) => {
      const x = (history.length - 1 + i + 1) * step;
      const y = H - Math.min(0.98, v + spread) * (H - 20) - 10;
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    });
    const bot = prediction
      .map((v, i) => {
        const x = (history.length - 1 + i + 1) * step;
        const y = H - Math.max(0.02, v - spread) * (H - 20) - 10;
        return `${x.toFixed(2)},${y.toFixed(2)}`;
      })
      .reverse();
    const startX = (history.length - 1) * step;
    const lastVal = history[history.length - 1];
    const startY = H - lastVal * (H - 20) - 10;
    return `M ${startX},${startY} L ${top.join(" L ")} L ${bot.join(" L ")} Z`;
  })();

  const boundaryX = (history.length - 1) * step;

  return (
    <div ref={containerRef} className={cn("relative w-full", className)}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        className="h-full w-full"
        style={{ height: H }}
      >
        <defs>
          <linearGradient id="wave-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.4" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
          <linearGradient id="wave-stroke" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#6366f1" />
            <stop offset="60%" stopColor={color} />
            <stop offset="100%" stopColor="#a78bfa" />
          </linearGradient>
          <filter id="wave-glow" x="-10%" y="-40%" width="120%" height="180%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* baseline grid */}
        {[0.25, 0.5, 0.75].map((f) => (
          <line
            key={f}
            x1="0"
            x2={W}
            y1={H - f * (H - 20) - 10}
            y2={H - f * (H - 20) - 10}
            stroke="rgba(99,102,241,0.08)"
            strokeDasharray="2 4"
          />
        ))}

        {/* filled area under history */}
        <path
          d={`${historyPath} L ${boundaryX},${H} L 0,${H} Z`}
          fill="url(#wave-fill)"
          opacity="0.6"
        />

        {/* likely-range band */}
        {bandPath && (
          <path
            d={bandPath}
            fill={color}
            opacity="0.12"
          />
        )}

        {/* boundary line between history and prediction */}
        {prediction.length > 0 && (
          <line
            x1={boundaryX}
            x2={boundaryX}
            y1="6"
            y2={H - 4}
            stroke="rgba(148,163,184,0.4)"
            strokeDasharray="2 3"
            strokeWidth="0.8"
          />
        )}

        {/* history path — solid, glowing */}
        <path
          d={historyPath}
          fill="none"
          stroke="url(#wave-stroke)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          filter="url(#wave-glow)"
          style={{
            strokeDasharray: 2400,
            strokeDashoffset: inView ? 0 : 2400,
            transition: "stroke-dashoffset 1.4s var(--ease-signal)",
          }}
        />

        {/* prediction path — dashed, faded */}
        {predictionPath && (
          <path
            d={predictionPath}
            fill="none"
            stroke={color}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="5 5"
            opacity="0.75"
            filter="url(#wave-glow)"
            style={{
              strokeDashoffset: inView ? 0 : 800,
              transition: "stroke-dashoffset 1.4s var(--ease-signal) 0.6s",
            }}
          />
        )}
      </svg>

      {/* labels */}
      <div className="mono-label pointer-events-none absolute inset-x-0 bottom-1 flex justify-between px-1">
        <span>HISTORY</span>
        {prediction.length > 0 && <span>PREDICTION</span>}
      </div>

      {bandLabel && prediction.length > 0 && (
        <div
          className="mono-label pointer-events-none absolute top-2"
          style={{ right: 8, color: color }}
        >
          {bandLabel}
        </div>
      )}
    </div>
  );
}

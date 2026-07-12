import { cn } from "@/lib/utils";
import { statusColor, type SignalStatus } from "@/lib/mock-data";
import { useEffect, useRef, useState } from "react";

export type RadarBlip = {
  id: string;
  angle: number; // deg, 0 = right, clockwise
  distance: number; // 0-1
  status: SignalStatus;
  label?: string;
};

type Props = {
  size?: number | string; // CSS size (e.g. "clamp(320px, 60vw, 720px)")
  blips: RadarBlip[];
  ringCount?: number;
  sweepDuration?: number; // seconds
  interactive?: boolean;
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  showLabels?: boolean;
  intensity?: "hero" | "panel" | "subtle";
  className?: string;
};

export function RadarInstrument({
  size = "clamp(320px, 62vw, 720px)",
  blips,
  ringCount = 4,
  sweepDuration = 5,
  interactive = false,
  selectedId = null,
  onSelect,
  showLabels = false,
  intensity = "panel",
  className,
}: Props) {
  const rings = Array.from({ length: ringCount }, (_, i) => (i + 1) / ringCount);
  const opacityBase = intensity === "hero" ? 1 : intensity === "subtle" ? 0.35 : 0.85;
  const sweepAlpha =
    intensity === "hero" ? 0.9 : intensity === "subtle" ? 0.22 : 0.55;
  const glowAlpha =
    intensity === "hero" ? 0.55 : intensity === "subtle" ? 0.1 : 0.24;
  const ringAlpha = intensity === "hero" ? 0.5 : intensity === "subtle" ? 0.2 : 0.32;

  return (
    <div
      className={cn("relative aspect-square", className)}
      style={{ width: size, height: size, opacity: opacityBase }}
    >
      {/* soft ambient glow behind */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-[-8%] rounded-full"
        style={{
          background: `radial-gradient(circle at center, rgba(99,102,241,${glowAlpha}) 0%, rgba(99,102,241,0) 65%)`,
          filter: "blur(20px)",
        }}
      />

      {/* range rings */}
      <svg
        viewBox="0 0 100 100"
        className="absolute inset-0 h-full w-full"
        aria-hidden
      >
        <defs>
          <radialGradient id="ring-fade" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(99,102,241,0.06)" />
            <stop offset="70%" stopColor="rgba(99,102,241,0.02)" />
            <stop offset="100%" stopColor="rgba(99,102,241,0)" />
          </radialGradient>
        </defs>
        <circle cx="50" cy="50" r="49.5" fill="url(#ring-fade)" />
        {rings.map((r, i) => (
          <circle
            key={i}
            cx="50"
            cy="50"
            r={r * 49}
            fill="none"
            stroke={`rgba(99,102,241,${ringAlpha})`}
            strokeWidth={i === rings.length - 1 ? 0.4 : 0.28}
          />
        ))}
        {/* crosshair */}
        <line x1="50" y1="1" x2="50" y2="99" stroke="rgba(99,102,241,0.1)" strokeWidth="0.15" />
        <line x1="1" y1="50" x2="99" y2="50" stroke="rgba(99,102,241,0.1)" strokeWidth="0.15" />
        {/* tick marks */}
        {Array.from({ length: 36 }).map((_, i) => {
          const angle = (i * 10 * Math.PI) / 180;
          const r1 = 48.6;
          const r2 = i % 3 === 0 ? 47.2 : 48;
          const x1 = 50 + Math.cos(angle) * r1;
          const y1 = 50 + Math.sin(angle) * r1;
          const x2 = 50 + Math.cos(angle) * r2;
          const y2 = 50 + Math.sin(angle) * r2;
          return (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="rgba(99,102,241,0.35)"
              strokeWidth="0.15"
            />
          );
        })}
        {/* center dot */}
        <circle cx="50" cy="50" r="0.6" fill="rgba(99,102,241,0.9)" />
        <circle cx="50" cy="50" r="1.6" fill="none" stroke="rgba(99,102,241,0.4)" strokeWidth="0.15" />
      </svg>

      {/* rotating sweep beam — conic gradient wedge */}
      <div
        aria-hidden
        className="absolute inset-0 rounded-full"
        style={{
          background: `conic-gradient(from 0deg,
            rgba(99,102,241,${sweepAlpha}) 0deg,
            rgba(139,92,246,${sweepAlpha * 0.9}) 8deg,
            rgba(139,92,246,${sweepAlpha * 0.55}) 25deg,
            rgba(99,102,241,${sweepAlpha * 0.28}) 55deg,
            rgba(99,102,241,0) 90deg,
            rgba(99,102,241,0) 360deg)`,
          animation: `radar-sweep ${sweepDuration}s linear infinite`,
          maskImage: "radial-gradient(circle at center, black 45%, transparent 74%)",
          WebkitMaskImage: "radial-gradient(circle at center, black 45%, transparent 74%)",
          mixBlendMode: "screen",
        }}
      />

      {/* bright leading edge line */}
      <div
        aria-hidden
        className="absolute inset-0"
        style={{
          animation: `radar-sweep ${sweepDuration}s linear infinite`,
        }}
      >
        <div
          className="absolute left-1/2 top-1/2 h-[2px] origin-left"
          style={{
            width: "50%",
            background:
              "linear-gradient(90deg, rgba(139,92,246,0) 0%, rgba(167,139,250,0.9) 60%, rgba(224,215,255,1) 100%)",
            boxShadow: "0 0 10px rgba(139,92,246,0.9), 0 0 20px rgba(99,102,241,0.6)",
            filter: "blur(0.5px)",
            transform: "translateY(-1px)",
          }}
        />
      </div>

      {/* blips */}
      {blips.map((b) => {
        const rad = (b.angle * Math.PI) / 180;
        const x = 50 + Math.cos(rad) * b.distance * 46;
        const y = 50 + Math.sin(rad) * b.distance * 46;
        const color = statusColor(b.status);
        const isSelected = interactive && selectedId === b.id;
        return (
          <BlipDot
            key={b.id}
            id={b.id}
            xPct={x}
            yPct={y}
            color={color}
            selected={isSelected}
            interactive={interactive}
            onSelect={onSelect}
            label={showLabels ? b.label : undefined}
            sweepDuration={sweepDuration}
            angle={b.angle}
          />
        );
      })}

      {/* connecting line to selected blip */}
      {interactive && selectedId && (
        <ConnectorLine
          blip={blips.find((x) => x.id === selectedId)}
          key={selectedId}
        />
      )}
    </div>
  );
}

function BlipDot({
  id,
  xPct,
  yPct,
  color,
  selected,
  interactive,
  onSelect,
  label,
  sweepDuration,
  angle,
}: {
  id: string;
  xPct: number;
  yPct: number;
  color: string;
  selected?: boolean;
  interactive?: boolean;
  onSelect?: (id: string) => void;
  label?: string;
  sweepDuration: number;
  angle: number;
}) {
  // Delay each blip's flash so it "paints" when the sweep hits it.
  // Sweep starts at 0deg (right) and rotates clockwise.
  const delayFrac = ((angle % 360) + 360) % 360 / 360;
  const flashDelay = -(sweepDuration * (1 - delayFrac));

  const [hover, setHover] = useState(false);

  return (
    <button
      type="button"
      onClick={interactive ? () => onSelect?.(id) : undefined}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      className={cn(
        "absolute z-10",
        interactive ? "cursor-pointer" : "cursor-default pointer-events-none",
      )}
      style={{
        left: `${xPct}%`,
        top: `${yPct}%`,
        transform: "translate(-50%, -50%)",
      }}
      aria-label={label}
    >
      {/* the pulsing dot */}
      <span
        className="block rounded-full"
        style={{
          width: selected ? 14 : 9,
          height: selected ? 14 : 9,
          background: color,
          boxShadow: `0 0 ${selected ? 22 : 14}px ${color}, 0 0 ${selected ? 40 : 24}px ${color}80`,
          animation: `blip-pulse ${2 + (id.charCodeAt(0) % 3) * 0.2}s ease-in-out infinite`,
          animationDelay: `${flashDelay}s`,
          transition: "width 0.2s, height 0.2s, box-shadow 0.2s",
        }}
      />
      {/* label on hover */}
      {label && (hover || selected) && (
        <span
          className="pointer-events-none absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md border border-border bg-elevated/95 px-2 py-1 font-mono text-[10px] tracking-wide text-text-primary shadow-lg backdrop-blur"
          style={{ top: -34 }}
        >
          {label}
        </span>
      )}
    </button>
  );
}

function ConnectorLine({ blip }: { blip?: RadarBlip }) {
  const [drawn, setDrawn] = useState(false);
  useEffect(() => {
    setDrawn(false);
    const t = requestAnimationFrame(() => setDrawn(true));
    return () => cancelAnimationFrame(t);
  }, [blip?.id]);
  if (!blip) return null;
  const rad = (blip.angle * Math.PI) / 180;
  const x = 50 + Math.cos(rad) * blip.distance * 46;
  const y = 50 + Math.sin(rad) * blip.distance * 46;
  return (
    <svg viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 h-full w-full">
      <line
        x1="50"
        y1="50"
        x2={x}
        y2={y}
        stroke={statusColor(blip.status)}
        strokeWidth="0.35"
        strokeDasharray="1 1"
        strokeDashoffset={drawn ? 0 : 60}
        style={{
          transition: "stroke-dashoffset 0.6s var(--ease-signal)",
          opacity: 0.7,
          filter: `drop-shadow(0 0 3px ${statusColor(blip.status)})`,
        }}
      />
    </svg>
  );
}

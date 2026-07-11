"use client";

import { useEffect, useState } from "react";

export interface RadarBlip {
  id: string;
  name: string;
  stage: "emerging" | "trending" | "declining";
  x: number; // percentage from center (-50 to 50)
  y: number; // percentage from center (-50 to 50)
  momentum?: number;
  platforms?: string[];
}

interface RadarInstrumentProps {
  blips: RadarBlip[];
  selectedId?: string;
  onBlipClick?: (blip: RadarBlip) => void;
  interactive?: boolean;
  size?: "sm" | "md" | "lg" | "xl";
}

export default function RadarInstrument({
  blips,
  selectedId,
  onBlipClick,
  interactive = true,
  size = "md",
}: RadarInstrumentProps) {
  const [activeSweep, setActiveSweep] = useState(true);

  // Size mapping
  const sizeClasses = {
    sm: "w-64 h-64",
    md: "w-80 h-80",
    lg: "w-[440px] h-[440px]",
    xl: "w-full max-w-[560px] aspect-square",
  };

  const getStatusColor = (stage: string) => {
    switch (stage) {
      case "emerging":
        return "bg-[#10b981] shadow-[#10b981]/50";
      case "declining":
        return "bg-[#ef4444] shadow-[#ef4444]/50";
      case "trending":
      default:
        return "bg-[#f59e0b] shadow-[#f59e0b]/50";
    }
  };

  return (
    <div className={`relative flex items-center justify-center rounded-full bg-[#07070c] border border-indigo-500/10 overflow-hidden shadow-2xl ${sizeClasses[size]}`}>
      {/* Texture Noise Overlay */}
      <div className="absolute inset-0 opacity-[0.02] pointer-events-none bg-repeat bg-[url('/noise.png')]" />

      {/* Range Rings (Concentric Circles) */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="w-[85%] h-[85%] rounded-full border border-indigo-500/5 flex items-center justify-center">
          <div className="w-[70%] h-[70%] rounded-full border border-indigo-500/5 flex items-center justify-center">
            <div className="w-[50%] h-[50%] rounded-full border border-indigo-500/10 flex items-center justify-center">
              <div className="w-[30%] h-[30%] rounded-full border border-indigo-500/5" />
            </div>
          </div>
        </div>
      </div>

      {/* Reticle / Grid Axes */}
      <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
        <div className="w-full h-[1px] bg-indigo-500/5" />
        <div className="h-full w-[1px] bg-indigo-500/5" />
      </div>

      {/* The Radar Sweep Beam (Conic-Gradient wedge) */}
      {activeSweep && (
        <div className="absolute inset-0 pointer-events-none animate-radar-sweep rounded-full z-10 opacity-30 origin-center bg-[conic-gradient(from_0deg,transparent_0deg,transparent_270deg,rgba(99,102,241,0.25)_340deg,rgba(99,102,241,0.8)_360deg)]" />
      )}

      {/* Sweep Sweep-Line edge highlight */}
      {activeSweep && (
        <div className="absolute inset-0 pointer-events-none animate-radar-sweep rounded-full z-10 opacity-40 origin-center bg-[conic-gradient(from_0deg,transparent_359deg,rgba(99,102,241,1)_360deg)]" />
      )}

      {/* Interactive Blips */}
      <div className="absolute inset-0 z-20">
        {blips.map((blip) => {
          const isSelected = selectedId === blip.id;
          
          // Map x, y coords from range (-50, 50) to percentage from top/left
          const leftPercent = 50 + blip.x;
          const topPercent = 50 - blip.y;

          // Calculate unique pulse delay based on angle from center for realistic sweep highlight
          const angle = Math.atan2(blip.y, blip.x) * (180 / Math.PI);
          const normalizedAngle = angle < 0 ? angle + 360 : angle;
          const sweepDuration = 4; // seconds matching CSS keyframes
          const delay = (normalizedAngle / 360) * sweepDuration;

          return (
            <button
              key={blip.id}
              onClick={() => interactive && onBlipClick && onBlipClick(blip)}
              disabled={!interactive}
              style={{
                left: `${leftPercent}%`,
                top: `${topPercent}%`,
                animationDelay: `${delay}s`,
              }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 group outline-none ${
                interactive ? "cursor-pointer" : "cursor-default"
              }`}
            >
              {/* Glowing Pulse Ring */}
              <span
                style={{ animationDelay: `${delay}s` }}
                className={`absolute inset-[-6px] rounded-full opacity-0 animate-blip-pulse ${
                  isSelected ? "bg-indigo-500/30 scale-125" : "bg-indigo-500/10"
                }`}
              />

              {/* Central Blip Dot */}
              <div
                className={`w-3.5 h-3.5 rounded-full border border-[#050508] transition-all duration-300 shadow-md ${getStatusColor(
                  blip.stage
                )} ${
                  isSelected
                    ? "scale-150 border-white ring-2 ring-indigo-500/30"
                    : "group-hover:scale-125"
                }`}
              />

              {/* Tooltip Hover Box */}
              {interactive && (
                <div className="absolute bottom-6 left-1/2 -translate-x-1/2 w-44 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-[#0c0c14]/95 border border-indigo-500/20 rounded-lg p-2.5 shadow-2xl backdrop-blur-md z-30">
                  <div className="text-[10px] font-mono text-indigo-400 font-bold uppercase tracking-wider mb-0.5">
                    SIGNAL DETECTED
                  </div>
                  <div className="text-xs font-semibold text-slate-100 truncate mb-1">
                    {blip.name}
                  </div>
                  <div className="flex items-center justify-between text-[9px] font-mono text-slate-400">
                    <span className="capitalize">{blip.stage}</span>
                    <span>MOM: {blip.momentum || 80}</span>
                  </div>
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Decorative Outer Scale Grid Line Brackets */}
      <div className="absolute top-3 left-3 text-[8px] font-mono text-indigo-500/20 pointer-events-none select-none">
        REF_001
      </div>
      <div className="absolute bottom-3 right-3 text-[8px] font-mono text-indigo-500/20 pointer-events-none select-none">
        SYS_ACTV
      </div>
    </div>
  );
}

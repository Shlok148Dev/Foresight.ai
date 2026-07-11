"use client";

import { useMemo } from "react";

interface SignalLogEntryProps {
  name: string;
  stage: "emerging" | "trending" | "declining";
  timestamp: string;
  momentum: number;
  isSelected?: boolean;
  onClick?: () => void;
  index: number;
}

export default function SignalLogEntry({
  name,
  stage,
  timestamp,
  momentum,
  isSelected = false,
  onClick,
  index,
}: SignalLogEntryProps) {
  // Translate system timestamp to high-tech mono formatted layout
  const formattedTime = useMemo(() => {
    try {
      const date = new Date(timestamp);
      return date.toLocaleTimeString("en-US", {
        hour12: false,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }) + "." + String(date.getMilliseconds()).padStart(3, "0");
    } catch {
      return "00:00:00.000";
    }
  }, [timestamp]);

  const getBorderColor = () => {
    if (stage === "emerging") return "border-l-[#10b981]";
    if (stage === "declining") return "border-l-[#ef4444]";
    return "border-l-[#f59e0b]";
  };

  const getBadgeColor = () => {
    if (stage === "emerging") return "text-[#10b981] bg-[#10b981]/5 border-[#10b981]/25";
    if (stage === "declining") return "text-[#ef4444] bg-[#ef4444]/5 border-[#ef4444]/25";
    return "text-[#f59e0b] bg-[#f59e0b]/5 border-[#f59e0b]/25";
  };

  return (
    <div
      onClick={onClick}
      style={{ animationDelay: `${index * 0.08}s` }}
      className={`relative border-l-[3px] ${getBorderColor()} bg-[#0c0c14]/50 border border-y-indigo-500/5 border-r-indigo-500/5 hover:border-indigo-500/25 p-4 rounded-r-xl transition-all duration-300 cursor-pointer animate-signal-fade-in ${
        isSelected
          ? "bg-[#12121e]/80 border-indigo-500/35 ring-1 ring-indigo-500/10 shadow-lg"
          : "hover:bg-[#0c0c14]/80"
      }`}
    >
      <div className="flex justify-between items-start mb-2">
        {/* Monospace Timestamp */}
        <span className="text-[10px] font-mono text-indigo-400/60 font-medium">
          [{formattedTime}] SIG_DET
        </span>

        {/* Simplified Outcome-only Badge */}
        <span className={`text-[9px] font-mono font-bold uppercase tracking-widest px-2 py-0.5 rounded border ${getBadgeColor()}`}>
          {stage === "emerging" ? "Emerging" : stage === "declining" ? "Declining" : "Trending"}
        </span>
      </div>

      {/* Trend Name */}
      <h4 className="text-sm font-semibold text-slate-100 mb-3 tracking-tight group-hover:text-white truncate">
        {name}
      </h4>

      {/* Signal Momentum bar */}
      <div className="flex items-center gap-4">
        <span className="text-[9px] font-mono text-slate-400/70 tracking-widest uppercase">
          MOMENTUM
        </span>
        <div className="flex-grow h-[3px] bg-slate-800 rounded-full overflow-hidden">
          <div
            style={{ width: `${momentum}%` }}
            className={`h-full rounded-full transition-all duration-500 ${
              stage === "emerging"
                ? "bg-gradient-to-r from-emerald-500 to-indigo-500"
                : stage === "declining"
                ? "bg-gradient-to-r from-red-500 to-amber-500"
                : "bg-gradient-to-r from-amber-500 to-indigo-500"
            }`}
          />
        </div>
        <span className="text-[10px] font-mono font-bold text-slate-200">
          {momentum}%
        </span>
      </div>

      {/* HUD Reticle Bracket overlays */}
      <div className="absolute top-1 right-1 w-1.5 h-1.5 border-t border-r border-indigo-500/10" />
      <div className="absolute bottom-1 right-1 w-1.5 h-1.5 border-b border-r border-indigo-500/10" />
    </div>
  );
}

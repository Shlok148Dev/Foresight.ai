"use client";

import { useEffect, useState } from "react";

interface StatCardProps {
  title: string;
  value: number;
  badge?: string;
  badgeColor?: string;
  index: number;
}

export default function StatCard({
  title,
  value,
  badge,
  badgeColor = "text-emerald-400",
  index,
}: StatCardProps) {
  const [count, setCount] = useState(0);

  // Animated count-up simulation on load
  useEffect(() => {
    let start = 0;
    const end = value;
    if (end === 0) return;
    const duration = 1200; // ms
    const stepTime = Math.abs(Math.floor(duration / end));
    
    const timer = setInterval(() => {
      start += Math.ceil(end / 40); // increment steps
      if (start >= end) {
        setCount(end);
        clearInterval(timer);
      } else {
        setCount(start);
      }
    }, Math.max(stepTime, 20));

    return () => clearInterval(timer);
  }, [value]);

  return (
    <div
      style={{ animationDelay: `${index * 0.1}s` }}
      className="bg-[#0c0c14]/50 border border-indigo-500/10 hover:border-indigo-500/25 border-l-4 border-l-indigo-500 p-5 rounded-r-xl relative overflow-hidden transition-all duration-300 animate-signal-fade-in shadow-md"
    >
      {/* HUD Reticle Brackets */}
      <div className="absolute top-1 right-1 w-1 h-1 border-t border-r border-indigo-500/10" />
      <div className="absolute bottom-1 right-1 w-1 h-1 border-b border-r border-indigo-500/10" />

      <div className="text-[10px] font-mono text-indigo-400/60 uppercase tracking-widest mb-2 font-medium">
        {title}
      </div>

      <div className="flex items-baseline gap-3">
        {/* Count-up value */}
        <span className="text-3xl font-mono font-bold text-slate-100 tracking-tight">
          {count.toLocaleString()}
        </span>

        {badge && (
          <span className={`text-[10px] font-mono font-bold ${badgeColor} bg-[#0c0c14] border border-indigo-500/5 px-2 py-0.5 rounded`}>
            {badge}
          </span>
        )}
      </div>
    </div>
  );
}

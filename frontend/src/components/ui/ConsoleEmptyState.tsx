"use client";

interface ConsoleEmptyStateProps {
  title?: string;
  description?: string;
  actionLabel?: string;
  onActionClick?: () => void;
  loading?: boolean;
}

export default function ConsoleEmptyState({
  title = "Analyzing Signal Channels",
  description = "Gathering and clustering fringe internet conversations to build predictive telemetry.",
  actionLabel,
  onActionClick,
  loading = false,
}: ConsoleEmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center p-8 text-center bg-[#0c0c14]/30 border border-indigo-500/10 rounded-xl relative overflow-hidden h-[300px]">
      {/* Corner Bracket Reticles */}
      <div className="absolute top-3 left-3 w-3 h-3 border-t border-l border-indigo-500/20" />
      <div className="absolute top-3 right-3 w-3 h-3 border-t border-r border-indigo-500/20" />
      <div className="absolute bottom-3 left-3 w-3 h-3 border-b border-l border-indigo-500/20" />
      <div className="absolute bottom-3 right-3 w-3 h-3 border-b border-r border-indigo-500/20" />

      {/* Rotating Progress Arc / Scanning graphic */}
      <div className="relative mb-6">
        <div className="w-16 h-16 rounded-full border border-indigo-500/10 flex items-center justify-center">
          <div className="w-12 h-12 rounded-full border border-dashed border-indigo-500/25 animate-spin" />
        </div>
        {loading && (
          <div className="absolute inset-0 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
        )}
      </div>

      <h4 className="text-sm font-bold font-mono tracking-widest text-indigo-400 uppercase mb-2">
        {title}
      </h4>
      <p className="text-xs text-slate-400 max-w-sm leading-relaxed mb-6">
        {description}
      </p>

      {actionLabel && !loading && (
        <button
          onClick={onActionClick}
          className="px-5 py-2.5 rounded-xl bg-indigo-600/15 border border-indigo-500/30 text-indigo-400 font-mono text-xs uppercase tracking-wider hover:bg-indigo-600/25 hover:border-indigo-500/50 transition-all duration-300 shadow-md cursor-pointer"
        >
          {actionLabel}
        </button>
      )}

      {loading && (
        <div className="text-[10px] font-mono text-indigo-400/50 uppercase tracking-widest animate-pulse">
          PROCESSING SIMULATION STREAM...
        </div>
      )}
    </div>
  );
}

"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/nav/Navbar";
import PageTransition from "@/components/motion/PageTransition";
import { PageContainer } from "@/components/layout/PageContainer";
import SignalLogEntry from "@/components/radar/SignalLogEntry";
import { useSearch } from "@/hooks/useSignals";
import { Search as SearchIcon, Terminal, Command } from "lucide-react";

export default function SearchPage() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [showCmdPalette, setShowCmdPalette] = useState(false);

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedQuery(query), 300);
    return () => clearTimeout(handler);
  }, [query]);

  // Fetch results
  const { data: searchResults, isLoading } = useSearch(debouncedQuery);

  // Keyboard listener for Cmd+K / Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setShowCmdPalette((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const results = useMemo(() => {
    if (!debouncedQuery) return [];
    
    // Convert API results to UI format
    const detections = searchResults?.detections || [];
    return detections.map((d: any) => {
      const stage = d.stage === "peaking" || d.stage === "accelerating" ? "trending" : (d.stage === "declining" ? "declining" : "emerging");
      return {
        id: String(d.id),
        topic: d.topic,
        stage,
        momentum: d.metadata?.virality_score || Math.floor(d.velocity * 10) || 75,
        first_seen: d.first_seen,
      };
    });
  }, [searchResults, debouncedQuery]);

  return (
    <PageTransition>
      <Navbar />

      <div className="min-h-screen bg-[#050508] text-slate-100 pb-24 relative overflow-hidden font-sans selection:bg-indigo-500/30 selection:text-white grain">
        
        <PageContainer>
          {/* Centered Search console */}
          <div className="pt-32 max-w-2xl mx-auto space-y-8 animate-signal-fade-in">
            
            <div className="text-center space-y-2">
              <span className="text-[10px] font-mono text-indigo-400 font-bold uppercase tracking-[0.25em]">
                GLOBAL RADAR SEARCH
              </span>
              <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-100 tracking-tight">
                Target Trend Telemetry
              </h1>
            </div>

            {/* Input box */}
            <div className="relative group">
              {/* HUD Brackets around the input bar */}
              <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-indigo-500/30" />
              <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-indigo-500/30" />
              <div className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-indigo-500/30" />
              <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-indigo-500/30" />

              <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-slate-500">
                <SearchIcon className="w-5 h-5" />
              </div>
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                autoFocus
                placeholder="Target topic, channel, or keyword signature..."
                className="w-full bg-[#0c0c14]/60 border border-indigo-500/15 rounded-lg pl-12 pr-12 py-4 text-slate-100 placeholder:text-slate-600 text-base focus:border-indigo-500/40 focus:outline-none transition-all duration-300 font-mono"
              />
              <div className="absolute inset-y-0 right-4 flex items-center pointer-events-none">
                <span className="flex items-center gap-0.5 px-2 py-1 rounded bg-[#050508] border border-indigo-500/10 text-[9px] font-mono text-slate-500 font-bold">
                  <Command className="w-2.5 h-2.5" /> K
                </span>
              </div>
            </div>

            {/* Hint */}
            <div className="text-center text-[10px] font-mono text-slate-500">
              PRESS <span className="text-indigo-400 font-bold">⌘K</span> TO TOGGLE COMMAND INTERFACE OVERLAY
            </div>

            {/* Results stack */}
            <div className="space-y-4 pt-4">
              {debouncedQuery && (
                <div className="flex items-center justify-between border-b border-indigo-500/10 pb-2">
                  <span className="text-[10px] font-mono text-indigo-400 uppercase tracking-widest">
                    SEARCH_TARGET_RESULTS // {results.length} found
                  </span>
                </div>
              )}

              {isLoading && (
                <div className="space-y-4">
                  {Array.from({ length: 3 }).map((_, idx) => (
                    <div key={idx} className="h-28 w-full skeleton opacity-50" />
                  ))}
                </div>
              )}

              {!isLoading && results.map((trend: any, idx: number) => (
                <SignalLogEntry
                  key={trend.id}
                  index={idx}
                  name={trend.topic}
                  stage={trend.stage}
                  timestamp={trend.first_seen}
                  momentum={trend.momentum}
                  isSelected={false}
                  onClick={() => router.push(`/trends/${trend.id}`)}
                />
              ))}

              {debouncedQuery && results.length === 0 && !isLoading && (
                <div className="text-center py-12 border border-indigo-500/5 bg-[#0c0c14]/20 rounded-xl font-mono text-xs text-slate-500">
                  NO SIGNALS RESOLVED ON THAT FREQUENCY KEY
                </div>
              )}
            </div>

          </div>
        </PageContainer>
      </div>

      {/* CMD+K Palette Modal */}
      {showCmdPalette && (
        <div 
          onClick={() => setShowCmdPalette(false)}
          className="fixed inset-0 bg-[#050508]/85 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[500px] bg-[#0c0c14] border border-indigo-500/30 rounded-2xl p-6 shadow-2xl space-y-4 relative"
          >
            {/* HUD reticle brackets */}
            <div className="absolute top-3 left-3 w-2 h-2 border-t border-l border-indigo-500/25" />
            <div className="absolute top-3 right-3 w-2 h-2 border-t border-r border-indigo-500/25" />

            <div className="text-[10px] font-mono text-indigo-400 font-bold uppercase tracking-widest">
              CONSOLE MENU SYSTEM
            </div>

            <div className="space-y-2">
              <button 
                onClick={() => { router.push("/dashboard"); setShowCmdPalette(false); }}
                className="w-full text-left p-3 rounded-lg hover:bg-indigo-600/10 hover:text-white transition-all text-xs font-mono text-slate-300 flex items-center justify-between"
              >
                <span>&gt; RUN_DIAGNOSTIC_CONSOLE</span>
                <span className="text-[9px] text-slate-500">DASHBOARD</span>
              </button>
              <button 
                onClick={() => { router.push("/explore"); setShowCmdPalette(false); }}
                className="w-full text-left p-3 rounded-lg hover:bg-indigo-600/10 hover:text-white transition-all text-xs font-mono text-slate-300 flex items-center justify-between"
              >
                <span>&gt; SCAN_CHANNEL_MATRIX</span>
                <span className="text-[9px] text-slate-500">EXPLORE</span>
              </button>
              <button 
                onClick={() => { router.push("/api-docs"); setShowCmdPalette(false); }}
                className="w-full text-left p-3 rounded-lg hover:bg-indigo-600/10 hover:text-white transition-all text-xs font-mono text-slate-300 flex items-center justify-between"
              >
                <span>&gt; PRINT_API_SPECIFICATION</span>
                <span className="text-[9px] text-slate-500">API_DOCS</span>
              </button>
            </div>
            
            <div className="text-[9px] font-mono text-slate-600 text-center border-t border-indigo-500/5 pt-4">
              ESC OR CLICK OUTSIDE TO CANCEL
            </div>
          </div>
        </div>
      )}
    </PageTransition>
  );
}

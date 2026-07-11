"use client";

import { useEffect, useState, useMemo } from "react";
import Navbar from "@/components/nav/Navbar";
import PageTransition from "@/components/motion/PageTransition";
import { PageContainer } from "@/components/layout/PageContainer";
import RadarInstrument, { RadarBlip } from "@/components/radar/RadarInstrument";
import { Terminal, Shield, Network, Radio, Search } from "lucide-react";

// Mock data representing broad community/channel influence across the system
const communities = [
  { id: "c-1", name: "reddit/r/quantum", type: "Reddit", influence: 95, status: "Active", x: -28, y: 15 },
  { id: "c-2", name: "twitter/physicists", type: "Twitter", influence: 89, status: "Active", x: 22, y: -22 },
  { id: "c-3", name: "discord/#q-research", type: "Discord", influence: 84, status: "Active", x: -10, y: -28 },
  { id: "c-4", name: "hackernews/top", type: "HackerNews", influence: 91, status: "Active", x: 5, y: 35 },
  { id: "c-5", name: "reddit/r/machinelearning", type: "Reddit", influence: 96, status: "Active", x: -38, y: -8 },
  { id: "c-6", name: "twitter/ai_gatekeepers", type: "Twitter", influence: 87, status: "Active", x: 30, y: 18 },
  { id: "c-7", name: "youtube/tech_insights", type: "YouTube", influence: 78, status: "Stable", x: 15, y: -38 },
  { id: "c-8", name: "tiktok/vibe_coding", type: "TikTok", influence: 64, status: "Active", x: -42, y: 28 },
];

export default function ExplorePage() {
  const [mounted, setMounted] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | undefined>(communities[0].id);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Filter based on search query
  const filteredCommunities = useMemo(() => {
    return communities.filter((c) =>
      c.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [searchQuery]);

  const activeCommunity = useMemo(() => {
    return communities.find((c) => c.id === selectedId) || communities[0];
  }, [selectedId]);

  return (
    <PageTransition>
      <Navbar />

      <main className="min-h-screen pt-24 pb-16 px-4 md:px-6 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-10 gap-8 relative z-10 grain">
        
        {/* Left Sidebar (30% -> 3 cols of 10) */}
        <div className="lg:col-span-3 space-y-6 animate-signal-fade-in">
          <div className="space-y-2">
            <h2 className="text-xl font-bold text-slate-100 tracking-tight">Explore Channels</h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              Scan individual platform channels to examine their system-wide influence weight.
            </p>
          </div>

          {/* Search bar */}
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search channels..."
              className="w-full bg-[#0c0c14]/80 border border-indigo-500/15 rounded-xl pl-9 pr-4 py-2.5 text-slate-200 placeholder:text-slate-600 text-xs focus:border-indigo-500 focus:outline-none transition-all duration-300 font-mono"
            />
          </div>

          {/* Channels list */}
          <div className="space-y-3 max-h-[480px] overflow-y-auto pr-2">
            {filteredCommunities.map((c) => (
              <div
                key={c.id}
                onClick={() => setSelectedId(c.id)}
                className={`p-3.5 border border-indigo-500/5 bg-[#0c0c14]/40 hover:bg-[#12121e] hover:border-indigo-500/25 rounded-xl transition-all duration-300 cursor-pointer flex justify-between items-center relative overflow-hidden ${
                  selectedId === c.id ? "bg-[#12121e] border-indigo-500/30" : ""
                }`}
              >
                <div className="space-y-1">
                  <span className="text-[9px] font-mono text-indigo-400 uppercase tracking-widest block">
                    {c.type}
                  </span>
                  <span className="text-xs font-semibold text-slate-200 block">
                    {c.name}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-xs font-mono font-bold text-slate-100 block">
                    {c.influence}%
                  </span>
                  <span className="text-[9px] font-mono text-slate-500 uppercase tracking-widest">
                    INFLUENCE
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Radar Viewer (70% -> 7 cols of 10) */}
        <div className="lg:col-span-7 flex flex-col items-center justify-center p-8 bg-[#0c0c14]/40 border border-indigo-500/10 rounded-2xl relative h-[580px] shadow-xl animate-signal-fade-in" style={{ animationDelay: "0.15s" }}>
          <div className="absolute top-4 left-4 flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#8b5cf6] pulse-dot" />
            <span className="text-[9px] font-mono text-[#8b5cf6] uppercase tracking-widest font-semibold">
              Global Channel Influence Matrix
            </span>
          </div>

          <div className="absolute top-4 right-4 text-[9px] font-mono text-slate-500 uppercase tracking-widest">
            ACTIVE SCAN AREA
          </div>

          {/* Large Radar Display */}
          <div className="w-full max-w-[420px] aspect-square flex items-center justify-center relative">
            {mounted && (
              <RadarInstrument
                blips={communities.map((c) => ({
                  id: c.id,
                  name: c.name,
                  stage: (c.influence > 90 ? "trending" : "emerging") as "emerging" | "trending" | "declining",
                  x: c.x,
                  y: c.y,
                  momentum: c.influence,
                }))}
                selectedId={selectedId}
                onBlipClick={(b) => setSelectedId(b.id)}
                size="xl"
              />
            )}
          </div>

          {/* Stats Bar */}
          <div className="mt-8 grid grid-cols-2 gap-8 w-full max-w-md border-t border-indigo-500/10 pt-6">
            <div className="text-center">
              <span className="text-2xl font-mono font-bold text-slate-200 block">
                {activeCommunity.influence}%
              </span>
              <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">
                Target Influence Weight
              </span>
            </div>
            <div className="text-center">
              <span className="text-2xl font-mono font-bold text-slate-200 block uppercase">
                {activeCommunity.status}
              </span>
              <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">
                Connection Status
              </span>
            </div>
          </div>
        </div>

      </main>
    </PageTransition>
  );
}

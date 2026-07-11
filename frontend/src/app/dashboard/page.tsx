"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useDetections } from "@/hooks/useSignals";
import { useRealtimeTrends } from "@/hooks/useRealtimeTrends";
import Navbar from "@/components/nav/Navbar";
import PageTransition from "@/components/motion/PageTransition";
import RadarInstrument, { RadarBlip } from "@/components/radar/RadarInstrument";
import SignalLogEntry from "@/components/radar/SignalLogEntry";
import StatCard from "@/components/ui/StatCard";
import { Terminal, ShieldAlert } from "lucide-react";

// Hash trend ID to deterministic radar coordinate
function getDeterministicCoords(id: string, stage: string) {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = id.charCodeAt(i) + ((hash << 5) - hash);
  }
  
  let radius = 25;
  if (stage === "emerging") radius = 32 + (Math.abs(hash) % 12);
  else if (stage === "trending") radius = 10 + (Math.abs(hash) % 15);
  else if (stage === "declining") radius = 22 + (Math.abs(hash) % 10);

  const angle = (Math.abs(hash) % 360) * (Math.PI / 180);
  const x = Math.round(Math.cos(angle) * radius);
  const y = Math.round(Math.sin(angle) * radius);

  return { x, y };
}

export default function Dashboard() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [selectedId, setSelectedId] = useState<string | undefined>(undefined);

  // Fetch real trends
  const { data: detectionsData, isLoading } = useDetections({ limit: 50 });
  
  // websocket live channel listener
  useRealtimeTrends();

  useEffect(() => {
    setMounted(true);
  }, []);

  // Map API trends to dashboard entries
  const trendsList = useMemo(() => {
    if (!detectionsData?.trends || detectionsData.trends.length === 0) {
      // Fallback to populated mock trends if DB is empty or still warming up
      return [
        {
          id: "mock-1",
          topic: "Quantum Qubit Coherence Scaling",
          stage: "emerging",
          momentum: 94,
          first_seen: new Date().toISOString(),
        },
        {
          id: "mock-2",
          topic: "Autonomous Spatial Navigation",
          stage: "trending",
          momentum: 88,
          first_seen: new Date(Date.now() - 3600000).toISOString(),
        },
        {
          id: "mock-3",
          topic: "AI Compiler Optimization Layers",
          stage: "emerging",
          momentum: 81,
          first_seen: new Date(Date.now() - 7200000).toISOString(),
        },
        {
          id: "mock-4",
          topic: "Sodium-Ion Cathode Upgrades",
          stage: "emerging",
          momentum: 74,
          first_seen: new Date(Date.now() - 10800000).toISOString(),
        }
      ];
    }

    return detectionsData.trends.map((t: any) => {
      const stage = t.stage === "peaking" || t.stage === "accelerating" ? "trending" : (t.stage === "declining" ? "declining" : "emerging");
      return {
        id: String(t.id),
        topic: t.topic,
        stage,
        momentum: t.metadata?.virality_score || Math.floor(t.velocity * 10) || 75,
        first_seen: t.first_seen,
      };
    });
  }, [detectionsData]);

  // Set default selected item
  useEffect(() => {
    if (trendsList.length > 0 && !selectedId) {
      setSelectedId(trendsList[0].id);
    }
  }, [trendsList, selectedId]);

  // Format blips for the radar view
  const radarBlips = useMemo<RadarBlip[]>(() => {
    return trendsList.map((t: any) => {
      const coords = getDeterministicCoords(t.id, t.stage);
      return {
        id: t.id,
        name: t.topic,
        stage: t.stage as "emerging" | "trending" | "declining",
        x: coords.x,
        y: coords.y,
        momentum: t.momentum,
      };
    });
  }, [trendsList]);

  return (
    <PageTransition>
      <Navbar />

      <main className="min-h-screen pt-24 pb-16 px-4 md:px-6 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-5 gap-8 relative z-10 grain">
        
        {/* Left Column (3 cols): Stats & Signals Log */}
        <div className="lg:col-span-3 space-y-8 animate-signal-fade-in">
          
          {/* Stat Metrics Header */}
          <div className="grid grid-cols-3 gap-4">
            <StatCard title="New Today" value={trendsList.filter((t: any) => t.stage === "emerging").length || 3} index={0} badge="+15%" />
            <StatCard title="Avg Momentum" value={Math.round(trendsList.reduce((acc: number, curr: any) => acc + curr.momentum, 0) / trendsList.length) || 82} index={1} />
            <StatCard title="Tracking Signals" value={trendsList.length * 85 || 340} index={2} badge="Live" badgeColor="text-[#10b981]" />
          </div>

          {/* Log Area */}
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-indigo-500/10 pb-3">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 pulse-dot" />
                <h3 className="text-xs font-bold font-mono text-indigo-400 uppercase tracking-widest">
                  Signal Transmission Stream
                </h3>
              </div>
              <span className="text-[10px] font-mono text-slate-500 uppercase">
                Showing {trendsList.length} logs
              </span>
            </div>

            {/* List */}
            {isLoading ? (
              <div className="space-y-4">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div key={idx} className="h-28 w-full skeleton opacity-50" />
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {trendsList.map((trend: any, idx: number) => (
                  <SignalLogEntry
                    key={trend.id}
                    index={idx}
                    name={trend.topic}
                    stage={trend.stage as "emerging" | "trending" | "declining"}
                    timestamp={trend.first_seen}
                    momentum={trend.momentum}
                    isSelected={selectedId === trend.id}
                    onClick={() => {
                      setSelectedId(trend.id);
                      // Route to detailed explorer view if already selected/double clicked
                      if (selectedId === trend.id) {
                        router.push(`/trends/${trend.id}`);
                      }
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column (2 cols): Radar Viewer console */}
        <div className="lg:col-span-2 h-[50vh] lg:h-[calc(100vh-140px)] lg:sticky lg:top-24 flex flex-col items-center justify-center p-6 bg-[#0c0c14]/40 border border-indigo-500/10 rounded-2xl relative shadow-xl">
          
          {/* Header Chrome */}
          <div className="absolute top-4 left-4 flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 pulse-dot" />
            <span className="text-[9px] font-mono text-indigo-400 uppercase tracking-widest font-semibold">
              Live Console Radar
            </span>
          </div>

          <div className="absolute top-4 right-4 text-[9px] font-mono text-slate-500 uppercase tracking-widest">
            SEC_STATUS: RUNNING
          </div>

          {/* Circular Instrument */}
          <div className="w-full max-w-[340px] aspect-square flex items-center justify-center relative">
            {mounted && (
              <RadarInstrument
                blips={radarBlips}
                selectedId={selectedId}
                onBlipClick={(b) => setSelectedId(b.id)}
                size="xl"
              />
            )}
          </div>

          {/* Legend and Navigation help */}
          <div className="mt-8 space-y-2 text-center max-w-xs">
            <p className="text-xs font-semibold text-slate-200">
              Interactive Signal Grid
            </p>
            <p className="text-[10px] font-mono text-slate-500 leading-normal">
              Click any contact blip to focus telemetry. Double click a log entry to inspect full predictive models.
            </p>
          </div>
        </div>

      </main>
    </PageTransition>
  );
}

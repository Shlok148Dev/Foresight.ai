"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { Navbar } from "@/components/radar/Navbar";
import { RadarInstrument, type RadarBlip } from "@/components/radar/RadarInstrument";
import { StatCard } from "@/components/radar/StatCard";
import { SignalLogEntry } from "@/components/radar/SignalLogEntry";
import { ConsolePanel } from "@/components/radar/ConsolePanel";
import { StatusBadge } from "@/components/radar/StatusBadge";
import { trends as mockTrends, dashboardStats as mockStats } from "@/lib/mock-data";
import { useDetections } from "@/hooks/useSignals";
import { useRealtimeTrends } from "@/hooks/useRealtimeTrends";

function getDeterministicRadarCoords(id: string, stage: string) {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = id.charCodeAt(i) + ((hash << 5) - hash);
  }
  
  const angle = Math.abs(hash) % 360;
  
  let baseDist = 0.5;
  if (stage === "emerging") baseDist = 0.65;
  else if (stage === "trending") baseDist = 0.35;
  else if (stage === "declining") baseDist = 0.8;
  
  const distance = Math.min(0.9, Math.max(0.1, baseDist + ((hash % 10) / 100)));

  return { angle, distance };
}

export default function Dashboard() {
  const [selected, setSelected] = useState<string | null>(null);

  // Fetch real trends from DB
  const { data: detectionsData, isLoading } = useDetections({ limit: 50 });
  
  // Real-time WS connection
  useRealtimeTrends();

  // Combine database data with mock fallback
  const trendsList = useMemo(() => {
    if (!detectionsData?.trends || detectionsData.trends.length === 0) {
      return mockTrends;
    }
    return detectionsData.trends.map((t: any) => {
      const stage = t.stage === "peaking" || t.stage === "accelerating" ? "trending" : (t.stage === "declining" ? "declining" : "emerging");
      const coords = getDeterministicRadarCoords(String(t.id), stage);
      return {
        id: String(t.id),
        name: t.topic,
        description: t.description || "",
        status: stage,
        statusLabel: t.stage || stage,
        momentum: t.metadata?.virality_score || Math.floor(t.velocity * 10) || 75,
        firstSpotted: t.first_seen || new Date().toISOString(),
        timestamp: t.first_seen ? new Date(t.first_seen).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "04:00",
        angle: coords.angle,
        distance: coords.distance,
        sources: t.platforms || [],
      };
    });
  }, [detectionsData]);

  // Default selection
  useEffect(() => {
    if (trendsList.length > 0 && !selected) {
      setSelected(trendsList[0].id);
    }
  }, [trendsList, selected]);

  const blips: RadarBlip[] = useMemo(() => {
    return trendsList.map((t: any) => ({
      id: t.id,
      angle: t.angle,
      distance: t.distance,
      status: t.status,
      label: t.name,
    }));
  }, [trendsList]);

  const computedStats = useMemo(() => {
    const emergingCount = trendsList.filter((t: any) => t.status === "emerging").length;
    const avgMomentum = Math.round(trendsList.reduce((acc: number, t: any) => acc + (t.momentum || 0), 0) / (trendsList.length || 1));
    return [
      { label: "New today", value: emergingCount || 14, delta: "+3 vs yesterday", tone: "up" as const },
      { label: "Average momentum", value: avgMomentum || 62, delta: "+4 this week", tone: "up" as const },
      { label: "Signals right now", value: trendsList.length * 8 || 128, delta: "steady", tone: "flat" as const },
    ];
  }, [trendsList]);

  return (
    <div className="min-h-screen bg-background text-text-primary">
      <Navbar />
      <main className="mx-auto max-w-[1280px] px-6 pb-16 pt-24 sm:px-12">
        <div className="flex items-end justify-between gap-4">
          <div>
            <div className="mono-label">CONSOLE / DASHBOARD</div>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              Signals right now
            </h1>
          </div>
          <div className="mono-label hidden items-center gap-2 md:inline-flex">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full rounded-full bg-signal-emerging opacity-75 animate-ping" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-signal-emerging" />
            </span>
            LIVE — SCANNED JUST NOW
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,6fr)_minmax(0,4fr)] items-start">
          {/* MAIN COLUMN */}
          <div className="flex flex-col gap-6">
            {/* stats */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 items-stretch">
              {computedStats.map((s, i) => (
                <StatCard key={s.label} label={s.label.toUpperCase()} value={s.value} delta={s.delta} tone={s.tone} index={i} />
              ))}
            </div>

            {/* Trending strip */}
            <ConsolePanel label="TRENDING NOW" className="p-6 pt-10">
              <div className="flex gap-2 overflow-x-auto pb-2">
                {trendsList.slice(0, 8).map((t: any) => (
                  <Link
                    key={t.id}
                    href={`/trends/${t.id}`}
                    className="group flex shrink-0 items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 transition-all hover:border-border-active hover:-translate-y-0.5"
                  >
                    <StatusBadge status={t.status}>{t.statusLabel}</StatusBadge>
                    <span className="text-xs text-text-primary group-hover:text-white">
                      {t.name}
                    </span>
                  </Link>
                ))}
              </div>
            </ConsolePanel>

            {/* Signal log */}
            <ConsolePanel label="SIGNAL LOG" className="p-6 pt-10">
              {isLoading ? (
                <div className="space-y-4">
                  {Array.from({ length: 4 }).map((_, idx) => (
                    <div key={idx} className="h-28 w-full skeleton opacity-50 animate-pulse" />
                  ))}
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {trendsList.slice(0, 6).map((t: any, i: number) => (
                    <Link key={t.id} href={`/trends/${t.id}`} className="contents">
                      <SignalLogEntry
                        timestamp={t.timestamp}
                        name={t.name}
                        description={t.description}
                        status={t.status}
                        statusLabel={t.statusLabel}
                        momentum={t.momentum}
                        index={i}
                      />
                    </Link>
                  ))}
                  <SkeletonEntry />
                </div>
              )}
            </ConsolePanel>
          </div>

          {/* SIDE COLUMN */}
          <div className="lg:sticky lg:top-20">
            <ConsolePanel label="LIVE" className="p-6 pt-10">
              <div className="flex flex-col items-center gap-4">
                <RadarInstrument
                  size="clamp(280px, 34vw, 420px)"
                  blips={blips}
                  interactive
                  selectedId={selected}
                  onSelect={setSelected}
                  showLabels
                  ringCount={4}
                  sweepDuration={5}
                  intensity="panel"
                />
                <div className="mono-label text-center">
                  CLICK A SIGNAL TO INSPECT IT
                </div>
                {selected && (
                  <div className="w-full rounded-lg border border-border bg-surface p-3">
                    <div className="mono-label">SELECTED</div>
                    <div className="mt-1 text-sm font-semibold">
                      {trendsList.find((t: any) => t.id === selected)?.name}
                    </div>
                    <Link
                      href={`/trends/${selected}`}
                      className="mt-2 inline-flex text-xs text-primary underline underline-offset-4"
                    >
                      Open trend →
                    </Link>
                  </div>
                )}
              </div>
            </ConsolePanel>
          </div>
        </div>
      </main>
    </div>
  );
}

function SkeletonEntry() {
  return (
    <div className="relative overflow-hidden rounded-lg border border-border bg-surface/40 px-4 py-3">
      <span
        aria-hidden
        className="absolute left-0 top-0 h-full w-[3px] bg-accent-primary/40"
      />
      <div className="pl-1">
        <div className="flex items-center gap-2">
          <div className="h-3 w-16 rounded shimmer-bg" />
          <div className="h-4 w-24 rounded-full shimmer-bg" />
        </div>
        <div className="mt-2 h-4 w-2/3 rounded shimmer-bg" />
        <div className="mt-1 h-3 w-1/2 rounded shimmer-bg" />
      </div>
    </div>
  );
}

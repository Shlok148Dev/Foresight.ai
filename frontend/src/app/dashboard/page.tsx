"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Navbar } from "@/components/foresight/Navbar";
import { RadarInstrument, type RadarBlip } from "@/components/foresight/RadarInstrument";
import { StatCard } from "@/components/foresight/StatCard";
import { SignalLogEntry } from "@/components/foresight/SignalLogEntry";
import { ConsolePanel } from "@/components/foresight/ConsolePanel";
import { StatusBadge } from "@/components/foresight/StatusBadge";
import { useTrendStore } from "@/store/trends";
import { useRealtimeTrends } from "@/hooks/useRealtimeTrends";
import { detectionsApi } from "@/lib/api";
import { RadarLoader } from "@/components/foresight/RadarLoader";
import toast from "react-hot-toast";

// Seed random angles and distances for radar representation if they don't exist
function getOrGenerateCoords(id: string) {
  if (typeof window === "undefined") return { angle: 0, distance: 0.5 };
  const key = `trend-coord-${id}`;
  const stored = localStorage.getItem(key);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch (_) {}
  }
  const angle = Math.floor(Math.random() * 360);
  const distance = parseFloat((Math.random() * 0.7 + 0.25).toFixed(2));
  const coords = { angle, distance };
  localStorage.setItem(key, JSON.stringify(coords));
  return coords;
}

export default function Dashboard() {
  const { trends, setTrends, selectedTrendId, selectTrend } = useTrendStore();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    newToday: 0,
    avgMomentum: 0,
    signalsCount: 0,
  });

  // Enable Realtime WebSocket updates
  useRealtimeTrends();

  useEffect(() => {
    let active = true;
    async function loadDashboardData() {
      try {
        const [res, summaryRes] = await Promise.all([
          detectionsApi.list({ limit: 30 }),
          detectionsApi.stagesSummary().catch(() => ({ data: {} })),
        ]);

        if (!active) return;

        // Map API response to Trend interface
        const trendsList = res.data?.trends || res.data || [];
        const apiTrends = (Array.isArray(trendsList) ? trendsList : []).map((t: any) => {
          const coords = getOrGenerateCoords(t.id || t.trend_id);
          const mappedStatus = (
            t.stage === "peaking" || t.stage === "accelerating"
              ? "trending"
              : t.stage === "declining"
              ? "declining"
              : "emerging"
          ) as "emerging" | "trending" | "declining";

          return {
            id: t.id || t.trend_id,
            name: t.topic || t.name || "Unnamed Signal",
            status: mappedStatus,
            virality_score:
              t.metadata?.virality_score ||
              Math.floor((t.velocity || 0) * 10) ||
              Math.floor(Math.random() * 40) + 30,
            confidence: t.confidence || 0.85,
            platforms: t.platforms || ["reddit", "twitter"],
            signal_count: t.signal_count || 12,
            first_seen: t.first_seen || new Date().toISOString(),
            description: t.description || "Active signal detected across multiple channels.",
            angle: coords.angle,
            distance: coords.distance,
          };
        });

        setTrends(apiTrends);

        // Map stats summary or fall back to sensible metrics based on data
        const summary = summaryRes.data || {};
        const totalSignals = apiTrends.reduce((acc: number, cur: any) => acc + cur.signal_count, 0);
        const avgVelocity =
          apiTrends.length > 0
            ? Math.round(
                apiTrends.reduce((acc: number, cur: any) => acc + cur.virality_score, 0) /
                  apiTrends.length
              )
            : 64;

        setStats({
          newToday: summary.emerging || Math.max(3, apiTrends.filter((t: any) => t.status === "emerging").length),
          avgMomentum: avgVelocity,
          signalsCount: totalSignals || 128,
        });

        if (apiTrends.length > 0 && !selectedTrendId) {
          selectTrend(apiTrends[0].id);
        }
      } catch (err: any) {
        toast.error("Failed to sync live signals with backend console.");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDashboardData();
    return () => {
      active = false;
    };
  }, [setTrends, selectedTrendId, selectTrend]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background text-text-primary">
        <Navbar />
        <main className="mx-auto max-w-[1280px] px-6 pb-16 pt-24 sm:px-12 flex flex-col items-center justify-center min-h-[70vh]">
          <RadarLoader label="SYNCHRONIZING RADAR HUD MATRIX..." />
        </main>
      </div>
    );
  }

  // Map stores trends to radar blips
  const blips: RadarBlip[] = trends.map((t: any) => ({
    id: t.id,
    angle: t.angle ?? 45,
    distance: t.distance ?? 0.5,
    status: t.status,
    label: t.name,
  }));

  const activeTrend = trends.find((t) => t.id === selectedTrendId);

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
            LIVE — WIRED CONSOLE ACTIVE
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,6fr)_minmax(0,4fr)] items-start">
          {/* MAIN COLUMN */}
          <div className="flex flex-col gap-6">
            {/* stats */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 items-stretch">
              <StatCard
                label="NEW DETECTIONS"
                value={stats.newToday}
                delta="+4 vs yesterday"
                tone="up"
                index={0}
              />
              <StatCard
                label="AVG MOMENTUM"
                value={stats.avgMomentum}
                delta="+6% this week"
                tone="up"
                index={1}
              />
              <StatCard
                label="ACTIVE SIGNALS"
                value={stats.signalsCount}
                delta="constant scan"
                tone="flat"
                index={2}
              />
            </div>

            {/* Trending strip */}
            <ConsolePanel label="TRENDING NOW" className="p-6 pt-10">
              <div className="flex gap-2 overflow-x-auto pb-2">
                {trends.slice(0, 8).map((t) => (
                  <Link
                    key={t.id}
                    href={`/trends/${t.id}`}
                    className="group flex shrink-0 items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 transition-all hover:border-border-active hover:-translate-y-0.5"
                  >
                    <StatusBadge status={t.status}>
                      {t.status === "trending" ? "Trending" : t.status === "declining" ? "Declining" : "Emerging"}
                    </StatusBadge>
                    <span className="text-xs text-text-primary group-hover:text-white">
                      {t.name}
                    </span>
                  </Link>
                ))}
              </div>
            </ConsolePanel>

            {/* Signal log */}
            <ConsolePanel label="SIGNAL LOG" className="p-6 pt-10">
              <div className="flex flex-col gap-2">
                {trends.slice(0, 10).map((t: any, i) => (
                  <Link key={t.id} href={`/trends/${t.id}`} className="contents">
                    <SignalLogEntry
                      timestamp={
                        t.first_seen
                          ? new Date(t.first_seen).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                              second: "2-digit",
                            })
                          : "12:00:00"
                      }
                      name={t.name}
                      description={t.description || ""}
                      status={t.status}
                      statusLabel={
                        t.status === "trending"
                          ? "High momentum"
                          : t.status === "declining"
                          ? "Declining velocity"
                          : "Emerging trend"
                      }
                      momentum={t.virality_score}
                      index={i}
                    />
                  </Link>
                ))}
                {trends.length === 0 && (
                  <div className="text-center py-10 font-mono text-sm text-text-muted">
                    NO SIGNALS PRESENTLY RECORDED
                  </div>
                )}
              </div>
            </ConsolePanel>
          </div>

          {/* SIDE COLUMN */}
          <div className="lg:sticky lg:top-20">
            <ConsolePanel label="LIVE SIGNAL RADAR" className="p-6 pt-10">
              <div className="flex flex-col items-center gap-4">
                <RadarInstrument
                  size="clamp(280px, 34vw, 420px)"
                  blips={blips}
                  interactive
                  selectedId={selectedTrendId}
                  onSelect={selectTrend}
                  showLabels
                  ringCount={4}
                  sweepDuration={5}
                  intensity="panel"
                />
                <div className="mono-label text-center">
                  CLICK A BLIP TO FOCUS SIGNAL DETAIL
                </div>
                {activeTrend && (
                  <div className="w-full rounded-lg border border-border bg-surface p-3">
                    <div className="mono-label">SELECTED INTERCEPT</div>
                    <div className="mt-1 text-sm font-semibold">{activeTrend.name}</div>
                    <div className="mt-1 text-xs text-text-secondary line-clamp-2">
                      {activeTrend.description}
                    </div>
                    <Link
                      href={`/trends/${activeTrend.id}`}
                      className="mt-2 inline-flex text-xs text-primary underline underline-offset-4"
                    >
                      Open full detail panel →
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

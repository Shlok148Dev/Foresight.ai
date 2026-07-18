"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { Navbar } from "@/components/foresight/Navbar";
import { RadarInstrument, type RadarBlip } from "@/components/foresight/RadarInstrument";
import { Waveform } from "@/components/foresight/Waveform";
import { ConsolePanel } from "@/components/foresight/ConsolePanel";
import { StatusBadge } from "@/components/foresight/StatusBadge";
import { SourceTag } from "@/components/foresight/SourceTag";
import { EmptyStateConsole } from "@/components/foresight/EmptyStateConsole";
import { PrimaryButton } from "@/components/foresight/PrimaryButton";
import { RadarLoader } from "@/components/foresight/RadarLoader";
import { ChevronLeft, Rocket, ShieldQuestion, Scroll, Megaphone } from "lucide-react";
import { detectionsApi } from "@/lib/api";
import toast from "react-hot-toast";

const personas = [
  {
    id: "early",
    name: "The Early Adopter",
    icon: Rocket,
    insight: "This group moves fast and moves on fast — good for early buzz, not long-term attention.",
  },
  {
    id: "skeptic",
    name: "The Skeptic",
    icon: ShieldQuestion,
    insight: "Skeptics are still engaging, which is actually a healthy sign — total silence would be worse.",
  },
  {
    id: "casual",
    name: "The Casual Scroller",
    icon: Scroll,
    insight: "Low-effort engagement means awareness is spreading, even if it's not deep yet.",
  },
  {
    id: "amplifier",
    name: "The Amplifier",
    icon: Megaphone,
    insight: "This group actually driving the spread — watch how many more of these show up.",
  },
] as const;

const briefs = {
  Creator: [
    "This is a good moment to make content before it peaks.",
    "Angles that tend to work early: reacting to it, explaining it simply, or predicting where it goes next.",
    "Post within the next 48 hours to catch the rising edge.",
  ],
  Marketer: [
    "If this fits your brand, the window to move is now.",
    "Waiting until it's obviously mainstream usually means you're too late to stand out.",
    "Keep the execution light — heavy campaigns won't ship fast enough.",
  ],
  Investor: [
    "Early-stage attention like this is worth tracking, not acting on alone.",
    "Watch whether the amplifier group keeps growing over the next few days.",
    "Revisit in a week to see if the signal held or faded.",
  ],
  "Just curious": [
    "Keep an eye on this one — based on the pattern so far, it's worth checking back on in about a week.",
    "If it's still around by then, it's probably becoming a real thing.",
  ],
} as const;

type PersonaKey = keyof typeof briefs;
const personaKeys = Object.keys(briefs) as PersonaKey[];

function formatSpotted(dateStr?: string) {
  if (!dateStr) return "3 days ago";
  try {
    const diffMs = Date.now() - new Date(dateStr).getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    if (diffDays <= 0) return "today";
    if (diffDays === 1) return "yesterday";
    return `${diffDays} days ago`;
  } catch (_) {
    return "3 days ago";
  }
}

export default function TrendDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [loading, setLoading] = useState(true);
  const [trend, setTrend] = useState<any>(null);
  const [forecast, setForecast] = useState<any>(null);
  const [propagation, setPropagation] = useState<any>(null);
  const [anomalies, setAnomalies] = useState<any[]>([]);
  const [comparison, setComparison] = useState<any>(null);
  const [simRun, setSimRun] = useState(false);
  const [simLoading, setSimLoading] = useState(false);
  const [selectedPersona, setSelectedPersona] = useState<PersonaKey>("Creator");

  useEffect(() => {
    let active = true;
    async function loadTrendData() {
      try {
        const [trendRes, forecastRes, propRes, anomalyRes, comparisonRes] = await Promise.all([
          detectionsApi.get(id),
          detectionsApi.getForecast(id).catch(() => ({ data: null })),
          detectionsApi.getPropagation(id).catch(() => ({ data: null })),
          detectionsApi.getAnomalies(id).catch(() => ({ data: [] })),
          detectionsApi.getComparison(id).catch(() => ({ data: null })),
        ]);

        if (!active) return;

        const trendData = trendRes.data;
        if (!trendData) {
          toast.error("Trend record not found.");
          setLoading(false);
          return;
        }

        setTrend(trendData);
        setForecast(forecastRes.data);
        setPropagation(propRes.data);
        setAnomalies(anomalyRes.data || []);
        setComparison(comparisonRes?.data || null);

        const compData = comparisonRes?.data;
        const twActions = compData?.simulated_social_reaction?.twitter_actions || [];
        const rdActions = compData?.simulated_social_reaction?.reddit_actions || [];
        if (twActions.length > 0 || rdActions.length > 0) {
          setSimRun(true);
        }
      } catch (err) {
        toast.error("Failed to load trend detail from backend console.");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadTrendData();
    return () => {
      active = false;
    };
  }, [id]);

  const handleRunSimulation = async () => {
    setSimLoading(true);
    try {
      const res = await detectionsApi.getComparison(id);
      setComparison(res.data);
      const twActions = res.data?.simulated_social_reaction?.twitter_actions || [];
      const rdActions = res.data?.simulated_social_reaction?.reddit_actions || [];
      if (twActions.length > 0 || rdActions.length > 0) {
        setSimRun(true);
        toast.success("MiroFish simulation completed successfully!");
      } else {
        toast.error("Simulation returned no agent actions. Verify MiroFish service.");
      }
    } catch (err) {
      toast.error("Failed to run MiroFish simulation.");
    } finally {
      setSimLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background text-text-primary">
        <Navbar />
        <main className="mx-auto max-w-[1280px] px-6 pb-16 pt-24 sm:px-12 flex flex-col items-center justify-center min-h-[70vh]">
          <RadarLoader label="INTERCEPTING DEEP SIGNAL PACKETS..." />
        </main>
      </div>
    );
  }

  if (!trend) {
    return (
      <div className="min-h-screen bg-background text-text-primary">
        <Navbar />
        <main className="mx-auto max-w-[640px] px-6 pb-16 pt-24 sm:px-12 text-center">
          <div className="mono-label text-red-500 mb-4">ERROR 404</div>
          <h1 className="text-2xl font-bold">Signal Not Found</h1>
          <p className="mt-2 text-text-secondary">
            The requested target signal could not be resolved.
          </p>
          <div className="mt-6">
            <Link href="/dashboard">
              <PrimaryButton>Return to Dashboard</PrimaryButton>
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const mappedStatus =
    trend.stage === "peaking" || trend.stage === "accelerating"
      ? "trending"
      : trend.stage === "declining"
      ? "declining"
      : "emerging";

  const statusLabel =
    trend.stage === "peaking"
      ? "Peaking"
      : trend.stage === "accelerating"
      ? "Accelerating"
      : trend.stage === "declining"
      ? "Declining"
      : "Emerging";

  const communityNodes = propagation?.nodes || [];

  // Build "where it's spreading" radar blips = communities.
  const communityBlips: RadarBlip[] = communityNodes.map(
    (c: any, i: number) => {
      const angle = (i / Math.max(communityNodes.length, 1)) * 360;
      const influence = c.influence || c.weight || 60;
      const distance = 0.35 + (100 - influence) / 220;
      const status = influence > 80 ? "trending" : influence > 55 ? "emerging" : "steady";
      return { id: c.id || c.name, angle, distance, status, label: c.name || c.id };
    }
  );

  const agreement = comparison?.directional_agreement || trend.agreement || "agree";
  const agreementMeta = {
    aligned: { label: "Both predictions agree", color: "var(--signal-emerging)" },
    agree: { label: "Both predictions agree", color: "var(--signal-emerging)" },
    diverge: { label: "These see it differently", color: "var(--signal-trending)" },
    gathering: { label: "Still gathering data", color: "var(--accent-primary)" },
  }[agreement as "aligned" | "agree" | "diverge" | "gathering"] || {
    label: "Analyzing signals",
    color: "var(--accent-primary)",
  };

  // Extract wave history and prediction data from comparison empirical ensemble or fallback
  const rawPredictions = comparison?.empirical_ensemble?.predictions || forecast?.predictions || [];
  let waveHistory = [0.3, 0.32, 0.35, 0.42, 0.48, 0.52, 0.6];
  let wavePrediction = [0.65, 0.72, 0.78, 0.82, 0.8];
  
  if (rawPredictions.length > 0) {
    const todayStr = new Date().toISOString().split("T")[0];
    const maxVal = Math.max(...rawPredictions.map((p: any) => p.predicted_mentions), 1);
    const minVal = Math.min(...rawPredictions.map((p: any) => p.predicted_mentions), 0);
    const range = maxVal - minVal || 1;
    
    const scaled = rawPredictions.map((p: any) => 0.2 + 0.6 * ((p.predicted_mentions - minVal) / range));
    const histIdx = rawPredictions.findIndex((p: any) => p.date >= todayStr);
    
    if (histIdx !== -1) {
      waveHistory = scaled.slice(0, histIdx);
      wavePrediction = scaled.slice(histIdx);
      if (waveHistory.length === 0) {
        waveHistory = [scaled[0] || 0.3];
      }
    } else {
      waveHistory = scaled;
      wavePrediction = [];
    }
  }

  const peakDate = forecast?.peak_day || trend.metadata?.peak_date || "7 days";

  // Map simulated posts list from comparison simulated social reaction
  const simReaction = comparison?.simulated_social_reaction;
  let simulatedPosts: any[] = [];
  if (simReaction) {
    const twActions = simReaction.twitter_actions || [];
    const rdActions = simReaction.reddit_actions || [];
    const combined = [...twActions, ...rdActions];
    simulatedPosts = combined.map((act: any, idx: number) => ({
      id: act.id || `p-${idx}`,
      persona: `@${act.agent_name || act.agent || "user"}`,
      handle: act.action_type || "post",
      timestamp: act.round !== undefined ? `Round ${act.round}` : "00:05",
      text: act.action_args?.content || act.text || "",
    }));
  }

  // Dynamic persona quote mapping (REQ-4 Option b + Option a fallback)
  const getPersonaQuote = (personaId: string, index: number) => {
    // Attempt to map real MiroFish simulation actions
    if (simulatedPosts[index]?.text) {
      return simulatedPosts[index].text;
    }
    // Contextual fallback based on trend topic
    const topic = trend.topic || trend.name || "this trend";
    const fallbacks: Record<string, string> = {
      early: `I'm already seeing initial chatter about ${topic} across specialized communities. Looks like a massive paradigm shift.`,
      skeptic: `Is ${topic} actually a persistent shift or just fleeting research hype? I'll believe it when I see a commercial implementation.`,
      casual: `Saw some people talking about ${topic} on my feed today. Kind of interesting but not sure if it matters yet.`,
      amplifier: `The math and code checks out for ${topic}. We need to start building prototypes and sharing this before it goes mainstream!`,
    };
    return fallbacks[personaId] || "";
  };

  return (
    <div className="min-h-screen bg-background text-text-primary">
      <Navbar />
      <main className="mx-auto max-w-[1280px] px-6 pb-24 pt-24 sm:px-12">
        <Link
          href="/dashboard"
          className="mono-label inline-flex items-center gap-1 text-text-secondary transition-colors hover:text-text-primary"
        >
          <ChevronLeft className="h-3 w-3" /> DASHBOARD
        </Link>

        {/* Header */}
        <div className="mt-4 flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge status={mappedStatus}>{statusLabel}</StatusBadge>
            <span className="mono-label">
              FIRST SPOTTED {formatSpotted(trend.first_seen).toUpperCase()}
            </span>
          </div>
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
            {trend.topic || trend.name}
          </h1>
          <p className="max-w-3xl text-lg text-text-secondary">
            {trend.description || "Active signal detected across multiple internet communities."}
          </p>
          <div className="flex flex-wrap gap-2">
            {(trend.platforms || ["reddit", "twitter"]).map((s: string) => (
              <SourceTag key={s} name={s} />
            ))}
          </div>
        </div>

        {/* Two prediction panels */}
        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 items-stretch">
          <ConsolePanel label="METHOD A" className="p-8">
            <div className="mono-label" style={{ color: "var(--accent-primary)" }}>
              THE DATA SAYS
            </div>
            <h2 className="mt-2 text-2xl font-semibold">Built from history.</h2>
            {forecast?.status === "insufficient_data" || comparison?.empirical_ensemble?.status === "insufficient_data" ? (
              <div className="mt-6">
                <EmptyStateConsole
                  variant="gathering"
                  title="Confidence Building"
                  hint="Forecast available once more signal history accumulates."
                />
              </div>
            ) : (
              <div className="mt-4">
                <Waveform
                  history={waveHistory}
                  prediction={wavePrediction}
                  height={220}
                  bandLabel="LIKELY RANGE"
                />
                <div
                  className="mt-4 inline-flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-sm"
                  style={{ borderColor: "rgba(139,92,246,0.3)" }}
                >
                  <span className="mono-label">PEAK ETA</span>
                  <span>
                    Could peak in <strong>{peakDate}</strong>.
                  </span>
                </div>
                <div className="mt-3 text-sm text-text-secondary">
                  Confidence rating at {Math.round((trend.confidence || 0.85) * 100)}%.
                </div>
              </div>
            )}
          </ConsolePanel>

          <ConsolePanel label="METHOD B" className="p-8">
            <div className="mono-label" style={{ color: "var(--accent-secondary)" }}>
              PEOPLE WOULD SAY
            </div>
            <h2 className="mt-2 text-2xl font-semibold">A live rehearsal.</h2>
            {simLoading ? (
              <div className="mt-8 flex justify-center py-10">
                <RadarLoader label="RUNNING AGENT SIMULATIONS..." />
              </div>
            ) : simRun ? (
              <>
                <div className="mt-4 flex items-baseline gap-3">
                  <div className="font-mono text-3xl font-semibold text-text-primary">
                    {trend.velocity > 6 ? "High Velocity" : "Moderate Velocity"}
                  </div>
                  <div className="mono-label">
                    SCORE {Math.round(trend.velocity * 10) || 60}/100
                  </div>
                </div>
                <div className="mt-6 flex flex-col gap-2">
                  {simulatedPosts.map((p: any) => (
                    <div
                      key={p.id}
                      className="relative rounded-lg border border-border bg-surface/60 p-3"
                    >
                      <span
                        aria-hidden
                        className="absolute left-0 top-0 h-full w-[3px]"
                        style={{
                          background: "var(--accent-secondary)",
                          animation: "dot-pulse 2.4s ease-in-out infinite",
                          boxShadow: "0 0 10px var(--accent-secondary)",
                        }}
                      />
                      <div className="flex items-center gap-2 pl-2">
                        <span className="font-mono text-[10px] tracking-wide text-text-muted">
                          {p.timestamp}
                        </span>
                        <span className="text-xs font-semibold">{p.persona}</span>
                        <span className="mono-label">{p.handle || "chatter"}</span>
                      </div>
                      <div className="mt-1 pl-2 text-sm text-text-primary">{p.text}</div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="mt-6">
                <EmptyStateConsole
                  variant="cta"
                  title="Simulation hasn't been run"
                  hint="See how the internet would react to this trend."
                >
                  <PrimaryButton onClick={handleRunSimulation}>Run the simulation</PrimaryButton>
                </EmptyStateConsole>
              </div>
            )}
          </ConsolePanel>
        </div>

        {/* Agreement badge */}
        <div className="mt-6 flex justify-center">
          <div
            className="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm"
            style={{
              borderColor: `${agreementMeta.color}55`,
              background: `${agreementMeta.color}12`,
              color: agreementMeta.color,
            }}
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{
                background: agreementMeta.color,
                boxShadow: `0 0 8px ${agreementMeta.color}`,
              }}
            />
            <span className="font-mono text-xs tracking-wider uppercase">
              {agreementMeta.label}
            </span>
          </div>
        </div>

        {/* Where it's spreading */}
        <div className="mt-14">
          <div className="mono-label">SPREAD</div>
          <h2 className="mt-2 text-2xl font-semibold sm:text-3xl">Where it's spreading.</h2>
          <ConsolePanel label="COMMUNITY NETWORK" className="mt-6 p-8 pt-14">
            {communityNodes.length === 0 ? (
              <EmptyStateConsole
                variant="gathering"
                title="Analysis Pending"
                hint="Propagation mapping will populate as the signal spreads to more communities."
              />
            ) : (
              <div className="grid grid-cols-1 gap-8 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] items-center">
                <div className="flex items-center justify-center">
                  <RadarInstrument
                    size="clamp(300px, 40vw, 480px)"
                    blips={communityBlips}
                    ringCount={4}
                    sweepDuration={6}
                    showLabels
                    intensity="panel"
                  />
                </div>
                <div className="flex flex-col gap-6">
                  <div className="rounded-lg border border-border bg-surface p-4">
                    <div className="mono-label">PRIMARY SOURCE</div>
                    <div className="mt-1 text-sm text-text-secondary">
                      Signal is flowing primarily through{" "}
                      <strong className="text-text-primary">
                        {communityNodes[0]?.name || communityNodes[0]?.id || "Source"}
                      </strong>
                      .
                    </div>
                  </div>
                  <div className="rounded-lg border border-border bg-surface p-4">
                    <div className="mono-label">MOST INFLUENTIAL COMMUNITIES</div>
                    <ul className="mt-2 flex flex-col gap-2 text-sm">
                      {communityNodes.slice(0, 4).map((c: any) => (
                        <li key={c.id || c.name} className="flex items-center justify-between">
                          <span>{c.name || c.id}</span>
                          <span className="font-mono text-xs text-text-secondary">
                            {c.influence || c.weight || 60}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </ConsolePanel>
        </div>

        {/* The Briefing */}
        <div className="mt-16">
          <div className="mono-label">THE BRIEFING</div>
          <h2 className="mt-2 text-2xl font-semibold sm:text-3xl">
            What this means, and what you could do about it.
          </h2>

          {/* Part 1: Audience Readout */}
          <div className="mt-8">
            <div className="mono-label">HOW DIFFERENT PEOPLE ARE REACTING</div>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 items-stretch">
              {personas.map((p, i) => {
                const Icon = p.icon;
                return (
                  <ConsolePanel
                    key={p.id}
                    className="animate-fade-rise flex flex-col p-5"
                    label="DOSSIER"
                  >
                    <div style={{ animationDelay: `${i * 90}ms` }} className="flex h-full flex-col">
                      <div className="flex items-center gap-2">
                        <span
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border"
                          style={{ background: "var(--surface)" }}
                        >
                          <Icon className="h-3.5 w-3.5" style={{ color: "var(--accent-primary)" }} />
                        </span>
                        <span className="text-sm font-semibold">{p.name}</span>
                      </div>
                      <div className="mt-4 italic text-sm text-text-primary">
                        &ldquo;{getPersonaQuote(p.id, i)}&rdquo;
                      </div>
                      <div className="my-4 h-px w-full bg-border" />
                      <div className="text-xs text-text-secondary">{p.insight}</div>
                    </div>
                  </ConsolePanel>
                );
              })}
            </div>
          </div>

          {/* Part 2: Possible Outcomes */}
          <div className="mt-12">
            <div className="mono-label">WHERE THIS COULD GO</div>
            <div className="relative mt-6">
              <svg
                aria-hidden
                className="pointer-events-none absolute inset-0 hidden h-full w-full md:block"
                preserveAspectRatio="none"
                viewBox="0 0 100 100"
              >
                <defs>
                  <linearGradient id="branchBest" x1="0" x2="1" y1="0" y2="0">
                    <stop offset="0" stopColor="var(--signal-emerging)" stopOpacity="0" />
                    <stop offset="1" stopColor="var(--signal-emerging)" stopOpacity="0.7" />
                  </linearGradient>
                  <linearGradient id="branchLikely" x1="0" x2="1" y1="0" y2="0">
                    <stop offset="0" stopColor="var(--accent-primary)" stopOpacity="0" />
                    <stop offset="1" stopColor="var(--accent-primary)" stopOpacity="0.9" />
                  </linearGradient>
                  <linearGradient id="branchFade" x1="0" x2="1" y1="0" y2="0">
                    <stop offset="0" stopColor="var(--text-muted)" stopOpacity="0" />
                    <stop offset="1" stopColor="var(--text-muted)" stopOpacity="0.5" />
                  </linearGradient>
                </defs>
                <path d="M 2 50 Q 40 50 60 18" fill="none" stroke="url(#branchBest)" strokeWidth="0.4" />
                <path d="M 2 50 L 60 50" fill="none" stroke="url(#branchLikely)" strokeWidth="0.5" />
                <path d="M 2 50 Q 40 50 60 82" fill="none" stroke="url(#branchFade)" strokeWidth="0.4" />
                <circle cx="2" cy="50" r="0.9" fill="var(--accent-primary)" />
              </svg>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:pl-16 items-stretch">
                {[
                  {
                    key: "best",
                    label: "Best Case",
                    color: "var(--signal-emerging)",
                    text: "This breaks into the mainstream within the week and stays relevant for a month or more.",
                  },
                  {
                    key: "likely",
                    label: "Likely Case",
                    color: "var(--accent-primary)",
                    tag: "MOST LIKELY",
                    text: "This peaks within 2 weeks, gets solid attention, then fades naturally like most trends do.",
                  },
                  {
                    key: "fade",
                    label: "Fades Fast",
                    color: "var(--text-muted)",
                    text: "This loses momentum within days and doesn't reach a wider audience.",
                  },
                ].map((o, i) => (
                  <ConsolePanel key={o.key} className="animate-fade-rise relative p-5">
                    <div style={{ animationDelay: `${i * 100}ms` }}>
                      <span
                        aria-hidden
                        className="absolute left-0 top-0 h-full w-[2px]"
                        style={{ background: o.color, boxShadow: `0 0 10px ${o.color}` }}
                      />
                      <div className="flex items-center justify-between">
                        <div className="mono-label" style={{ color: o.color }}>
                          {o.label}
                        </div>
                        {o.tag && (
                          <span
                            className="rounded-full border px-2 py-[2px] font-mono text-[9px] tracking-wider"
                            style={{
                              borderColor: `${o.color}55`,
                              color: o.color,
                              background: `${o.color}12`,
                            }}
                          >
                            {o.tag}
                          </span>
                        )}
                      </div>
                      <div className="mt-3 text-sm text-text-primary">{o.text}</div>
                    </div>
                  </ConsolePanel>
                ))}
              </div>
            </div>
          </div>

          {/* Part 3: The Brief */}
          <div className="mt-12">
            <ConsolePanel label="THE BRIEF" className="p-8">
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 rounded-inherit"
                style={{
                  boxShadow: "inset 0 0 60px rgba(99,102,241,0.12)",
                }}
              />
              <div className="relative flex flex-wrap items-center gap-3">
                <span className="mono-label">I'M A...</span>
                <div className="flex flex-wrap gap-2">
                  {personaKeys.map((k) => {
                    const active = selectedPersona === k;
                    return (
                      <button
                        key={k}
                        onClick={() => setSelectedPersona(k)}
                        className="rounded-full border px-3 py-1 text-xs transition-colors"
                        style={{
                          borderColor: active ? "var(--accent-primary)" : "var(--border)",
                          background: active ? "rgba(99,102,241,0.14)" : "transparent",
                          color: active ? "var(--text-primary)" : "var(--text-secondary)",
                          boxShadow: active ? "0 0 12px rgba(99,102,241,0.35)" : "none",
                        }}
                      >
                        {k}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="relative mt-6">
                <div className="mono-label">SUGGESTED ACTIONS</div>
                <ul className="mt-3 flex flex-col gap-2">
                  {briefs[selectedPersona].map((line, i) => (
                    <li key={i} className="flex gap-3 text-sm text-text-primary">
                      <span
                        aria-hidden
                        className="mt-2 h-1.5 w-1.5 flex-shrink-0 rounded-full"
                        style={{
                          background: "var(--accent-primary)",
                          boxShadow: "0 0 8px var(--accent-primary)",
                        }}
                      />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </ConsolePanel>
          </div>
        </div>

        {/* Anomaly / alerts list */}
        {anomalies.length > 0 && (
          <div className="mt-10">
            <div className="mono-label">ALERT MATRIX LOGS</div>
            <div className="mt-3 flex flex-col gap-2">
              {anomalies.map((a: any, i: number) => (
                <div
                  key={i}
                  className="rounded-lg border border-red-500/20 bg-red-950/10 p-4 font-mono text-xs flex justify-between items-center"
                >
                  <div>
                    <span className="text-red-400 font-bold">
                      {(a.anomaly_type || "anomaly").toUpperCase()}
                    </span>{" "}
                    - Observed: {a.observed_value} vs Baseline: {a.baseline_value}
                  </div>
                  <div className="text-text-muted">
                    {a.detected_at
                      ? new Date(a.detected_at).toLocaleString()
                      : new Date().toLocaleTimeString()}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

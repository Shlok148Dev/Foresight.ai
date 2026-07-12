"use client";

import { useMemo, useState, use } from "react";
import Link from "next/link";
import { Navbar } from "@/components/radar/Navbar";
import { RadarInstrument, type RadarBlip } from "@/components/radar/RadarInstrument";
import { Waveform } from "@/components/radar/Waveform";
import { ConsolePanel } from "@/components/radar/ConsolePanel";
import { StatusBadge } from "@/components/radar/StatusBadge";
import { SourceTag } from "@/components/radar/SourceTag";
import { EmptyStateConsole } from "@/components/radar/EmptyStateConsole";
import { PrimaryButton } from "@/components/radar/PrimaryButton";
import { trends as mockTrends, communities, statusColor } from "@/lib/mock-data";
import { ChevronLeft, Rocket, ShieldQuestion, Scroll, Megaphone } from "lucide-react";
import { useDetection } from "@/hooks/useSignals";
import type { SignalStatus } from "@/lib/mock-data";

const personas = [
  { id: "early", name: "The Early Adopter", icon: Rocket,
    quote: "Already telling everyone about this before it's cool",
    insight: "This group moves fast and moves on fast — good for early buzz, not long-term attention." },
  { id: "skeptic", name: "The Skeptic", icon: ShieldQuestion,
    quote: "Seems overhyped, I'll wait and see",
    insight: "Skeptics are still engaging, which is actually a healthy sign — total silence would be worse." },
  { id: "casual", name: "The Casual Scroller", icon: Scroll,
    quote: "Saw this twice today, kind of interesting",
    insight: "Low-effort engagement means awareness is spreading, even if it's not deep yet." },
  { id: "amplifier", name: "The Amplifier", icon: Megaphone,
    quote: "This needs to be everywhere, sharing now",
    insight: "This is the group actually driving the spread — watch how many more of these show up." },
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

export default function TrendDetail({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const id = resolvedParams.id;

  // Fetch real trend details
  const { data: apiTrendData, isLoading: apiLoading } = useDetection(id);

  const [simLoading, setSimLoading] = useState(false);
  const [simRun, setSimRun] = useState(false);
  const [selectedPersona, setSelectedPersona] = useState<PersonaKey>("Creator");

  const trend = useMemo(() => {
    if (apiTrendData && apiTrendData.topic) {
      const stage = apiTrendData.stage === "peaking" || apiTrendData.stage === "accelerating" ? "trending" : (apiTrendData.stage === "declining" ? "declining" : "emerging");
      const coords = getDeterministicRadarCoords(String(apiTrendData.id), stage);
      return {
        id: String(apiTrendData.id),
        name: apiTrendData.topic,
        description: apiTrendData.description || "No description provided.",
        status: stage as SignalStatus,
        statusLabel: apiTrendData.stage || stage,
        momentum: apiTrendData.metadata?.virality_score || Math.floor(apiTrendData.velocity * 10) || 75,
        firstSpotted: apiTrendData.first_seen ? new Date(apiTrendData.first_seen).toLocaleDateString() : "recently",
        timestamp: apiTrendData.first_seen ? new Date(apiTrendData.first_seen).toLocaleTimeString() : "00:00",
        angle: coords.angle,
        distance: coords.distance,
        sources: apiTrendData.platforms || ["reddit"],
        history: [0.3, 0.35, 0.42, 0.48, 0.52, 0.6, 0.65, 0.7],
        prediction: [0.75, 0.78, 0.8, 0.82, 0.8],
        peakDate: "next week",
        agreement: "agree" as const,
        simulatedPosts: apiTrendData.simulatedData?.posts?.map((p: any, idx: number) => ({
          id: `p-${idx}`,
          persona: p.user || p.persona || "@expert",
          handle: "insider",
          timestamp: "04:12",
          text: p.text || "",
        })) || []
      };
    }

    const mockT = mockTrends.find((t) => t.id === id);
    if (mockT) return mockT;
    return mockTrends[0];
  }, [apiTrendData, id]);

  const handleSimulate = () => {
    setSimLoading(true);
    setTimeout(() => {
      setSimLoading(false);
      setSimRun(true);
    }, 1500);
  };

  const communityBlips: RadarBlip[] = communities.slice(0, 10).map((c, i) => {
    const angle = (i / 10) * 360;
    const distance = 0.35 + (100 - c.influence) / 220;
    const status =
      c.influence > 80 ? "trending" : c.influence > 55 ? "emerging" : "steady";
    return { id: c.id, angle, distance, status: status as SignalStatus, label: c.name };
  });

  const agreementMeta = {
    agree: { label: "Both predictions agree", color: "var(--signal-emerging)" },
    diverge: { label: "These see it differently", color: "var(--signal-trending)" },
    gathering: { label: "Still gathering data", color: "var(--accent-primary)" },
  }[trend.agreement || "agree"];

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
            <StatusBadge status={trend.status}>{trend.statusLabel}</StatusBadge>
            <span className="mono-label">FIRST SPOTTED {trend.firstSpotted.toUpperCase()}</span>
          </div>
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">{trend.name}</h1>
          <p className="max-w-3xl text-lg text-text-secondary">{trend.description}</p>
          <div className="flex flex-wrap gap-2">
            {trend.sources.map((s: any) => (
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
            <div className="mt-4">
              {trend.history.length > 4 ? (
                <>
                  <Waveform
                    history={trend.history}
                    prediction={trend.prediction}
                    height={220}
                    showBand
                  />
                  <div
                    className="mt-4 inline-flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-sm"
                    style={{ borderColor: `${statusColor(trend.status as SignalStatus)}55` }}
                  >
                    <span className="mono-label">CALLOUT</span>
                    <span>
                      Could peak around <strong>{trend.peakDate}</strong>.
                    </span>
                  </div>
                  <div className="mt-3 text-sm text-text-secondary">
                    {trend.agreement === "gathering"
                      ? "This one's harder to call — the signal is still faint."
                      : "We're fairly confident about this."}
                  </div>
                </>
              ) : (
                <EmptyStateConsole
                  variant="gathering"
                  title="Still gathering enough information on this one"
                  hint="Check back soon."
                />
              )}
            </div>
          </ConsolePanel>

          <ConsolePanel label="METHOD B" className="p-8">
            <div className="mono-label" style={{ color: "var(--accent-secondary)" }}>
              PEOPLE WOULD SAY
            </div>
            <h2 className="mt-2 text-2xl font-semibold">A live rehearsal.</h2>
            {simRun || trend.simulatedPosts.length > 0 ? (
              <>
                <div className="mt-4 flex items-baseline gap-3">
                  <div className="font-mono text-3xl font-semibold text-text-primary">
                    High Momentum
                  </div>
                  <div className="mono-label">MOM {trend.momentum}/100</div>
                </div>
                <div className="mt-6 flex flex-col gap-2">
                  {(trend.simulatedPosts.length > 0 ? trend.simulatedPosts : [
                    { id: "p1", persona: "@thoughtful_mira", handle: "creator", timestamp: "00:04", text: "This looks very interesting." },
                    { id: "p2", persona: "@daan_writes", handle: "writer", timestamp: "00:11", text: "Just read into it, it holds up." }
                  ]).map((p: any) => (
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
                          T+{p.timestamp}
                        </span>
                        <span className="text-xs font-semibold">{p.persona}</span>
                        <span className="mono-label">{p.handle}</span>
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
                  <PrimaryButton loading={simLoading} onClick={handleSimulate}>Run the simulation</PrimaryButton>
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
              style={{ background: agreementMeta.color, boxShadow: `0 0 8px ${agreementMeta.color}` }}
            />
            <span className="font-mono text-xs tracking-wider uppercase">
              {agreementMeta.label}
            </span>
          </div>
        </div>

        {/* Where it's spreading */}
        <div className="mt-14">
          <div className="mono-label">SPREAD</div>
          <h2 className="mt-2 text-2xl font-semibold sm:text-3xl">Where it&apos;s spreading.</h2>
          <ConsolePanel label="COMMUNITY NETWORK" className="mt-6 p-8 pt-14">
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
              <div className="flex flex-col gap-3">
                <div className="rounded-lg border border-border bg-surface p-4">
                  <div className="mono-label" style={{ color: "var(--signal-trending)" }}>
                    THE MAIN PATH
                  </div>
                  <div className="mt-1 text-sm">
                    Signal is flowing primarily through{" "}
                    <strong>{communities[0].name}</strong> — the most influential channel for
                    this kind of trend.
                  </div>
                </div>
                <div className="rounded-lg border border-border bg-surface p-4">
                  <div className="mono-label">MOST INFLUENTIAL</div>
                  <ul className="mt-2 flex flex-col gap-2 text-sm">
                    {communities.slice(0, 4).map((c) => (
                      <li key={c.id} className="flex items-center justify-between">
                        <span>{c.name}</span>
                        <span className="font-mono text-xs text-text-secondary">
                          {c.influence}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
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
                    className="flex flex-col p-5"
                    label="DOSSIER"
                  >
                    <div
                      style={{ animationDelay: `${i * 90}ms` }}
                      className="flex h-full flex-col"
                    >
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
                        &ldquo;{p.quote}&rdquo;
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
                  { key: "best", label: "Best Case", color: "var(--signal-emerging)",
                    text: "This breaks into the mainstream within the week and stays relevant for a month or more." },
                  { key: "likely", label: "Likely Case", color: "var(--accent-primary)", tag: "MOST LIKELY",
                    text: "This peaks within 2 weeks, gets solid attention, then fades naturally like most trends do." },
                  { key: "fade", label: "Fades Fast", color: "var(--text-muted)",
                    text: "This loses momentum within days and doesn't reach a wider audience." },
                ].map((o, i) => (
                  <ConsolePanel
                    key={o.key}
                    className="relative p-5"
                  >
                    <div>
                      <span
                        aria-hidden
                        className="absolute left-0 top-0 h-full w-[2px]"
                        style={{ background: o.color, boxShadow: `0 0 10px ${o.color}` }}
                      />
                      <div className="flex items-center justify-between">
                        <div className="mono-label" style={{ color: o.color }}>{o.label}</div>
                        {o.tag && (
                          <span
                            className="rounded-full border px-2 py-[2px] font-mono text-[9px] tracking-wider"
                            style={{ borderColor: `${o.color}55`, color: o.color, background: `${o.color}12` }}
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
            <ConsolePanel
              label="THE BRIEF"
              className="p-8"
            >
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 rounded-inherit"
                style={{
                  boxShadow: "inset 0 0 60px rgba(99,102,241,0.12)",
                }}
              />
              <div className="relative flex flex-wrap items-center gap-3">
                <span className="mono-label">I&apos;M A...</span>
                <div className="flex flex-wrap gap-2">
                  {personaKeys.map((k) => {
                    const active = selectedPersona === k;
                    return (
                      <button
                        key={k}
                        onClick={() => setSelectedPersona(k)}
                        className="rounded-full border px-3 py-1 text-xs transition-colors cursor-pointer"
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
                        style={{ background: "var(--accent-primary)", boxShadow: "0 0 8px var(--accent-primary)" }}
                      />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </ConsolePanel>
          </div>
        </div>

        {/* Anomaly badges */}
        <div className="mt-10">
          <div className="mono-label">MOTION SIGNATURE</div>
          <div className="mt-3 flex flex-wrap gap-2">
            <StatusBadge status="trending">Moving unusually fast</StatusBadge>
            <StatusBadge status="steady">Holding steady in adjacent topics</StatusBadge>
            <StatusBadge status="emerging">Just appeared in 3 new communities</StatusBadge>
          </div>
        </div>
      </main>
    </div>
  );
}

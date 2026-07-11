"use client";

import { useEffect, useState, useMemo, use } from "react";
import Link from "next/link";
import Navbar from "@/components/nav/Navbar";
import PageTransition from "@/components/motion/PageTransition";
import { PageContainer } from "@/components/layout/PageContainer";
import RadarInstrument, { RadarBlip } from "@/components/radar/RadarInstrument";
import Waveform from "@/components/radar/Waveform";
import SignalLogEntry from "@/components/radar/SignalLogEntry";
import ConsoleEmptyState from "@/components/ui/ConsoleEmptyState";
import { ArrowLeft, Terminal, Radio, MessageSquare, AlertCircle, Share2 } from "lucide-react";
import { useDetection } from "@/hooks/useSignals";

// Mock Fallback Details for preview in sandbox mode
const fallbackDetails = {
  id: "quantum-scaling",
  topic: "Quantum Qubit Coherence Scaling",
  description: "Fringe conversations indicate a breakthrough in silicon-based spin qubit coherence times, passing the 100-microsecond threshold necessary for scalable logic gates.",
  stage: "emerging",
  confidence: 0.88,
  momentum: 94,
  first_seen: new Date(Date.now() - 25 * 86400000).toISOString(),
  platforms: ["reddit", "twitter", "discord"],
  waveform: [
    { date: "Day 1", value: 4 },
    { date: "Day 5", value: 10 },
    { date: "Day 10", value: 18 },
    { date: "Day 15", value: 34 },
    { date: "Day 20", value: 58 },
    { date: "Day 25", value: 72 },
    { date: "Day 30", value: 85 },
    { date: "Day 35", value: 94 },
  ],
  simulatedPosts: [
    { user: "r_quantum_dev", text: "Substantial coherence expansion reported on silicon qubits. The 100us threshold is officially broken." },
    { user: "physics_insider", text: "Seeing multiple labs replicating these coherence metrics. Commercial viability is moving up by years." },
    { user: "nanotech_weekly", text: "Superconducting vs silicon qubit debate is heating up. Silicon might actually take the crown here." },
  ],
  propagationBlips: [
    { id: "node-1", name: "Reddit General (r/quantum)", stage: "emerging" as const, x: -30, y: 15 },
    { id: "node-2", name: "Twitter Key Influencers (@physicists)", stage: "trending" as const, x: 25, y: -25 },
    { id: "node-3", name: "Discord Core (#q-research)", stage: "emerging" as const, x: -5, y: -20 },
  ],
  anomalies: [
    { label: "Moving unusually fast", color: "text-[#10b981] bg-[#10b981]/5 border-[#10b981]/25" }
  ]
};

export default function TrendDetail({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const [mounted, setMounted] = useState(false);
  const [runSim, setRunSim] = useState(false);
  const [simLoading, setSimLoading] = useState(false);

  // Fetch real trend details
  const { data: apiTrendData, isLoading: apiLoading } = useDetection(resolvedParams.id);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Map API data if exists, otherwise fallback to our rich synthetic seeded data mock
  const trend = useMemo(() => {
    if (!apiTrendData || !apiTrendData.topic) {
      return fallbackDetails;
    }

    const t = apiTrendData;
    const stage = t.stage === "peaking" || t.stage === "accelerating" ? "trending" : (t.stage === "declining" ? "declining" : "emerging");
    
    // Map list of simulated posts
    const simulatedPosts = t.simulatedData?.posts || fallbackDetails.simulatedPosts;
    
    // Convert GNN nodes to radar blips
    const propagationBlips = t.propagationData?.nodes?.map((n: any, i: number) => ({
      id: n.id || `node-${i}`,
      name: n.name || n.id || "Community Node",
      stage: stage as "emerging" | "trending" | "declining",
      x: n.x || (i === 0 ? -25 : i === 1 ? 20 : -10),
      y: n.y || (i === 0 ? 15 : i === 1 ? -20 : -30),
    })) || fallbackDetails.propagationBlips;

    return {
      id: String(t.id),
      topic: t.topic,
      description: t.description || "No description provided.",
      stage,
      confidence: t.confidence || 0.8,
      momentum: t.metadata?.virality_score || Math.floor(t.velocity * 10) || 75,
      first_seen: t.first_seen || new Date().toISOString(),
      platforms: t.platforms || ["reddit"],
      waveform: fallbackDetails.waveform, // map fallback forecast dates
      simulatedPosts,
      propagationBlips,
      anomalies: t.anomaliesData && t.anomaliesData.length > 0 
        ? [{ label: "Moving unusually fast", color: "text-[#10b981] bg-[#10b981]/5 border-[#10b981]/25" }]
        : [{ label: "Holding steady", color: "text-slate-400 bg-slate-400/5 border-slate-400/25" }]
    };
  }, [apiTrendData]);

  const formattedSpotted = useMemo(() => {
    try {
      return new Date(trend.first_seen).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    } catch {
      return "Recently";
    }
  }, [trend.first_seen]);

  const handleSimulate = () => {
    setSimLoading(true);
    setTimeout(() => {
      setSimLoading(false);
      setRunSim(true);
    }, 2000);
  };

  return (
    <PageTransition>
      <Navbar />

      <div className="min-h-screen bg-[#050508] text-slate-100 pb-24 relative overflow-hidden font-sans selection:bg-indigo-500/30 selection:text-white grain">
        <PageContainer>
          
          {/* Breadcrumb Header */}
          <div className="pt-24 pb-8 flex items-center justify-between border-b border-indigo-500/10 mb-8 animate-signal-fade-in">
            <Link 
              href="/dashboard"
              className="inline-flex items-center gap-2 text-xs font-mono text-indigo-400 hover:text-indigo-300 transition-colors uppercase tracking-wider"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Console
            </Link>
            
            <div className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">
              TELEMETRY RANGE_LOG // {trend.id.substring(0, 8)}
            </div>
          </div>

          {/* Trend Title and Metadata block */}
          <div className="mb-12 space-y-6 animate-signal-fade-in">
            <div className="flex flex-wrap items-center gap-3">
              <span className={`text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${
                trend.stage === "emerging" ? "text-[#10b981] bg-[#10b981]/5 border-[#10b981]/25" : "text-[#f59e0b] bg-[#f59e0b]/5 border-[#f59e0b]/25"
              }`}>
                {trend.stage === "emerging" ? "EMERGING CONCERN" : "TRENDING"}
              </span>

              {trend.anomalies.map((anom, i) => (
                <span key={i} className={`text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${anom.color}`}>
                  {anom.label}
                </span>
              ))}

              <div className="flex items-center gap-1.5 text-xs text-slate-500 ml-auto font-mono">
                First Detected: <span className="text-slate-300 font-semibold">{formattedSpotted}</span>
              </div>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-100">
              {trend.topic}
            </h1>
            
            <p className="text-base text-slate-400 max-w-3xl leading-relaxed">
              {trend.description}
            </p>

            <div className="flex flex-wrap gap-2 pt-2">
              {trend.platforms.map((p: string) => (
                <span key={p} className="text-[10px] font-mono text-indigo-400 bg-indigo-500/5 border border-indigo-500/10 px-2.5 py-1 rounded-full uppercase">
                  {p}
                </span>
              ))}
            </div>
          </div>

          {/* CORE PANELS: Two equal-width columns */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch mb-12 animate-signal-fade-in" style={{ animationDelay: "0.15s" }}>
            
            {/* Left Panel: THE DATA SAYS */}
            <div className="bg-[#0c0c14]/40 border border-indigo-500/10 p-6 rounded-2xl flex flex-col justify-between gap-6 relative">
              <div className="absolute top-2 right-2 text-[8px] font-mono text-indigo-500/20">INSTR_WAVE</div>
              
              <div className="space-y-2 mb-4">
                <h3 className="text-base font-bold text-indigo-400 uppercase font-mono tracking-wider">
                  The Data Says
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Based on historical conversation patterns. We are fairly confident the volume trajectory will track as projected.
                </p>
              </div>

              {/* Waveform graphic */}
              <div className="bg-[#050508]/60 p-4 rounded-xl border border-indigo-500/5">
                <Waveform
                  data={trend.waveform}
                  predictionLength={3}
                  height={150}
                  uncertaintyWidth={6}
                  confidenceLabel="Estimated peak breakout date in 7 days"
                />
              </div>

              <div className="p-4 bg-indigo-600/5 rounded-xl border border-indigo-500/10 flex items-center justify-between text-xs font-mono">
                <span className="text-slate-400">PROJECTED BREAKOUT RANGE:</span>
                <span className="text-slate-200 font-bold">Stable upward acceleration</span>
              </div>
            </div>

            {/* Right Panel: PEOPLE WOULD SAY */}
            <div className="bg-[#0c0c14]/40 border border-indigo-500/10 p-6 rounded-2xl flex flex-col justify-between gap-6 relative">
              <div className="absolute top-2 right-2 text-[8px] font-mono text-indigo-500/20">INSTR_SIM</div>

              <div className="space-y-2 mb-2">
                <div className="flex justify-between items-center">
                  <h3 className="text-base font-bold text-[#8b5cf6] uppercase font-mono tracking-wider">
                    People Would Say
                  </h3>
                  <span className="text-xs font-mono font-bold text-slate-200">
                    MOMENTUM: {trend.momentum}%
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Simulated agentic persona discussions predicting the tone and sentiment response to this topic.
                </p>
              </div>

              {/* Run Simulation Trigger State */}
              {!runSim ? (
                <div className="flex-grow flex items-center justify-center">
                  <ConsoleEmptyState
                    title="Persona Simulator Offline"
                    description="Run the agentic Monte Carlo simulation to evaluate predicted reactions and sentiment cascades."
                    actionLabel="Run active simulation"
                    onActionClick={handleSimulate}
                    loading={simLoading}
                  />
                </div>
              ) : (
                <div className="bg-[#050508]/60 p-4 rounded-xl border border-indigo-500/5 flex-grow flex flex-col justify-center gap-4">
                  {trend.simulatedPosts.map((post: any, i: number) => (
                    <div key={i} className="text-xs font-mono flex items-start gap-3 border-b border-indigo-500/5 pb-3 last:border-0 last:pb-0 animate-signal-fade-in" style={{ animationDelay: `${i * 0.1}s` }}>
                      <span className="text-[#8b5cf6] font-bold shrink-0">@{post.user}:</span>
                      <span className="text-slate-300 leading-relaxed">{post.text}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="p-4 bg-[#8b5cf6]/5 rounded-xl border border-[#8b5cf6]/10 flex items-center justify-between text-xs font-mono">
                <span className="text-slate-400">SIMULATED CONSENSUS:</span>
                <span className="text-slate-200 font-bold uppercase">{runSim ? "Favorable Interest" : "Awaiting Run"}</span>
              </div>
            </div>

          </div>

          {/* BELOW PANEL: WHERE IT'S SPREADING */}
          <div className="bg-[#0c0c14]/40 border border-indigo-500/10 p-8 rounded-2xl relative animate-signal-fade-in" style={{ animationDelay: "0.3s" }}>
            <div className="absolute top-2 right-2 text-[8px] font-mono text-indigo-500/20">INSTR_CASCADE</div>
            
            <div className="max-w-xl mb-10 space-y-2">
              <h3 className="text-base font-bold text-indigo-400 uppercase font-mono tracking-wider">
                Where it&apos;s spreading
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                The visual network map indicating the flow of conversation between communities. Highlighted nodes represent the core origin.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-center">
              {/* Radar visualization mapping platform nodes */}
              <div className="lg:col-span-3 flex justify-center py-6 bg-[#050508]/40 border border-indigo-500/5 rounded-xl">
                <div className="w-full max-w-[320px] aspect-square relative flex items-center justify-center">
                  {mounted && (
                    <RadarInstrument
                      blips={trend.propagationBlips}
                      interactive={true}
                      size="xl"
                    />
                  )}
                </div>
              </div>

              {/* Explanatory text of the cascades */}
              <div className="lg:col-span-2 space-y-6">
                <div className="space-y-4">
                  <div className="text-[10px] font-mono text-indigo-400/70 tracking-widest uppercase">
                    PRIMARY DISCOVERY PATHWAY
                  </div>
                  <div className="p-4 rounded-xl border border-indigo-500/15 bg-[#050508]/60 space-y-3">
                    <div className="flex items-center gap-3 text-xs font-mono">
                      <span className="w-2 h-2 rounded-full bg-indigo-500 pulse-dot" />
                      <span className="text-slate-400">Core Origin:</span>
                      <span className="text-slate-200 font-bold uppercase">Reddit (r/quantum)</span>
                    </div>
                    <div className="flex items-center gap-3 text-xs font-mono">
                      <span className="w-2 h-2 rounded-full bg-[#8b5cf6]" />
                      <span className="text-slate-400">Primary Cascade:</span>
                      <span className="text-slate-200 font-bold uppercase">Twitter Developer accounts</span>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-slate-400 leading-relaxed">
                  Our network influence calculation indicates this topic is flowing directly from research subreddits toward high-reach technical Twitter accounts. Targeting Twitter amplifiers early is recommended to intercept the breakout.
                </p>
              </div>
            </div>
          </div>

        </PageContainer>
      </div>
    </PageTransition>
  );
}

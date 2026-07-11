"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import Navbar from "@/components/nav/Navbar";
import PageTransition from "@/components/motion/PageTransition";
import { PageContainer } from "@/components/layout/PageContainer";
import RadarInstrument, { RadarBlip } from "@/components/radar/RadarInstrument";
import SignalLogEntry from "@/components/radar/SignalLogEntry";
import Waveform from "@/components/radar/Waveform";
import { ArrowRight, Terminal, Eye, Sparkles, Radio, CheckCircle } from "lucide-react";

// Mock signal blips for the massive hero radar background
const heroBlips: RadarBlip[] = [
  { id: "h-1", name: "Next-Gen Solid State Batteries", stage: "emerging", x: -28, y: 18, momentum: 89 },
  { id: "h-2", name: "AI Agent Local Orchestrators", stage: "trending", x: 38, y: 22, momentum: 94 },
  { id: "h-3", name: "Decentralized Grid Markets", stage: "emerging", x: -15, y: -30, momentum: 78 },
  { id: "h-4", name: "Silicon Carbide Power Chips", stage: "trending", x: 12, y: -18, momentum: 86 },
  { id: "h-5", name: "Open Source LLM Compilers", stage: "emerging", x: -40, y: -10, momentum: 82 },
  { id: "h-6", name: "Vibe Coding Developer Backlash", stage: "trending", x: 25, y: -35, momentum: 91 },
  { id: "h-7", name: "Neuromorphic Sensor Hubs", stage: "emerging", x: 30, y: 5, momentum: 76 },
  { id: "h-8", name: "Bio-Synthetic Leather Adoption", stage: "declining", x: -10, y: 40, momentum: 62 },
  { id: "h-9", name: "Zero-Knowledge Hardware Blocks", stage: "emerging", x: 5, y: 32, momentum: 85 },
  { id: "h-10", name: "Niche Audio Networking Protocols", stage: "trending", x: -35, y: -25, momentum: 88 },
];

// Interactive Demo list items (live console section)
const demoTrends = [
  {
    id: "demo-1",
    name: "Quantum Qubit Coherence Scaling",
    stage: "emerging" as const,
    timestamp: new Date().toISOString(),
    momentum: 94,
    x: 25,
    y: 20,
    waveform: [
      { date: "Day 1", value: 5 },
      { date: "Day 5", value: 12 },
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
      { user: "nanotech_weekly", text: "Superconducting vs silicon qubit debate is heatting up. Silicon might actually take the crown here." },
    ]
  },
  {
    id: "demo-2",
    name: "Autonomous Spatial Navigation",
    stage: "trending" as const,
    timestamp: new Date(Date.now() - 3600000).toISOString(),
    momentum: 88,
    x: -30,
    y: 15,
    waveform: [
      { date: "Day 1", value: 10 },
      { date: "Day 5", value: 15 },
      { date: "Day 10", value: 28 },
      { date: "Day 15", value: 45 },
      { date: "Day 20", value: 68 },
      { date: "Day 25", value: 82 },
      { date: "Day 30", value: 88 },
      { date: "Day 35", value: 86 },
    ],
    simulatedPosts: [
      { user: "robotics_hq", text: "Vslam algorithms running locally on ultra-low power chips are showing promising benchmarks." },
      { user: "drone_builder", text: "Tested the new micro-navigation stack in dense forest today. Zero drift. Insane output." },
    ]
  },
  {
    id: "demo-3",
    name: "AI Compiler Optimization Layers",
    stage: "emerging" as const,
    timestamp: new Date(Date.now() - 7200000).toISOString(),
    momentum: 81,
    x: -15,
    y: -25,
    waveform: [
      { date: "Day 1", value: 2 },
      { date: "Day 5", value: 8 },
      { date: "Day 10", value: 14 },
      { date: "Day 15", value: 22 },
      { date: "Day 20", value: 40 },
      { date: "Day 25", value: 55 },
      { date: "Day 30", value: 68 },
      { date: "Day 35", value: 81 },
    ],
    simulatedPosts: [
      { user: "compiler_geek", text: "Merging runtime compiler optimizations directly into LLM models is achieving 4x execution speedups." },
    ]
  },
  {
    id: "demo-4",
    name: "Sodium-Ion Cathode Upgrades",
    stage: "emerging" as const,
    timestamp: new Date(Date.now() - 10800000).toISOString(),
    momentum: 74,
    x: 35,
    y: -15,
    waveform: [
      { date: "Day 1", value: 8 },
      { date: "Day 5", value: 12 },
      { date: "Day 10", value: 18 },
      { date: "Day 15", value: 26 },
      { date: "Day 20", value: 38 },
      { date: "Day 25", value: 50 },
      { date: "Day 30", value: 65 },
      { date: "Day 35", value: 74 },
    ],
    simulatedPosts: [
      { user: "battery_chemist", text: "Replacing traditional lithium structure with layered transition metals is yielding 200Wh/kg sodium cells." },
    ]
  }
];

export default function Home() {
  const [mounted, setMounted] = useState(false);
  const [selectedDemoId, setSelectedDemoId] = useState(demoTrends[0].id);

  useEffect(() => {
    setMounted(true);
  }, []);

  const activeTrend = useMemo(() => {
    return demoTrends.find(t => t.id === selectedDemoId) || demoTrends[0];
  }, [selectedDemoId]);

  return (
    <PageTransition>
      <Navbar />

      <div className="min-h-screen bg-[#050508] text-slate-100 relative overflow-hidden font-sans selection:bg-indigo-500/30 selection:text-white grain">
        
        {/* SECTION 1 — HERO */}
        <section className="relative min-h-screen flex items-center justify-center z-10 overflow-hidden py-32 border-b border-indigo-500/5">
          {/* Concentric Grid lines and Glow */}
          <div className="absolute inset-0 grid-bg opacity-15 pointer-events-none" />
          <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-indigo-600/5 rounded-full blur-[140px] pointer-events-none" />
          <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-purple-600/5 rounded-full blur-[140px] pointer-events-none" />

          {/* Enormous Background Radar Console */}
          <div className="absolute inset-0 flex items-center justify-center opacity-[0.25] pointer-events-none z-0">
            {mounted && (
              <RadarInstrument
                blips={heroBlips}
                interactive={false}
                size="xl"
              />
            )}
          </div>

          <PageContainer>
            <div className="max-w-3xl mx-auto text-center flex flex-col items-center gap-8 relative z-10">
              {/* Eyebrow */}
              <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-indigo-500/5 border border-indigo-500/10 font-mono text-[10px] uppercase tracking-[0.2em] text-indigo-400">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 pulse-dot" />
                Scanning 50+ signal streams
                <span className="w-1 h-3 bg-indigo-400/50 animate-pulse" />
              </div>

              {/* Headline */}
              <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-[1.1] text-slate-100">
                Know what&apos;s next <br />
                <span className="bg-gradient-to-r from-indigo-400 via-violet-400 to-indigo-300 bg-clip-text text-transparent">
                  before everyone else does.
                </span>
              </h1>

              {/* Subheading */}
              <p className="text-base sm:text-lg text-slate-400 max-w-xl leading-relaxed">
                We watch what&apos;s happening across the internet right now and catch what&apos;s about to blow up — usually 1 to 3 weeks before everyone else notices.
              </p>

              {/* Call to Actions */}
              <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
                <Link
                  href="/dashboard"
                  className="px-8 py-3.5 rounded-xl bg-indigo-600 text-white font-mono text-sm font-semibold tracking-wider hover:bg-indigo-500 transition-all duration-300 shadow-lg shadow-indigo-600/20 text-center flex items-center justify-center gap-2 group cursor-pointer"
                >
                  Start detecting trends
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Link>
                <a
                  href="#pipeline"
                  className="px-8 py-3.5 rounded-xl bg-[#0c0c14]/80 border border-indigo-500/15 text-slate-300 font-mono text-sm font-semibold tracking-wider hover:bg-[#12121e] hover:border-indigo-500/35 transition-all duration-300 text-center cursor-pointer"
                >
                  See how it works
                </a>
              </div>

              {/* Source List */}
              <div className="mt-8 border-t border-indigo-500/10 pt-6 w-full max-w-lg flex flex-col items-center gap-2">
                <span className="text-[10px] font-mono text-indigo-400/55 uppercase tracking-[0.25em]">
                  TRACKING CHANNELS
                </span>
                <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-mono text-slate-500 font-medium">
                  <span>Reddit</span>
                  <span>Twitter</span>
                  <span>YouTube</span>
                  <span>HackerNews</span>
                  <span>Discord</span>
                  <span>TikTok</span>
                </div>
              </div>
            </div>
          </PageContainer>
        </section>

        {/* SECTION 2 — HOW IT WORKS */}
        <section id="pipeline" className="py-24 md:py-32 border-b border-indigo-500/5 bg-[#07070c]/50 relative">
          <PageContainer>
            <div className="max-w-2xl mb-16">
              <span className="text-[10px] font-mono text-indigo-400 font-bold uppercase tracking-[0.25em] block mb-3">
                THE PROCESS
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-100 tracking-tight">
                From first signal to early warning.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
              {/* Step 1 */}
              <div className="bg-[#0c0c14]/40 border border-indigo-500/10 p-8 rounded-2xl flex flex-col gap-6 relative group hover:border-indigo-500/20 transition-all duration-300">
                <div className="absolute top-2 right-2 text-[8px] font-mono text-indigo-500/20">STEP_01</div>
                
                {/* Visual Icon Concept: Tiny Radar sweep */}
                <div className="w-12 h-12 rounded-xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 relative overflow-hidden">
                  <div className="w-6 h-6 rounded-full border border-indigo-500/20 flex items-center justify-center">
                    <div className="w-3 h-3 rounded-full border border-indigo-500/30" />
                  </div>
                  <div className="absolute inset-0 bg-[conic-gradient(from_0deg,transparent_270deg,rgba(99,102,241,0.3)_360deg)] animate-radar-sweep" />
                </div>

                <div className="space-y-2">
                  <h3 className="text-base font-bold text-slate-100">We&apos;re always watching</h3>
                  <p className="text-sm text-slate-400 leading-relaxed">
                    Reddit, Twitter, YouTube, and more — scanned constantly so you don&apos;t have to monitor the fringes yourself.
                  </p>
                </div>
              </div>

              {/* Step 2 */}
              <div className="bg-[#0c0c14]/40 border border-indigo-500/10 p-8 rounded-2xl flex flex-col gap-6 relative group hover:border-indigo-500/20 transition-all duration-300">
                <div className="absolute top-2 right-2 text-[8px] font-mono text-indigo-500/20">STEP_02</div>

                {/* Visual Icon Concept: Tiny building Waveform */}
                <div className="w-12 h-12 rounded-xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 relative overflow-hidden">
                  <svg width="24" height="12" viewBox="0 0 24 12" className="stroke-indigo-400 fill-none" strokeWidth="1.5">
                    <path d="M1 6 Q6 1 12 11 T23 6" className="animate-pulse" />
                  </svg>
                </div>

                <div className="space-y-2">
                  <h3 className="text-base font-bold text-slate-100">We predict what happens</h3>
                  <p className="text-sm text-slate-400 leading-relaxed">
                    Using several independent ways of reading the data, we calculate how big this could get, and when breakout occurs.
                  </p>
                </div>
              </div>

              {/* Step 3 */}
              <div className="bg-[#0c0c14]/40 border border-indigo-500/10 p-8 rounded-2xl flex flex-col gap-6 relative group hover:border-indigo-500/20 transition-all duration-300">
                <div className="absolute top-2 right-2 text-[8px] font-mono text-indigo-500/20">STEP_03</div>

                {/* Visual Icon Concept: Tiny GNN cluster */}
                <div className="w-12 h-12 rounded-xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 relative">
                  <div className="w-2 h-2 rounded-full bg-indigo-400 absolute top-2 left-2" />
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 absolute bottom-3 left-4 animate-ping" />
                  <div className="w-2 h-2 rounded-full bg-indigo-400 absolute bottom-2 right-3" />
                  <svg width="20" height="20" viewBox="0 0 20 20" className="stroke-indigo-400/40 stroke-[0.75] fill-none absolute inset-2">
                    <line x1="2" y1="2" x2="12" y2="10" />
                    <line x1="12" y1="10" x2="16" y2="14" />
                  </svg>
                </div>

                <div className="space-y-2">
                  <h3 className="text-base font-bold text-slate-100">We simulate the internet&apos;s reaction</h3>
                  <p className="text-sm text-slate-400 leading-relaxed">
                    We run a live simulation of how real people will talk about and react to this — giving you a second opinion, built differently.
                  </p>
                </div>
              </div>
            </div>
          </PageContainer>
        </section>

        {/* SECTION 3 — LIVE CONSOLE (INTERACTIVE CENTERPIECE) */}
        <section id="demo" className="py-24 md:py-32 border-b border-indigo-500/5 relative bg-[#050508]">
          <PageContainer>
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12 gap-4">
              <div>
                <span className="text-[10px] font-mono text-indigo-400 font-bold uppercase tracking-[0.25em] block mb-3">
                  INTERACTIVE DETECTOR
                </span>
                <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-100 tracking-tight">
                  Live Signal Log
                </h2>
              </div>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0c0c14] border border-emerald-500/20 text-emerald-400 font-mono text-[10px] tracking-wider uppercase">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 pulse-dot" />
                DEMO MODE ACTIVE
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-start">
              {/* Left Log List (40%) */}
              <div className="lg:col-span-2 space-y-4 max-h-[500px] overflow-y-auto pr-2">
                {demoTrends.map((trend, idx) => (
                  <SignalLogEntry
                    key={trend.id}
                    index={idx}
                    name={trend.name}
                    stage={trend.stage}
                    timestamp={trend.timestamp}
                    momentum={trend.momentum}
                    isSelected={selectedDemoId === trend.id}
                    onClick={() => setSelectedDemoId(trend.id)}
                  />
                ))}
              </div>

              {/* Right Radar Viewer (60%) */}
              <div className="lg:col-span-3 flex flex-col items-center justify-center p-8 bg-[#0c0c14]/40 border border-indigo-500/10 rounded-2xl relative h-[500px]">
                {/* Console Chrome info */}
                <div className="absolute top-4 left-4 text-[9px] font-mono text-indigo-400/50 uppercase tracking-widest">
                  TRACKING AREA // SECTOR_G12
                </div>
                <div className="absolute top-4 right-4 text-[9px] font-mono text-indigo-400/50 uppercase tracking-widest">
                  COORDS: 42.10N / 87.52W
                </div>

                <div className="w-full max-w-[380px] aspect-square flex items-center justify-center relative">
                  {mounted && (
                    <RadarInstrument
                      blips={demoTrends.map(d => ({
                        id: d.id,
                        name: d.name,
                        stage: d.stage,
                        x: d.x,
                        y: d.y,
                        momentum: d.momentum,
                      }))}
                      selectedId={selectedDemoId}
                      onBlipClick={(b) => setSelectedDemoId(b.id)}
                      size="xl"
                    />
                  )}
                </div>

                <div className="mt-6 text-center text-xs font-mono text-slate-500">
                  Click log entries or radar blips to target specific signal telemetry
                </div>
              </div>
            </div>
          </PageContainer>
        </section>

        {/* SECTION 4 — DUAL PREDICTION SECTION */}
        <section className="py-24 md:py-32 border-b border-indigo-500/5 bg-[#07070c]/50 relative">
          <PageContainer>
            <div className="text-center max-w-2xl mx-auto mb-16 space-y-4">
              <span className="text-[10px] font-mono text-indigo-400 font-bold uppercase tracking-[0.25em]">
                TWO WAYS OF SEEING THE FUTURE
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-100 tracking-tight">
                We never rely on just one method.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl mx-auto items-stretch mb-12">
              {/* Prediction Card 1 */}
              <div className="bg-[#0c0c14]/60 border border-indigo-500/10 p-8 rounded-2xl flex flex-col justify-between gap-8 hover:border-indigo-500/25 transition-all duration-300">
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-[9px] font-mono text-indigo-400 bg-indigo-500/5 px-2 py-0.5 rounded border border-indigo-500/10 tracking-widest uppercase">
                      INSTRUMENT_A
                    </span>
                    <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 pulse-dot" />
                      DATA_FEED_OK
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-100">The Data-Driven Prediction</h3>
                  <p className="text-sm text-slate-400 leading-relaxed">
                    Built from real historical patterns — how similar topics have grown and faded before, tracked, measured, and calculated.
                  </p>
                </div>

                {/* Oscilloscope Waveform visual */}
                <div className="bg-[#050508]/80 rounded-xl p-4 border border-indigo-500/5">
                  <Waveform
                    data={activeTrend.waveform}
                    predictionLength={3}
                    height={100}
                    uncertaintyWidth={8}
                    confidenceLabel="Forecast based on historic signals"
                  />
                </div>
              </div>

              {/* Prediction Card 2 */}
              <div className="bg-[#0c0c14]/60 border border-indigo-500/10 p-8 rounded-2xl flex flex-col justify-between gap-8 hover:border-indigo-500/25 transition-all duration-300">
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-[9px] font-mono text-[#8b5cf6] bg-[#8b5cf6]/5 px-2 py-0.5 rounded border border-[#8b5cf6]/10 tracking-widest uppercase">
                      INSTRUMENT_B
                    </span>
                    <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 pulse-dot" />
                      SIM_RUN_OK
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-100">The Simulated Reaction</h3>
                  <p className="text-sm text-slate-400 leading-relaxed">
                    A live simulation of how real people would actually respond, post, and discuss this topic across different communities.
                  </p>
                </div>

                {/* Simulated persona chatter visual */}
                <div className="bg-[#050508]/80 rounded-xl p-4 border border-indigo-500/5 h-[130px] overflow-hidden flex flex-col justify-center gap-3">
                  {activeTrend.simulatedPosts.map((p, i) => (
                    <div key={i} className="text-[10px] font-mono flex items-start gap-2">
                      <span className="text-[#8b5cf6] shrink-0">@{p.user}:</span>
                      <span className="text-slate-400 leading-normal truncate">{p.text}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="text-center text-xs italic text-slate-500 font-medium">
              &quot;Two completely different ways of predicting the future. We show you both, so you get the full picture.&quot;
            </div>
          </PageContainer>
        </section>

        {/* SECTION 5 — WHAT YOU ACTUALLY GET */}
        <section className="py-24 md:py-32 border-b border-indigo-500/5 bg-[#050508] relative">
          <PageContainer>
            <div className="max-w-2xl mb-16">
              <span className="text-[10px] font-mono text-indigo-400 font-bold uppercase tracking-[0.25em] block mb-3">
                PRODUCT SUMMARY
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-100 tracking-tight">
                What you actually get
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="flex items-start gap-4 p-6 bg-[#0c0c14]/40 border border-indigo-500/10 rounded-xl">
                <CheckCircle className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-slate-200">Real trends, spotted early</h4>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Not just what is already viral everywhere else. We identify patterns at the conversational fringes.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4 p-6 bg-[#0c0c14]/40 border border-indigo-500/10 rounded-xl">
                <CheckCircle className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-slate-200">Two independent predictions</h4>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Volume data trends combined with agentic simulation modeling, ensuring you&apos;re never relying on a single metric.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4 p-6 bg-[#0c0c14]/40 border border-indigo-500/10 rounded-xl">
                <CheckCircle className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-slate-200">New signals continuously</h4>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    A dynamic log that scans the internet live, rather than delivering a static PDF report that becomes stale instantly.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4 p-6 bg-[#0c0c14]/40 border border-indigo-500/10 rounded-xl">
                <CheckCircle className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-slate-200">Free to start exploring</h4>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Create a sandbox login and see real predictions for emerging topics before committing to anything.
                  </p>
                </div>
              </div>
            </div>
          </PageContainer>
        </section>

        {/* SECTION 6 — CTA FOOTER */}
        <section className="py-24 md:py-32 relative bg-[#07070b]/60 overflow-hidden border-b border-indigo-500/5">
          {/* Subtle static rings in the background */}
          <div className="absolute inset-0 flex items-center justify-center opacity-[0.04] pointer-events-none scale-150">
            <div className="w-[600px] h-[600px] rounded-full border border-indigo-500 flex items-center justify-center">
              <div className="w-[450px] h-[450px] rounded-full border border-indigo-500 flex items-center justify-center">
                <div className="w-[300px] h-[300px] rounded-full border border-indigo-500" />
              </div>
            </div>
          </div>

          <PageContainer>
            <div className="max-w-xl mx-auto text-center space-y-8 relative z-10">
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-100 tracking-tight leading-tight">
                Start detecting signals <br />before they surface.
              </h2>
              <div className="flex flex-col items-center gap-3">
                <Link
                  href="/signup"
                  className="px-8 py-3.5 rounded-xl bg-indigo-600 text-white font-mono text-sm font-semibold tracking-wider hover:bg-indigo-500 transition-all duration-300 shadow-lg shadow-indigo-600/20 cursor-pointer"
                >
                  Create your radar account
                </Link>
                <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">
                  No credit card required // Sandbox access free
                </span>
              </div>
            </div>
          </PageContainer>
        </section>

        {/* FOOTER */}
        <footer className="bg-[#050508] py-16 text-slate-500 border-t border-indigo-500/5 text-sm">
          <PageContainer>
            <div className="grid grid-cols-1 md:grid-cols-6 gap-8">
              {/* Brand and Copyright */}
              <div className="md:col-span-2 space-y-4">
                <div className="flex items-center gap-2">
                  <span className="font-mono tracking-widest text-lg font-bold text-indigo-400">
                    FORESIGHT
                  </span>
                  <div className="w-1.5 h-1.5 rounded-full bg-indigo-400 pulse-dot" />
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Predictive signal radar for early internet trend detection and cascade simulation.
                </p>
                <div className="text-xs font-mono text-slate-600">
                  © 2026 Foresight AI. All rights reserved.
                </div>
              </div>

              {/* Links columns */}
              <div className="md:col-span-1" />
              
              <div className="md:col-span-1 space-y-3">
                <div className="text-xs font-bold font-mono tracking-widest text-slate-400 uppercase">Product</div>
                <ul className="space-y-2 text-xs">
                  <li><Link href="/dashboard" className="hover:text-indigo-400 transition-colors">Console</Link></li>
                  <li><Link href="/explore" className="hover:text-indigo-400 transition-colors">Explore</Link></li>
                  <li><Link href="/api-docs" className="hover:text-indigo-400 transition-colors">API Docs</Link></li>
                </ul>
              </div>

              <div className="md:col-span-1 space-y-3">
                <div className="text-xs font-bold font-mono tracking-widest text-slate-400 uppercase">Sandbox</div>
                <ul className="space-y-2 text-xs">
                  <li><Link href="/login" className="hover:text-indigo-400 transition-colors">Login</Link></li>
                  <li><Link href="/signup" className="hover:text-indigo-400 transition-colors">Register</Link></li>
                </ul>
              </div>

              <div className="md:col-span-1 space-y-3">
                <div className="text-xs font-bold font-mono tracking-widest text-slate-400 uppercase">Github</div>
                <ul className="space-y-2 text-xs font-mono text-slate-600">
                  <li>Shlok148Dev</li>
                  <li>Foresight.ai</li>
                </ul>
              </div>
            </div>
          </PageContainer>
        </footer>

      </div>
    </PageTransition>
  );
}

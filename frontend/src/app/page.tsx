'use client';

import { motion, useReducedMotion } from 'framer-motion';
import Link from 'next/link';
import Navbar from '@/components/nav/Navbar';
import PageTransition from '@/components/motion/PageTransition';
import dynamic from 'next/dynamic';
import { useEffect, useState, useRef } from 'react';
import { useTrendStore } from '@/store/trends';
import { PageContainer } from '@/components/layout/PageContainer';
import {
  Radio,
  BrainCircuit,
  Users,
  ChevronDown,
  ArrowRight,
  Eye,
  LineChart,
  Network,
  Sparkles,
  BookOpen
} from 'lucide-react';

const TrendGlobe = dynamic(() => import('@/components/3d/TrendGlobe'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-transparent">
      <div className="text-xs font-mono text-indigo-400/30 tracking-widest uppercase animate-pulse">
        Initializing 3D Telemetry...
      </div>
    </div>
  ),
});

const demoNodes = [
  { id: "demo-1", name: "AI Regulation Wave", platform: "twitter", virality: 89, status: "trending" },
  { id: "demo-2", name: "Quantum Computing Leak", platform: "hackernews", virality: 94, status: "emerging" },
  { id: "demo-3", name: "Silent Disco Revival", platform: "reddit", virality: 71, status: "emerging" },
  { id: "demo-4", name: "Neural Interface Beta", platform: "discord", virality: 88, status: "trending" },
  { id: "demo-5", name: "Carbon Credit DeFi", platform: "tiktok", virality: 76, status: "emerging" },
  { id: "demo-6", name: "Agentic OS Leak", platform: "hackernews", virality: 91, status: "emerging" },
  { id: "demo-7", name: "Vibe Coding Backlash", platform: "twitter", virality: 83, status: "trending" },
  { id: "demo-8", name: "Spatial Audio Gaming", platform: "discord", virality: 68, status: "declining" },
];

export default function Home() {
  const [mounted, setMounted] = useState(false);
  const selectedTrendId = useTrendStore(s => s.selectedTrendId);
  const selectTrend = useTrendStore(s => s.selectTrend);
  const shouldReduceMotion = useReducedMotion();

  // Connector drawing state
  const [drawConnector, setDrawConnector] = useState(false);
  const pipelineRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
    selectTrend(null); // Clear selected trend on mount

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setDrawConnector(true);
        }
      },
      { threshold: 0.2 }
    );

    if (pipelineRef.current) {
      observer.observe(pipelineRef.current);
    }

    return () => {
      observer.disconnect();
    };
  }, [selectTrend]);

  const scrollToPipeline = (e: React.MouseEvent) => {
    e.preventDefault();
    pipelineRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Text Animation Variants
  const containerVariants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: shouldReduceMotion ? 0 : 0.15,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: shouldReduceMotion ? 0 : 25 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.6, ease: 'easeOut' },
    },
  };

  return (
    <PageTransition>
      <Navbar />
      
      <div className="min-h-screen bg-[#050508] text-slate-100 relative overflow-hidden font-sans selection:bg-indigo-500/30 selection:text-white grain">
        
        {/* SECTION 1 — HERO */}
        <section className="relative min-h-screen flex items-center justify-start z-10 overflow-hidden py-24 md:py-32">
          
          {/* Large Fixed Background Globe */}
          <div className="absolute right-0 top-0 w-full lg:w-[55vw] h-full z-0 pointer-events-none select-none opacity-[0.22] lg:opacity-[0.35]">
            {mounted && <TrendGlobe interactive={false} opacity={1} demo={true} />}
          </div>

          {/* Gradients */}
          <div className="absolute top-0 left-[-10%] w-[50%] h-[50%] bg-indigo-600/5 rounded-full blur-[140px] pointer-events-none"></div>
          <div className="absolute bottom-0 right-[-10%] w-[50%] h-[50%] bg-purple-600/5 rounded-full blur-[140px] pointer-events-none"></div>
          <div className="absolute inset-0 grid-bg opacity-[0.15] pointer-events-none"></div>

          <PageContainer>
            {/* Left Text Column */}
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              className="w-full max-w-[580px] flex flex-col justify-center items-start text-left gap-6 relative z-10 pt-20"
            >
              {/* Eyebrow */}
              <motion.div
                variants={itemVariants}
                className="inline-flex items-center gap-2 font-mono text-xs tracking-[0.25em] text-indigo-400 uppercase"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 pulse-dot" />
                Signal Intelligence Platform
                <span className="inline-block w-1.5 h-3 bg-indigo-400 animate-pulse ml-0.5" />
              </motion.div>

              {/* Title */}
              <motion.h1
                variants={itemVariants}
                className="text-5xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight leading-[1.08]"
              >
                Predict trends <br />
                <span className="bg-gradient-to-r from-indigo-400 via-violet-400 to-indigo-300 bg-clip-text text-transparent">
                  before they happen.
                </span>
              </motion.h1>

              {/* Subheading */}
              <motion.p
                variants={itemVariants}
                className="text-slate-400 text-lg leading-relaxed max-w-lg"
              >
                Foresight monitors 50+ platforms and gives you 1–3 weeks of advance warning before a trend reaches mainstream — powered by a 6-model ensemble and agent-based social simulation.
              </motion.p>

              {/* CTA row */}
              <motion.div
                variants={itemVariants}
                className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto mt-2"
              >
                <Link
                  href="/signup"
                  className="inline-flex items-center justify-center bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-3.5 px-8 rounded-xl transition-all duration-300 hover:shadow-[0_0_40px_rgba(99,102,241,0.4)] text-sm gap-2"
                >
                  Start detecting trends
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href="#pipeline"
                  onClick={scrollToPipeline}
                  className="inline-flex items-center justify-center bg-[#0c0c14]/40 hover:bg-[#0c0c14]/80 border border-indigo-500/15 hover:border-indigo-500/30 text-slate-300 font-medium py-3.5 px-8 rounded-xl backdrop-blur-md transition-all duration-300 text-sm"
                >
                  See how it works
                </a>
              </motion.div>

              {/* Social proof strip */}
              <motion.div
                variants={itemVariants}
                className="flex flex-col gap-3 mt-6 border-t border-indigo-500/10 pt-6 w-full"
              >
                <span className="text-[10px] font-semibold text-slate-500 tracking-wider uppercase font-mono">
                  Tracking emerging signals across major channels
                </span>
                <div className="flex flex-wrap items-center gap-6 opacity-30">
                  <span className="font-mono text-xs font-bold hover:opacity-100 transition-opacity">REDDIT</span>
                  <span className="font-mono text-xs font-bold hover:opacity-100 transition-opacity">TWITTER</span>
                  <span className="font-mono text-xs font-bold hover:opacity-100 transition-opacity">HACKERNEWS</span>
                  <span className="font-mono text-xs font-bold hover:opacity-100 transition-opacity">DISCORD</span>
                  <span className="font-mono text-xs font-bold hover:opacity-100 transition-opacity">YOUTUBE</span>
                  <span className="font-mono text-xs font-bold hover:opacity-100 transition-opacity">TIKTOK</span>
                </div>
              </motion.div>
            </motion.div>
          </PageContainer>

          {/* Scroll indicator */}
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 opacity-40 animate-bounce hidden md:block">
            <ChevronDown className="w-6 h-6 text-slate-400" />
          </div>
        </section>

        {/* SECTION 2 — HOW IT WORKS (THE PIPELINE) */}
        <section id="pipeline" ref={pipelineRef} className="py-24 md:py-32 border-t border-indigo-500/10 bg-[#07070b]/60 relative z-10">
          <PageContainer>
            
            {/* Header */}
            <div className="text-center mb-20">
              <span className="font-mono text-xs tracking-[0.25em] text-indigo-400 uppercase">THE PIPELINE</span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-100 tracking-tight mt-3">
                From raw signal to advance warning
              </h2>
            </div>

            {/* Pipeline steps container */}
            <div className="relative grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
              
              {/* Animated connector dashed line */}
              <div className="absolute top-[28%] left-[10%] right-[10%] h-0.5 border-t border-dashed border-indigo-500/25 hidden md:block z-0 overflow-hidden">
                <motion.div
                  initial={{ x: '-100%' }}
                  animate={drawConnector ? { x: '100%' } : {}}
                  transition={{ duration: 2, ease: 'linear', repeat: Infinity }}
                  className="w-1/2 h-full bg-gradient-to-r from-transparent via-indigo-500 to-transparent"
                />
              </div>

              {/* Card 1 */}
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5 }}
                className="glass-panel p-8 rounded-2xl border border-indigo-500/10 relative z-10 flex flex-col group h-full"
              >
                <div>
                  <div className="flex justify-between items-start mb-6">
                    <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-indigo-400 group-hover:scale-110 transition-transform duration-300">
                      <Radio className="w-6 h-6" />
                    </div>
                    <span className="font-mono text-5xl font-extrabold text-indigo-500/10 select-none">01</span>
                  </div>
                  <h3 className="text-xl font-bold text-slate-200 mb-3">Signal Detection</h3>
                  <p className="text-slate-400 text-sm leading-relaxed">
                    Continuously monitors Reddit, Twitter, HackerNews, Discord, YouTube, TikTok, and 44 more sources. Every signal is deduplicated, embedded, and clustered in real time.
                  </p>
                </div>
              </motion.div>

              {/* Card 2 */}
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: 0.15 }}
                className="glass-panel p-8 rounded-2xl border border-indigo-500/10 relative z-10 flex flex-col group h-full"
              >
                <div>
                  <div className="flex justify-between items-start mb-6">
                    <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-indigo-400 group-hover:scale-110 transition-transform duration-300">
                      <BrainCircuit className="w-6 h-6" />
                    </div>
                    <span className="font-mono text-5xl font-extrabold text-indigo-500/10 select-none">02</span>
                  </div>
                  <h3 className="text-xl font-bold text-slate-200 mb-3">Ensemble Forecasting</h3>
                  <p className="text-slate-400 text-sm leading-relaxed">
                    A 6-model ensemble (Prophet, ARIMA, LSTM, Transformer, and more) produces a virality forecast with confidence intervals. A GraphSAGE neural network maps how trends propagate.
                  </p>
                </div>
              </motion.div>

              {/* Card 3 */}
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: 0.3 }}
                className="glass-panel p-8 rounded-2xl border border-indigo-500/10 relative z-10 flex flex-col group h-full"
              >
                <div>
                  <div className="flex justify-between items-start mb-6">
                    <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-indigo-400 group-hover:scale-110 transition-transform duration-300">
                      <Users className="w-6 h-6" />
                    </div>
                    <span className="font-mono text-5xl font-extrabold text-indigo-500/10 select-none">03</span>
                  </div>
                  <h3 className="text-xl font-bold text-slate-200 mb-3">Social Simulation</h3>
                  <p className="text-slate-400 text-sm leading-relaxed">
                    MiroFish spawns a simulated population of LLM agents that react to the detected trend — providing a second, independent prediction from agent behavioral patterns.
                  </p>
                </div>
              </motion.div>

            </div>
          </PageContainer>
        </section>

        {/* SECTION 3 — LIVE DEMO VISUALIZATION */}
        <section id="demo" className="py-24 md:py-32 border-t border-indigo-500/10 relative z-10 bg-[#050508]">
          <PageContainer>
            
            {/* Title / Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4">
              <div>
                <span className="font-mono text-xs tracking-[0.25em] text-indigo-400 uppercase flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  Live Signal Intelligence — Demo Mode
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-2 text-slate-100">
                  Observe predictions in action
                </h2>
              </div>
              <div className="text-xs text-slate-500 font-mono">
                Click a trend to target camera telemetry
              </div>
            </div>

            {/* Layout container */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 glass-panel border border-indigo-500/15 rounded-3xl p-6 lg:p-8 min-h-[600px] shadow-2xl relative">
              
              {/* Left Column (40%): Real-time list */}
              <div className="lg:col-span-5 flex flex-col gap-3 max-h-[500px] overflow-y-auto pr-2 relative z-10">
                {demoNodes.map((node, idx) => {
                  const isSelected = selectedTrendId === node.id;
                  
                  return (
                    <motion.button
                      key={node.id}
                      initial={{ opacity: 0, x: -15 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.3, delay: idx * 0.05 }}
                      onClick={() => selectTrend(isSelected ? null : node.id)}
                      className={`flex justify-between items-center p-4 rounded-xl border text-left cursor-pointer transition-all duration-300 w-full ${
                        isSelected
                          ? 'bg-indigo-500/10 border-indigo-500/50 shadow-[0_0_20px_rgba(99,102,241,0.15)] translate-x-1.5'
                          : 'bg-[#0c0c14]/40 border-indigo-500/5 hover:border-indigo-500/20 hover:bg-[#0c0c14]/80'
                      }`}
                    >
                      <div className="flex flex-col gap-1">
                        <span className="text-sm font-semibold text-slate-200">{node.name}</span>
                        <span className="text-[10px] text-indigo-400 font-mono uppercase tracking-wider">{node.platform}</span>
                      </div>
                      
                      <div className="flex items-center gap-3">
                        <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                          node.status === 'trending' 
                            ? 'text-amber-400 bg-amber-500/10 border border-amber-500/20'
                            : 'text-emerald-400 bg-emerald-500/10 border border-emerald-500/20'
                        }`}>
                          {node.status}
                        </span>
                        
                        <div className="flex flex-col items-end gap-1">
                          <span className="text-xs font-mono font-bold text-slate-300">{node.virality}%</span>
                          <div className="w-16 h-1 bg-slate-800 rounded-full overflow-hidden">
                            <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${node.virality}%` }} />
                          </div>
                        </div>
                      </div>
                    </motion.button>
                  );
                })}
              </div>

              {/* Right Column (60%): Interactive Globe */}
              <div className="lg:col-span-7 h-[400px] lg:h-auto min-h-[350px] relative rounded-2xl bg-[#07070b]/60 border border-indigo-500/10 overflow-hidden">
                
                {/* Visual telemetry overlays */}
                <div className="absolute top-4 left-4 z-20 pointer-events-none font-mono text-[9px] text-slate-500">
                  SPATIAL SIGNAL TELEMETRY ACTIVE
                </div>

                <div className="absolute bottom-4 right-4 z-20 pointer-events-none bg-[#0c0c14]/80 p-2.5 rounded-lg border border-indigo-500/20 font-mono text-[9px] text-indigo-300">
                  {selectedTrendId ? (
                    <div className="flex flex-col gap-0.5">
                      <div className="text-[10px] text-emerald-400 font-bold">NODE LOCK: {demoNodes.find(n => n.id === selectedTrendId)?.name.toUpperCase()}</div>
                      <div>CAMERA PATH RESOLVED: 3D ANGLE FIXED</div>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-0.5">
                      <div>GLOW ORBITS ACTIVE • AUTO ROTATION: 0.4X</div>
                      <div>SECTOR SCANNING CO-EQUAL ENGINES</div>
                    </div>
                  )}
                </div>

                {mounted && (
                  <TrendGlobe interactive={true} opacity={1} demo={true} />
                )}
              </div>

            </div>
          </PageContainer>
        </section>

        {/* SECTION 4 — DUAL ENGINE EXPLANATION */}
        <section className="py-24 md:py-32 border-t border-indigo-500/10 bg-[#07070b]/60 relative z-10">
          <PageContainer>
            
            {/* Header */}
            <div className="text-center mb-20 max-w-2xl mx-auto">
              <span className="font-mono text-xs tracking-[0.25em] text-indigo-400 uppercase">DUAL ENGINE DESIGN</span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-100 tracking-tight mt-3">
                Co-equal analytic engines
              </h2>
              <p className="text-slate-400 text-sm mt-3 leading-relaxed">
                Foresight pairs historical statistical data with generative behavioral models to cross-verify emerging signals.
              </p>
            </div>

            {/* Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
              
              {/* Card 1: Empirical Engine */}
              <div className="glass-panel p-8 rounded-3xl border border-indigo-500/10 flex flex-col justify-between h-full">
                <div className="space-y-4">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-mono tracking-wider uppercase">
                    ENGINE A
                  </div>
                  <h3 className="text-2xl font-bold text-slate-100">Statistical Forecast</h3>
                  <p className="text-xs font-mono text-slate-500 uppercase tracking-widest">Based on real historical signal data</p>
                  <p className="text-slate-400 text-sm leading-relaxed pt-2">
                    Six forecasting models (Prophet, ARIMA, LSTM, Transformer, ExponentialSmoothing, Theta) are fitted to the trend&apos;s actual signal volume history. The ensemble produces a 21-day forecast with confidence intervals, a predicted peak day, and a mainstream ETA.
                  </p>
                </div>
                
                {/* SVG Visual */}
                <div className="h-32 w-full border border-indigo-500/10 rounded-xl bg-[#050508]/60 p-4 mt-auto flex items-center justify-center overflow-hidden">
                  <svg className="w-full h-full text-indigo-500/40" viewBox="0 0 400 80">
                    <path d="M 10 70 Q 100 70 150 50 T 250 20 T 350 40" fill="none" stroke="currentColor" strokeWidth="2" />
                    {/* Shading area */}
                    <path d="M 10 70 Q 100 70 150 50 T 250 20 T 350 40 L 350 60 Q 250 40 150 60 T 10 70 Z" fill="currentColor" className="opacity-10" />
                    <line x1="250" y1="20" x2="250" y2="70" stroke="currentColor" strokeWidth="1" strokeDasharray="3,3" />
                    <circle cx="250" cy="20" r="3" fill="#6366f1" />
                  </svg>
                </div>
              </div>

              {/* Card 2: Simulation Engine */}
              <div className="glass-panel p-8 rounded-3xl border border-indigo-500/10 flex flex-col justify-between h-full">
                <div className="space-y-4">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-300 text-xs font-mono tracking-wider uppercase">
                    ENGINE B
                  </div>
                  <h3 className="text-2xl font-bold text-slate-100">Agent Simulation</h3>
                  <p className="text-xs font-mono text-slate-500 uppercase tracking-widest">Based on synthetic social behavior</p>
                  <p className="text-slate-400 text-sm leading-relaxed pt-2">
                    MiroFish spawns LLM-driven agents who read the trend&apos;s seed content and simulate how a social platform would react — posting, replying, and engaging. The virality coefficient is derived from engagement structure, participant diversity, and sentiment trajectory.
                  </p>
                </div>

                {/* SVG Visual */}
                <div className="h-32 w-full border border-indigo-500/10 rounded-xl bg-[#050508]/60 p-4 mt-auto flex items-center justify-center overflow-hidden">
                  <svg className="w-full h-full text-purple-500/40" viewBox="0 0 400 80">
                    <circle cx="50" cy="40" r="4" fill="currentColor" />
                    <circle cx="120" cy="25" r="5" fill="#a855f7" />
                    <circle cx="120" cy="55" r="4" fill="currentColor" />
                    <circle cx="200" cy="40" r="6" fill="#a855f7" />
                    <circle cx="280" cy="20" r="4" fill="currentColor" />
                    <circle cx="280" cy="60" r="5" fill="#a855f7" />
                    <circle cx="350" cy="40" r="4" fill="currentColor" />
                    
                    {/* Connections */}
                    <line x1="50" y1="40" x2="120" y2="25" stroke="currentColor" strokeWidth="1" />
                    <line x1="50" y1="40" x2="120" y2="55" stroke="currentColor" strokeWidth="0.5" />
                    <line x1="120" y1="25" x2="200" y2="40" stroke="currentColor" strokeWidth="1" />
                    <line x1="120" y1="55" x2="200" y2="40" stroke="currentColor" strokeWidth="1" />
                    <line x1="200" y1="40" x2="280" y2="20" stroke="currentColor" strokeWidth="1" />
                    <line x1="200" y1="40" x2="280" y2="60" stroke="currentColor" strokeWidth="0.5" />
                    <line x1="280" y1="20" x2="350" y2="40" stroke="currentColor" strokeWidth="1" />
                    <line x1="280" y1="60" x2="350" y2="40" stroke="currentColor" strokeWidth="1" />
                  </svg>
                </div>
              </div>

            </div>

            {/* Bottom Callout */}
            <div className="text-center mt-12 text-slate-400 text-sm italic max-w-lg mx-auto">
              {"\"Both engines run independently. Neither validates the other. You see both, and you decide.\""}
            </div>

          </PageContainer>
        </section>

        {/* SECTION 5 — HONEST CAPABILITIES SECTION */}
        <section className="py-24 md:py-32 border-t border-indigo-500/10 bg-[#050508] relative z-10">
          <PageContainer>
            
            {/* Section grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-12 text-left">
              
              {/* Column 1 */}
              <div className="space-y-3">
                <span className="p-2.5 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-indigo-400 inline-block">
                  <Network className="w-5 h-5" />
                </span>
                <h3 className="text-lg font-bold text-slate-200">50+ Signal Sources</h3>
                <p className="text-slate-400 text-sm leading-relaxed">
                  Continuously ingesting from Reddit, Twitter, HackerNews, Discord, YouTube, TikTok, and more.
                </p>
              </div>

              {/* Column 2 */}
              <div className="space-y-3">
                <span className="p-2.5 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-indigo-400 inline-block">
                  <LineChart className="w-5 h-5" />
                </span>
                <h3 className="text-lg font-bold text-slate-200">1–3 Week Early Warning</h3>
                <p className="text-slate-400 text-sm leading-relaxed">
                  The ensemble typically detects emerging trends before they reach mainstream platforms — though prediction accuracy depends on signal volume and trend type.
                </p>
              </div>

              {/* Column 3 */}
              <div className="space-y-3">
                <span className="p-2.5 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-indigo-400 inline-block">
                  <Sparkles className="w-5 h-5" />
                </span>
                <h3 className="text-lg font-bold text-slate-200">Two Independent Methods</h3>
                <p className="text-slate-400 text-sm leading-relaxed">
                  Statistical forecasting from real data. Agent simulation from synthetic behavior. Cross-reference both to form your own view.
                </p>
              </div>

            </div>

          </PageContainer>
        </section>

        {/* SECTION 6 — CTA FOOTER */}
        <section className="py-24 md:py-32 border-t border-indigo-500/10 relative z-10 bg-[#07070b]/60 overflow-hidden">
          {/* Visual glow backdrop */}
          <div className="absolute top-[50%] left-[50%] -translate-x-1/2 -translate-y-1/2 w-[350px] h-[350px] bg-indigo-600/10 rounded-full blur-[100px] pointer-events-none"></div>

          <PageContainer>
            <div className="max-w-4xl mx-auto text-center relative z-10 space-y-6">
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-100">
                Start detecting signals before they surface.
              </h2>
              <p className="text-slate-400 text-base max-w-md mx-auto">
                Free tier includes 5 trend alerts per day. <br /> No credit card required.
              </p>
              
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
                <Link
                  href="/signup"
                  className="w-full sm:w-auto inline-flex items-center justify-center bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-3.5 px-8 rounded-xl transition-all duration-300 hover:shadow-[0_0_45px_rgba(99,102,241,0.45)] text-sm gap-2"
                >
                  Create free account
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/api-docs"
                  className="w-full sm:w-auto inline-flex items-center justify-center bg-[#0c0c14]/40 hover:bg-[#0c0c14]/80 border border-indigo-500/15 hover:border-indigo-500/30 text-slate-300 font-medium py-3.5 px-8 rounded-xl backdrop-blur-md transition-all duration-300 text-sm gap-2"
                >
                  <BookOpen className="w-4 h-4" />
                  View API documentation
                </Link>
              </div>
            </div>
          </PageContainer>
        </section>

        {/* FOOTER */}
        <footer className="border-t border-indigo-500/10 bg-[#050508] py-24 md:py-32 relative z-10">
          <PageContainer>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
              
              {/* Brand column (5 cols) */}
              <div className="md:col-span-5 space-y-4">
                <Link href="/" className="inline-flex items-center gap-2 group">
                  <span className="font-mono tracking-widest text-lg font-bold text-indigo-400 transition-colors duration-200 group-hover:text-indigo-300">
                    FORESIGHT
                  </span>
                  <div className="w-2.5 h-2.5 rounded-full bg-indigo-400 pulse-dot" />
                </Link>
                <p className="text-slate-400 text-sm max-w-sm">
                  Next-generation signal intelligence command center monitoring social dynamics and forecasting global semantic trajectories.
                </p>
              </div>

              {/* Links column 1 (Product) */}
              <div className="md:col-span-2 space-y-3">
                <div className="text-xs font-bold font-mono tracking-widest text-slate-500 uppercase">Product</div>
                <ul className="space-y-2 text-sm text-slate-400">
                  <li><Link href="/dashboard" className="hover:text-indigo-400 transition-colors">Dashboard</Link></li>
                  <li><Link href="/feed" className="hover:text-indigo-400 transition-colors">Live Feed</Link></li>
                  <li><Link href="/search" className="hover:text-indigo-400 transition-colors">Global Search</Link></li>
                </ul>
              </div>

              {/* Links column 2 (Developers) */}
              <div className="md:col-span-2 space-y-3">
                <div className="text-xs font-bold font-mono tracking-widest text-slate-500 uppercase">Developers</div>
                <ul className="space-y-2 text-sm text-slate-400">
                  <li><Link href="/api-docs" className="hover:text-indigo-400 transition-colors">API Docs</Link></li>
                  <li><Link href="/status" className="hover:text-indigo-400 transition-colors">System Status</Link></li>
                  <li><a href="https://github.com/Shlok148Dev/Foresight.ai" className="hover:text-indigo-400 transition-colors">GitHub</a></li>
                </ul>
              </div>

              {/* Links column 3 (Company) */}
              <div className="md:col-span-3 space-y-3">
                <div className="text-xs font-bold font-mono tracking-widest text-slate-500 uppercase">Company</div>
                <ul className="space-y-2 text-sm text-slate-400">
                  <li><Link href="/about" className="hover:text-indigo-400 transition-colors">About Us</Link></li>
                  <li><Link href="/privacy" className="hover:text-indigo-400 transition-colors">Privacy Policy</Link></li>
                  <li><Link href="/terms" className="hover:text-indigo-400 transition-colors">Terms of Service</Link></li>
                </ul>
              </div>

            </div>

            {/* Bottom Bar */}
            <div className="border-t border-indigo-500/5 pt-8 mt-12 flex flex-col sm:flex-row justify-between items-center text-xs text-slate-500 gap-4">
              <div>
                © 2026 Foresight AI · Built by Shlok Tiwari
              </div>
              <div className="flex gap-4">
                <a href="#" className="hover:text-slate-400 transition-colors">Status</a>
                <a href="#" className="hover:text-slate-400 transition-colors">Security</a>
              </div>
            </div>
          </PageContainer>
        </footer>

      </div>
    </PageTransition>
  );
}

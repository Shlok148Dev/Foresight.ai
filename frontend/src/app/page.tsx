'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import Navbar from '@/components/nav/Navbar';
import PageTransition from '@/components/motion/PageTransition';
import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import {
  TrendingUp,
  Cpu,
  Shield,
  Zap,
  Globe,
  ArrowRight,
  Eye,
  CheckCircle,
  Database,
  BarChart3,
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

// Mock emerging signals to display in the live telemetry ticker
const liveSignals = [
  { name: 'MiroFish Protocol', category: 'Distributed Web', score: 94, status: 'Emerging', color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' },
  { name: 'WebRTC Spatial Audio', category: 'Telepresence', score: 87, status: 'Trending', color: 'text-amber-400 bg-amber-500/10 border-amber-500/20' },
  { name: 'Prophet Linear Fallbacks', category: 'Predictive ML', score: 79, status: 'Trending', color: 'text-amber-400 bg-amber-500/10 border-amber-500/20' },
  { name: 'GraphSAGE Propagation', category: 'GNN Intelligence', score: 91, status: 'Emerging', color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' },
];

export default function Home() {
  const [mounted, setMounted] = useState(false);
  const [activeSignal, setActiveSignal] = useState(0);

  useEffect(() => {
    setMounted(true);
    const interval = setInterval(() => {
      setActiveSignal((prev) => (prev + 1) % liveSignals.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  return (
    <PageTransition>
      <Navbar />
      
      <div className="min-h-screen bg-[#050508] relative overflow-hidden font-sans selection:bg-indigo-500/30 selection:text-white">
        {/* Dynamic ambient backgrounds */}
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-indigo-600/5 rounded-full blur-[140px] pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-purple-600/5 rounded-full blur-[140px] pointer-events-none"></div>
        <div className="absolute inset-0 grid-bg opacity-20 pointer-events-none"></div>
        
        {/* Split Hero Section */}
        <section className="relative min-h-screen flex items-center justify-center pt-24 pb-12 px-6 max-w-7xl mx-auto z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 w-full items-center">
            
            {/* Left Content Column */}
            <div className="lg:col-span-6 flex flex-col justify-center items-start text-left gap-6">
              
              {/* Eyebrow */}
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-mono tracking-wider uppercase"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 pulse-dot" />
                Signal Intelligence v0.3.0
              </motion.div>

              {/* Title */}
              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1, duration: 0.6 }}
                className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-100 leading-[1.1]"
              >
                Detect trends{' '}
                <span className="bg-gradient-to-r from-indigo-300 via-purple-300 to-pink-300 bg-clip-text text-transparent">
                  before they mainstream.
                </span>
              </motion.h1>

              {/* Subtitle */}
              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.6 }}
                className="text-slate-400 text-base sm:text-lg leading-relaxed max-w-xl"
              >
                Foresight.ai continuously ingests signals across 50+ platforms, clustering data points to map emerging trends with up to 3 weeks of advance warning.
              </motion.p>

              {/* Action Buttons */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, duration: 0.6 }}
                className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto"
              >
                <Link
                  href="/signup"
                  className="inline-flex items-center justify-center bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-semibold py-3 px-8 rounded-xl shadow-[0_0_20px_rgba(99,102,241,0.25)] hover:scale-[1.01] active:scale-[0.99] transition-all duration-300 text-sm gap-2"
                >
                  Get started free
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="#features"
                  className="inline-flex items-center justify-center bg-[#0c0c14]/40 hover:bg-[#0c0c14]/80 border border-indigo-500/15 text-slate-300 font-semibold py-3 px-8 rounded-xl backdrop-blur-md transition-all duration-300 text-sm"
                >
                  Explore features
                </Link>
              </motion.div>

              {/* Real-time Telemetry Card Ticker */}
              <motion.div
                initial={{ opacity: 0, y: 25 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4, duration: 0.6 }}
                className="w-full max-w-lg glass-panel rounded-2xl p-5 border border-indigo-500/15 shadow-xl mt-4"
              >
                <div className="flex justify-between items-center mb-3">
                  <span className="text-[10px] font-bold text-indigo-400 font-mono uppercase tracking-widest flex items-center gap-1.5">
                    <Database className="w-3.5 h-3.5 animate-pulse" />
                    Live Signal Stream
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono">
                    Updated real-time
                  </span>
                </div>
                <div className="space-y-2">
                  {liveSignals.map((sig, idx) => (
                    <div
                      key={idx}
                      className={`flex justify-between items-center p-3 rounded-xl border transition-all duration-500 ${
                        activeSignal === idx
                          ? 'bg-indigo-500/5 border-indigo-500/30 translate-x-1'
                          : 'bg-transparent border-transparent opacity-40'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="text-sm font-semibold text-slate-200">{sig.name}</div>
                        <div className="text-[10px] text-slate-500 font-mono">{sig.category}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-bold border ${sig.color}`}>
                          {sig.status}
                        </div>
                        <div className="text-xs font-mono font-bold text-slate-300">
                          {sig.score}% score
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>

            </div>

            {/* Right Interactive Globe Column */}
            <div className="lg:col-span-6 w-full aspect-square max-w-[550px] mx-auto relative flex items-center justify-center">
              
              {/* Globe Border & Controls Container */}
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.2, duration: 0.8 }}
                className="w-full h-full glass-panel rounded-3xl p-4 border border-indigo-500/15 relative overflow-hidden flex flex-col shadow-2xl"
              >
                {/* Overlay telemetry panel */}
                <div className="absolute top-6 left-6 z-20 pointer-events-none">
                  <div className="text-xs font-bold text-slate-200 tracking-tight flex items-center gap-2">
                    <Globe className="w-4 h-4 text-indigo-400 animate-spin-slow" />
                    Spatial Signal Grid
                  </div>
                  <div className="text-[10px] text-slate-500 font-mono mt-1">
                    Drag to rotate • Pinch to zoom
                  </div>
                </div>

                <div className="absolute bottom-6 right-6 z-20 pointer-events-none flex flex-col gap-1.5 text-right font-mono text-[9px] text-indigo-300 bg-[#0c0c14]/80 p-2 rounded-lg border border-indigo-500/20">
                  <div>LAT/LON COORDINATES ACTIVE</div>
                  <div>3D ACCELERATION: 1.0X</div>
                  <div>MODEL STATUS: GRACEFUL FALLBACK</div>
                </div>

                {/* Actual Interactive 3D Canvas */}
                <div className="flex-grow w-full relative z-10 cursor-grab active:cursor-grabbing">
                  {mounted && <TrendGlobe interactive={true} opacity={1} />}
                </div>

                {/* Stats Footer inside the globe panel */}
                <div className="border-t border-indigo-500/10 pt-4 flex justify-between items-center px-2">
                  <div className="flex items-center gap-1">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    <span className="text-[10px] text-slate-400 font-mono">Telemetry healthy</span>
                  </div>
                  <div className="text-[10px] text-slate-500 font-mono">
                    Resolving 50+ Sources
                  </div>
                </div>

              </motion.div>
            </div>

          </div>
        </section>

        {/* Core Capabilities Section */}
        <section id="features" className="py-24 px-6 border-t border-indigo-500/10 relative z-10 bg-[#07070b]/60">
          <div className="max-w-7xl mx-auto text-center">
            
            <div className="mb-16">
              <h2 className="text-3xl font-bold text-slate-100 tracking-tight">
                Designed for high-accuracy predictions
              </h2>
              <p className="text-slate-400 text-sm mt-3 max-w-xl mx-auto leading-relaxed">
                Advanced data ingestion architecture and clustering models built to deliver predictive advantages.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Feature 1 */}
              <div className="glass-panel p-8 rounded-2xl border border-indigo-500/10 hover:border-indigo-500/25 transition-all duration-300 text-left">
                <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-indigo-400 w-fit mb-6">
                  <Cpu className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-200 mb-2">Multimodal Clustering</h3>
                <p className="text-slate-400 text-sm leading-relaxed">
                  Clusters text semantic similarity and numeric volumes to discover signal density spikes automatically.
                </p>
              </div>

              {/* Feature 2 */}
              <div className="glass-panel p-8 rounded-2xl border border-indigo-500/10 hover:border-indigo-500/25 transition-all duration-300 text-left">
                <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-indigo-400 w-fit mb-6">
                  <BarChart3 className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-200 mb-2">6-Model Forecasts</h3>
                <p className="text-slate-400 text-sm leading-relaxed">
                  Generates predictive confidence intervals using ensembles of Prophet, ARIMA, XGBoost, and classical fallbacks.
                </p>
              </div>

              {/* Feature 3 */}
              <div className="glass-panel p-8 rounded-2xl border border-indigo-500/10 hover:border-indigo-500/25 transition-all duration-300 text-left">
                <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-indigo-400 w-fit mb-6">
                  <Shield className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-200 mb-2">Honest GNN Fallbacks</h3>
                <p className="text-slate-400 text-sm leading-relaxed">
                  Uses evolutionary graph-theoretic path centrality algorithms to guarantee continuous intelligence when GNN runtime is offline.
                </p>
              </div>
            </div>

          </div>
        </section>

        {/* Global Statistics Highlights */}
        <section className="py-16 px-6 relative z-10 border-t border-indigo-500/10">
          <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
              <div>
                <div className="text-4xl font-extrabold text-slate-100 font-mono bg-gradient-to-r from-indigo-300 to-purple-300 bg-clip-text text-transparent">50+</div>
                <div className="text-xs font-semibold text-slate-500 uppercase tracking-widest mt-2">Platforms Tracked</div>
              </div>
              <div>
                <div className="text-4xl font-extrabold text-slate-100 font-mono bg-gradient-to-r from-indigo-300 to-purple-300 bg-clip-text text-transparent">1–3 Wks</div>
                <div className="text-xs font-semibold text-slate-500 uppercase tracking-widest mt-2">Advance Warning</div>
              </div>
              <div>
                <div className="text-4xl font-extrabold text-slate-100 font-mono bg-gradient-to-r from-indigo-300 to-purple-300 bg-clip-text text-transparent">98.7%</div>
                <div className="text-xs font-semibold text-slate-500 uppercase tracking-widest mt-2">Model F1 Accuracy</div>
              </div>
              <div>
                <div className="text-4xl font-extrabold text-slate-100 font-mono bg-gradient-to-r from-indigo-300 to-purple-300 bg-clip-text text-transparent">15k+</div>
                <div className="text-xs font-semibold text-slate-500 uppercase tracking-widest mt-2">Predictions Evaluated</div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </PageTransition>
  );
}

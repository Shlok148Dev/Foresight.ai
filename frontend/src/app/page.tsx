'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import Navbar from '@/components/nav/Navbar';
import PageTransition from '@/components/motion/PageTransition';
import dynamic from 'next/dynamic';

const TrendGlobe = dynamic(() => import('@/components/3d/TrendGlobe'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-transparent">
      <div className="text-xs font-mono text-[var(--color-text-secondary)]/30 tracking-widest uppercase animate-pulse">
        Initializing 3D Space...
      </div>
    </div>
  ),
});
import {
  TrendingUp,
  Cpu,
  Shield,
  Zap,
  MessageSquare,
  Globe,
  ChevronDown,
  Check,
} from 'lucide-react';
import { useEffect, useState } from 'react';

export default function Home() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <PageTransition>
      <Navbar />
      
      {/* Hero Section */}
      <section className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden px-4 text-center pt-24 pb-12">
        {/* Globe Background */}
        <div className="absolute inset-0 z-0 pointer-events-none select-none opacity-50">
          {mounted && <TrendGlobe interactive={false} opacity={0.6} />}
        </div>

        {/* Hero Content */}
        <div className="relative z-10 max-w-4xl flex flex-col items-center gap-6">
          {/* Eyebrow */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.6 }}
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-mono tracking-wider uppercase"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 pulse-dot" />
            Signal Intelligence Platform
          </motion.div>

          {/* Heading */}
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.6 }}
            className="text-4xl sm:text-6xl lg:text-7xl font-extrabold leading-tight tracking-tight text-slate-100"
          >
            Predict trends{' '}
            <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
              before they happen.
            </span>
          </motion.h1>

          {/* Subheading */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, duration: 0.6 }}
            className="text-base sm:text-lg text-slate-400 max-w-xl leading-relaxed mt-2"
          >
            Foresight monitors 50+ digital platforms and gives you 1–3 weeks of advance warning before a trend reaches mainstream.
          </motion.p>

          {/* CTA Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8, duration: 0.6 }}
            className="flex flex-col sm:flex-row gap-4 mt-6 w-full sm:w-auto px-4"
          >
            <Link
              href="/signup"
              className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-3 px-8 rounded-xl shadow-[0_0_20px_rgba(99,102,241,0.3)] hover:shadow-[0_0_30px_rgba(99,102,241,0.5)] transition-all duration-300 text-sm"
            >
              Get early access →
            </Link>
            <Link
              href="#features"
              className="bg-slate-900/80 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-300 font-semibold py-3 px-8 rounded-xl backdrop-blur-sm transition-all duration-300 text-sm"
            >
              See how it works
            </Link>
          </motion.div>

          {/* Social Proof */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.0, duration: 0.6 }}
            className="flex items-center gap-3 mt-8"
          >
            <div className="flex -space-x-2">
              {['T', 'F', 'D', 'R', 'H'].map((char, i) => (
                <div
                  key={i}
                  className="w-8 h-8 rounded-full border-2 border-slate-950 bg-slate-900 flex items-center justify-center font-mono text-[10px] font-bold text-indigo-400"
                >
                  {char}
                </div>
              ))}
            </div>
            <span className="text-xs text-slate-400 font-mono">
              Trusted by 10,000+ analysts
            </span>
          </motion.div>
        </div>

        {/* Scroll Indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce opacity-40">
          <ChevronDown className="w-6 h-6 text-slate-400" />
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-24 max-w-7xl mx-auto px-6 border-t border-slate-900">
        <div className="text-center mb-16 space-y-3">
          <p className="text-xs tracking-[0.2em] uppercase text-indigo-400 font-mono font-bold">
            Core Features
          </p>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-100">
            Everything you need to predict cultural shifts
          </h2>
          <p className="text-slate-400 max-w-lg mx-auto text-sm">
            Harness real-time data ingestion, multi-agent modeling, and vector similarities to unlock unmatched signal clarity.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {/* Card 1 */}
          <div className="p-6 rounded-2xl bg-slate-900/40 border border-slate-800/80 hover:border-indigo-500/30 hover:bg-slate-900/60 transition-all duration-300 group shadow-sm">
            <div className="w-10 h-10 rounded-lg bg-indigo-500/10 flex items-center justify-center mb-6 border border-indigo-500/20 text-indigo-400 group-hover:scale-110 transition-transform">
              <TrendingUp className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-lg text-slate-100 mb-2">
              Virality Tracking
            </h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Track custom virality propagation scores mapped directly in 3D across multi-platform networks.
            </p>
          </div>

          {/* Card 2 */}
          <div className="p-6 rounded-2xl bg-slate-900/40 border border-slate-800/80 hover:border-indigo-500/30 hover:bg-slate-900/60 transition-all duration-300 group shadow-sm">
            <div className="w-10 h-10 rounded-lg bg-indigo-500/10 flex items-center justify-center mb-6 border border-indigo-500/20 text-indigo-400 group-hover:scale-110 transition-transform">
              <Cpu className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-lg text-slate-100 mb-2">
              NLP Clustering
            </h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Leverage custom DBSCAN algorithms to aggregate raw posts and categorize high-growth keywords automatically.
            </p>
          </div>

          {/* Card 3 */}
          <div className="p-6 rounded-2xl bg-slate-900/40 border border-slate-800/80 hover:border-indigo-500/30 hover:bg-slate-900/60 transition-all duration-300 group shadow-sm">
            <div className="w-10 h-10 rounded-lg bg-indigo-500/10 flex items-center justify-center mb-6 border border-indigo-500/20 text-indigo-400 group-hover:scale-110 transition-transform">
              <Zap className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-lg text-slate-100 mb-2">
              Real-time Simulation
            </h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Model signal speeds and velocity vectors using background Kafka queues and live WebSocket broadcasts.
            </p>
          </div>

          {/* Card 4 */}
          <div className="p-6 rounded-2xl bg-slate-900/40 border border-slate-800/80 hover:border-indigo-500/30 hover:bg-slate-900/60 transition-all duration-300 group shadow-sm">
            <div className="w-10 h-10 rounded-lg bg-indigo-500/10 flex items-center justify-center mb-6 border border-indigo-500/20 text-indigo-400 group-hover:scale-110 transition-transform">
              <Globe className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-lg text-slate-100 mb-2">
              Multi-Platform Ingest
            </h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Aggregate signal metrics from Reddit, Twitter, Discord, Hacker News, and TikTok in standard contracts.
            </p>
          </div>

          {/* Card 5 */}
          <div className="p-6 rounded-2xl bg-slate-900/40 border border-slate-800/80 hover:border-indigo-500/30 hover:bg-slate-900/60 transition-all duration-300 group shadow-sm">
            <div className="w-10 h-10 rounded-lg bg-indigo-500/10 flex items-center justify-center mb-6 border border-indigo-500/20 text-indigo-400 group-hover:scale-110 transition-transform">
              <MessageSquare className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-lg text-slate-100 mb-2">
              MiroFish LLM Alerts
            </h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Employ zero-cost structured analysis summaries directly integrated with our predictive LLM models.
            </p>
          </div>

          {/* Card 6 */}
          <div className="p-6 rounded-2xl bg-slate-900/40 border border-slate-800/80 hover:border-indigo-500/30 hover:bg-slate-900/60 transition-all duration-300 group shadow-sm">
            <div className="w-10 h-10 rounded-lg bg-indigo-500/10 flex items-center justify-center mb-6 border border-indigo-500/20 text-indigo-400 group-hover:scale-110 transition-transform">
              <Shield className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-lg text-slate-100 mb-2">
              Predictive Alerts
            </h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Receive notifications for anomaly surges and velocity surges immediately via local browser hot toasts.
            </p>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-24 max-w-7xl mx-auto px-6 border-t border-slate-900 bg-slate-900/20 rounded-3xl my-12 border border-slate-800/50">
        <div className="text-center mb-16 space-y-3">
          <p className="text-xs tracking-[0.2em] uppercase text-indigo-400 font-mono font-bold">
            How It Works
          </p>
          <h2 className="text-3xl font-extrabold text-slate-100">
            A three-step predictive workflow
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-12 relative">
          {/* Step 1 */}
          <div className="flex flex-col items-center text-center px-4">
            <div className="w-12 h-12 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center font-mono font-bold text-lg mb-6 text-indigo-400">
              1
            </div>
            <h3 className="font-bold text-lg text-slate-100 mb-3">
              Ingest
            </h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              We monitor across 50+ channels to capture posts and metrics concurrently.
            </p>
          </div>

          {/* Step 2 */}
          <div className="flex flex-col items-center text-center px-4">
            <div className="w-12 h-12 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center font-mono font-bold text-lg mb-6 text-indigo-400">
              2
            </div>
            <h3 className="font-bold text-lg text-slate-100 mb-3">
              Analyze
            </h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Custom DBSCAN clusters raw text into coherent high-velocity trends.
            </p>
          </div>

          {/* Step 3 */}
          <div className="flex flex-col items-center text-center px-4">
            <div className="w-12 h-12 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center font-mono font-bold text-lg mb-6 text-indigo-400">
              3
            </div>
            <h3 className="font-bold text-lg text-slate-100 mb-3">
              Predict
            </h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Calculate mainstream ETA and map propagation vectors across the 3D globe.
            </p>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="py-24 max-w-7xl mx-auto px-6 border-t border-slate-900">
        <div className="text-center mb-16 space-y-3">
          <p className="text-xs tracking-[0.2em] uppercase text-indigo-400 font-mono font-bold">
            Pricing
          </p>
          <h2 className="text-3xl font-extrabold text-slate-100">
            Simple pricing for advanced foresight
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch max-w-5xl mx-auto">
          {/* Free Tier */}
          <div className="p-8 rounded-2xl bg-slate-900/40 border border-slate-800 flex flex-col justify-between hover:border-slate-700 transition-colors duration-300">
            <div className="space-y-4">
              <h3 className="font-bold text-lg text-slate-100 font-mono uppercase tracking-wider text-slate-400">
                Free
              </h3>
              <p className="text-4xl font-extrabold font-mono text-slate-100">$0</p>
              <div className="h-[1px] bg-slate-800 my-4" />
              <ul className="space-y-3 text-sm text-slate-400">
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>5 basic platforms tracking</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Standard 2D Dashboard</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Limited search queries</span>
                </li>
              </ul>
            </div>
            <Link
              href="/signup"
              className="mt-8 block w-full text-center border border-slate-800 hover:border-slate-700 transition-colors duration-300 py-3 rounded-xl text-sm font-semibold text-slate-200"
            >
              Start free
            </Link>
          </div>

          {/* Pro Tier (Popular) */}
          <div className="p-8 rounded-2xl bg-slate-900/50 border-2 border-indigo-500/80 flex flex-col justify-between relative shadow-[0_0_30px_rgba(99,102,241,0.15)] hover:shadow-[0_0_30px_rgba(99,102,241,0.25)] transition-all duration-300">
            <div className="absolute top-0 right-1/2 translate-x-1/2 -translate-y-1/2 bg-indigo-500 text-white text-[10px] font-bold font-mono px-3 py-1 rounded-full uppercase tracking-wider">
              Most Popular
            </div>
            <div className="space-y-4">
              <h3 className="font-bold text-lg text-slate-100 font-mono uppercase tracking-wider">
                Pro
              </h3>
              <p className="text-4xl font-extrabold font-mono text-slate-100">
                $29<span className="text-sm font-normal text-slate-400">/mo</span>
              </p>
              <div className="h-[1px] bg-slate-800 my-4" />
              <ul className="space-y-3 text-sm text-slate-300">
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>50+ platforms tracking</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Interactive 3D globe visualization</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Real-time WebSocket alerts</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>MiroFish analysis logs</span>
                </li>
              </ul>
            </div>
            <Link
              href="/signup"
              className="mt-8 block w-full text-center bg-indigo-600 hover:bg-indigo-500 hover:shadow-[var(--shadow-glow-indigo)] transition-all duration-300 py-3 rounded-xl text-sm font-semibold text-white"
            >
              Get started
            </Link>
          </div>

          {/* Enterprise Tier */}
          <div className="p-8 rounded-2xl bg-slate-900/40 border border-slate-800 flex flex-col justify-between hover:border-slate-700 transition-colors duration-300">
            <div className="space-y-4">
              <h3 className="font-bold text-lg text-slate-100 font-mono uppercase tracking-wider text-slate-400">
                Enterprise
              </h3>
              <p className="text-4xl font-extrabold font-mono text-slate-100">Custom</p>
              <div className="h-[1px] bg-slate-800 my-4" />
              <ul className="space-y-3 text-sm text-slate-400">
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Unlimited platforms tracking</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Dedicated Kafka streaming consumer</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>SLA uptime guarantees</span>
                </li>
              </ul>
            </div>
            <Link
              href="/signup"
              className="mt-8 block w-full text-center border border-slate-800 hover:border-slate-700 transition-colors duration-300 py-3 rounded-xl text-sm font-semibold text-slate-200"
            >
              Contact sales
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-900 py-16 text-center text-xs text-slate-500 font-mono space-y-6">
        <div className="flex justify-center items-center gap-6">
          <Link href="/dashboard" className="hover:text-slate-300 transition-colors">Dashboard</Link>
          <span>•</span>
          <Link href="#features" className="hover:text-slate-300 transition-colors">Features</Link>
          <span>•</span>
          <Link href="/signup" className="hover:text-slate-300 transition-colors">Get Started</Link>
        </div>
        <p>
          © {new Date().getFullYear()} FORESIGHT.AI. Built by Shlok Tiwari.
        </p>
      </footer>
    </PageTransition>
  );
}

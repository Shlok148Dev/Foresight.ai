'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import Navbar from '@/components/nav/Navbar';
import PageTransition from '@/components/motion/PageTransition';
import TrendGlobe from '@/components/3d/TrendGlobe';
import {
  Eye,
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
      <section className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden px-md text-center pt-16">
        
        {/* Absolute Globe Canvas background */}
        <div className="absolute inset-0 z-0 pointer-events-none select-none opacity-40">
          {mounted && <TrendGlobe interactive={false} opacity={0.6} />}
        </div>

        {/* Foreground Content */}
        <div className="relative z-10 max-w-4xl flex flex-col items-center gap-sm">
          {/* Eyebrow */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.6 }}
            className="text-xs tracking-[0.3em] uppercase text-[var(--color-text-muted)] font-mono mb-4"
          >
            Signal Intelligence Platform
          </motion.p>

          {/* Heading */}
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.6 }}
            className="text-4xl md:text-6xl lg:text-7xl font-bold leading-tight tracking-tight text-[var(--color-text-primary)]"
          >
            Predict trends{' '}
            <span className="bg-gradient-to-r from-indigo-400 to-violet-400 bg-clip-text text-transparent block md:inline">
              before they break out.
            </span>
          </motion.h1>

          {/* Subheading */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, duration: 0.6 }}
            className="text-sm md:text-lg text-[var(--color-text-secondary)] max-w-lg mt-4"
          >
            Foresight monitors 50+ digital platforms and gives you 1–3 weeks of advance warning before a trend reaches mainstream.
          </motion.p>

          {/* CTA Row */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8, duration: 0.6 }}
            className="flex flex-col sm:flex-row gap-4 mt-8 w-full sm:w-auto"
          >
            <Link
              href="/signup"
              className="bg-indigo-600 hover:bg-indigo-500 hover:shadow-[var(--shadow-glow-indigo)] transition-all duration-200 px-8 py-3 rounded-xl font-medium text-white text-sm"
            >
              Get early access →
            </Link>
            <Link
              href="#features"
              className="border border-[var(--color-border)] hover:border-[var(--color-border-active)] px-8 py-3 rounded-xl text-[var(--color-text-secondary)] text-sm transition-colors duration-200"
            >
              See how it works
            </Link>
          </motion.div>

          {/* Social Proof */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.0, duration: 0.6 }}
            className="flex items-center gap-3 mt-12"
          >
            <div className="flex -space-x-2">
              {[...Array(5)].map((_, i) => (
                <div
                  key={i}
                  className="w-8 h-8 rounded-full border border-[#050508] bg-[var(--color-bg-elevated)] flex items-center justify-center font-mono text-[10px] font-bold text-[var(--color-text-secondary)]"
                >
                  {String.fromCharCode(65 + i)}
                </div>
              ))}
            </div>
            <span className="text-xs text-[var(--color-text-secondary)] font-mono">
              Trusted by 10,000+ creators
            </span>
          </motion.div>
        </div>

        {/* Scroll Indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce opacity-40">
          <ChevronDown className="w-6 h-6" />
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-24 max-w-7xl mx-auto px-md border-t border-[var(--color-border)]">
        <div className="text-center mb-16 space-y-2">
          <p className="text-xs tracking-[0.2em] uppercase text-[var(--color-accent-primary)] font-mono font-bold">
            Core Features
          </p>
          <h2 className="text-3xl font-bold text-[var(--color-text-primary)]">
            Everything you need to predict cultural shifts
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-md">
          {/* Feature Card 1 */}
          <div className="p-md rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border)] hover:border-[var(--color-border-active)] transition-all duration-300">
            <div className="w-10 h-10 rounded-lg bg-indigo-500/10 flex items-center justify-center mb-md border border-indigo-500/20 text-indigo-400">
              <TrendingUp className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-base text-[var(--color-text-primary)] mb-xs">
              Virality Tracking
            </h3>
            <p className="text-sm text-[var(--color-text-secondary)]">
              Track custom virality propagation scores mapped directly in 3D across multi-platform networks.
            </p>
          </div>

          {/* Feature Card 2 */}
          <div className="p-md rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border)] hover:border-[var(--color-border-active)] transition-all duration-300">
            <div className="w-10 h-10 rounded-lg bg-indigo-500/10 flex items-center justify-center mb-md border border-indigo-500/20 text-indigo-400">
              <Cpu className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-base text-[var(--color-text-primary)] mb-xs">
              NLP Clustering
            </h3>
            <p className="text-sm text-[var(--color-text-secondary)]">
              Leverage custom DBSCAN algorithms to aggregate raw posts and categorize high-growth keywords automatically.
            </p>
          </div>

          {/* Feature Card 3 */}
          <div className="p-md rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border)] hover:border-[var(--color-border-active)] transition-all duration-300">
            <div className="w-10 h-10 rounded-lg bg-indigo-500/10 flex items-center justify-center mb-md border border-indigo-500/20 text-indigo-400">
              <Zap className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-base text-[var(--color-text-primary)] mb-xs">
              Real-time Simulation
            </h3>
            <p className="text-sm text-[var(--color-text-secondary)]">
              Model signal speeds and velocity vectors using background Kafka queues and live WebSocket broadcasts.
            </p>
          </div>

          {/* Feature Card 4 */}
          <div className="p-md rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border)] hover:border-[var(--color-border-active)] transition-all duration-300">
            <div className="w-10 h-10 rounded-lg bg-indigo-500/10 flex items-center justify-center mb-md border border-indigo-500/20 text-indigo-400">
              <Globe className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-base text-[var(--color-text-primary)] mb-xs">
              Multi-Platform Ingest
            </h3>
            <p className="text-sm text-[var(--color-text-secondary)]">
              Aggregate signal metrics from Reddit, Twitter, Discord, Hacker News, and TikTok in standard contracts.
            </p>
          </div>

          {/* Feature Card 5 */}
          <div className="p-md rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border)] hover:border-[var(--color-border-active)] transition-all duration-300">
            <div className="w-10 h-10 rounded-lg bg-indigo-500/10 flex items-center justify-center mb-md border border-indigo-500/20 text-indigo-400">
              <MessageSquare className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-base text-[var(--color-text-primary)] mb-xs">
              MiroFish LLM Alerts
            </h3>
            <p className="text-sm text-[var(--color-text-secondary)]">
              Employ zero-cost structured analysis summaries directly integrated with our predictive LLM models.
            </p>
          </div>

          {/* Feature Card 6 */}
          <div className="p-md rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border)] hover:border-[var(--color-border-active)] transition-all duration-300">
            <div className="w-10 h-10 rounded-lg bg-indigo-500/10 flex items-center justify-center mb-md border border-indigo-500/20 text-indigo-400">
              <Shield className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-base text-[var(--color-text-primary)] mb-xs">
              Predictive Alerts
            </h3>
            <p className="text-sm text-[var(--color-text-secondary)]">
              Receive notifications for anomaly surges and velocity surges immediately via local browser hot toasts.
            </p>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-24 max-w-7xl mx-auto px-md border-t border-[var(--color-border)] bg-[var(--color-bg-surface)] rounded-2xl my-12 border">
        <div className="text-center mb-16 space-y-2">
          <p className="text-xs tracking-[0.2em] uppercase text-[var(--color-accent-primary)] font-mono font-bold">
            How It Works
          </p>
          <h2 className="text-3xl font-bold text-[var(--color-text-primary)]">
            A three-step predictive workflow
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-xl relative">
          {/* Step 1 */}
          <div className="flex flex-col items-center text-center p-md">
            <div className="w-12 h-12 rounded-full bg-[var(--color-bg-elevated)] border border-[var(--color-border)] flex items-center justify-center font-mono font-bold text-lg mb-md text-[var(--color-accent-primary)]">
              1
            </div>
            <h3 className="font-bold text-lg text-[var(--color-text-primary)] mb-sm">
              Ingest
            </h3>
            <p className="text-sm text-[var(--color-text-secondary)]">
              We monitor across 50+ channels to capture posts and metrics concurrently.
            </p>
          </div>

          {/* Step 2 */}
          <div className="flex flex-col items-center text-center p-md">
            <div className="w-12 h-12 rounded-full bg-[var(--color-bg-elevated)] border border-[var(--color-border)] flex items-center justify-center font-mono font-bold text-lg mb-md text-[var(--color-accent-primary)]">
              2
            </div>
            <h3 className="font-bold text-lg text-[var(--color-text-primary)] mb-sm">
              Analyze
            </h3>
            <p className="text-sm text-[var(--color-text-secondary)]">
              Custom DBSCAN clusters raw text into coherent high-velocity trends.
            </p>
          </div>

          {/* Step 3 */}
          <div className="flex flex-col items-center text-center p-md">
            <div className="w-12 h-12 rounded-full bg-[var(--color-bg-elevated)] border border-[var(--color-border)] flex items-center justify-center font-mono font-bold text-lg mb-md text-[var(--color-accent-primary)]">
              3
            </div>
            <h3 className="font-bold text-lg text-[var(--color-text-primary)] mb-sm">
              Predict
            </h3>
            <p className="text-sm text-[var(--color-text-secondary)]">
              Calculate mainstream ETA and map propagation vectors across the 3D globe.
            </p>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="py-24 max-w-7xl mx-auto px-md border-t border-[var(--color-border)]">
        <div className="text-center mb-16 space-y-2">
          <p className="text-xs tracking-[0.2em] uppercase text-[var(--color-accent-primary)] font-mono font-bold">
            Pricing
          </p>
          <h2 className="text-3xl font-bold text-[var(--color-text-primary)]">
            Simple pricing for advanced foresight
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-md items-stretch">
          {/* Free Tier */}
          <div className="p-md rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border)] flex flex-col justify-between">
            <div className="space-y-sm">
              <h3 className="font-bold text-lg text-[var(--color-text-primary)] font-mono">
                Free
              </h3>
              <p className="text-3xl font-bold font-mono">$0</p>
              <div className="h-[1px] bg-[var(--color-border)] my-md" />
              <ul className="space-y-xs text-sm text-[var(--color-text-secondary)]">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>5 basic platforms tracking</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>Standard 2D Dashboard</span>
                </li>
                <li className="flex items-center gap-2 flex-wrap">
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>Limited search queries</span>
                </li>
              </ul>
            </div>
            <Link
              href="/signup"
              className="mt-8 block w-full text-center border border-[var(--color-border)] hover:border-[var(--color-border-active)] transition-colors duration-200 py-2.5 rounded-lg text-sm font-semibold"
            >
              Start free
            </Link>
          </div>

          {/* Pro Tier (Popular) */}
          <div className="p-md rounded-xl bg-[var(--color-bg-surface)] border-2 border-[var(--color-accent-primary)] flex flex-col justify-between relative shadow-[var(--shadow-glow-indigo)]">
            <div className="absolute top-0 right-1/2 translate-x-1/2 -translate-y-1/2 bg-[var(--color-accent-primary)] text-white text-[10px] font-bold font-mono px-3 py-1 rounded-full uppercase tracking-wider">
              Most Popular
            </div>
            <div className="space-y-sm">
              <h3 className="font-bold text-lg text-[var(--color-text-primary)] font-mono">
                Pro
              </h3>
              <p className="text-3xl font-bold font-mono">$29<span className="text-sm font-normal text-[var(--color-text-secondary)]">/mo</span></p>
              <div className="h-[1px] bg-[var(--color-border)] my-md" />
              <ul className="space-y-xs text-sm text-[var(--color-text-secondary)]">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>50+ platforms tracking</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>Interactive 3D globe visualization</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>Real-time WebSocket alerts</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>MiroFish analysis logs</span>
                </li>
              </ul>
            </div>
            <Link
              href="/signup"
              className="mt-8 block w-full text-center bg-indigo-600 hover:bg-indigo-500 hover:shadow-[var(--shadow-glow-indigo)] transition-all duration-200 py-2.5 rounded-lg text-sm font-semibold text-white"
            >
              Get started
            </Link>
          </div>

          {/* Enterprise Tier */}
          <div className="p-md rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border)] flex flex-col justify-between">
            <div className="space-y-sm">
              <h3 className="font-bold text-lg text-[var(--color-text-primary)] font-mono">
                Enterprise
              </h3>
              <p className="text-3xl font-bold font-mono">Custom</p>
              <div className="h-[1px] bg-[var(--color-border)] my-md" />
              <ul className="space-y-xs text-sm text-[var(--color-text-secondary)]">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>Unlimited platforms tracking</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>Dedicated Kafka streaming consumer</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>SLA uptime guarantees</span>
                </li>
              </ul>
            </div>
            <Link
              href="/signup"
              className="mt-8 block w-full text-center border border-[var(--color-border)] hover:border-[var(--color-border-active)] transition-colors duration-200 py-2.5 rounded-lg text-sm font-semibold"
            >
              Contact sales
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[var(--color-border)] py-12 text-center text-xs text-[var(--color-text-secondary)] font-mono space-y-md">
        <div className="flex justify-center items-center gap-md">
          <Link href="/dashboard" className="hover:text-[var(--color-text-primary)] transition-colors">Dashboard</Link>
          <span>•</span>
          <Link href="#features" className="hover:text-[var(--color-text-primary)] transition-colors">Features</Link>
          <span>•</span>
          <Link href="/signup" className="hover:text-[var(--color-text-primary)] transition-colors">Get Started</Link>
        </div>
        <p>
          © {new Date().getFullYear()} FORESIGHT.AI. Built by Shlok Tiwari.
        </p>
      </footer>
    </PageTransition>
  );
}

'use client';

import { useEffect, useState } from 'react';
import { useTrendStore, Trend } from '@/store/trends';
import Navbar from '@/components/nav/Navbar';
import PageTransition from '@/components/motion/PageTransition';
import TrendGlobe from '@/components/3d/TrendGlobe';
import AnimatedStatCard from '@/components/dashboard/AnimatedStatCard';
import EmergingStrip from '@/components/dashboard/EmergingStrip';
import TrendCard from '@/components/trends/TrendCard';
import TrendCardSkeleton from '@/components/trends/TrendCardSkeleton';

// --- Mock Data Generator ---
function generateMockTrends(count = 20): Trend[] {
  const names = [
    'NeuralLace', 'SilentDisco', 'QuantumSkin',
    'VoidAesthetic', 'SyntheticDrift',
    'MicroCulture', 'PlatformDecay', 'NoiseCore',
    'GhostCommerce', 'LiminalSpaces',
  ];
  const platforms = [
    'reddit', 'twitter', 'discord',
    'hackernews', 'tiktok',
  ];
  const statuses = [
    'emerging', 'trending', 'declining',
  ] as const;

  return Array.from({ length: count }, (_, i) => ({
    id: `mock-${i}-${Date.now()}`,
    name: names[i % names.length] + ` ${i + 1}`,
    status: statuses[i % 3],
    virality_score: Math.floor(Math.random() * 100),
    confidence: Math.random(),
    platforms: [platforms[i % platforms.length]],
    signal_count: Math.floor(Math.random() * 10000),
    first_seen: new Date(
      Date.now() - Math.random() * 7 * 86400000
    ).toISOString(),
    description: 'An emerging cultural signal...',
  }));
}

export default function Dashboard() {
  const [mounted, setMounted] = useState(false);
  const { trends, setTrends, addTrend } = useTrendStore();
  const [signalsPerMin, setSignalsPerMin] = useState(1847);

  useEffect(() => {
    setMounted(true);
    // Initialize mock store
    setTrends(generateMockTrends(20));

    // Simulated real-time WebSocket updates
    const liveFeedInterval = setInterval(() => {
      const newTrend = generateMockTrends(1)[0];
      addTrend(newTrend);
    }, 8000);

    // Signals per minute live indicator update
    const signalInterval = setInterval(() => {
      setSignalsPerMin((prev) => prev + Math.floor(Math.random() * 11) - 5);
    }, 2000);

    return () => {
      clearInterval(liveFeedInterval);
      clearInterval(signalInterval);
    };
  }, [setTrends, addTrend]);

  return (
    <PageTransition>
      <Navbar />
      <main className="min-h-screen pt-24 px-4 md:px-6 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-5 gap-6 relative">
        
        {/* Left Column (3 cols, ~60% on desktop): Sticky 3D Globe */}
        <div className="lg:col-span-3 h-[50vh] lg:h-[calc(100vh-120px)] lg:sticky lg:top-24 bg-[var(--color-bg-surface)] border border-[var(--color-border)] rounded-xl overflow-hidden shadow-2xl flex flex-col justify-between">
          <div className="p-6 border-b border-[var(--color-border)] bg-[#050508]/10 backdrop-blur-sm relative z-10 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold tracking-wider font-mono text-[var(--color-text-primary)]">
                GLOBAL SIGNAL MONITOR
              </h2>
              <p className="text-[11px] text-[var(--color-text-secondary)] font-mono">
                Click nodes to examine predictive scores
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-indigo-500 pulse-dot" />
              <span className="text-[10px] font-bold font-mono text-[var(--color-text-secondary)] uppercase">
                Active Simulation
              </span>
            </div>
          </div>
          
          <div className="flex-grow relative">
            {mounted ? (
              <TrendGlobe interactive={true} opacity={1} />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-xs font-mono text-[var(--color-text-secondary)]">
                  Warming index engines...
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Right Column (2 cols, ~40% on desktop): Scrollable Feed */}
        <div className="lg:col-span-2 space-y-6 pb-12">
          
          {/* Metrics bar */}
          <div className="grid grid-cols-3 gap-4">
            <AnimatedStatCard title="Trends Today" value={247} badge="+18%" />
            <AnimatedStatCard title="Avg Virality" value={73} badge="High" badgeColor="text-[var(--color-signal-trending)]" />
            <AnimatedStatCard title="Signals/min" value={signalsPerMin} />
          </div>

          {/* Emerging strip */}
          <EmergingStrip />

          {/* Signal Feed */}
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-2">
              <h3 className="text-xs font-bold font-mono text-[var(--color-text-secondary)] uppercase tracking-wider">
                Trend Propagation Index
              </h3>
              <span className="text-[10px] font-mono text-[var(--color-text-secondary)]">
                Showing top {trends.length} alerts
              </span>
            </div>

            <div className="space-y-4">
              {!mounted
                ? Array.from({ length: 6 }).map((_, idx) => (
                    <TrendCardSkeleton key={idx} />
                  ))
                : trends.map((trend, index) => (
                    <TrendCard key={trend.id} trend={trend} index={index} />
                  ))}
            </div>
          </div>

        </div>

      </main>
    </PageTransition>
  );
}

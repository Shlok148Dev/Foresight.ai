'use client';

import { motion } from 'framer-motion';
import { Trend, useTrendStore } from '@/store/trends';
import MiniSparkline from './MiniSparkline';

interface TrendCardProps {
  trend: Trend;
  index: number;
}

export default function TrendCard({ trend, index }: TrendCardProps) {
  const { selectedTrendId, selectTrend } = useTrendStore();
  const isSelected = selectedTrendId === trend.id;

  const color =
    trend.status === 'emerging'
      ? 'var(--color-signal-emerging)'
      : trend.status === 'trending'
      ? 'var(--color-signal-trending)'
      : 'var(--color-signal-declining)';

  const statusLabel = trend.status.toUpperCase();

  return (
    <motion.div
      initial={{ y: 30, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{
        duration: 0.4,
        delay: index * 0.05,
        ease: [0.22, 1, 0.36, 1],
      }}
      onClick={() => selectTrend(trend.id)}
      className={`cursor-pointer transition-all duration-200 rounded-xl p-4 bg-[var(--color-bg-surface)] border ${
        isSelected
          ? 'border-[var(--color-accent-primary)] shadow-[var(--shadow-glow-indigo)] scale-[1.01]'
          : 'border-[var(--color-border)] hover:border-[var(--color-border-active)] hover:-translate-y-0.5'
      }`}
    >
      {/* Row 1: Title & Status */}
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-semibold text-sm text-[var(--color-text-primary)]">
          {trend.name}
        </h3>
        <div className="flex items-center gap-1.5 shrink-0">
          {trend.status === 'emerging' && (
            <div className="w-1.5 h-1.5 rounded-full bg-[var(--color-signal-emerging)] pulse-dot" />
          )}
          <span
            className="text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-[var(--color-bg-elevated)]"
            style={{ color }}
          >
            {statusLabel}
          </span>
        </div>
      </div>

      {/* Row 2: Platforms */}
      <div className="flex flex-wrap gap-1 mt-2">
        {trend.platforms.map((p) => (
          <span
            key={p}
            className="text-[10px] font-mono font-medium px-2 py-0.5 rounded bg-[var(--color-bg-elevated)] text-[var(--color-text-secondary)]"
          >
            #{p}
          </span>
        ))}
      </div>

      {/* Row 3: Sparkline */}
      <div className="mt-3">
        <MiniSparkline color={color} />
      </div>

      {/* Row 4: Peak Indicator & Virality Bar */}
      <div className="mt-3 space-y-1.5">
        <div className="flex justify-between items-center text-[10px] text-[var(--color-text-secondary)] font-mono">
          <span>{trend.mainstream_eta || `Peak in ${Math.floor(Math.random() * 20) + 5} days`}</span>
          <span>Score: {trend.virality_score}%</span>
        </div>
        <div className="h-1.5 w-full bg-[var(--color-bg-elevated)] rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${trend.virality_score}%` }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            className="h-full bg-gradient-to-r from-[var(--color-accent-primary)] to-[var(--color-accent-secondary)]"
          />
        </div>
      </div>
    </motion.div>
  );
}

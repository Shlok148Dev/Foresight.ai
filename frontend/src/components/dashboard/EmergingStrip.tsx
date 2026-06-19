'use client';

import { useTrendStore } from '@/store/trends';

export default function EmergingStrip() {
  const { trends, selectedTrendId, selectTrend } = useTrendStore();
  const emerging = trends.filter((t) => t.status === 'emerging');

  if (emerging.length === 0) return null;

  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">
        Emerging Now
      </span>
      <div className="flex items-center gap-sm overflow-x-auto py-xs scrollbar-none">
        {emerging.map((trend) => {
          const isSelected = selectedTrendId === trend.id;
          return (
            <button
              key={trend.id}
              onClick={() => selectTrend(trend.id)}
              className={`flex items-center gap-2 px-md py-1.5 rounded-full text-xs font-medium border font-mono transition-all duration-200 shrink-0 ${
                isSelected
                  ? 'bg-[var(--color-accent-primary)]/10 border-[var(--color-accent-primary)] text-[var(--color-text-primary)] shadow-[var(--shadow-glow-indigo)]'
                  : 'bg-[var(--color-bg-surface)] border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-[var(--color-border-active)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              <span>{trend.name}</span>
              <span className="px-1.5 py-0.5 rounded-full bg-[var(--color-bg-elevated)] font-bold text-[var(--color-accent-secondary)]">
                v:{trend.virality_score}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

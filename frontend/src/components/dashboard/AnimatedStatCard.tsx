'use client';

import { useState, useEffect } from 'react';

interface AnimatedStatCardProps {
  title: string;
  value: number;
  badge?: string;
  badgeColor?: string;
  prefix?: string;
  suffix?: string;
  duration?: number;
}

export default function AnimatedStatCard({
  title,
  value,
  badge,
  badgeColor = 'text-[var(--color-signal-emerging)]',
  prefix = '',
  suffix = '',
  duration = 1200,
}: AnimatedStatCardProps) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let startTimestamp: number | null = null;
    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      // easeOutQuart formula
      const easeProgress = 1 - Math.pow(1 - progress, 4);
      setCount(Math.floor(easeProgress * value));
      if (progress < 1) {
        window.requestAnimationFrame(step);
      }
    };
    window.requestAnimationFrame(step);
  }, [value, duration]);

  return (
    <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border)] rounded-xl p-md flex flex-col justify-between shadow-sm">
      <span className="text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">
        {title}
      </span>
      <div className="flex items-baseline justify-between mt-sm">
        <span className="text-2xl font-bold font-mono text-[var(--color-text-primary)]">
          {prefix}{count.toLocaleString()}{suffix}
        </span>
        {badge && (
          <span className={`text-xs font-bold font-mono px-1.5 py-0.5 rounded bg-[var(--color-bg-elevated)] ${badgeColor}`}>
            {badge}
          </span>
        )}
      </div>
    </div>
  );
}

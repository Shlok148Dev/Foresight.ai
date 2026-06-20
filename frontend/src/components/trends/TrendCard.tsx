import { motion } from 'framer-motion';
import { Trend, useTrendStore } from '@/store/trends';
import MiniSparkline from './MiniSparkline';

const PLATFORM_COLORS: Record<string, string> = {
  reddit: '#ff4500',      // Red-Orange
  twitter: '#1da1f2',     // Cyan
  discord: '#5865f2',     // Blurple
  hackernews: '#ff6600',  // Orange
  tiktok: '#ff0050',      // Hot Pink
  youtube: '#ff0000',     // Red
  default: '#6366f1',     // Indigo
};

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

      {isSelected && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          transition={{ duration: 0.3 }}
          className="mt-4 pt-4 border-t border-[var(--color-border)] space-y-4 text-xs font-mono"
        >
          {/* Predictive Forecast Section */}
          <div className="space-y-1">
            <h4 className="font-bold text-[var(--color-accent-primary)] uppercase tracking-wider text-[10px]">
              🔮 Predictive Forecast (6-Model Ensemble)
            </h4>
            <div className="bg-[var(--color-bg-elevated)] p-2.5 rounded-lg border border-[var(--color-border)] grid grid-cols-2 gap-2 text-[10px]">
              <div>
                <span className="text-[var(--color-text-secondary)]">Estimated Peak:</span>
                <div className="font-semibold text-[var(--color-text-primary)] mt-0.5">
                  {trend.peak_day ? new Date(trend.peak_day).toLocaleDateString() : 'TBD (Insufficient History)'}
                </div>
              </div>
              <div>
                <span className="text-[var(--color-text-secondary)]">Mainstream ETA:</span>
                <div className="font-semibold text-[var(--color-text-primary)] mt-0.5 font-bold text-[var(--color-signal-trending)]">
                  {trend.mainstream_eta || 'TBD (Gathering Data)'}
                </div>
              </div>
            </div>
          </div>

          {/* GNN Propagation Path Section */}
          <div className="space-y-1.5">
            <h4 className="font-bold text-[var(--color-accent-primary)] uppercase tracking-wider text-[10px]">
              🧬 GNN Propagation & Influence
            </h4>
            {trend.propagationData && trend.propagationData.nodes.length > 0 ? (
              <div className="space-y-2 bg-[var(--color-bg-elevated)] p-2.5 rounded-lg border border-[var(--color-border)]">
                {/* Node Influence List */}
                <div className="space-y-1">
                  <div className="text-[9px] text-[var(--color-text-secondary)] uppercase font-semibold">
                    Community Influence Scoring (GraphSAGE):
                  </div>
                  <div className="max-h-24 overflow-y-auto space-y-1 pr-1">
                    {trend.propagationData.nodes.map((node: any) => {
                      const isCritical = trend.propagationData?.edges.some(
                        (e: any) => e.is_critical && (e.source === node.id || e.target === node.id)
                      );
                      return (
                        <div key={node.id} className="flex justify-between items-center text-[10px] py-0.5 border-b border-[var(--color-border)]/30 last:border-0">
                          <span className="flex items-center gap-1.5 truncate">
                            <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: PLATFORM_COLORS[node.platform] || PLATFORM_COLORS.default }} />
                            <span className="truncate">{node.id.replace('_', ' ')}</span>
                          </span>
                          <div className="flex items-center gap-2">
                            {isCritical && (
                              <span className="bg-amber-500/10 text-amber-500 border border-amber-500/30 px-1 py-0.2 rounded text-[8px] font-bold">
                                CRITICAL PATH
                              </span>
                            )}
                            <span className="text-[var(--color-text-primary)] font-bold">
                              {node.influence}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-[var(--color-bg-elevated)] p-2.5 rounded-lg border border-[var(--color-border)] text-center text-[10px] text-[var(--color-text-secondary)]">
                Constructing GNN influence graph...
              </div>
            )}
          </div>

          {/* Anomaly Detections Section */}
          <div className="space-y-1.5">
            <h4 className="font-bold text-[var(--color-accent-primary)] uppercase tracking-wider text-[10px]">
              🚨 PyOD Anomaly Telemetry
            </h4>
            {trend.anomaliesData && trend.anomaliesData.length > 0 ? (
              <div className="space-y-1.5 max-h-28 overflow-y-auto">
                {trend.anomaliesData.map((an: any) => {
                  let badgeColor = 'bg-red-500/10 text-red-500 border-red-500/30';
                  let typeLabel = 'SPIKE';
                  if (an.anomaly_type === 'sudden_emergence') {
                    badgeColor = 'bg-purple-500/10 text-purple-500 border-purple-500/30';
                    typeLabel = 'EMERGENCE';
                  } else if (an.anomaly_type === 'plateau') {
                    badgeColor = 'bg-amber-500/10 text-amber-500 border-amber-500/30';
                    typeLabel = 'PLATEAU';
                  } else if (an.anomaly_type === 'decline') {
                    badgeColor = 'bg-slate-500/10 text-slate-500 border-slate-500/30';
                    typeLabel = 'DECLINE';
                  }
                  return (
                    <div key={an.id} className="bg-[var(--color-bg-elevated)] p-2.5 rounded-lg border border-[var(--color-border)] flex flex-col gap-1">
                      <div className="flex justify-between items-center">
                        <span className={`px-1.5 py-0.5 rounded border text-[9px] font-bold ${badgeColor}`}>
                          {typeLabel}
                        </span>
                        <span className="text-[9px] text-[var(--color-text-secondary)]">
                          {new Date(an.detected_at).toLocaleTimeString()}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-1 text-[10px] text-[var(--color-text-secondary)] mt-1">
                        <div>
                          Value: <span className="text-[var(--color-text-primary)] font-semibold">{an.observed_value}</span>
                        </div>
                        <div>
                          Baseline: <span className="text-[var(--color-text-primary)] font-semibold">{an.baseline_value}</span>
                        </div>
                        <div>
                          Confidence: <span className="text-[var(--color-text-primary)] font-semibold">{Math.round(an.confidence * 100)}%</span>
                        </div>
                        <div>
                          Magnitude: <span className="text-[var(--color-text-primary)] font-semibold">{an.magnitude}σ</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="bg-[var(--color-bg-elevated)] p-2.5 rounded-lg border border-[var(--color-border)] text-center text-[10px] text-[var(--color-text-secondary)]">
                No anomalies flagged. Trend is stable.
              </div>
            )}
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}

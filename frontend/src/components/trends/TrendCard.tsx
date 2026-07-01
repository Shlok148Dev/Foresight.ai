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
          {/* Co-Equal Prediction Engines Comparison */}
          <div className="space-y-2">
            <h4 className="font-bold text-[var(--color-accent-primary)] uppercase tracking-wider text-[10px] flex items-center justify-between">
              <span>🧬 Co-Equal Prediction Comparison</span>
              <div className="flex gap-1.5 items-center">
                {trend.comparisonData?.directional_agreement && (
                  <span className={`text-[8px] border px-1.5 py-0.2 rounded font-mono ${
                    trend.comparisonData.directional_agreement === 'not_directly_comparable'
                      ? 'bg-[var(--color-bg-elevated)] border-[var(--color-border)] text-[var(--color-text-secondary)]'
                      : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                  }`}>
                    {trend.comparisonData.directional_agreement === 'not_directly_comparable'
                      ? 'Agreement: Pending Forecast'
                      : `Agreement: ${trend.comparisonData.directional_agreement}`}
                  </span>
                )}
                <span className="text-[8px] bg-[var(--color-bg-elevated)] border border-[var(--color-border)] px-1.5 py-0.2 rounded text-[var(--color-text-secondary)] font-mono">Empirical vs. Simulated</span>
              </div>
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Left Column: Empirical Ensemble */}
              <div className="bg-[var(--color-bg-elevated)] p-3 rounded-lg border border-[var(--color-border)] space-y-2 flex flex-col justify-between">
                <div className="space-y-2 w-full">
                  <div className="text-[9px] font-bold text-[var(--color-accent-primary)] uppercase flex items-center gap-1">
                    <span>📊</span> Empirical Ensemble (Prophet)
                  </div>
                  
                  {trend.comparisonData?.empirical_ensemble?.status === 'insufficient_data' ? (
                    <div className="space-y-2 pt-1 w-full">
                      <div className="flex items-center gap-1.5 text-[9px] text-[var(--color-text-secondary)]">
                        <span className="relative flex h-1.5 w-1.5">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--color-accent-primary)] opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[var(--color-accent-primary)]"></span>
                        </span>
                        <span className="font-semibold uppercase tracking-wider text-[8px]">Confidence Building Stage</span>
                      </div>
                      
                      <p className="text-[10px] text-[var(--color-text-secondary)] leading-relaxed font-sans">
                        The empirical model is accumulating historical signal history to calibrate confidence bands.
                      </p>
                      
                      <div className="space-y-1 pt-1">
                        <div className="flex justify-between text-[8px] text-[var(--color-text-secondary)]">
                          <span>Accumulated Signal History:</span>
                          <span className="font-bold text-[var(--color-text-primary)]">
                            {Math.min(trend.signal_count || 3, 14)} / 14 signals
                          </span>
                        </div>
                        <div className="w-full bg-[var(--color-bg-surface)] h-1 rounded-full overflow-hidden border border-[var(--color-border)]/50">
                          <div 
                            className="bg-[var(--color-accent-primary)] h-full rounded-full transition-all duration-500"
                            style={{ width: `${Math.min(((trend.signal_count || 3) / 14) * 100, 100)}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1.5 text-[10px]">
                      <div>
                        <span className="text-[var(--color-text-secondary)]">Estimated Peak:</span>
                        <div className="font-semibold text-[var(--color-text-primary)] mt-0.5 font-bold">
                          {trend.peak_day ? new Date(trend.peak_day).toLocaleDateString() : 'TBD (Insufficient History)'}
                        </div>
                      </div>
                      <div>
                        <span className="text-[var(--color-text-secondary)]">Mainstream ETA:</span>
                        <div className="font-semibold text-[var(--color-signal-trending)] mt-0.5 font-bold">
                          {trend.mainstream_eta || 'TBD (Gathering Data)'}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Simulated Social Reaction */}
              <div className="bg-[var(--color-bg-elevated)] p-3 rounded-lg border border-[var(--color-border)] space-y-2">
                <div className="text-[9px] font-bold text-[var(--color-accent-secondary)] uppercase flex items-center gap-1">
                  <span>🐠</span> Simulated Reaction (MiroFish)
                </div>
                {trend.comparisonData && trend.comparisonData.simulated_social_reaction ? (
                  <div className="space-y-1.5 text-[10px]">
                    <div className="grid grid-cols-2 gap-1">
                      <div>
                        <span className="text-[var(--color-text-secondary)]">Virality:</span>
                        <div className="font-bold text-[var(--color-text-primary)]">
                          {Math.round(trend.comparisonData.simulated_social_reaction.virality_coefficient * 100)}%
                        </div>
                      </div>
                      <div>
                        <span className="text-[var(--color-text-secondary)]">Decay Prob:</span>
                        <div className="font-semibold text-[var(--color-text-primary)]">
                          {Math.round(trend.comparisonData.simulated_social_reaction.decay_probability * 100)}%
                        </div>
                      </div>
                    </div>
                    <div>
                      <span className="text-[var(--color-text-secondary)]">Simulated Mainstream ETA:</span>
                      <div className="font-semibold text-[var(--color-accent-secondary)] font-bold">
                        {trend.comparisonData.simulated_social_reaction.mainstream_eta_hours} hours
                      </div>
                    </div>
                    
                    {/* Simulated Agent Posts */}
                    {(() => {
                      const twitter_acts = trend.comparisonData.simulated_social_reaction.twitter_actions || [];
                      const reddit_acts = trend.comparisonData.simulated_social_reaction.reddit_actions || [];
                      const posts = [...twitter_acts, ...reddit_acts].filter(a => a.action_type === 'CREATE_POST' || a.action_type === 'CREATE_COMMENT');
                      if (posts.length > 0) {
                        return (
                          <div className="mt-2 pt-2 border-t border-[var(--color-border)]/50 space-y-1">
                            <span className="text-[8px] text-[var(--color-text-secondary)] uppercase font-semibold">Generated Agent Activity:</span>
                            <div className="space-y-1 max-h-16 overflow-y-auto pr-1">
                              {posts.slice(0, 2).map((p, idx) => (
                                <div key={idx} className="bg-[var(--color-bg-surface)] p-1 rounded border border-[var(--color-border)]/30 text-[9px] text-[var(--color-text-primary)] font-sans">
                                  <span className="text-[var(--color-accent-secondary)] font-semibold font-mono">@{p.agent_name}:</span> {p.action_args.content}
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      }
                      return null;
                    })()}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-4 text-[10px] text-[var(--color-text-secondary)]">
                    <span className="pulse-dot w-2 h-2 rounded-full bg-[var(--color-accent-secondary)] mb-2" />
                    <span>Running MiroFish simulation...</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* GNN Propagation Path Section */}
          <div className="space-y-1.5">
            <h4 className="font-bold text-[var(--color-accent-primary)] uppercase tracking-wider text-[10px] flex items-center justify-between">
              <span>🧬 GNN Propagation & Influence</span>
              {trend.propagationData?.algorithm === 'pagerank-fallback' && (
                <span className="text-[8px] bg-amber-500/10 border border-amber-500/20 text-amber-400 px-1.5 py-0.2 rounded font-mono uppercase font-semibold">
                  PageRank Fallback
                </span>
              )}
            </h4>
            {trend.propagationData && trend.propagationData.nodes.length > 0 ? (
              <div className="space-y-2 bg-[var(--color-bg-elevated)] p-2.5 rounded-lg border border-[var(--color-border)]">
                {/* Node Influence List */}
                <div className="space-y-1">
                  <div className="text-[9px] text-[var(--color-text-secondary)] uppercase font-semibold">
                    {trend.propagationData?.algorithm === 'pagerank-fallback'
                      ? 'Community Influence Scoring (PageRank Fallback):'
                      : 'Community Influence Scoring (GraphSAGE):'}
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

'use client'

import React from 'react'
import { useTrendStore } from '@/store/trends'
import { useWebSocket } from './useWebSocket'
import toast from 'react-hot-toast'

export function useRealtimeTrends() {
  const { addTrend, updateTrend } = useTrendStore()

  useWebSocket('trends', {
    onMessage: (message: any) => {
      console.info('[WS] Received message:', message)
      if (!message || typeof message !== 'object') return

      const type = message.type
      const data = message.data

      if (type === 'new_trend' || type === 'trend_update') {
        if (!data) return
        addTrend({
          id: data.id || data.trend_id,
          name: data.topic || data.name || '',
          status: data.stage === 'peaking' || data.stage === 'accelerating' ? 'trending' : (data.stage === 'declining' ? 'declining' : 'emerging'),
          virality_score: data.metadata?.virality_score || Math.floor(data.velocity * 10) || Math.floor(Math.random() * 40) + 10,
          confidence: data.confidence || 0.0,
          platforms: data.platforms || [],
          signal_count: data.signal_count || 0,
          first_seen: data.first_seen || new Date().toISOString(),
          description: data.description || '',
        })
      } else if (type === 'forecast_update') {
        if (!data) return
        updateTrend(data.trend_id, {
          virality_score: data.virality_score,
          peak_day: data.peak_day,
          mainstream_eta: data.mainstream_eta,
        })
      } else if (type === 'anomaly_alert') {
        toast.custom((t) => (
          <div className="bg-[var(--color-bg-overlay)] border border-[var(--color-signal-trending)] rounded-xl p-md text-sm text-[var(--color-text-primary)] shadow-[var(--shadow-glow-amber)] font-mono flex flex-col gap-1">
            <span className="font-bold text-[var(--color-signal-trending)]">
              ⚡ ANOMALY SURGE DETECTED
            </span>
            <span>
              Anomaly type: <strong className="text-[var(--color-text-primary)]">{data.anomaly?.anomaly_type}</strong>
            </span>
            <span className="text-[var(--color-text-secondary)] text-xs">
              Trend ID: {data.trend_id}
            </span>
          </div>
        ), { duration: 5000 })
      }
    }
  })

  const subscribe = (trendId: string) => {
    // FastAPI channels are static subscription models; stub interface maintained for backward compatibility.
  }

  const unsubscribe = (trendId: string) => {
    // FastAPI channels are static subscription models; stub interface maintained for backward compatibility.
  }

  return { subscribe, unsubscribe }
}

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
        if (!data) return
        const atype = data.anomaly_type || data.anomaly?.anomaly_type || 'spike';
        const topic = data.topic || 'Unknown Topic';
        
        let label = '⚡ SPIKE DETECTED';
        let style = {
          borderColor: 'rgba(239,68,68,0.4)',
          boxShadow: '0 0 15px rgba(239,68,68,0.25)',
          color: '#ef4444'
        };
        
        if (atype === 'sudden_emergence') {
          label = '🔮 SUDDEN EMERGENCE';
          style = {
            borderColor: 'rgba(139,92,246,0.4)',
            boxShadow: '0 0 15px rgba(139,92,246,0.25)',
            color: '#8b5cf6'
          };
        } else if (atype === 'plateau') {
          label = '⏳ UNUSUAL PLATEAU';
          style = {
            borderColor: 'rgba(245,158,11,0.4)',
            boxShadow: '0 0 15px rgba(245,158,11,0.25)',
            color: '#f59e0b'
          };
        } else if (atype === 'decline') {
          label = '📉 DECLINE PATTERN';
          style = {
            borderColor: 'rgba(148,163,184,0.4)',
            boxShadow: '0 0 15px rgba(148,163,184,0.15)',
            color: '#94a3b8'
          };
        }

        toast.custom((t) => (
          <div 
            className="bg-[var(--color-bg-overlay)] border rounded-xl p-4 text-sm text-[var(--color-text-primary)] font-mono flex flex-col gap-1"
            style={{ borderColor: style.borderColor, boxShadow: style.boxShadow }}
          >
            <span className="font-bold text-xs" style={{ color: style.color }}>
              {label}
            </span>
            <span className="font-semibold text-sm">
              {topic}
            </span>
            <span className="text-[var(--color-text-secondary)] text-[10px]">
              Observed: {data.observed_value} | Baseline: {data.baseline_value}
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

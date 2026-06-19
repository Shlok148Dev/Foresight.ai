'use client'

import React, { useEffect, useRef } from 'react'
import { io, Socket } from 'socket.io-client'
import { useTrendStore } from '@/store/trends'
import toast from 'react-hot-toast'

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:8000'

export function useRealtimeTrends() {
  const socketRef = useRef<Socket | null>(null)
  const { addTrend, updateTrend } = useTrendStore()

  useEffect(() => {
    const socket = io(WS_URL, {
      transports: ['websocket'],
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 30000,
    })
    socketRef.current = socket

    socket.on('connect', () => {
      console.info('[WS] connected')
    })

    socket.on('trend_update', (data: any) => {
      addTrend(data)
    })

    socket.on('forecast_update', (data: any) => {
      updateTrend(data.trend_id, data)
    })

    socket.on('anomaly_alert', (data: any) => {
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
    })

    socket.on('disconnect', () => {
      console.warn('[WS] disconnected')
    })

    return () => {
      socket.disconnect()
    }
  }, [addTrend, updateTrend])

  const subscribe = (trendId: string) => {
    socketRef.current?.emit('subscribe_trend', { trend_id: trendId })
  }

  const unsubscribe = (trendId: string) => {
    socketRef.current?.emit('unsubscribe_trend', { trend_id: trendId })
  }

  return { subscribe, unsubscribe }
}

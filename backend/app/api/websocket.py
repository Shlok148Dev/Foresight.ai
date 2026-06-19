"""
Foresight — WebSocket Hub
==========================
Phase 2D: Real-time signal streaming via WebSocket.
Clients subscribe to `/ws/signals`, `/ws/trends`, or `/ws/stats`.
"""

from __future__ import annotations

import asyncio
import json
import logging
from typing import Dict, Set

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

logger = logging.getLogger("foresight.ws")

router = APIRouter(tags=["realtime"])


class ConnectionManager:
    """Thread-safe WebSocket connection manager with channel support."""

    def __init__(self) -> None:
        # channel -> set of connected sockets
        self._channels: Dict[str, Set[WebSocket]] = {}
        self._lock = asyncio.Lock()

    async def connect(self, websocket: WebSocket, channel: str) -> None:
        await websocket.accept()
        async with self._lock:
            if channel not in self._channels:
                self._channels[channel] = set()
            self._channels[channel].add(websocket)
        logger.info("WS connected: channel=%s total=%d", channel, self._count())

    async def disconnect(self, websocket: WebSocket, channel: str) -> None:
        async with self._lock:
            if channel in self._channels:
                self._channels[channel].discard(websocket)
        logger.info("WS disconnected: channel=%s total=%d", channel, self._count())

    async def broadcast(self, message: dict | str, channel: str | None = None) -> None:
        """Broadcast message to all or a specific channel."""
        # For backward compatibility with old broadcast signature:
        if channel is None and isinstance(message, dict):
            msg_type = message.get("type")
            if msg_type == "new_signal":
                channel = "signals"
            elif msg_type in ("new_trend", "trend_update", "forecast_update"):
                channel = "trends"
            elif msg_type == "stats":
                channel = "stats"

        if isinstance(message, dict):
            payload = json.dumps(message)
        else:
            payload = message

        async with self._lock:
            if channel is not None:
                targets = list(self._channels.get(channel, set()))
            else:
                targets = []
                for ch in self._channels.values():
                    targets.extend(ch)
                targets = list(set(targets))

        dead: list[WebSocket] = []
        for ws in targets:
            try:
                await ws.send_text(payload)
            except Exception:
                dead.append(ws)

        if dead:
            async with self._lock:
                for ch_name, ws_set in self._channels.items():
                    for ws in dead:
                        ws_set.discard(ws)

    async def send_personal(self, message: dict | str, websocket: WebSocket) -> None:
        """Send message to a specific client."""
        if isinstance(message, dict):
            payload = json.dumps(message)
        else:
            payload = message
        await websocket.send_text(payload)

    # For backward compatibility
    async def subscribe(self, topic: str, ws: WebSocket) -> None:
        await self.connect(ws, topic)

    async def unsubscribe(self, topic: str, ws: WebSocket) -> None:
        await self.disconnect(ws, topic)

    def _count(self) -> int:
        return sum(len(v) for v in self._channels.values())


# Alias for backward compatibility
ConnectionHub = ConnectionManager

manager = ConnectionManager()


# ── Background Stats Broadcaster ───────────────────────────────────

async def stats_broadcaster() -> None:
    """Periodically broadcasts signal and detection counts to /ws/stats."""
    while True:
        try:
            from app.db.database import async_session_factory
            from app.models.database import Signal, Trend
            from sqlalchemy import select, func

            async with async_session_factory() as db:
                signal_count_res = await db.execute(select(func.count(Signal.id)))
                signal_count = signal_count_res.scalar() or 0

                detections_count_res = await db.execute(select(func.count(Trend.id)))
                detections_count = detections_count_res.scalar() or 0

            await manager.broadcast(
                {
                    "type": "stats",
                    "data": {
                        "signal_count": signal_count,
                        "active_detections": detections_count,
                    },
                },
                channel="stats",
            )
        except Exception as e:
            logger.error("Error in stats broadcaster: %s", e, exc_info=True)
        await asyncio.sleep(30)


stats_task: asyncio.Task | None = None


@router.on_event("startup")
async def start_stats_broadcaster() -> None:
    import os
    if os.getenv("TESTING") == "true" or os.getenv("APP_ENV") == "testing":
        logger.info("Skipping stats broadcaster background task during testing.")
        return
    global stats_task
    stats_task = asyncio.create_task(stats_broadcaster())


@router.on_event("shutdown")
async def stop_stats_broadcaster() -> None:
    global stats_task
    if stats_task:
        stats_task.cancel()
        try:
            await stats_task
        except asyncio.CancelledError:
            pass


# ── Endpoints ─────────────────────────────────────────────────────

@router.websocket("/ws/signals")
async def ws_signals(websocket: WebSocket) -> None:
    """Real-time signal feed."""
    await manager.connect(websocket, "signals")
    try:
        await websocket.send_json({"type": "connected", "channel": "signals"})
        while True:
            data = await websocket.receive_text()
            if data == "ping":
                await websocket.send_text("pong")
    except WebSocketDisconnect:
        await manager.disconnect(websocket, "signals")


@router.websocket("/ws/trends")
async def ws_trends(websocket: WebSocket) -> None:
    """Real-time trend detection feed."""
    await manager.connect(websocket, "trends")
    try:
        await websocket.send_json({"type": "connected", "channel": "trends"})
        while True:
            data = await websocket.receive_text()
            if data == "ping":
                await websocket.send_text("pong")
    except WebSocketDisconnect:
        await manager.disconnect(websocket, "trends")


@router.websocket("/ws/stats")
async def ws_stats(websocket: WebSocket) -> None:
    """Periodic stats feed."""
    await manager.connect(websocket, "stats")
    try:
        # Send initial stats immediately
        from app.db.database import async_session_factory
        from app.models.database import Signal, Trend
        from sqlalchemy import select, func

        try:
            async with async_session_factory() as db:
                signal_count_res = await db.execute(select(func.count(Signal.id)))
                signal_count = signal_count_res.scalar() or 0

                detections_count_res = await db.execute(select(func.count(Trend.id)))
                detections_count = detections_count_res.scalar() or 0
        except Exception:
            signal_count = 0
            detections_count = 0

        await websocket.send_json({
            "type": "connected",
            "channel": "stats",
            "data": {
                "signal_count": signal_count,
                "active_detections": detections_count
            }
        })
        while True:
            data = await websocket.receive_text()
            if data == "ping":
                await websocket.send_text("pong")
    except WebSocketDisconnect:
        await manager.disconnect(websocket, "stats")

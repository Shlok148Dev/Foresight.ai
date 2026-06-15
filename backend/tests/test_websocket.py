import pytest
from unittest.mock import AsyncMock
from fastapi import WebSocket
from fastapi.testclient import TestClient

from app.api.websocket import ConnectionManager
from app.main import app


@pytest.mark.asyncio
async def test_connection_manager_connect_disconnect():
    conn_mgr = ConnectionManager()
    
    # Mock WebSocket
    mock_ws = AsyncMock(spec=WebSocket)
    
    # Test connect
    await conn_mgr.connect(mock_ws, "signals")
    assert mock_ws in conn_mgr._channels["signals"]
    mock_ws.accept.assert_awaited_once()
    
    # Test disconnect
    await conn_mgr.disconnect(mock_ws, "signals")
    assert mock_ws not in conn_mgr._channels["signals"]


@pytest.mark.asyncio
async def test_connection_manager_broadcast_channel():
    conn_mgr = ConnectionManager()
    
    mock_ws_signals = AsyncMock(spec=WebSocket)
    mock_ws_trends = AsyncMock(spec=WebSocket)
    
    await conn_mgr.connect(mock_ws_signals, "signals")
    await conn_mgr.connect(mock_ws_trends, "trends")
    
    # Broadcast to specific channel
    payload = {"type": "new_signal", "text": "test"}
    await conn_mgr.broadcast(payload, "signals")
    
    # Only signals should receive the message
    mock_ws_signals.send_text.assert_awaited_once()
    mock_ws_trends.send_text.assert_not_awaited()


@pytest.mark.asyncio
async def test_connection_manager_broadcast_all():
    conn_mgr = ConnectionManager()
    
    mock_ws_signals = AsyncMock(spec=WebSocket)
    mock_ws_trends = AsyncMock(spec=WebSocket)
    
    await conn_mgr.connect(mock_ws_signals, "signals")
    await conn_mgr.connect(mock_ws_trends, "trends")
    
    # Broadcast to all (channel=None)
    payload = {"type": "system_alert", "text": "hello"}
    await conn_mgr.broadcast(payload, channel=None)
    
    # Both should receive the message
    mock_ws_signals.send_text.assert_awaited_once()
    mock_ws_trends.send_text.assert_awaited_once()


@pytest.mark.asyncio
async def test_connection_manager_send_personal():
    conn_mgr = ConnectionManager()
    mock_ws = AsyncMock(spec=WebSocket)
    
    payload = {"msg": "secret"}
    await conn_mgr.send_personal(payload, mock_ws)
    mock_ws.send_text.assert_awaited_once()


def test_websocket_endpoints():
    from unittest.mock import patch, AsyncMock
    with patch("app.main.close_redis", new_callable=AsyncMock):
        with TestClient(app) as client:
            # Test /ws/signals
            with client.websocket_connect("/ws/signals") as websocket:
                data = websocket.receive_json()
                assert data["type"] == "connected"
                assert data["channel"] == "signals"
                
                websocket.send_text("ping")
                resp = None
                for _ in range(5):
                    r = websocket.receive_text()
                    if r == "pong":
                        resp = r
                        break
                assert resp == "pong"
                
            # Test /ws/trends
            with client.websocket_connect("/ws/trends") as websocket:
                data = websocket.receive_json()
                assert data["type"] == "connected"
                assert data["channel"] == "trends"
                
                websocket.send_text("ping")
                resp = None
                for _ in range(5):
                    r = websocket.receive_text()
                    if r == "pong":
                        resp = r
                        break
                assert resp == "pong"

            # Test /ws/stats
            with client.websocket_connect("/ws/stats") as websocket:
                data = websocket.receive_json()
                assert data["type"] in ("connected", "stats")
                
                websocket.send_text("ping")
                received_pong = False
                for _ in range(5):
                    resp = websocket.receive_text()
                    if resp == "pong":
                        received_pong = True
                        break
                assert received_pong, "Did not receive pong response"

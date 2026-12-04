import { useCallback, useEffect, useRef, useState } from 'react';
import { HostView } from './components/HostView';
import { PlayerView } from './components/PlayerView';
import type {
  ClientToServerMessage,
  RoomSnapshot,
  ServerToClientMessage,
} from './shared/quizTypes';

type AppRole = 'host' | 'player';

function getInitialRoute(): { role: AppRole; joinCode: string } {
  const params = new URLSearchParams(window.location.search);
  const joinParam = params.get('join')?.trim().toUpperCase() ?? '';
  const roleParam = params.get('role');
  if (joinParam || roleParam === 'player') {
    return { role: 'player', joinCode: joinParam };
  }
  return { role: 'host', joinCode: '' };
}

function getOrCreatePlayerId(): string {
  let id = sessionStorage.getItem('quiz_player_id');
  if (!id) {
    id = `p-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`;
    sessionStorage.setItem('quiz_player_id', id);
  }
  return id;
}

export default function App() {
  const initial = getInitialRoute();
  const [role, setRole] = useState<AppRole>(initial.role);
  const [joinCode, setJoinCode] = useState(initial.joinCode);
  const [playerId] = useState(getOrCreatePlayerId);

  const [snapshot, setSnapshot] = useState<RoomSnapshot | null>(null);
  const [connected, setConnected] = useState(false);
  const [hasJoined, setHasJoined] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const roleRef = useRef<AppRole>(role);
  const hasJoinedRef = useRef<boolean>(hasJoined);
  roleRef.current = role;
  hasJoinedRef.current = hasJoined;

  const sendMessage = useCallback((msg: ClientToServerMessage) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
    }
  }, []);

  useEffect(() => {
    let disposed = false;
    let reconnectTimer: number | null = null;

    const connect = () => {
      if (disposed) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        if (disposed) {
          ws.close();
          return;
        }
        setConnected(true);
        if (roleRef.current === 'host') {
          const savedHostRoom = sessionStorage.getItem('quiz_host_room') ?? undefined;
          ws.send(JSON.stringify({ type: 'HOST_REGISTER', roomCode: savedHostRoom }));
        } else {
          const savedRoom = sessionStorage.getItem('quiz_player_room');
          if (hasJoinedRef.current && savedRoom) {
            ws.send(
              JSON.stringify({
                type: 'PLAYER_RECONNECT',
                roomCode: savedRoom,
                playerId,
              })
            );
          }
        }
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data) as ServerToClientMessage;
          if (msg.type === 'STATE_SYNC') {
            setSnapshot(msg.snapshot);
            if (roleRef.current === 'host') {
              sessionStorage.setItem('quiz_host_room', msg.snapshot.roomCode);
            }
          } else if (msg.type === 'PLAYER_JOINED_ACK') {
            setHasJoined(true);
            setErrorMessage(null);
            setSnapshot(msg.snapshot);
          } else if (msg.type === 'ERROR') {
            setErrorMessage(msg.message);
            if (msg.message.includes('không tồn tại') || msg.message.includes('Phiên chơi cũ')) {
              setHasJoined(false);
            }
          }
        } catch {
          // ignore malformed messages
        }
      };

      ws.onclose = () => {
        setConnected(false);
        if (!disposed) {
          reconnectTimer = window.setTimeout(connect, 1500);
        }
      };
    };

    connect();

    return () => {
      disposed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, [playerId, role]);

  const switchToPlayer = () => {
    const code = snapshot?.roomCode ?? '';
    setJoinCode(code);
    setHasJoined(false);
    setSnapshot(null);
    setErrorMessage(null);
    setRole('player');
    const url = new URL(window.location.href);
    if (code) url.searchParams.set('join', code);
    else url.searchParams.set('role', 'player');
    window.history.replaceState({}, '', url.toString());
  };

  const switchToHost = () => {
    setHasJoined(false);
    setSnapshot(null);
    setErrorMessage(null);
    setRole('host');
    const url = new URL(window.location.href);
    url.searchParams.delete('join');
    url.searchParams.delete('role');
    window.history.replaceState({}, '', url.toString());
  };

  if (role === 'player') {
    return (
      <PlayerView
        initialRoomCode={joinCode}
        playerId={playerId}
        snapshot={snapshot}
        hasJoined={hasJoined}
        errorMessage={errorMessage}
        sendMessage={sendMessage}
        onClearError={() => setErrorMessage(null)}
        onSwitchToHost={switchToHost}
      />
    );
  }

  return (
    <HostView
      snapshot={snapshot}
      connected={connected}
      sendMessage={sendMessage}
      onSwitchToPlayer={switchToPlayer}
    />
  );
}

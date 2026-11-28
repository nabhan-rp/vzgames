import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useRegisterOnlineRoomPause } from '../context/GamePauseContext';
import { useMultiplayerAuth } from '../context/MultiplayerAuthContext';
import {
  MULTIPLAYER_GAME_CONFIG,
  generateRoomCode,
  normalizeRoomCode,
  type MultiplayerGameType,
  type PlayerSeat,
  type RoomPauseState,
  type RoomPresenceEvent,
  type RoomSeat,
  type RoomSnapshot,
} from '../utils/multiplayerEngine';

export interface UseMultiplayerRoomResult<TState> {
  connected: boolean;
  connecting: boolean;
  roomCode: string | null;
  seat: RoomSeat | null;
  maxPlayers: number;
  players: RoomSnapshot['players'];
  remoteState: TState | null;
  pauseState: RoomPauseState | null;
  presenceEvents: RoomPresenceEvent[];
  isPausedByMe: boolean;
  error: string | null;
  createRoom: (playerName: string, options?: Record<string, unknown>) => void;
  joinRoom: (code: string, playerName: string) => void;
  sendMove: (action: Record<string, unknown>) => void;
  sendSync: (payload: Record<string, unknown>) => void;
  pauseRoom: () => void;
  resumeRoom: () => void;
  requestRematch: (options?: Record<string, unknown>) => void;
  leaveRoom: () => void;
}

export function useMultiplayerRoom<TState>(
  gameType: MultiplayerGameType,
  onSyncMessage?: (payload: Record<string, unknown>, fromSeat: PlayerSeat) => void
): UseMultiplayerRoomResult<TState> {
  const auth = useMultiplayerAuth();
  const registrationId = useId();
  const wsRef = useRef<WebSocket | null>(null);
  const wsRoomTargetRef = useRef<string | null>(null);
  const clientIdRef = useRef<string>(
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `vz-${Math.random().toString(36).slice(2, 12)}`
  );
  const onSyncRef = useRef(onSyncMessage);
  onSyncRef.current = onSyncMessage;

  const gameCfg = MULTIPLAYER_GAME_CONFIG[gameType] || { minPlayers: 2, maxPlayers: 2 };

  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [seat, setSeat] = useState<RoomSeat | null>(null);
  const [players, setPlayers] = useState<RoomSnapshot['players']>([]);
  const [remoteState, setRemoteState] = useState<TState | null>(null);
  const [pauseState, setPauseState] = useState<RoomPauseState | null>(null);
  const [presenceEvents, setPresenceEvents] = useState<RoomPresenceEvent[]>([]);
  const [error, setError] = useState<string | null>(null);

  const ensureSocket = useCallback((targetRoom: string): Promise<WebSocket> => {
    const cleanRoom = normalizeRoomCode(targetRoom) || 'GLOBAL';
    const existing = wsRef.current;
    if (
      existing &&
      existing.readyState === WebSocket.OPEN &&
      wsRoomTargetRef.current === cleanRoom
    ) {
      return Promise.resolve(existing);
    }

    if (existing) {
      try {
        existing.close();
      } catch {
        // ignore
      }
      wsRef.current = null;
    }

    return new Promise((resolve, reject) => {
      try {
        setConnecting(true);
        setError(null);
        const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const url = `${proto}//${window.location.host}/ws/multiplayer?room=${encodeURIComponent(
          cleanRoom
        )}&game=${encodeURIComponent(gameType)}`;
        const ws = new WebSocket(url);
        wsRef.current = ws;
        wsRoomTargetRef.current = cleanRoom;

        ws.onopen = () => {
          setConnected(true);
          setConnecting(false);
          resolve(ws);
        };

        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(String(event.data || '{}')) as {
              type?: string;
              seat?: RoomSeat;
              snapshot?: RoomSnapshot;
              error?: string;
              code?: string;
              payload?: Record<string, unknown>;
              fromSeat?: RoomSeat;
            };
            if (msg.type === 'room:state' && msg.snapshot) {
              setRoomCode(msg.snapshot.code);
              if (typeof msg.seat === 'number' && msg.seat >= 1 && msg.seat <= 8) {
                setSeat(msg.seat as RoomSeat);
              }
              setPlayers(msg.snapshot.players);
              setRemoteState(msg.snapshot.state as TState);
              setPauseState(msg.snapshot.pauseState ?? null);
              setPresenceEvents(Array.isArray(msg.snapshot.presenceEvents) ? msg.snapshot.presenceEvents : []);
              setError(null);
            } else if (msg.type === 'room:sync' && msg.payload && msg.fromSeat) {
              onSyncRef.current?.(msg.payload, (msg.fromSeat === 2 ? 2 : 1) as PlayerSeat);
            } else if (msg.type === 'room:error' && msg.error) {
              setError(msg.error);
            }
          } catch {
            // Ignore malformed socket frames
          }
        };

        ws.onerror = () => {
          setConnecting(false);
          setConnected(false);
          setError('Gagal terhubung ke server multiplayer Durable Objects / WebSocket.');
          reject(new Error('WebSocket error'));
        };

        ws.onclose = () => {
          setConnected(false);
          setConnecting(false);
        };
      } catch (err) {
        setConnecting(false);
        reject(err);
      }
    });
  }, [gameType]);

  const createRoom = useCallback(
    (playerName: string, options?: Record<string, unknown>) => {
      void (async () => {
        const token = await auth.getAccessToken();
        if (!auth.user.isAuthenticated || !token) {
          setError(
            'Pembuat room (Host) wajib login akun SSO terlebih dahulu. Pemain lain dapat bergabung langsung dengan kode akses.'
          );
          auth.onOpenSso();
          return;
        }
        const preferredCode = generateRoomCode();
        const ws = await ensureSocket(preferredCode);
        ws.send(
          JSON.stringify({
            type: 'room:create',
            gameType,
            clientId: clientIdRef.current,
            playerName: auth.user.name || playerName,
            authToken: token,
            options: {
              ...options,
              preferredCode,
            },
          })
        );
      })().catch(() => {});
    },
    [auth, ensureSocket, gameType]
  );

  const joinRoom = useCallback(
    (code: string, playerName: string) => {
      const cleanCode = normalizeRoomCode(code);
      if (cleanCode.length < 4) {
        setError('Masukkan kode akses room 6 karakter yang valid.');
        return;
      }
      void (async () => {
        const token = auth.user.isAuthenticated ? await auth.getAccessToken() : null;
        const ws = await ensureSocket(cleanCode);
        ws.send(
          JSON.stringify({
            type: 'room:join',
            code: cleanCode,
            gameType,
            clientId: clientIdRef.current,
            playerName: playerName.trim() || (auth.user.isAuthenticated ? auth.user.name : 'Pemain Tamu'),
            authToken: token || undefined,
          })
        );
      })().catch(() => {});
    },
    [auth, ensureSocket, gameType]
  );

  const sendMove = useCallback((action: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    ws.send(
      JSON.stringify({
        type: 'room:move',
        clientId: clientIdRef.current,
        action,
      })
    );
  }, []);

  const sendSync = useCallback((payload: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    ws.send(
      JSON.stringify({
        type: 'room:sync',
        clientId: clientIdRef.current,
        payload,
      })
    );
  }, []);

  const pauseRoom = useCallback(() => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    ws.send(
      JSON.stringify({
        type: 'room:pause',
        clientId: clientIdRef.current,
      })
    );
  }, []);

  const resumeRoom = useCallback(() => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    ws.send(
      JSON.stringify({
        type: 'room:resume',
        clientId: clientIdRef.current,
      })
    );
  }, []);

  const requestRematch = useCallback((options?: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    ws.send(
      JSON.stringify({
        type: 'room:rematch',
        clientId: clientIdRef.current,
        options,
      })
    );
  }, []);

  const leaveRoom = useCallback(() => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'room:leave', clientId: clientIdRef.current }));
      ws.close();
    }
    wsRef.current = null;
    wsRoomTargetRef.current = null;
    setConnected(false);
    setRoomCode(null);
    setSeat(null);
    setPlayers([]);
    setRemoteState(null);
    setPauseState(null);
    setPresenceEvents([]);
    setError(null);
  }, []);

  useEffect(() => {
    return () => {
      const ws = wsRef.current;
      if (ws) {
        try {
          ws.close();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const isPausedByMe = Boolean(
    pauseState && pauseState.pausedByClientId === clientIdRef.current
  );
  const myPlayer = players.find((p) => p.seat === seat);
  const isHost = Boolean(myPlayer?.isHost || seat === 1);

  const pauseRegistration = useMemo(
    () =>
      roomCode
        ? {
            roomCode,
            seat,
            maxPlayers: gameCfg.maxPlayers,
            minPlayers: gameCfg.minPlayers,
            players,
            pauseState,
            presenceEvents,
            isPausedByMe,
            isHost,
            pauseRoom,
            resumeRoom,
            leaveRoom,
          }
        : null,
    [
      roomCode,
      seat,
      gameCfg.maxPlayers,
      gameCfg.minPlayers,
      players,
      pauseState,
      presenceEvents,
      isPausedByMe,
      isHost,
      pauseRoom,
      resumeRoom,
      leaveRoom,
    ]
  );

  useRegisterOnlineRoomPause(registrationId, pauseRegistration);

  return {
    connected,
    connecting,
    roomCode,
    seat,
    maxPlayers: gameCfg.maxPlayers,
    players,
    remoteState,
    pauseState,
    presenceEvents,
    isPausedByMe,
    error,
    createRoom,
    joinRoom,
    sendMove,
    sendSync,
    pauseRoom,
    resumeRoom,
    requestRematch,
    leaveRoom,
  };
}


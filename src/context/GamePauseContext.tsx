import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { RoomPauseState, RoomPresenceEvent, RoomSeat, RoomSnapshot } from '../utils/multiplayerEngine';

export interface OnlineRoomPauseRegistration {
  roomCode: string;
  seat: RoomSeat | null;
  maxPlayers: number;
  minPlayers?: number;
  players: RoomSnapshot['players'];
  pauseState: RoomPauseState | null;
  presenceEvents: RoomPresenceEvent[];
  isPausedByMe: boolean;
  isHost: boolean;
  pauseRoom: () => void;
  resumeRoom: () => void;
  leaveRoom: () => void;
}

interface GamePauseContextValue {
  canPause: boolean;
  isOfflinePaused: boolean;
  isPaused: boolean;
  restartNonce: number;
  onlineRoom: OnlineRoomPauseRegistration | null;
  setOfflinePaused: (paused: boolean) => void;
  togglePause: () => void;
  triggerRestart: () => void;
  registerOnlineRoom: (id: string, registration: OnlineRoomPauseRegistration | null) => void;
}

const GamePauseContext = createContext<GamePauseContextValue | null>(null);

interface GamePauseProviderProps {
  canPause: boolean;
  resetKey: string;
  children: ReactNode;
}

export function GamePauseProvider({ canPause, resetKey, children }: GamePauseProviderProps) {
  const [isOfflinePaused, setIsOfflinePaused] = useState(false);
  const [restartNonce, setRestartNonce] = useState(0);
  const [onlineRoom, setOnlineRoom] = useState<OnlineRoomPauseRegistration | null>(null);
  const activeOwnerIdRef = useRef<string | null>(null);

  // Reset pause state whenever the active game slug changes or pause capability turns off
  useEffect(() => {
    setIsOfflinePaused(false);
    setRestartNonce(0);
    setOnlineRoom(null);
    activeOwnerIdRef.current = null;
  }, [resetKey, canPause]);

  const registerOnlineRoom = useCallback(
    (id: string, registration: OnlineRoomPauseRegistration | null) => {
      if (registration) {
        activeOwnerIdRef.current = id;
        setOnlineRoom(registration);
      } else if (activeOwnerIdRef.current === id) {
        activeOwnerIdRef.current = null;
        setOnlineRoom(null);
      }
    },
    []
  );

  const setOfflinePaused = useCallback(
    (paused: boolean) => {
      if (!canPause) return;
      setIsOfflinePaused(paused);
    },
    [canPause]
  );

  const togglePause = useCallback(() => {
    if (!canPause) return;
    if (onlineRoom) {
      if (onlineRoom.pauseState) {
        if (
          onlineRoom.isPausedByMe ||
          onlineRoom.isHost ||
          onlineRoom.pauseState.reason !== 'player_paused'
        ) {
          onlineRoom.resumeRoom();
        }
      } else {
        onlineRoom.pauseRoom();
      }
      return;
    }
    setIsOfflinePaused((prev) => !prev);
  }, [canPause, onlineRoom]);

  const triggerRestart = useCallback(() => {
    setIsOfflinePaused(false);
    setRestartNonce((n) => n + 1);
  }, []);

  const isPaused = canPause && (isOfflinePaused || Boolean(onlineRoom?.pauseState));

  const value = useMemo<GamePauseContextValue>(
    () => ({
      canPause,
      isOfflinePaused: canPause && isOfflinePaused,
      isPaused,
      restartNonce,
      onlineRoom,
      setOfflinePaused,
      togglePause,
      triggerRestart,
      registerOnlineRoom,
    }),
    [
      canPause,
      isOfflinePaused,
      isPaused,
      restartNonce,
      onlineRoom,
      setOfflinePaused,
      togglePause,
      triggerRestart,
      registerOnlineRoom,
    ]
  );

  return <GamePauseContext.Provider value={value}>{children}</GamePauseContext.Provider>;
}

/**
 * Lightweight hook any mini-game (canvas, timer, action loop) can call to know
 * if the game is currently paused (offline pause OR online room pause).
 * Safe to call even outside GamePauseProvider (defaults to false).
 */
export function useGamePaused(): boolean {
  const ctx = useContext(GamePauseContext);
  return ctx ? ctx.isPaused : false;
}

export function useGamePauseController(): GamePauseContextValue {
  const ctx = useContext(GamePauseContext);
  if (!ctx) {
    return {
      canPause: false,
      isOfflinePaused: false,
      isPaused: false,
      restartNonce: 0,
      onlineRoom: null,
      setOfflinePaused: () => {},
      togglePause: () => {},
      triggerRestart: () => {},
      registerOnlineRoom: () => {},
    };
  }
  return ctx;
}

export function useRegisterOnlineRoomPause(
  id: string,
  registration: OnlineRoomPauseRegistration | null
): void {
  const ctx = useContext(GamePauseContext);
  const register = ctx?.registerOnlineRoom;

  useEffect(() => {
    if (!register) return;
    register(id, registration);
  }, [register, id, registration]);

  useEffect(() => {
    if (!register) return;
    return () => {
      register(id, null);
    };
  }, [register, id]);
}

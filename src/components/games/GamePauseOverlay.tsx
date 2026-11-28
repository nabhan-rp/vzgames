import { useEffect, useState } from 'react';
import {
  Clock,
  Home,
  LogOut,
  Pause,
  Play,
  RotateCcw,
  Users,
  WifiOff,
} from 'lucide-react';
import type { OnlineRoomPauseRegistration } from '../../context/GamePauseContext';
import type { Language } from '../../types/games';
import type { RoomPresenceEvent } from '../../utils/multiplayerEngine';

interface GamePauseOverlayProps {
  lang: Language;
  gameTitle: string;
  isOfflinePaused: boolean;
  onlineRoom: OnlineRoomPauseRegistration | null;
  onResumeOffline: () => void;
  onRestartOffline: () => void;
  onBackToPortal: () => void;
}

function formatElapsed(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatPresenceEvent(ev: RoomPresenceEvent, lang: Language): string {
  const name = ev.playerName;
  if (lang === 'en') {
    switch (ev.type) {
      case 'joined':
        return `${name} joined the room`;
      case 'paused':
        return `${name} paused the game`;
      case 'resumed':
        return `${name} resumed the game`;
      case 'disconnected':
        return `${name} lost connection`;
      case 'left':
        return `${name} left the room`;
      case 'rejoined':
        return `${name} reconnected`;
    }
  }
  switch (ev.type) {
    case 'joined':
      return `${name} bergabung ke ruangan`;
    case 'paused':
      return `${name} menjeda permainan`;
    case 'resumed':
      return `${name} melanjutkan permainan`;
    case 'disconnected':
      return `${name} terputus dari koneksi`;
    case 'left':
      return `${name} keluar dari ruangan`;
    case 'rejoined':
      return `${name} terhubung kembali`;
  }
}

export function GamePauseOverlay({
  lang,
  gameTitle,
  isOfflinePaused,
  onlineRoom,
  onResumeOffline,
  onRestartOffline,
  onBackToPortal,
}: GamePauseOverlayProps) {
  const [waitingMinimized, setWaitingMinimized] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const onlinePause = onlineRoom?.pauseState ?? null;

  // Reset minimized waiting state whenever pause event changes or clears
  useEffect(() => {
    setWaitingMinimized(false);
  }, [onlinePause?.pausedAt, onlinePause?.reason, onlinePause?.pausedByClientId]);

  useEffect(() => {
    if (!onlinePause) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [onlinePause]);

  // 1) ONLINE MULTIPLAYER PAUSE / PLAYER DISCONNECTED / PLAYER LEFT OVERLAY
  if (onlineRoom && onlinePause) {
    const elapsed = formatElapsed(nowMs - onlinePause.pausedAt);
    const connectedPlayers = onlineRoom.players.filter((p) => p.connected);
    const canResume =
      onlineRoom.isPausedByMe ||
      onlineRoom.isHost ||
      onlinePause.reason !== 'player_paused';

    const headline = (() => {
      if (onlinePause.reason === 'player_left') {
        return lang === 'id'
          ? `${onlinePause.pausedByName} telah keluar dari ruangan`
          : `${onlinePause.pausedByName} left the room`;
      }
      if (onlinePause.reason === 'player_disconnected') {
        return lang === 'id'
          ? `${onlinePause.pausedByName} terputus dari koneksi`
          : `${onlinePause.pausedByName} disconnected`;
      }
      if (onlineRoom.isPausedByMe) {
        return lang === 'id'
          ? 'Anda sedang menjeda permainan'
          : 'You paused the match';
      }
      return lang === 'id'
        ? `${onlinePause.pausedByName} sedang menjeda permainan`
        : `${onlinePause.pausedByName} is pausing the game`;
    })();

    const subtitle = (() => {
      if (onlinePause.reason === 'player_left') {
        return lang === 'id'
          ? 'Anda dapat memilih tetap menunggu pemain baru di ruangan ini atau keluar dari ruangan.'
          : 'You can wait in this room for another player or leave the room now.';
      }
      if (onlinePause.reason === 'player_disconnected') {
        return lang === 'id'
          ? 'Permainan dijeda sementara sambil menunggu pemain terhubung kembali. Pilih menunggu atau keluar.'
          : 'Match is paused while waiting for the player to reconnect. Choose to wait or leave.';
      }
      if (onlineRoom.isPausedByMe) {
        return lang === 'id'
          ? 'Semua pemain di ruangan melihat notifikasi jeda secara langsung hingga Anda melanjutkan.'
          : 'All players in this room see the live pause notice until you resume.';
      }
      return lang === 'id'
        ? 'Permainan dibekukan sementara. Anda dapat memilih menunggu di ruangan atau keluar.'
        : 'Match is temporarily frozen. You can choose to wait in the room or leave.';
    })();

    const recentEvents = onlineRoom.presenceEvents.slice(-4).reverse();

    if (waitingMinimized) {
      return (
        <div
          data-testid="online-waiting-banner"
          className="absolute inset-x-3 top-3 z-30 rounded-xl bg-amber-50/95 dark:bg-[#19150E]/95 border border-amber-300 dark:border-amber-700/70 shadow-lg px-4 py-3 backdrop-blur-md"
        >
          <div className="flex flex-wrap items-center justify-between gap-2.5 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              {onlinePause.reason === 'player_disconnected' ? (
                <WifiOff className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
              ) : (
                <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              )}
              <div className="min-w-0">
                <p className="font-semibold text-slate-900 dark:text-white truncate">
                  {headline} · <span className="font-mono">{elapsed}</span>
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-300">
                  {lang === 'id'
                    ? `Menunggu di ruangan ${onlineRoom.roomCode} (${connectedPlayers.length}/${onlineRoom.maxPlayers} aktif)`
                    : `Waiting in room ${onlineRoom.roomCode} (${connectedPlayers.length}/${onlineRoom.maxPlayers} active)`}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setWaitingMinimized(false)}
                className="px-2.5 py-1.5 rounded-lg border border-amber-300 dark:border-amber-700 bg-white dark:bg-[#13161C] text-slate-800 dark:text-slate-200 font-semibold cursor-pointer"
              >
                {lang === 'id' ? 'Detail Jeda' : 'Pause Details'}
              </button>
              {canResume && (
                <button
                  type="button"
                  data-testid="online-pause-resume-btn"
                  onClick={onlineRoom.resumeRoom}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>{lang === 'id' ? 'Lanjutkan' : 'Resume'}</span>
                </button>
              )}
              <button
                type="button"
                data-testid="online-pause-leave-btn"
                onClick={onlineRoom.leaveRoom}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 font-semibold cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{lang === 'id' ? 'Keluar Ruangan' : 'Leave Room'}</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div
        data-testid="online-pause-overlay"
        role="dialog"
        aria-modal="true"
        aria-label={headline}
        className="absolute inset-0 z-30 flex items-center justify-center p-4 rounded-2xl bg-slate-950/65 backdrop-blur-sm"
      >
        <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#262C3A] shadow-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  onlinePause.reason === 'player_paused'
                    ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                    : 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                }`}
              >
                {onlinePause.reason === 'player_disconnected' ? (
                  <WifiOff className="w-5 h-5" />
                ) : onlinePause.reason === 'player_left' ? (
                  <LogOut className="w-5 h-5" />
                ) : (
                  <Pause className="w-5 h-5" />
                )}
              </div>
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Room {onlineRoom.roomCode} · {elapsed}
                </p>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white leading-snug">
                  {headline}
                </h2>
              </div>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {subtitle}
          </p>

          {/* Active Players Status */}
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0E1117] border border-slate-200/80 dark:border-[#1E2430] space-y-2">
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1">
                <Users className="w-3.5 h-3.5" />
                {lang === 'id' ? 'Status Pemain di Ruangan' : 'Players in Room'}
              </span>
              <span>
                {connectedPlayers.length}/{onlineRoom.maxPlayers}{' '}
                {lang === 'id' ? 'aktif' : 'active'}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {onlineRoom.players.map((p) => (
                <span
                  key={p.seat}
                  className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-mono ${
                    p.connected
                      ? 'bg-white dark:bg-[#161B24] text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-[#252C3A]'
                      : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/50'
                  }`}
                >
                  <strong>P{p.seat}</strong>
                  <span>{p.name}</span>
                  <span className="text-[10px] opacity-75">
                    {p.connected
                      ? lang === 'id'
                        ? 'Aktif'
                        : 'Online'
                      : lang === 'id'
                      ? 'Terputus'
                      : 'Offline'}
                  </span>
                </span>
              ))}
            </div>
          </div>

          {/* Recent Presence Activity */}
          {recentEvents.length > 0 && (
            <div className="space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
              {recentEvents.map((ev) => (
                <p key={ev.id} className="truncate">
                  · {formatPresenceEvent(ev, lang)}
                </p>
              ))}
            </div>
          )}

          {/* Action Buttons */}
          <div className="pt-1 flex flex-col gap-2">
            {canResume && (
              <button
                type="button"
                data-testid="online-pause-resume-btn"
                onClick={onlineRoom.resumeRoom}
                className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer transition-colors"
              >
                <Play className="w-4 h-4" />
                <span>{lang === 'id' ? 'Lanjutkan Permainan' : 'Resume Match'}</span>
              </button>
            )}

            {(!onlineRoom.isPausedByMe || onlinePause.reason !== 'player_paused') && (
              <button
                type="button"
                data-testid="online-pause-wait-btn"
                onClick={() => setWaitingMinimized(true)}
                className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-[#2A3040] bg-slate-50 dark:bg-[#181C26] hover:border-blue-500 text-slate-800 dark:text-slate-100 text-sm font-semibold cursor-pointer transition-colors"
              >
                <Clock className="w-4 h-4" />
                <span>{lang === 'id' ? 'Tunggu di Ruangan' : 'Wait in Room'}</span>
              </button>
            )}

            <button
              type="button"
              data-testid="online-pause-leave-btn"
              onClick={onlineRoom.leaveRoom}
              className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-sm font-semibold cursor-pointer transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>{lang === 'id' ? 'Keluar Ruangan' : 'Leave Room'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2) OFFLINE / SOLO / LOCAL PAUSE OVERLAY
  if (!isOfflinePaused) return null;

  return (
    <div
      data-testid="game-pause-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'id' ? 'Permainan Dijeda' : 'Game Paused'}
      className="absolute inset-0 z-30 flex items-center justify-center p-4 rounded-2xl bg-slate-950/65 backdrop-blur-sm"
    >
      <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#262C3A] shadow-2xl p-6 text-center space-y-5">
        <div className="space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto">
            <Pause className="w-6 h-6" />
          </div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            {lang === 'id' ? 'Permainan Dijeda' : 'Game Paused'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {gameTitle} ·{' '}
            {lang === 'id' ? 'Tekan Esc atau P untuk lanjut' : 'Press Esc or P to resume'}
          </p>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            data-testid="pause-resume-btn"
            onClick={onResumeOffline}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer transition-colors"
          >
            <Play className="w-4 h-4" />
            <span>{lang === 'id' ? 'Lanjutkan Permainan' : 'Resume Game'}</span>
          </button>

          <button
            type="button"
            data-testid="pause-restart-btn"
            onClick={onRestartOffline}
            className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-[#2A3040] bg-slate-50 dark:bg-[#181C26] hover:border-blue-500 text-slate-800 dark:text-slate-100 text-sm font-semibold cursor-pointer transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{lang === 'id' ? 'Mulai Ulang' : 'Restart Game'}</span>
          </button>

          <button
            type="button"
            data-testid="pause-exit-portal-btn"
            onClick={onBackToPortal}
            className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-sm font-semibold cursor-pointer transition-colors"
          >
            <Home className="w-4 h-4" />
            <span>{lang === 'id' ? 'Keluar ke Portal' : 'Exit to Portal'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

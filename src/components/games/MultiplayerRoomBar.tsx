import { useEffect, useState } from 'react';
import { Bot, Check, Copy, KeyRound, LogOut, Pause, Play, RotateCcw, ShieldCheck, Users, Wifi, WifiOff } from 'lucide-react';
import { useGamePauseController } from '../../context/GamePauseContext';
import { useMultiplayerAuth } from '../../context/MultiplayerAuthContext';
import { ARENA_CHROME_I18N } from '../../data/allGamesI18n';
import { MULTIPLAYER_BAR_I18N } from '../../data/culturalGamesI18n';
import type { GameLanguage, Language } from '../../types/games';
import type { RoomSeat, RoomSnapshot } from '../../utils/multiplayerEngine';

export type PlayMode = 'bot' | 'local2p' | 'online2p';

interface MultiplayerRoomBarProps {
  lang: Language | GameLanguage;
  mode: PlayMode;
  onSelectMode: (mode: PlayMode) => void;
  roomCode: string | null;
  seat: RoomSeat | null;
  maxPlayers?: number;
  players: RoomSnapshot['players'];
  connecting: boolean;
  error: string | null;
  onCreateRoom: (playerName: string) => void;
  onJoinRoom: (code: string, playerName: string) => void;
  onRematch: () => void;
  onLeaveRoom: () => void;
}

export function MultiplayerRoomBar({
  lang,
  mode,
  onSelectMode,
  roomCode,
  seat,
  maxPlayers = 2,
  players,
  connecting,
  error,
  onCreateRoom,
  onJoinRoom,
  onRematch,
  onLeaveRoom,
}: MultiplayerRoomBarProps) {
  const auth = useMultiplayerAuth();
  const pauseCtrl = useGamePauseController();
  const copy = MULTIPLAYER_BAR_I18N[lang as GameLanguage] || MULTIPLAYER_BAR_I18N.id;
  const [playerName, setPlayerName] = useState(
    auth.user.isAuthenticated ? auth.user.name : copy.defaultPlayer
  );
  const [joinCode, setJoinCode] = useState('');
  const [copied, setCopied] = useState(false);

  const activeOnlinePause =
    roomCode && pauseCtrl.onlineRoom?.roomCode === roomCode ? pauseCtrl.onlineRoom : null;

  useEffect(() => {
    if (auth.user.isAuthenticated && auth.user.name) {
      setPlayerName(auth.user.name);
    }
  }, [auth.user.isAuthenticated, auth.user.name]);

  const handleCopy = () => {
    if (!roomCode) return;
    navigator.clipboard?.writeText(roomCode).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const isMultiParty = maxPlayers > 2;
  const onlineTabLabel = isMultiParty ? copy.onlineParty(maxPlayers) : copy.online2p;
  const localTabLabel = isMultiParty ? copy.localParty : copy.local2p;

  const arenaChrome = ARENA_CHROME_I18N[lang as GameLanguage] || ARENA_CHROME_I18N.id;

  return (
    <div
      dir={lang === 'ar' ? 'rtl' : undefined}
      data-testid="multiplayer-mode-bar"
      className="p-3 sm:p-3.5 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-3 min-w-0 max-w-full"
    >
      {/* Mode Selector Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#181C26] max-w-full">
          <button
            type="button"
            onClick={() => {
              if (roomCode) onLeaveRoom();
              onSelectMode('bot');
            }}
            className={`min-h-[38px] sm:min-h-0 inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
              mode === 'bot'
                ? 'bg-white dark:bg-[#252B3B] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Bot className="w-3.5 h-3.5 shrink-0" />
            <span>{copy.vsBot}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (roomCode) onLeaveRoom();
              onSelectMode('local2p');
            }}
            className={`min-h-[38px] sm:min-h-0 inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
              mode === 'local2p'
                ? 'bg-white dark:bg-[#252B3B] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Users className="w-3.5 h-3.5 shrink-0" />
            <span>{localTabLabel}</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectMode('online2p')}
            data-testid="mode-online2p-btn"
            className={`min-h-[38px] sm:min-h-0 inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
              mode === 'online2p'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Wifi className="w-3.5 h-3.5 shrink-0" />
            <span>{onlineTabLabel}</span>
          </button>
        </div>

        <span
          className={`text-[11px] text-slate-500 dark:text-slate-400 min-w-0 ${
            lang === 'ar' ? 'font-arabic' : 'font-mono'
          }`}
        >
          {mode === 'bot' ? copy.statusBot : mode === 'local2p' ? copy.statusLocal : copy.statusOnline}
        </span>
      </div>

      {/* Online PvP / Multi-User Lobby: Host (Requires SSO) vs Joiner (Access Code or SSO) */}
      {mode === 'online2p' && !roomCode && (
        <div className="pt-2.5 border-t border-slate-100 dark:border-[#1E232F] space-y-2.5 text-xs">
          <div className="flex flex-col lg:flex-row lg:flex-wrap lg:items-center lg:justify-between gap-2.5">
            {/* Left: Create Room (Requires SSO Login) */}
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              {auth.user.isAuthenticated ? (
                <span
                  data-testid="host-sso-badge"
                  className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-700 dark:text-emerald-400 min-w-0 truncate"
                >
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">SSO: {auth.user.name}</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={auth.onOpenSso}
                  data-testid="sso-login-create-room-btn"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer text-start"
                >
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>{copy.ssoRequired}</span>
                </button>
              )}

              <button
                type="button"
                disabled={connecting}
                onClick={() => onCreateRoom(auth.user.isAuthenticated ? auth.user.name : playerName)}
                data-testid="create-room-btn"
                className="min-h-[40px] sm:min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {connecting
                    ? copy.connecting
                    : auth.user.isAuthenticated
                    ? copy.createRoomSso
                    : copy.loginAndCreate}
                </span>
              </button>
            </div>

            {/* Right: Join Room (Works via 6-char Access Code without Login, or with SSO) */}
            <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto min-w-0">
              <input
                type="text"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                maxLength={24}
                placeholder={copy.nicknamePlaceholder}
                aria-label={copy.nicknamePlaceholder}
                className="min-h-[40px] sm:min-h-0 flex-1 min-w-[115px] sm:flex-none sm:w-32 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#181C26] border border-slate-200 dark:border-[#2A3040] text-slate-900 dark:text-white"
              />

              <input
                type="text"
                value={joinCode}
                onChange={(e) =>
                  setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))
                }
                placeholder={copy.accessCodePlaceholder}
                aria-label={copy.accessCodePlaceholder}
                data-testid="join-room-input"
                dir="ltr"
                className="min-h-[40px] sm:min-h-0 flex-1 min-w-[115px] sm:flex-none sm:w-32 px-2.5 py-1.5 rounded-lg font-mono uppercase tracking-wider bg-slate-50 dark:bg-[#181C26] border border-slate-200 dark:border-[#2A3040] text-slate-900 dark:text-white"
              />

              <button
                type="button"
                disabled={connecting || joinCode.length < 4}
                onClick={() => onJoinRoom(joinCode, playerName)}
                data-testid="join-room-btn"
                className="min-h-[40px] sm:min-h-[36px] inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white font-semibold cursor-pointer disabled:opacity-45 whitespace-nowrap"
              >
                <KeyRound className="w-3.5 h-3.5 shrink-0" />
                <span>{copy.joinByCode}</span>
              </button>
            </div>
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400">{copy.roomRuleHint}</p>
        </div>
      )}

      {mode === 'online2p' && roomCode && (
        <div
          data-testid="active-room-panel"
          className="pt-2.5 border-t border-slate-100 dark:border-[#1E232F] space-y-2 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-slate-500 dark:text-slate-400">{copy.roomCodeLabel}</span>
              <button
                type="button"
                onClick={handleCopy}
                data-testid="room-code-display"
                dir="ltr"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 font-mono font-bold text-blue-700 dark:text-blue-300 tracking-widest cursor-pointer"
              >
                <span>{roomCode}</span>
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>

              <span className="font-mono text-slate-700 dark:text-slate-300">
                {copy.youLabel(seat || 1)} · {players.length}/{maxPlayers}{' '}
                {players.length < 2 ? copy.shareCodeHint : copy.liveMatchHint}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {activeOnlinePause && (
                <button
                  type="button"
                  data-testid="room-pause-btn"
                  onClick={() => {
                    if (activeOnlinePause.pauseState) {
                      activeOnlinePause.resumeRoom();
                    } else {
                      activeOnlinePause.pauseRoom();
                    }
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                    activeOnlinePause.pauseState
                      ? 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200'
                      : 'border-slate-200 dark:border-[#2A3040] text-slate-700 dark:text-slate-200 hover:border-blue-500'
                  }`}
                >
                  {activeOnlinePause.pauseState ? (
                    <Play className="w-3.5 h-3.5" />
                  ) : (
                    <Pause className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {activeOnlinePause.pauseState ? arenaChrome.resume : arenaChrome.pause}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={onRematch}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{copy.rematch}</span>
              </button>
              <button
                type="button"
                data-testid="room-leave-btn"
                onClick={onLeaveRoom}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{copy.leave}</span>
              </button>
            </div>
          </div>

          {/* Connected Players Roster with SSO vs Access Code + live connection indicators */}
          {players.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-mono text-slate-600 dark:text-slate-300">
              {players.map((p) => (
                <span
                  key={p.seat}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md ${
                    p.connected
                      ? 'bg-slate-100 dark:bg-[#181C26]'
                      : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                  }`}
                >
                  {!p.connected && <WifiOff className="w-3 h-3 text-rose-500 shrink-0" />}
                  <strong className="text-slate-900 dark:text-white">P{p.seat}</strong>
                  <span>{p.name}</span>
                  <span className="text-slate-400">·</span>
                  <span
                    className={
                      !p.connected
                        ? 'text-rose-600 dark:text-rose-400'
                        : p.isHost || p.authMode === 'sso'
                        ? 'text-blue-600 dark:text-blue-400'
                        : 'text-amber-700 dark:text-amber-400'
                    }
                  >
                    {!p.connected
                      ? lang === 'en'
                        ? 'Offline'
                        : 'Terputus'
                      : p.isHost
                      ? copy.hostBadge
                      : p.authMode === 'sso'
                      ? 'SSO'
                      : copy.codeBadge}
                  </span>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {error && (
        <p data-testid="room-error-banner" className="text-xs font-medium text-rose-600 dark:text-rose-400">
          {error}
        </p>
      )}
    </div>
  );
}


import { useEffect, useState } from 'react';
import { Bot, Check, Copy, KeyRound, LogOut, RotateCcw, ShieldCheck, Users, Wifi } from 'lucide-react';
import { useMultiplayerAuth } from '../../context/MultiplayerAuthContext';
import type { Language } from '../../types/games';
import type { RoomSeat, RoomSnapshot } from '../../utils/multiplayerEngine';

export type PlayMode = 'bot' | 'local2p' | 'online2p';

interface MultiplayerRoomBarProps {
  lang: Language;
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
  const [playerName, setPlayerName] = useState(
    auth.user.isAuthenticated ? auth.user.name : lang === 'id' ? 'Pemain' : 'Player'
  );
  const [joinCode, setJoinCode] = useState('');
  const [copied, setCopied] = useState(false);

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
  const onlineTabLabel = isMultiParty
    ? lang === 'id'
      ? `Online Party (2–${maxPlayers}P)`
      : `Online Party (2–${maxPlayers}P)`
    : lang === 'id'
    ? 'Online PvP (Room)'
    : 'Online PvP (Room)';

  const localTabLabel = isMultiParty
    ? lang === 'id'
      ? `Lokal (Pass & Play)`
      : `Local Pass & Play`
    : lang === 'id'
    ? 'Lokal 2P'
    : 'Local 2P';

  return (
    <div
      data-testid="multiplayer-mode-bar"
      className="p-3 sm:p-3.5 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-3 min-w-0 max-w-full"
    >
      {/* Mode Selector Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#181C26] max-w-full overflow-x-auto">
          <button
            type="button"
            onClick={() => {
              if (roomCode) onLeaveRoom();
              onSelectMode('bot');
            }}
            className={`min-h-[38px] sm:min-h-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
              mode === 'bot'
                ? 'bg-white dark:bg-[#252B3B] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Bot className="w-3.5 h-3.5 shrink-0" />
            <span>vs Bot AI</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (roomCode) onLeaveRoom();
              onSelectMode('local2p');
            }}
            className={`min-h-[38px] sm:min-h-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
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
            className={`min-h-[38px] sm:min-h-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
              mode === 'online2p'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Wifi className="w-3.5 h-3.5 shrink-0" />
            <span>{onlineTabLabel}</span>
          </button>
        </div>

        <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 min-w-0">
          {mode === 'bot'
            ? lang === 'id'
              ? 'Offline · Lawan Bot AI'
              : 'Offline · Solo vs Bot'
            : mode === 'local2p'
            ? lang === 'id'
              ? 'Offline · Main Bersama di 1 Perangkat'
              : 'Offline · Pass & Play on 1 Device'
            : lang === 'id'
            ? 'Durable Objects · Host SSO · Join Kode Akses'
            : 'Durable Objects · Host SSO · Access Code Join'}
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
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer text-left"
                >
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {lang === 'id' ? 'Wajib Login SSO untuk Buat Room' : 'SSO Login Required to Host'}
                  </span>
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
                    ? lang === 'id'
                      ? 'Menghubungkan...'
                      : 'Connecting...'
                    : auth.user.isAuthenticated
                    ? lang === 'id'
                      ? 'Buat Room Baru (Host SSO)'
                      : 'Create Room (SSO Host)'
                    : lang === 'id'
                    ? 'Login SSO & Buat Room'
                    : 'SSO Login & Create Room'}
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
                placeholder={lang === 'id' ? 'Nama Panggilan' : 'Nickname'}
                aria-label={lang === 'id' ? 'Nama pemain' : 'Player name'}
                className="min-h-[40px] sm:min-h-0 flex-1 min-w-[115px] sm:flex-none sm:w-32 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#181C26] border border-slate-200 dark:border-[#2A3040] text-slate-900 dark:text-white"
              />

              <input
                type="text"
                value={joinCode}
                onChange={(e) =>
                  setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))
                }
                placeholder={lang === 'id' ? 'KODE AKSES' : 'ACCESS CODE'}
                aria-label={lang === 'id' ? 'Kode akses room' : 'Room access code'}
                data-testid="join-room-input"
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
                <span>{lang === 'id' ? 'Gabung Kode Akses' : 'Join via Code'}</span>
              </button>
            </div>
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {lang === 'id'
              ? 'Aturan Room (seperti Undercover / Among Us): Pembuat room (Host) wajib login akun SSO, sedangkan teman yang bergabung cukup memasukkan Kode Akses 6 huruf (atau login SSO).'
              : 'Room Rule (Undercover / Among Us style): Creating a room requires an SSO account, while friends can join directly with the 6-character Access Code (or via SSO).'}
          </p>
        </div>
      )}

      {mode === 'online2p' && roomCode && (
        <div
          data-testid="active-room-panel"
          className="pt-2.5 border-t border-slate-100 dark:border-[#1E232F] space-y-2 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-slate-500 dark:text-slate-400">
                {lang === 'id' ? 'Kode Akses Room:' : 'Room Access Code:'}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                data-testid="room-code-display"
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
                {lang === 'id' ? `Anda: P${seat}` : `You: P${seat}`} · {players.length}/{maxPlayers}{' '}
                {players.length < 2
                  ? lang === 'id'
                    ? '(Bagikan Kode Akses ke teman)'
                    : '(Share Access Code with friends)'
                  : lang === 'id'
                  ? '(Siap Main!)'
                  : '(Live Match!)'}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onRematch}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{lang === 'id' ? 'Main Lagi' : 'Rematch'}</span>
              </button>
              <button
                type="button"
                onClick={onLeaveRoom}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{lang === 'id' ? 'Keluar' : 'Leave'}</span>
              </button>
            </div>
          </div>

          {/* Connected Players Roster with SSO vs Access Code indicators */}
          {players.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-mono text-slate-600 dark:text-slate-300">
              {players.map((p) => (
                <span
                  key={p.seat}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-[#181C26]"
                >
                  <strong className="text-slate-900 dark:text-white">P{p.seat}</strong>
                  <span>{p.name}</span>
                  <span className="text-slate-400">·</span>
                  <span
                    className={
                      p.isHost || p.authMode === 'sso'
                        ? 'text-blue-600 dark:text-blue-400'
                        : 'text-amber-700 dark:text-amber-400'
                    }
                  >
                    {p.isHost ? 'Host SSO' : p.authMode === 'sso' ? 'SSO' : 'Kode Akses'}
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


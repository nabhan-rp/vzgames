import { useEffect, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Crosshair, RotateCcw, Shield } from 'lucide-react';
import type { Language } from '../../types/games';
import { useMultiplayerRoom } from '../../hooks/useMultiplayerRoom';
import {
  TANK_GRID_SIZE,
  applyTankTacticalAction,
  chooseTankBotAction,
  createTankTacticalState,
  type TankTacticalState,
} from '../../utils/multiplayerEngine';
import { MultiplayerRoomBar, type PlayMode } from './MultiplayerRoomBar';

interface TankTaktisPvpGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

const SEAT_COLORS: Record<number, string> = {
  1: 'bg-blue-600 text-white border-blue-400',
  2: 'bg-rose-600 text-white border-rose-400',
  3: 'bg-emerald-600 text-white border-emerald-400',
  4: 'bg-amber-600 text-white border-amber-400',
};

export function TankTaktisPvpGame({ lang, onScoreSubmit }: TankTaktisPvpGameProps) {
  const [mode, setMode] = useState<PlayMode>('bot');
  const [localState, setLocalState] = useState<TankTacticalState>(() =>
    createTankTacticalState([
      { seat: 1, name: 'Komandan P1' },
      { seat: 2, name: 'Bot Aegis' },
      { seat: 3, name: 'Bot Titan' },
    ])
  );
  const [submitted, setSubmitted] = useState(false);

  const mp = useMultiplayerRoom<TankTacticalState>('tank-taktis-pvp');
  const state = mode === 'online2p' && mp.remoteState ? mp.remoteState : localState;

  const resetBattle = (nextMode: PlayMode = mode) => {
    const roster =
      nextMode === 'local2p'
        ? [
            { seat: 1, name: 'Tank Biru (P1)' },
            { seat: 2, name: 'Tank Merah (P2)' },
            { seat: 3, name: 'Tank Hijau (P3)' },
          ]
        : [
            { seat: 1, name: 'Anda (P1)' },
            { seat: 2, name: 'Bot Aegis' },
            { seat: 3, name: 'Bot Titan' },
          ];
    setLocalState(createTankTacticalState(roster));
    setSubmitted(false);
  };

  // Bot turn execution in vs Bot mode
  useEffect(() => {
    if (mode !== 'bot' || localState.winnerSeat !== null || localState.turnSeat === 1) return;
    const timer = setTimeout(() => {
      const botAction = chooseTankBotAction(localState, localState.turnSeat);
      const next = applyTankTacticalAction(localState, localState.turnSeat, botAction);
      if (next) setLocalState(next);
    }, 520);
    return () => clearTimeout(timer);
  }, [localState, mode]);

  useEffect(() => {
    if (state.winnerSeat === null || submitted) return;
    const mySeat = mode === 'online2p' ? mp.seat || 1 : 1;
    if (state.winnerSeat === mySeat) {
      setSubmitted(true);
      const hpBonus = state.tanks[mySeat]?.hp || 50;
      onScoreSubmit(700 + hpBonus * 4, 'Komandan Tank');
    }
  }, [mode, mp.seat, onScoreSubmit, state.tanks, state.winnerSeat, submitted]);

  const isOnlineWaiting = mode === 'online2p' && (!mp.roomCode || mp.players.length < 2);
  const myTurn =
    state.winnerSeat === null &&
    (mode === 'local2p' ||
      (mode === 'bot' && state.turnSeat === 1) ||
      (mode === 'online2p' && !isOnlineWaiting && mp.seat === state.turnSeat));

  const performAction = (action: { kind: 'move' | 'fire' | 'shield'; dr?: number; dc?: number }) => {
    if (!myTurn) return;
    if (mode === 'online2p') {
      mp.sendMove(action);
      return;
    }
    const next = applyTankTacticalAction(localState, localState.turnSeat, action);
    if (next) setLocalState(next);
  };

  const tanksList = Object.values(state.tanks);

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={lang}
        mode={mode}
        maxPlayers={mp.maxPlayers}
        onSelectMode={(m) => {
          setMode(m);
          resetBattle(m);
        }}
        roomCode={mp.roomCode}
        seat={mp.seat}
        players={mp.players}
        connecting={mp.connecting}
        error={mp.error}
        onCreateRoom={(name) => mp.createRoom(name)}
        onJoinRoom={(code, name) => mp.joinRoom(code, name)}
        onRematch={() => mp.requestRematch()}
        onLeaveRoom={mp.leaveRoom}
      />

      {/* Tank Status HUD (2-4 Commanders) */}
      <div className="p-4 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">
            {state.winnerSeat
              ? lang === 'id'
                ? `Pemenang: ${state.tanks[state.winnerSeat]?.name || `P${state.winnerSeat}`}!`
                : `Winner: ${state.tanks[state.winnerSeat]?.name || `P${state.winnerSeat}`}!`
              : `${lang === 'id' ? 'Giliran:' : 'Turn:'} ${
                  state.tanks[state.turnSeat]?.name || `P${state.turnSeat}`
                } · ${state.lastNote}`}
          </span>
          {mode !== 'online2p' && (
            <button
              type="button"
              onClick={() => resetBattle(mode)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-[#2A3040] text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{lang === 'id' ? 'Ulang' : 'Reset'}</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {tanksList.map((t) => (
            <div
              key={t.seat}
              className={`p-2.5 rounded-xl border text-xs font-mono ${
                !t.alive
                  ? 'opacity-45 bg-slate-100 dark:bg-[#11141B] border-slate-200 dark:border-[#1E232F]'
                  : t.seat === state.turnSeat
                  ? 'bg-blue-50/70 dark:bg-blue-950/30 border-blue-500'
                  : 'bg-slate-50 dark:bg-[#181C26] border-slate-200 dark:border-[#252B3B]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900 dark:text-white truncate">
                  P{t.seat} {t.name}
                </span>
                <span>{t.hp} HP</span>
              </div>
              <div className="mt-1.5 h-1.5 rounded-full bg-slate-200 dark:bg-[#252B3B] overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-all"
                  style={{ width: `${t.hp}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 7x7 Battlefield + Tactical Controls */}
      <div className="grid grid-cols-1 md:grid-cols-[1.1fr_0.9fr] gap-4 items-start">
        <div className="p-3 sm:p-4 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732]">
          <div className="grid grid-cols-7 gap-1.5 aspect-square max-w-[380px] mx-auto">
            {Array.from({ length: TANK_GRID_SIZE * TANK_GRID_SIZE }, (_, idx) => {
              const r = Math.floor(idx / TANK_GRID_SIZE);
              const c = idx % TANK_GRID_SIZE;
              const isCrate = state.crates.includes(idx);
              const tankHere = tanksList.find((t) => t.alive && t.r === r && t.c === c);

              return (
                <div
                  key={idx}
                  data-testid={`tank-cell-${r}-${c}`}
                  className={`rounded-lg border flex flex-col items-center justify-center text-xs font-mono select-none ${
                    tankHere
                      ? `${SEAT_COLORS[tankHere.seat] || SEAT_COLORS[1]} font-bold shadow-xs`
                      : isCrate
                      ? 'bg-amber-100 dark:bg-amber-950/45 border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300'
                      : 'bg-slate-50 dark:bg-[#181C26] border-slate-200 dark:border-[#252B3B]'
                  }`}
                >
                  {tankHere ? (
                    <>
                      <span>P{tankHere.seat}</span>
                      <span className="text-[9px] opacity-90">{tankHere.hp}</span>
                    </>
                  ) : isCrate ? (
                    '▣'
                  ) : (
                    ''
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Tactical Command Console */}
        <div className="p-4 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
              {lang === 'id' ? '1. Manuver Tank (1 Petak)' : '1. Move Tank (1 Tile)'}
            </div>
            <div className="grid grid-cols-3 gap-2 max-w-[200px]">
              <div />
              <button
                type="button"
                disabled={!myTurn}
                onClick={() => performAction({ kind: 'move', dr: -1, dc: 0 })}
                className="min-h-[40px] rounded-xl bg-slate-100 dark:bg-[#181C26] hover:bg-blue-600 hover:text-white flex items-center justify-center disabled:opacity-40 cursor-pointer"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
              <div />
              <button
                type="button"
                disabled={!myTurn}
                onClick={() => performAction({ kind: 'move', dr: 0, dc: -1 })}
                className="min-h-[40px] rounded-xl bg-slate-100 dark:bg-[#181C26] hover:bg-blue-600 hover:text-white flex items-center justify-center disabled:opacity-40 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={!myTurn}
                onClick={() => performAction({ kind: 'move', dr: 1, dc: 0 })}
                className="min-h-[40px] rounded-xl bg-slate-100 dark:bg-[#181C26] hover:bg-blue-600 hover:text-white flex items-center justify-center disabled:opacity-40 cursor-pointer"
              >
                <ArrowDown className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={!myTurn}
                onClick={() => performAction({ kind: 'move', dr: 0, dc: 1 })}
                className="min-h-[40px] rounded-xl bg-slate-100 dark:bg-[#181C26] hover:bg-blue-600 hover:text-white flex items-center justify-center disabled:opacity-40 cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-[#1E232F]">
            <div className="text-xs font-bold text-rose-600 dark:text-rose-400 inline-flex items-center gap-1">
              <Crosshair className="w-3.5 h-3.5" />
              <span>{lang === 'id' ? '2. Tembak Meriam Laser (-35 HP)' : '2. Fire Laser Cannon (-35 HP)'}</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={!myTurn}
                onClick={() => performAction({ kind: 'fire', dr: -1, dc: 0 })}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
              >
                {lang === 'id' ? 'Tembak Atas ↑' : 'Fire Up ↑'}
              </button>
              <button
                type="button"
                disabled={!myTurn}
                onClick={() => performAction({ kind: 'fire', dr: 1, dc: 0 })}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
              >
                {lang === 'id' ? 'Tembak Bawah ↓' : 'Fire Down ↓'}
              </button>
              <button
                type="button"
                disabled={!myTurn}
                onClick={() => performAction({ kind: 'fire', dr: 0, dc: -1 })}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
              >
                {lang === 'id' ? 'Tembak Kiri ←' : 'Fire Left ←'}
              </button>
              <button
                type="button"
                disabled={!myTurn}
                onClick={() => performAction({ kind: 'fire', dr: 0, dc: 1 })}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
              >
                {lang === 'id' ? 'Tembak Kanan →' : 'Fire Right →'}
              </button>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-[#1E232F]">
            <button
              type="button"
              disabled={!myTurn}
              onClick={() => performAction({ kind: 'shield' })}
              data-testid="tank-shield-btn"
              className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
            >
              <Shield className="w-4 h-4" />
              <span>{lang === 'id' ? '3. Perisai Energi & Reparasi (+15 HP)' : '3. Energy Shield & Repair (+15 HP)'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

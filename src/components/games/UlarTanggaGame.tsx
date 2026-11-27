import { useEffect, useState } from 'react';
import { Dices, RotateCcw } from 'lucide-react';
import type { Language } from '../../types/games';
import { useMultiplayerRoom } from '../../hooks/useMultiplayerRoom';
import {
  SNAKES_AND_LADDERS_MAP,
  createSnakesLaddersState,
  rollSnakesLaddersTurn,
  type SnakesLaddersState,
} from '../../utils/multiplayerEngine';
import { MultiplayerRoomBar, type PlayMode } from './MultiplayerRoomBar';

interface UlarTanggaGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

// Build 10x10 serpentine numbering: row 0 = 100..91, row 9 = 1..10
const BOARD_NUMBERS: number[] = [];
for (let rowFromTop = 0; rowFromTop < 10; rowFromTop += 1) {
  const rowFromBottom = 9 - rowFromTop;
  const start = rowFromBottom * 10 + 1;
  const rowNums = Array.from({ length: 10 }, (_, idx) => start + idx);
  if (rowFromBottom % 2 === 1) rowNums.reverse();
  BOARD_NUMBERS.push(...rowNums);
}

export function UlarTanggaGame({ lang, onScoreSubmit }: UlarTanggaGameProps) {
  const [mode, setMode] = useState<PlayMode>('bot');
  const [localState, setLocalState] = useState<SnakesLaddersState>(() => createSnakesLaddersState());
  const [submitted, setSubmitted] = useState(false);

  const mp = useMultiplayerRoom<SnakesLaddersState>('ular-tangga-nusantara');
  const state = mode === 'online2p' && mp.remoteState ? mp.remoteState : localState;

  // Bot auto-rolls in vs Bot mode
  useEffect(() => {
    if (mode !== 'bot' || localState.winner !== null || localState.turn !== 2) return;
    const timer = setTimeout(() => {
      const next = rollSnakesLaddersTurn(localState, 2);
      if (next) setLocalState(next);
    }, 650);
    return () => clearTimeout(timer);
  }, [localState, mode]);

  useEffect(() => {
    if (state.winner === null || submitted) return;
    if (
      (mode === 'bot' && state.winner === 1) ||
      (mode === 'online2p' && state.winner === mp.seat)
    ) {
      setSubmitted(true);
      const pts = Math.max(300, 1200 - state.turnsPlayed * 12);
      onScoreSubmit(pts, `${state.turnsPlayed} Giliran`);
    }
  }, [mode, mp.seat, onScoreSubmit, state.turnsPlayed, state.winner, submitted]);

  const resetLocal = () => {
    setLocalState(createSnakesLaddersState());
    setSubmitted(false);
  };

  const isOnlineWaiting = mode === 'online2p' && (!mp.roomCode || mp.players.length < 2);
  const canRoll =
    state.winner === null &&
    (mode === 'local2p' ||
      (mode === 'bot' && state.turn === 1) ||
      (mode === 'online2p' && !isOnlineWaiting && mp.seat === state.turn));

  const handleRoll = () => {
    if (!canRoll) return;
    if (mode === 'online2p') {
      mp.sendMove({ type: 'roll' });
      return;
    }
    const next = rollSnakesLaddersTurn(localState, localState.turn);
    if (next) setLocalState(next);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={lang}
        mode={mode}
        onSelectMode={(m) => {
          setMode(m);
          resetLocal();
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

      {/* Dice & Turn Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732]">
        <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
          <span className="font-bold text-blue-600 dark:text-blue-400">
            P1: #{state.positions[1]}
          </span>
          <span className="text-slate-400">vs</span>
          <span className="font-bold text-rose-600 dark:text-rose-400">
            {mode === 'bot' ? 'Bot' : 'P2'}: #{state.positions[2]}
          </span>
          {state.lastDice && (
            <span className="text-slate-600 dark:text-slate-300">
              · Dadu: <strong>{state.lastDice}</strong>
              {state.lastEvent === 'ladder'
                ? lang === 'id'
                  ? ' (Naik Tangga!)'
                  : ' (Climbed Ladder!)'
                : state.lastEvent === 'snake'
                ? lang === 'id'
                  ? ' (Kena Ular!)'
                  : ' (Snake Slide!)'
                : state.lastEvent === 'bonus6'
                ? lang === 'id'
                  ? ' (Bonus 6!)'
                  : ' (Bonus 6!)'
                : ''}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!canRoll}
            onClick={handleRoll}
            data-testid="snakes-roll-btn"
            className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-45 text-white text-xs font-bold cursor-pointer disabled:cursor-not-allowed"
          >
            <Dices className="w-4 h-4" />
            <span>
              {state.winner
                ? lang === 'id'
                  ? `P${state.winner} Menang!`
                  : `P${state.winner} Wins!`
                : isOnlineWaiting
                ? lang === 'id'
                  ? 'Menunggu P2...'
                  : 'Waiting for P2...'
                : lang === 'id'
                ? `Lempar Dadu (P${state.turn})`
                : `Roll Dice (P${state.turn})`}
            </span>
          </button>

          {mode !== 'online2p' && (
            <button
              type="button"
              onClick={resetLocal}
              className="min-h-[42px] inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-[#2A3040] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{lang === 'id' ? 'Ulang' : 'Reset'}</span>
            </button>
          )}
        </div>
      </div>

      {/* 10x10 Board */}
      <div className="p-2 sm:p-3 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] overflow-x-auto">
        <div className="grid grid-cols-10 gap-0.5 sm:gap-1 min-w-[320px] max-w-[600px] mx-auto">
          {BOARD_NUMBERS.map((num) => {
            const dest = SNAKES_AND_LADDERS_MAP[num];
            const isLadder = dest !== undefined && dest > num;
            const isSnake = dest !== undefined && dest < num;
            const hasP1 = state.positions[1] === num;
            const hasP2 = state.positions[2] === num;
            return (
              <div
                key={num}
                className={`relative aspect-square rounded-md border p-0.5 sm:p-1 flex flex-col justify-between text-[9px] sm:text-[10px] font-mono ${
                  num === 100
                    ? 'bg-amber-100 dark:bg-amber-950/50 border-amber-400 font-bold'
                    : isLadder
                    ? 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-300 dark:border-emerald-800/70'
                    : isSnake
                    ? 'bg-rose-50 dark:bg-rose-950/35 border-rose-300 dark:border-rose-800/70'
                    : num % 2 === 0
                    ? 'bg-slate-50 dark:bg-[#181C26] border-slate-200 dark:border-[#252B3B]'
                    : 'bg-white dark:bg-[#12161F] border-slate-200 dark:border-[#252B3B]'
                }`}
              >
                <div className="flex items-center justify-between leading-none">
                  <span className="text-slate-600 dark:text-slate-400">{num}</span>
                  {isLadder && (
                    <span className="text-emerald-700 dark:text-emerald-400 font-bold">↑{dest}</span>
                  )}
                  {isSnake && (
                    <span className="text-rose-600 dark:text-rose-400 font-bold">↓{dest}</span>
                  )}
                </div>

                {(hasP1 || hasP2) && (
                  <div className="flex items-center justify-center gap-0.5">
                    {hasP1 && (
                      <span
                        title="P1"
                        className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-blue-600 text-white text-[8px] font-bold flex items-center justify-center shadow-xs ring-1 ring-white"
                      >
                        1
                      </span>
                    )}
                    {hasP2 && (
                      <span
                        title="P2"
                        className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-rose-600 text-white text-[8px] font-bold flex items-center justify-center shadow-xs ring-1 ring-white"
                      >
                        2
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <p className="text-center text-xs text-slate-500 dark:text-slate-400">
        {lang === 'id'
          ? 'Hijau (↑): Tangga naik pintas · Merah (↓): Ular meluncur turun · Dadu 6 memberi lemparan ekstra!'
          : 'Green (↑): Ladder shortcut · Rose (↓): Snake slide · Rolling a 6 grants an extra turn!'}
      </p>
    </div>
  );
}

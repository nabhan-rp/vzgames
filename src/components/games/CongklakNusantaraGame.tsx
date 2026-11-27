import { useEffect, useRef, useState } from 'react';
import { RotateCcw, Trophy } from 'lucide-react';
import type { Language } from '../../types/games';
import {
  chooseCongklakBotMove,
  createCongklakState,
  sowCongklakPit,
  type CongklakState,
} from '../../utils/newArcadeEngines';

interface CongklakNusantaraGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

export function CongklakNusantaraGame({ lang, onScoreSubmit }: CongklakNusantaraGameProps) {
  const [state, setState] = useState<CongklakState>(() => createCongklakState());
  const [lastPit, setLastPit] = useState<number | null>(null);
  const scoreSentRef = useRef(false);

  const resetGame = () => {
    scoreSentRef.current = false;
    setLastPit(null);
    setState(createCongklakState());
  };

  useEffect(() => {
    if (state.gameOver && !scoreSentRef.current) {
      scoreSentRef.current = true;
      const bonus = state.winner === 'player' ? 500 : state.winner === 'draw' ? 200 : 0;
      const finalScore = state.pits[7] * 15 + bonus;
      onScoreSubmit(
        finalScore,
        lang === 'id' ? `${state.pits[7]} biji lumbung` : `${state.pits[7]} seeds stored`
      );
    }
  }, [lang, onScoreSubmit, state.gameOver, state.pits, state.winner]);

  useEffect(() => {
    if (state.gameOver || state.turn !== 'bot') return;
    const timer = window.setTimeout(() => {
      const botPit = chooseCongklakBotMove(state);
      if (botPit !== null) {
        setLastPit(botPit);
        setState((prev) => sowCongklakPit(prev, botPit));
      }
    }, 650);
    return () => window.clearTimeout(timer);
  }, [state]);

  const handlePlayerPit = (pitIdx: number) => {
    if (state.gameOver || state.turn !== 'player' || state.pits[pitIdx] <= 0) return;
    setLastPit(pitIdx);
    setState((prev) => sowCongklakPit(prev, pitIdx));
  };

  // Visual top row (Bot pits 14 -> 8 right-to-left)
  const botPitsOrder = [14, 13, 12, 11, 10, 9, 8];
  // Visual bottom row (Player pits 0 -> 6 left-to-right)
  const playerPitsOrder = [0, 1, 2, 3, 4, 5, 6];

  const renderSeeds = (count: number, maxDots = 12) => {
    const shown = Math.min(count, maxDots);
    return (
      <div className="flex flex-wrap items-center justify-center gap-0.5 max-w-[44px] min-h-[14px]">
        {Array.from({ length: shown }).map((_, idx) => (
          <span
            key={idx}
            className="w-1.5 h-1.5 rounded-full bg-amber-700 dark:bg-amber-300 opacity-85"
          />
        ))}
      </div>
    );
  };

  return (
    <div className="max-w-4xl mx-auto rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] p-4 sm:p-6 space-y-5">
      {/* Header & Status */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-xs text-amber-700 dark:text-amber-400">
            {state.gameOver
              ? lang === 'id'
                ? 'Permainan Selesai'
                : 'Match Complete'
              : state.turn === 'player'
              ? lang === 'id'
                ? 'Giliran Anda — Pilih lubang bawah'
                : 'Your Turn — Pick a bottom pit'
              : lang === 'id'
              ? 'Bot Nusantara sedang berpikir...'
              : 'Nusantara Bot is thinking...'}
          </p>
          <p className="mt-1 text-sm text-slate-700 dark:text-slate-200">
            {lang === 'id' ? state.lastEventId : state.lastEventEn}
          </p>
        </div>

        <button
          type="button"
          onClick={resetGame}
          className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-slate-50 dark:bg-[#181C26] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-amber-500 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{lang === 'id' ? 'Mulai Ulang' : 'Restart'}</span>
        </button>
      </div>

      {/* Wooden Congklak Board */}
      <div className="overflow-x-auto pb-1">
        <div className="min-w-[560px] rounded-3xl p-4 sm:p-6 bg-amber-100/80 dark:bg-[#231B12] border-2 border-amber-300 dark:border-amber-800/70 shadow-inner">
          <div className="grid grid-cols-[84px_1fr_84px] sm:grid-cols-[100px_1fr_100px] gap-3 sm:gap-4 items-center">
            {/* Bot Lumbung (Left, Index 15) */}
            <div className="h-44 sm:h-48 rounded-2xl bg-amber-200/80 dark:bg-[#19120B] border border-amber-400/70 dark:border-amber-700/60 flex flex-col items-center justify-between p-3 text-center">
              <span className="text-[11px] font-semibold text-amber-900 dark:text-amber-300">
                {lang === 'id' ? 'Lumbung Bot' : 'Bot Store'}
              </span>
              <div className="font-mono text-3xl font-bold text-amber-950 dark:text-amber-100 tabular-nums">
                {state.pits[15]}
              </div>
              {renderSeeds(state.pits[15], 16)}
            </div>

            {/* Center 2x7 Pits */}
            <div className="space-y-4">
              {/* Top Row: Bot Pits (14..8) */}
              <div className="grid grid-cols-7 gap-2">
                {botPitsOrder.map((pitIdx) => {
                  const isHighlighted = lastPit === pitIdx;
                  return (
                    <div
                      key={pitIdx}
                      className={`min-h-[68px] sm:min-h-[76px] rounded-2xl border flex flex-col items-center justify-center gap-1 p-1.5 transition-colors ${
                        isHighlighted
                          ? 'bg-rose-100 dark:bg-rose-950/50 border-rose-500'
                          : 'bg-amber-50/90 dark:bg-[#1A140D] border-amber-300/80 dark:border-amber-800/60'
                      }`}
                    >
                      <span className="font-mono text-base sm:text-lg font-bold text-slate-900 dark:text-amber-100 tabular-nums">
                        {state.pits[pitIdx]}
                      </span>
                      {renderSeeds(state.pits[pitIdx], 9)}
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between text-[11px] font-mono text-amber-800/80 dark:text-amber-400/80 px-1">
                <span>← {lang === 'id' ? 'Arah Tebar Bot' : 'Bot Sowing Direction'}</span>
                <span>{lang === 'id' ? 'Arah Tebar Anda' : 'Your Sowing Direction'} →</span>
              </div>

              {/* Bottom Row: Player Pits (0..6) */}
              <div className="grid grid-cols-7 gap-2">
                {playerPitsOrder.map((pitIdx) => {
                  const count = state.pits[pitIdx];
                  const canPlay = !state.gameOver && state.turn === 'player' && count > 0;
                  const isHighlighted = lastPit === pitIdx;
                  return (
                    <button
                      key={pitIdx}
                      type="button"
                      disabled={!canPlay}
                      onClick={() => handlePlayerPit(pitIdx)}
                      aria-label={
                        lang === 'id'
                          ? `Lubang ${pitIdx + 1}, ${count} biji`
                          : `Pit ${pitIdx + 1}, ${count} seeds`
                      }
                      className={`min-h-[68px] sm:min-h-[76px] rounded-2xl border flex flex-col items-center justify-center gap-1 p-1.5 transition-all ${
                        canPlay
                          ? 'bg-white dark:bg-[#2A2014] border-amber-500 hover:border-blue-600 hover:-translate-y-0.5 cursor-pointer shadow-xs'
                          : 'bg-amber-50/60 dark:bg-[#16110B] border-amber-200 dark:border-amber-900/50 opacity-70 cursor-not-allowed'
                      } ${isHighlighted ? 'ring-2 ring-blue-500' : ''}`}
                    >
                      <span className="font-mono text-base sm:text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                        {count}
                      </span>
                      {renderSeeds(count, 9)}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Player Lumbung (Right, Index 7) */}
            <div className="h-44 sm:h-48 rounded-2xl bg-blue-50 dark:bg-blue-950/35 border border-blue-400/80 dark:border-blue-700/70 flex flex-col items-center justify-between p-3 text-center">
              <span className="text-[11px] font-semibold text-blue-900 dark:text-blue-200">
                {lang === 'id' ? 'Lumbung Anda' : 'Your Store'}
              </span>
              <div className="font-mono text-3xl font-bold text-blue-700 dark:text-blue-300 tabular-nums">
                {state.pits[7]}
              </div>
              {renderSeeds(state.pits[7], 16)}
            </div>
          </div>
        </div>
      </div>

      {/* Rules Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-[#1E232F]">
        <span>
          {lang === 'id'
            ? 'Aturan: Mendarat di Lumbung sendiri = giliran bonus · Mendarat di lubang kosong sendiri = Nembak biji seberang.'
            : 'Rules: Land in your store = bonus turn · Land in your own empty pit = capture opposite seeds.'}
        </span>
        {state.gameOver && (
          <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
            <Trophy className="w-4 h-4" />
            <span>
              {state.pits[7]} – {state.pits[15]}
            </span>
          </span>
        )}
      </div>
    </div>
  );
}

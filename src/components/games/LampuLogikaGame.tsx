import { useState } from 'react';
import { CheckCircle2, ChevronRight, Lightbulb, RotateCcw, Undo2 } from 'lucide-react';
import type { Language } from '../../types/games';
import {
  LIGHTS_OUT_SOLUTIONS,
  LIGHTS_SIZE,
  createLightsOutLevel,
  isLightsOutSolved,
  toggleLightsCross,
} from '../../utils/genreGamesEngines';

interface LampuLogikaGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

export function LampuLogikaGame({ lang, onScoreSubmit }: LampuLogikaGameProps) {
  const [levelIdx, setLevelIdx] = useState(0);
  const [levelData, setLevelData] = useState(() => createLightsOutLevel(0));
  const [grid, setGrid] = useState<boolean[][]>(() => createLightsOutLevel(0).grid);
  const [moves, setMoves] = useState(0);
  const [undoStack, setUndoStack] = useState<boolean[][][]>([]);
  const [hintCell, setHintCell] = useState<[number, number] | null>(null);
  const [cleared, setCleared] = useState<number[]>([]);

  const solved = isLightsOutSolved(grid);

  const loadLevel = (idx: number) => {
    const next = createLightsOutLevel(idx);
    setLevelIdx(idx);
    setLevelData(next);
    setGrid(next.grid);
    setMoves(0);
    setUndoStack([]);
    setHintCell(null);
  };

  const handleToggle = (r: number, c: number) => {
    if (solved) return;
    setUndoStack((s) => [...s.slice(-30), grid]);
    const next = toggleLightsCross(grid, r, c);
    const nextMoves = moves + 1;
    setGrid(next);
    setMoves(nextMoves);
    setHintCell(null);

    if (isLightsOutSolved(next)) {
      setCleared((prev) => (prev.includes(levelIdx) ? prev : [...prev, levelIdx]));
      const par = levelData.solutionClicks.length;
      const pts = Math.max(200, 500 + levelIdx * 80 - Math.max(0, nextMoves - par) * 25);
      onScoreSubmit(pts, `Lv.${levelIdx + 1} · ${nextMoves} klik`);
    }
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    setGrid(undoStack[undoStack.length - 1]);
    setUndoStack((s) => s.slice(0, -1));
    setMoves((m) => Math.max(0, m - 1));
  };

  const handleHint = () => {
    // Show first unsolved solution switch if player hasn't diverged, or reset hint
    const firstHint = levelData.solutionClicks[0];
    if (firstHint) setHintCell(firstHint);
  };

  return (
    <div className="max-w-lg mx-auto rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Level {levelIdx + 1} / {LIGHTS_OUT_SOLUTIONS.length}
          </h2>
          <p className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {lang === 'id' ? 'Klik' : 'Moves'}: {moves} · Par {levelData.solutionClicks.length}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleHint}
            disabled={solved}
            className="min-h-[38px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#181C26] text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
            <span>{lang === 'id' ? 'Hint' : 'Hint'}</span>
          </button>
          <button
            type="button"
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            className="min-h-[38px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#181C26] text-xs font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span>Undo</span>
          </button>
          <button
            type="button"
            onClick={() => loadLevel(levelIdx)}
            className="min-h-[38px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#181C26] text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Level Selector */}
      <div className="flex flex-wrap gap-1.5">
        {LIGHTS_OUT_SOLUTIONS.map((_, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => loadLevel(idx)}
            className={`min-w-[36px] min-h-[34px] rounded-lg font-mono text-xs font-semibold border cursor-pointer ${
              idx === levelIdx
                ? 'bg-amber-500 text-slate-950 border-amber-500'
                : cleared.includes(idx)
                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
                : 'bg-slate-50 dark:bg-[#171B24] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-[#282F40]'
            }`}
          >
            {idx + 1}
          </button>
        ))}
      </div>

      {/* 5x5 Light Matrix */}
      <div
        className="mx-auto max-w-[340px] grid gap-2 p-3 rounded-2xl bg-slate-900 border border-slate-700"
        style={{ gridTemplateColumns: `repeat(${LIGHTS_SIZE}, minmax(0, 1fr))` }}
      >
        {grid.flatMap((row, r) =>
          row.map((lit, c) => {
            const isHint = hintCell && hintCell[0] === r && hintCell[1] === c;
            return (
              <button
                key={`${r}-${c}`}
                type="button"
                onClick={() => handleToggle(r, c)}
                aria-label={`Light ${r + 1},${c + 1} ${lit ? 'on' : 'off'}`}
                className={`aspect-square rounded-xl border-2 transition-all cursor-pointer ${
                  lit
                    ? 'bg-amber-400 border-amber-200 shadow-md'
                    : 'bg-slate-800 border-slate-700 hover:border-slate-500'
                } ${isHint ? 'ring-3 ring-sky-400' : ''}`}
              />
            );
          })
        )}
      </div>

      {solved && (
        <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/60 flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-800 dark:text-emerald-200">
            <CheckCircle2 className="w-5 h-5" />
            {lang === 'id' ? 'Semua lampu berhasil dipadamkan!' : 'All lights turned off!'}
          </span>
          {levelIdx < LIGHTS_OUT_SOLUTIONS.length - 1 && (
            <button
              type="button"
              onClick={() => loadLevel(levelIdx + 1)}
              className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
            >
              <span>{lang === 'id' ? 'Level Berikutnya' : 'Next Level'}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

import { useMemo, useRef, useState } from 'react';
import { RotateCcw, Trophy, Undo2 } from 'lucide-react';
import type { Language } from '../../types/games';
import {
  BUBBLE_COLS,
  createBubbleGrid,
  findBubbleCluster,
  hasAnyBubbleMoves,
  popBubbleCluster,
  type BubbleColor,
} from '../../utils/genreGamesEngines';

interface BubblePopGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

const BUBBLE_STYLES: Record<Exclude<BubbleColor, 0>, string> = {
  1: 'bg-rose-500 border-rose-300 text-white',
  2: 'bg-sky-500 border-sky-300 text-white',
  3: 'bg-emerald-500 border-emerald-300 text-white',
  4: 'bg-amber-400 border-amber-200 text-slate-950',
};

const BUBBLE_GLYPHS: Record<Exclude<BubbleColor, 0>, string> = {
  1: '●',
  2: '◆',
  3: '▲',
  4: '★',
};

export function BubblePopGame({ lang, onScoreSubmit }: BubblePopGameProps) {
  const [grid, setGrid] = useState<BubbleColor[][]>(() => createBubbleGrid(2026));
  const [score, setScore] = useState(0);
  const [undoStack, setUndoStack] = useState<{ grid: BubbleColor[][]; score: number }[]>([]);
  const [hoverKeys, setHoverKeys] = useState<Set<string>>(new Set());
  const scoreSentRef = useRef(false);

  const remaining = useMemo(
    () => grid.flat().filter((c) => c !== 0).length,
    [grid]
  );
  const noMoves = useMemo(() => !hasAnyBubbleMoves(grid), [grid]);

  const restart = () => {
    scoreSentRef.current = false;
    setGrid(createBubbleGrid(Date.now()));
    setScore(0);
    setUndoStack([]);
    setHoverKeys(new Set());
  };

  const handleCellClick = (r: number, c: number) => {
    const res = popBubbleCluster(grid, r, c);
    if (!res) return;
    setUndoStack((prev) => [...prev.slice(-25), { grid, score }]);
    const nextScore = score + res.points;
    const leftCount = res.grid.flat().filter((v) => v !== 0).length;
    const clearBonus = leftCount === 0 ? 1000 : 0;
    const finalScore = nextScore + clearBonus;

    setGrid(res.grid);
    setScore(finalScore);
    setHoverKeys(new Set());

    if (!hasAnyBubbleMoves(res.grid) && !scoreSentRef.current) {
      scoreSentRef.current = true;
      onScoreSubmit(
        finalScore,
        leftCount === 0
          ? lang === 'id'
            ? 'Papan Bersih!'
            : 'Full Clear!'
          : lang === 'id'
          ? `Sisa ${leftCount} gelembung`
          : `${leftCount} left`
      );
    }
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setGrid(prev.grid);
    setScore(prev.score);
    setUndoStack((s) => s.slice(0, -1));
  };

  const handleHover = (r: number, c: number) => {
    const cluster = findBubbleCluster(grid, r, c);
    if (cluster.length >= 2) {
      setHoverKeys(new Set(cluster.map(([cr, cc]) => `${cr},${cc}`)));
    } else {
      setHoverKeys(new Set());
    }
  };

  return (
    <div className="max-w-xl mx-auto rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] p-4 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4 font-mono text-xs sm:text-sm">
          <span className="font-bold text-rose-600 dark:text-rose-400 tabular-nums">
            {lang === 'id' ? 'Skor' : 'Score'}: {score.toLocaleString()}
          </span>
          <span className="text-slate-500 dark:text-slate-400 tabular-nums">
            {lang === 'id' ? 'Sisa' : 'Left'}: {remaining}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={undoStack.length === 0}
            onClick={handleUndo}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#181C26] text-xs font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span>Undo</span>
          </button>
          <button
            type="button"
            onClick={restart}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-blue-600 text-white text-xs font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lang === 'id' ? 'Baru' : 'New'}</span>
          </button>
        </div>
      </div>

      <div
        onMouseLeave={() => setHoverKeys(new Set())}
        className="mx-auto max-w-[400px] grid gap-1.5 p-3 rounded-2xl bg-slate-100 dark:bg-[#0D1017] border border-slate-200 dark:border-[#252B3B]"
        style={{ gridTemplateColumns: `repeat(${BUBBLE_COLS}, minmax(0, 1fr))` }}
      >
        {grid.flatMap((row, r) =>
          row.map((val, c) => {
            const isHovered = hoverKeys.has(`${r},${c}`);
            if (val === 0) {
              return <div key={`${r}-${c}`} className="aspect-square rounded-full bg-transparent" />;
            }
            return (
              <button
                key={`${r}-${c}`}
                type="button"
                onClick={() => handleCellClick(r, c)}
                onMouseEnter={() => handleHover(r, c)}
                aria-label={`Bubble row ${r + 1} col ${c + 1}`}
                className={`aspect-square rounded-full border-2 flex items-center justify-center text-xs font-bold transition-transform cursor-pointer select-none ${
                  BUBBLE_STYLES[val]
                } ${isHovered ? 'scale-110 ring-2 ring-white dark:ring-blue-400' : ''}`}
              >
                {BUBBLE_GLYPHS[val]}
              </button>
            );
          })
        )}
      </div>

      {noMoves && (
        <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/60 flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 text-sm font-bold text-emerald-800 dark:text-emerald-200">
            <Trophy className="w-4 h-4" />
            {remaining === 0
              ? lang === 'id'
                ? 'Sempurna! Semua gelembung habis (+1.000 bonus)!'
                : 'Perfect Clear (+1,000 bonus)!'
              : lang === 'id'
              ? `Tidak ada pasangan tersisa. Skor akhir: ${score.toLocaleString()}`
              : `No moves left. Final score: ${score.toLocaleString()}`}
          </span>
          <button
            type="button"
            onClick={restart}
            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
          >
            {lang === 'id' ? 'Main Lagi' : 'Play Again'}
          </button>
        </div>
      )}
    </div>
  );
}

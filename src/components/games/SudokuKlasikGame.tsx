import { useEffect, useMemo, useState } from 'react';
import { Eraser, Lightbulb, RotateCcw } from 'lucide-react';
import type { Language } from '../../types/games';
import { validateSudokuGrid } from '../../utils/puzzleEngines';
import { soundEngine } from '../../utils/soundEngine';

interface SudokuKlasikGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

const PUZZLE_6X6_SOLUTION = [
  [1, 2, 3, 4, 5, 6],
  [4, 5, 6, 1, 2, 3],
  [2, 3, 1, 5, 6, 4],
  [5, 6, 4, 2, 3, 1],
  [3, 1, 2, 6, 4, 5],
  [6, 4, 5, 3, 1, 2],
];

const PUZZLE_6X6_START = [
  [1, 0, 3, 4, 0, 6],
  [0, 5, 6, 0, 2, 3],
  [2, 3, 0, 5, 6, 0],
  [5, 0, 4, 2, 0, 1],
  [0, 1, 2, 0, 4, 5],
  [6, 4, 0, 3, 1, 0],
];

const PUZZLE_9X9_SOLUTION = [
  [5, 3, 4, 6, 7, 8, 9, 1, 2],
  [6, 7, 2, 1, 9, 5, 3, 4, 8],
  [1, 9, 8, 3, 4, 2, 5, 6, 7],
  [8, 5, 9, 7, 6, 1, 4, 2, 3],
  [4, 2, 6, 8, 5, 3, 7, 9, 1],
  [7, 1, 3, 9, 2, 4, 8, 5, 6],
  [9, 6, 1, 5, 3, 7, 2, 8, 4],
  [2, 8, 7, 4, 1, 9, 6, 3, 5],
  [3, 4, 5, 2, 8, 6, 1, 7, 9],
];

const PUZZLE_9X9_START = [
  [5, 3, 0, 0, 7, 0, 0, 0, 0],
  [6, 0, 0, 1, 9, 5, 0, 0, 0],
  [0, 9, 8, 0, 0, 0, 0, 6, 0],
  [8, 0, 0, 0, 6, 0, 0, 0, 3],
  [4, 0, 0, 8, 0, 3, 0, 0, 1],
  [7, 0, 0, 0, 2, 0, 0, 0, 6],
  [0, 6, 0, 0, 0, 0, 2, 8, 0],
  [0, 0, 0, 4, 1, 9, 0, 0, 5],
  [0, 0, 0, 0, 8, 0, 0, 7, 9],
];

export function SudokuKlasikGame({ lang, onScoreSubmit }: SudokuKlasikGameProps) {
  const [mode, setMode] = useState<'6x6' | '9x9'>('6x6');
  const startBoard = mode === '6x6' ? PUZZLE_6X6_START : PUZZLE_9X9_START;
  const solutionBoard = mode === '6x6' ? PUZZLE_6X6_SOLUTION : PUZZLE_9X9_SOLUTION;
  const size = mode === '6x6' ? 6 : 9;

  const [grid, setGrid] = useState<number[][]>(() => PUZZLE_6X6_START.map((r) => [...r]));
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [reported, setReported] = useState(false);

  const validation = useMemo(() => validateSudokuGrid(grid), [grid]);

  useEffect(() => {
    document.body.dataset.state = validation.isSolved ? 'gameover' : 'playing';
    if (validation.isSolved && !reported) {
      setReported(true);
      soundEngine.playSuccess();
      const score = Math.max(300, (mode === '9x9' ? 1200 : 750) - hintsUsed * 60);
      onScoreSubmit(score, `${mode} Selesai`);
    }
    return () => {
      delete document.body.dataset.state;
    };
  }, [hintsUsed, mode, onScoreSubmit, reported, validation.isSolved]);

  const switchMode = (nextMode: '6x6' | '9x9') => {
    setMode(nextMode);
    const src = nextMode === '6x6' ? PUZZLE_6X6_START : PUZZLE_9X9_START;
    setGrid(src.map((r) => [...r]));
    setSelected(null);
    setHintsUsed(0);
    setReported(false);
    soundEngine.playClick();
  };

  const setCellValue = (val: number) => {
    if (!selected) return;
    const [r, c] = selected;
    if (startBoard[r][c] !== 0) return;
    const next = grid.map((row) => [...row]);
    next[r][c] = val;
    setGrid(next);
    soundEngine.playClick();
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (validation.isSolved) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key >= '1' && e.key <= String(size)) {
        if (!selected) return;
        e.preventDefault();
        setCellValue(Number(e.key));
      } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
        if (!selected) return;
        e.preventDefault();
        setCellValue(0);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        setSelected((prev) => {
          const [r, c] = prev || [0, 0];
          if (e.key === 'ArrowUp') return [Math.max(0, r - 1), c];
          if (e.key === 'ArrowDown') return [Math.min(size - 1, r + 1), c];
          if (e.key === 'ArrowLeft') return [r, Math.max(0, c - 1)];
          return [r, Math.min(size - 1, c + 1)];
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grid, selected, size, startBoard, validation.isSolved]);

  const applyHint = () => {
    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        if (grid[r][c] === 0 || grid[r][c] !== solutionBoard[r][c]) {
          const next = grid.map((row) => [...row]);
          next[r][c] = solutionBoard[r][c];
          setGrid(next);
          setSelected([r, c]);
          setHintsUsed((h) => h + 1);
          soundEngine.playPickup();
          return;
        }
      }
    }
  };

  return (
    <div className="max-w-xl mx-auto py-2 flex flex-col items-center gap-4">
      <div className="w-full flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-[#232732]">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#161A22]">
          <button
            type="button"
            onClick={() => switchMode('6x6')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              mode === '6x6'
                ? 'bg-white dark:bg-[#232938] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {lang === 'id' ? '6×6 Santai (Ramah Lansia)' : '6×6 Relaxed (Senior)'}
          </button>
          <button
            type="button"
            onClick={() => switchMode('9x9')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              mode === '9x9'
                ? 'bg-white dark:bg-[#232938] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {lang === 'id' ? '9×9 Klasik' : '9×9 Classic'}
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={applyHint}
            disabled={validation.isSolved}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1B202C] disabled:opacity-40 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Lightbulb className="w-3.5 h-3.5" />
            <span>{lang === 'id' ? 'Bantu 1 Kotak' : 'Hint'}</span>
          </button>
          <button
            type="button"
            onClick={() => switchMode(mode)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1B202C] cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lang === 'id' ? 'Ulangi' : 'Reset'}</span>
          </button>
        </div>
      </div>

      {/* Board */}
      <div
        className={`grid w-full ${
          mode === '6x6' ? 'max-w-[360px]' : 'max-w-[440px]'
        } border-2 border-slate-800 dark:border-slate-500 rounded-xl overflow-hidden bg-white dark:bg-[#13161C]`}
        style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
      >
        {grid.map((row, r) =>
          row.map((val, c) => {
            const fixed = startBoard[r][c] !== 0;
            const isSel = selected?.[0] === r && selected?.[1] === c;
            const isConflict = validation.conflicts.has(`${r}-${c}`);
            const boxRowBorder = (mode === '6x6' ? r === 1 || r === 3 : r === 2 || r === 5)
              ? 'border-b-2 border-b-slate-800 dark:border-b-slate-500'
              : 'border-b border-b-slate-200 dark:border-b-[#252B39]';
            const boxColBorder = (mode === '6x6' ? c === 2 : c === 2 || c === 5)
              ? 'border-r-2 border-r-slate-800 dark:border-r-slate-500'
              : 'border-r border-r-slate-200 dark:border-r-[#252B39]';

            return (
              <button
                key={`${r}-${c}`}
                type="button"
                aria-label={`Row ${r + 1} Col ${c + 1}`}
                onClick={() => setSelected([r, c])}
                className={`aspect-square w-full ${
                  mode === '6x6' ? 'text-xl sm:text-2xl' : 'text-sm sm:text-lg'
                } font-mono font-bold tabular-nums flex items-center justify-center cursor-pointer transition-colors ${boxRowBorder} ${boxColBorder} ${
                  isSel
                    ? 'bg-blue-600 text-white'
                    : isConflict
                    ? 'bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
                    : fixed
                    ? 'bg-slate-100/80 dark:bg-[#1A1F2B] text-slate-900 dark:text-white'
                    : 'text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-[#1B2233]'
                }`}
              >
                {val > 0 ? val : ''}
              </button>
            );
          })
        )}
      </div>

      {validation.isSolved ? (
        <div className="w-full p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 flex items-center justify-between gap-3">
          <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">
            {lang === 'id'
              ? `Sudoku ${mode} selesai tanpa konflik!`
              : `${mode} Sudoku solved with zero conflicts!`}
          </p>
          <button
            type="button"
            data-start="true"
            onClick={() => switchMode(mode === '6x6' ? '9x9' : '6x6')}
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
          >
            {mode === '6x6' ? 'Coba 9×9 Klasik' : 'Kembali ke 6×6'}
          </button>
        </div>
      ) : (
        <div className="w-full flex flex-wrap items-center justify-center gap-2">
          {Array.from({ length: size }, (_, i) => i + 1).map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => setCellValue(num)}
              className="w-11 h-11 rounded-lg bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#2A3040] font-mono text-lg font-bold text-slate-900 dark:text-white hover:border-blue-600 cursor-pointer"
            >
              {num}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setCellValue(0)}
            aria-label={lang === 'id' ? 'Hapus angka' : 'Erase number'}
            className="h-11 px-3 rounded-lg bg-slate-100 dark:bg-[#1B202C] border border-slate-200 dark:border-[#2A3040] text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#252B3B] flex items-center gap-1 text-xs font-semibold cursor-pointer"
          >
            <Eraser className="w-4 h-4" />
            <span>{lang === 'id' ? 'Hapus' : 'Clear'}</span>
          </button>
        </div>
      )}
    </div>
  );
}

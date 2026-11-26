import { useEffect, useMemo, useRef, useState } from 'react';
import { Lightbulb, PaintBucket, RotateCcw, Trophy, X } from 'lucide-react';
import type { Language } from '../../types/games';
import {
  NONOGRAM_PUZZLES,
  computeLineClues,
  isNonogramSolved,
} from '../../utils/classicGameEngines';
import { soundEngine } from '../../utils/soundEngine';

interface NonogramPikselGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

// 0 = empty, 1 = filled, 2 = crossed (X)
type CellMark = 0 | 1 | 2;

function createBlankGrid(size: number): CellMark[][] {
  return Array.from({ length: size }, () => Array.from({ length: size }, () => 0 as CellMark));
}

export function NonogramPikselGame({ lang, onScoreSubmit }: NonogramPikselGameProps) {
  const [puzzleIdx, setPuzzleIdx] = useState(0);
  const puzzle = NONOGRAM_PUZZLES[puzzleIdx];

  const [grid, setGrid] = useState<CellMark[][]>(() => createBlankGrid(puzzle.size));
  const [tool, setTool] = useState<'fill' | 'cross'>('fill');
  const [hintsUsed, setHintsUsed] = useState(0);
  const [solved, setSolved] = useState(false);
  const [mistakeCell, setMistakeCell] = useState<string | null>(null);
  const submittedRef = useRef(false);

  const rowClues = useMemo(
    () => puzzle.solution.map((row) => computeLineClues(row)),
    [puzzle],
  );
  const colClues = useMemo(
    () =>
      Array.from({ length: puzzle.size }, (_, c) =>
        computeLineClues(puzzle.solution.map((row) => row[c])),
      ),
    [puzzle],
  );

  useEffect(() => {
    document.body.dataset.state = solved ? 'won' : 'playing';
    return () => {
      delete document.body.dataset.state;
    };
  }, [solved]);

  const loadPuzzle = (nextIdx: number) => {
    const next = NONOGRAM_PUZZLES[nextIdx];
    setPuzzleIdx(nextIdx);
    setGrid(createBlankGrid(next.size));
    setHintsUsed(0);
    setSolved(false);
    setMistakeCell(null);
    submittedRef.current = false;
    soundEngine.playClick();
  };

  const applyCell = (r: number, c: number, forceCross = false) => {
    if (solved) return;
    setMistakeCell(null);
    const desired: CellMark = forceCross || tool === 'cross' ? 2 : 1;

    setGrid((prev) => {
      const next = prev.map((row) => [...row]);
      next[r][c] = next[r][c] === desired ? 0 : desired;

      if (isNonogramSolved(next, puzzle.solution)) {
        soundEngine.playSuccess();
        setSolved(true);
        if (!submittedRef.current) {
          submittedRef.current = true;
          const base = puzzle.size === 7 ? 1000 : 700;
          const score = Math.max(250, base - hintsUsed * 80);
          onScoreSubmit(score, lang === 'id' ? puzzle.titleId : puzzle.titleEn);
        }
      } else {
        soundEngine.playClick();
      }
      return next;
    });
  };

  const handleHint = () => {
    if (solved) return;
    for (let r = 0; r < puzzle.size; r += 1) {
      for (let c = 0; c < puzzle.size; c += 1) {
        const expected: CellMark = puzzle.solution[r][c] === 1 ? 1 : 2;
        const current = grid[r][c];
        if ((expected === 1 && current !== 1) || (expected === 2 && current === 1)) {
          const next = grid.map((row) => [...row]);
          next[r][c] = expected;
          setGrid(next);
          setHintsUsed((h) => h + 1);
          setMistakeCell(`${r}-${c}`);
          soundEngine.playPickup();
          if (isNonogramSolved(next, puzzle.solution)) {
            soundEngine.playSuccess();
            setSolved(true);
            if (!submittedRef.current) {
              submittedRef.current = true;
              const base = puzzle.size === 7 ? 1000 : 700;
              const score = Math.max(200, base - (hintsUsed + 1) * 80);
              onScoreSubmit(score, lang === 'id' ? puzzle.titleId : puzzle.titleEn);
            }
          }
          return;
        }
      }
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-3 sm:p-6 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732]">
      {/* Puzzle Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex flex-wrap gap-1.5">
          {NONOGRAM_PUZZLES.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => loadPuzzle(idx)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                idx === puzzleIdx
                  ? 'bg-blue-600 border-blue-600 text-white'
                  : 'border-slate-200 dark:border-[#2A3040] text-slate-700 dark:text-slate-300 hover:border-blue-500'
              }`}
            >
              #{idx + 1} ({item.size}×{item.size})
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleHint}
            disabled={solved}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-200 text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            <Lightbulb className="w-3.5 h-3.5" />
            <span>{lang === 'id' ? 'Bantuan' : 'Hint'}</span>
          </button>
          <button
            type="button"
            onClick={() => loadPuzzle(puzzleIdx)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lang === 'id' ? 'Bersihkan' : 'Clear'}</span>
          </button>
        </div>
      </div>

      {/* Tool Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4 p-2 rounded-xl bg-slate-50 dark:bg-[#0D1016] border border-slate-200 dark:border-[#232732]">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setTool('fill');
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
              tool === 'fill'
                ? 'bg-slate-900 dark:bg-blue-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-[#1B202C]'
            }`}
          >
            <PaintBucket className="w-3.5 h-3.5" />
            <span>{lang === 'id' ? 'Isi Piksel' : 'Fill Pixel'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setTool('cross');
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
              tool === 'cross'
                ? 'bg-rose-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-[#1B202C]'
            }`}
          >
            <X className="w-3.5 h-3.5" />
            <span>{lang === 'id' ? 'Tandai Kosong (X)' : 'Mark Empty (X)'}</span>
          </button>
        </div>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          {lang === 'id'
            ? 'Angka di pinggir menunjukkan deret kotak terisi'
            : 'Edge numbers show consecutive filled squares'}
        </span>
      </div>

      {/* Solved Banner */}
      {solved && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 text-emerald-950 dark:text-emerald-200 flex flex-wrap items-center justify-between gap-2 text-sm font-semibold">
          <span className="inline-flex items-center gap-2">
            <Trophy className="w-4 h-4" />
            <span>
              {lang === 'id'
                ? `Gambar terungkap: ${puzzle.titleId}!`
                : `Picture revealed: ${puzzle.titleEn}!`}
            </span>
          </span>
          <button
            type="button"
            onClick={() => loadPuzzle((puzzleIdx + 1) % NONOGRAM_PUZZLES.length)}
            className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
          >
            {lang === 'id' ? 'Teka-Teki Berikutnya' : 'Next Puzzle'}
          </button>
        </div>
      )}

      {/* Nonogram Table */}
      <div className="overflow-x-auto flex justify-center">
        <div
          className="inline-grid gap-0.5 sm:gap-1 select-none"
          style={{
            gridTemplateColumns:
              puzzle.size >= 7
                ? `auto repeat(${puzzle.size}, minmax(30px, 44px))`
                : `auto repeat(${puzzle.size}, minmax(40px, 50px))`,
          }}
        >
          {/* Top-left corner */}
          <div className="p-2 flex items-end justify-end text-[11px] font-mono text-slate-400">
            {puzzle.size}×{puzzle.size}
          </div>

          {/* Column Clues */}
          {colClues.map((clues, cIdx) => (
            <div
              key={`col-${cIdx}`}
              className="flex flex-col items-center justify-end pb-1.5 px-1 font-mono text-xs font-bold text-slate-700 dark:text-slate-200"
            >
              {clues.map((num, i) => (
                <span key={i} className="leading-tight">
                  {num}
                </span>
              ))}
            </div>
          ))}

          {/* Rows */}
          {grid.map((row, rIdx) => (
            <div key={`row-wrap-${rIdx}`} className="contents">
              <div className="flex items-center justify-end gap-1.5 pr-2 font-mono text-xs font-bold text-slate-700 dark:text-slate-200">
                {rowClues[rIdx].map((num, i) => (
                  <span key={i}>{num}</span>
                ))}
              </div>

              {row.map((val, cIdx) => {
                const isHinted = mistakeCell === `${rIdx}-${cIdx}`;
                return (
                  <button
                    key={`${rIdx}-${cIdx}`}
                    type="button"
                    aria-label={`Row ${rIdx + 1} Col ${cIdx + 1}`}
                    onClick={() => applyCell(rIdx, cIdx, false)}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      applyCell(rIdx, cIdx, true);
                    }}
                    className={`aspect-square min-h-[30px] sm:min-h-[44px] rounded-md border flex items-center justify-center cursor-pointer transition-colors ${
                      val === 1
                        ? 'bg-blue-600 dark:bg-blue-500 border-blue-700 dark:border-blue-400'
                        : 'bg-slate-50 dark:bg-[#0D1016] border-slate-300 dark:border-[#2A3040] hover:border-blue-400'
                    } ${isHinted ? 'ring-2 ring-amber-400' : ''}`}
                  >
                    {val === 2 && <X className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-500 dark:text-rose-400" />}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

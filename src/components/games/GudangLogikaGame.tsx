import { useCallback, useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  ChevronRight,
  RotateCcw,
  Undo2,
} from 'lucide-react';
import type { Language } from '../../types/games';
import {
  SOKOBAN_LEVELS,
  isSokobanSolved,
  moveSokobanPlayer,
  parseSokobanLevel,
  sokobanKey,
  type SokobanState,
} from '../../utils/newArcadeEngines';

interface GudangLogikaGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

export function GudangLogikaGame({ lang, onScoreSubmit }: GudangLogikaGameProps) {
  const [levelIdx, setLevelIdx] = useState(0);
  const [state, setState] = useState<SokobanState>(() => parseSokobanLevel(SOKOBAN_LEVELS[0]));
  const [undoStack, setUndoStack] = useState<SokobanState[]>([]);
  const [clearedLevels, setClearedLevels] = useState<number[]>([]);

  const spec = SOKOBAN_LEVELS[levelIdx];
  const solved = isSokobanSolved(state);

  const loadLevel = useCallback((idx: number) => {
    setLevelIdx(idx);
    setState(parseSokobanLevel(SOKOBAN_LEVELS[idx]));
    setUndoStack([]);
  }, []);

  const step = useCallback(
    (dr: number, dc: number) => {
      if (isSokobanSolved(state)) return;
      const next = moveSokobanPlayer(state, dr, dc);
      if (!next) return;
      setUndoStack((prev) => [...prev.slice(-80), state]);
      setState(next);

      if (isSokobanSolved(next)) {
        setClearedLevels((prev) => (prev.includes(spec.id) ? prev : [...prev, spec.id]));
        const efficiencyBonus = Math.max(0, (spec.parMoves - next.moves) * 15);
        const pts = 300 + spec.id * 80 + efficiencyBonus;
        onScoreSubmit(
          pts,
          lang === 'id'
            ? `Lv.${spec.id} · ${next.moves} langkah`
            : `Lv.${spec.id} · ${next.moves} moves`
        );
      }
    },
    [lang, onScoreSubmit, spec.id, spec.parMoves, state]
  );

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setState(prev);
    setUndoStack((s) => s.slice(0, -1));
  }, [undoStack]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
      }
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') step(-1, 0);
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') step(1, 0);
      else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') step(0, -1);
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') step(0, 1);
      else if (e.key === 'z' || e.key === 'Z' || e.key === 'Backspace') handleUndo();
      else if (e.key === 'r' || e.key === 'R') loadLevel(levelIdx);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, levelIdx, loadLevel, step]);

  return (
    <div className="max-w-3xl mx-auto rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] p-4 sm:p-6 space-y-5">
      {/* Level Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Level {spec.id}: {lang === 'id' ? spec.titleId : spec.titleEn}
          </h2>
          <p className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {lang === 'id' ? 'Langkah' : 'Moves'}: {state.moves} · {lang === 'id' ? 'Dorong' : 'Pushes'}:{' '}
            {state.pushes} · Par {spec.parMoves}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#181C26] text-xs font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span>Undo</span>
          </button>
          <button
            type="button"
            onClick={() => loadLevel(levelIdx)}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#181C26] text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lang === 'id' ? 'Ulang' : 'Reset'}</span>
          </button>
        </div>
      </div>

      {/* 8-Level Picker Pills */}
      <div className="flex flex-wrap gap-1.5">
        {SOKOBAN_LEVELS.map((lvl, idx) => {
          const isCleared = clearedLevels.includes(lvl.id);
          return (
            <button
              key={lvl.id}
              type="button"
              onClick={() => loadLevel(idx)}
              className={`min-w-[36px] min-h-[34px] px-2.5 rounded-lg font-mono text-xs font-semibold border cursor-pointer transition-colors ${
                idx === levelIdx
                  ? 'bg-blue-600 text-white border-blue-600'
                  : isCleared
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
                  : 'bg-slate-50 dark:bg-[#171B24] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-[#282F40]'
              }`}
            >
              {lvl.id}
            </button>
          );
        })}
      </div>

      {/* Warehouse Grid */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
        <div
          className="grid gap-1 p-3 rounded-2xl bg-slate-900 border border-slate-700"
          style={{
            gridTemplateColumns: `repeat(${state.cols}, minmax(32px, 44px))`,
          }}
        >
          {Array.from({ length: state.rows }).flatMap((_, r) =>
            Array.from({ length: state.cols }).map((__, c) => {
              const isWall = state.walls[r][c];
              const isGoal = state.goals[r][c];
              const hasBox = state.boxes.has(sokobanKey(r, c));
              const isPlayer = state.player[0] === r && state.player[1] === c;

              return (
                <div
                  key={`${r}-${c}`}
                  className={`aspect-square rounded-lg flex items-center justify-center text-lg select-none ${
                    isWall
                      ? 'bg-slate-700 border border-slate-600'
                      : hasBox && isGoal
                      ? 'bg-emerald-600 border-2 border-emerald-300 text-white shadow-sm'
                      : hasBox
                      ? 'bg-amber-600 border-2 border-amber-300 text-white shadow-sm'
                      : isGoal
                      ? 'bg-slate-800 border-2 border-dashed border-emerald-400/80'
                      : 'bg-slate-800/80'
                  }`}
                >
                  {isPlayer ? (
                    <span className="w-6 h-6 rounded-full bg-sky-400 border-2 border-white shadow-xs inline-block" />
                  ) : hasBox ? (
                    <span className="font-mono text-xs font-bold">{isGoal ? '✓' : '▣'}</span>
                  ) : isGoal ? (
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/90 inline-block" />
                  ) : null}
                </div>
              );
            })
          )}
        </div>

        {/* Mobile D-Pad */}
        <div className="grid grid-cols-3 gap-2 w-40 shrink-0">
          <div />
          <button
            type="button"
            onClick={() => step(-1, 0)}
            aria-label="Move Up"
            className="min-h-[48px] rounded-xl bg-slate-100 dark:bg-[#1C212E] hover:bg-blue-600 hover:text-white flex items-center justify-center text-slate-800 dark:text-white cursor-pointer transition-colors"
          >
            <ArrowUp className="w-5 h-5" />
          </button>
          <div />
          <button
            type="button"
            onClick={() => step(0, -1)}
            aria-label="Move Left"
            className="min-h-[48px] rounded-xl bg-slate-100 dark:bg-[#1C212E] hover:bg-blue-600 hover:text-white flex items-center justify-center text-slate-800 dark:text-white cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => step(1, 0)}
            aria-label="Move Down"
            className="min-h-[48px] rounded-xl bg-slate-100 dark:bg-[#1C212E] hover:bg-blue-600 hover:text-white flex items-center justify-center text-slate-800 dark:text-white cursor-pointer transition-colors"
          >
            <ArrowDown className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => step(0, 1)}
            aria-label="Move Right"
            className="min-h-[48px] rounded-xl bg-slate-100 dark:bg-[#1C212E] hover:bg-blue-600 hover:text-white flex items-center justify-center text-slate-800 dark:text-white cursor-pointer transition-colors"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {solved && (
        <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/60 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-emerald-800 dark:text-emerald-200">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>
              {lang === 'id'
                ? `Level ${spec.id} selesai dalam ${state.moves} langkah!`
                : `Level ${spec.id} solved in ${state.moves} moves!`}
            </span>
          </div>
          {levelIdx < SOKOBAN_LEVELS.length - 1 && (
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

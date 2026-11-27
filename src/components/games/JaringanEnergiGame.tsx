import { useEffect, useMemo, useRef, useState } from 'react';
import { Lightbulb, RotateCcw, Trophy, Zap } from 'lucide-react';
import type { Language } from '../../types/games';
import {
  CIRCUIT_LEVELS,
  buildCircuitGridFromLevel,
  evaluateCircuitFlow,
  getTileOpenings,
  type CircuitTile,
} from '../../utils/complexGameEngines';
import { soundEngine } from '../../utils/soundEngine';

interface JaringanEnergiGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

export function JaringanEnergiGame({ lang, onScoreSubmit }: JaringanEnergiGameProps) {
  const [levelIdx, setLevelIdx] = useState(0);
  const currentSpec = CIRCUIT_LEVELS[levelIdx] || CIRCUIT_LEVELS[0];
  const [grid, setGrid] = useState<CircuitTile[][]>(() =>
    buildCircuitGridFromLevel(currentSpec)
  );
  const [moves, setMoves] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const submittedRef = useRef(false);

  const flowStats = useMemo(() => evaluateCircuitFlow(grid), [grid]);
  const isSolved = flowStats.isSolved;

  useEffect(() => {
    document.body.dataset.state = isSolved ? 'gameover' : 'playing';
    return () => {
      delete document.body.dataset.state;
    };
  }, [isSolved]);

  useEffect(() => {
    if (!isSolved || submittedRef.current) return;
    submittedRef.current = true;
    soundEngine.playSuccess();
    const efficiencyBonus = Math.max(0, (currentSpec.parMoves * 2 - moves) * 20);
    const totalScore = Math.max(250, 750 + levelIdx * 200 + efficiencyBonus - hintsUsed * 80);
    onScoreSubmit(
      totalScore,
      lang === 'id'
        ? `Sektor ${levelIdx + 1} (${moves} putaran)`
        : `Sector ${levelIdx + 1} (${moves} turns)`
    );
  }, [currentSpec.parMoves, hintsUsed, isSolved, lang, levelIdx, moves, onScoreSubmit]);

  const selectLevel = (idx: number) => {
    const spec = CIRCUIT_LEVELS[idx] || CIRCUIT_LEVELS[0];
    setLevelIdx(idx);
    setGrid(buildCircuitGridFromLevel(spec));
    setMoves(0);
    setHintsUsed(0);
    submittedRef.current = false;
    soundEngine.playClick();
  };

  const handleRotateTile = (r: number, c: number) => {
    if (isSolved) return;
    const tile = grid[r]?.[c];
    if (!tile || tile.locked) return;

    const nextRaw = grid.map((row, ri) =>
      row.map((cell, ci) =>
        ri === r && ci === c
          ? { ...cell, rotation: (cell.rotation + 1) % 4 }
          : cell
      )
    );
    const evaluated = evaluateCircuitFlow(nextRaw);
    setGrid(evaluated.grid);
    setMoves((prev) => prev + 1);
    soundEngine.playClick();
  };

  const handleHintAlignOne = () => {
    if (isSolved) return;
    for (let r = 0; r < currentSpec.layout.length; r += 1) {
      for (let c = 0; c < currentSpec.layout[r].length; c += 1) {
        const targetRot = currentSpec.layout[r][c].solvedRot;
        const curTile = grid[r][c];
        const targetOpen = getTileOpenings(curTile.kind, targetRot);
        const curOpen = getTileOpenings(curTile.kind, curTile.rotation);
        const same =
          targetOpen.size === curOpen.size &&
          Array.from(targetOpen).every((d) => curOpen.has(d));

        if (!same) {
          const nextRaw = grid.map((row, ri) =>
            row.map((cell, ci) =>
              ri === r && ci === c
                ? { ...cell, rotation: targetRot, locked: true }
                : cell
            )
          );
          setGrid(evaluateCircuitFlow(nextRaw).grid);
          setHintsUsed((prev) => prev + 1);
          soundEngine.playPickup();
          return;
        }
      }
    }
  };

  return (
    <div className="max-w-xl mx-auto p-3.5 sm:p-6 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
      {/* Level Selector Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {CIRCUIT_LEVELS.map((lvl, idx) => (
            <button
              key={lvl.id}
              type="button"
              onClick={() => selectLevel(idx)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                levelIdx === idx
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 dark:bg-[#1B202C] text-slate-700 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              {lang === 'id' ? `Sektor ${idx + 1}` : `Sector ${idx + 1}`}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleHintAlignOne}
            disabled={isSolved}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/35 text-xs font-semibold text-amber-800 dark:text-amber-300 disabled:opacity-40 cursor-pointer active:scale-[0.98]"
          >
            <Lightbulb className="w-3.5 h-3.5" />
            <span>{lang === 'id' ? 'Kunci 1 Jalur' : 'Lock 1 Conduit'}</span>
          </button>
          <button
            type="button"
            onClick={() => selectLevel(levelIdx)}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer active:scale-[0.98]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lang === 'id' ? 'Ulangi' : 'Reset'}</span>
          </button>
        </div>
      </div>

      {/* Telemetry Header */}
      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0B0D11] border border-slate-200/80 dark:border-[#1E232F] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
            <Zap className="w-4 h-4 text-amber-500" />
            <span>{lang === 'id' ? currentSpec.titleId : currentSpec.titleEn}</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {lang === 'id'
              ? 'Putar konduktor agar arus dari Generator (⚡) menyalakan seluruh Terminal (◉).'
              : 'Rotate conduits so power from the Generator (⚡) energizes every Terminal (◉).'}
          </p>
        </div>
        <div className="text-right font-mono text-xs tabular-nums">
          <div className="font-bold text-blue-600 dark:text-blue-400">
            {lang === 'id' ? 'Terminal Aktif' : 'Nodes Powered'}: {flowStats.poweredNodes} /{' '}
            {flowStats.totalNodes}
          </div>
          <div className="text-slate-500 dark:text-slate-400">
            {lang === 'id' ? 'Putaran' : 'Rotations'}: {moves} (Par {currentSpec.parMoves})
          </div>
        </div>
      </div>

      {/* Solved Banner */}
      {isSolved && (
        <div className="px-4 py-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/60 text-emerald-950 dark:text-emerald-200 flex flex-wrap items-center justify-between gap-2 text-sm font-semibold">
          <span className="inline-flex items-center gap-2">
            <Trophy className="w-4 h-4" />
            <span>
              {lang === 'id'
                ? 'Jaringan Tersinkronisasi Penuh! Seluruh terminal menyala.'
                : 'Grid Fully Synchronized! All terminals energized.'}
            </span>
          </span>
          {levelIdx < CIRCUIT_LEVELS.length - 1 ? (
            <button
              type="button"
              onClick={() => selectLevel(levelIdx + 1)}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
            >
              {lang === 'id' ? 'Lanjut Sektor Berikutnya' : 'Next Sector'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => selectLevel(0)}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
            >
              {lang === 'id' ? 'Mainkan Ulang Sektor 1' : 'Replay Sector 1'}
            </button>
          )}
        </div>
      )}

      {/* 5x5 Circuit Board */}
      <div className="grid grid-cols-5 gap-2 max-w-[400px] mx-auto p-2.5 sm:p-3 rounded-2xl bg-[#0B0D11] border border-slate-800 select-none touch-none">
        {grid.map((row, r) =>
          row.map((tile, c) => {
            const openings = getTileOpenings(tile.kind, tile.rotation);
            const strokeColor = tile.powered ? '#38bdf8' : '#475569';
            const glowClass = tile.powered
              ? 'border-sky-500/70 bg-sky-950/30'
              : 'border-slate-800 bg-[#131722]';

            return (
              <button
                key={`${r}-${c}`}
                type="button"
                aria-label={`Circuit Row ${r + 1} Col ${c + 1} ${tile.kind}`}
                onClick={() => handleRotateTile(r, c)}
                className={`min-h-[48px] aspect-square rounded-xl border-2 relative flex items-center justify-center cursor-pointer transition-transform active:scale-95 ${glowClass} ${
                  tile.locked ? 'ring-1 ring-amber-400/60' : 'hover:border-slate-600'
                }`}
              >
                <svg viewBox="0 0 64 64" className="w-full h-full">
                  {/* Up segment */}
                  {openings.has(0) && (
                    <line
                      x1="32"
                      y1="32"
                      x2="32"
                      y2="2"
                      stroke={strokeColor}
                      strokeWidth="9"
                      strokeLinecap="round"
                    />
                  )}
                  {/* Right segment */}
                  {openings.has(1) && (
                    <line
                      x1="32"
                      y1="32"
                      x2="62"
                      y2="32"
                      stroke={strokeColor}
                      strokeWidth="9"
                      strokeLinecap="round"
                    />
                  )}
                  {/* Down segment */}
                  {openings.has(2) && (
                    <line
                      x1="32"
                      y1="32"
                      x2="32"
                      y2="62"
                      stroke={strokeColor}
                      strokeWidth="9"
                      strokeLinecap="round"
                    />
                  )}
                  {/* Left segment */}
                  {openings.has(3) && (
                    <line
                      x1="32"
                      y1="32"
                      x2="2"
                      y2="32"
                      stroke={strokeColor}
                      strokeWidth="9"
                      strokeLinecap="round"
                    />
                  )}

                  {/* Center Hub */}
                  {tile.kind === 'source' ? (
                    <circle
                      cx="32"
                      cy="32"
                      r="14"
                      fill="#f59e0b"
                      stroke="#fef3c7"
                      strokeWidth="3"
                    />
                  ) : tile.kind === 'node' ? (
                    <circle
                      cx="32"
                      cy="32"
                      r="12"
                      fill={tile.powered ? '#10b981' : '#1e293b'}
                      stroke={tile.powered ? '#a7f3d0' : '#64748b'}
                      strokeWidth="3"
                    />
                  ) : (
                    <circle cx="32" cy="32" r="6" fill={strokeColor} />
                  )}
                </svg>

                {tile.kind === 'source' && (
                  <span className="absolute text-xs font-bold text-slate-950 pointer-events-none">
                    ⚡
                  </span>
                )}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}

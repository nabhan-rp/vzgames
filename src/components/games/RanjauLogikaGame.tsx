import { useEffect, useRef, useState } from 'react';
import { Bomb, Flag, MousePointerClick, RotateCcw, Trophy } from 'lucide-react';
import { useGamePaused } from '../../context/GamePauseContext';
import type { Language } from '../../types/games';
import {
  checkMinesweeperWin,
  createEmptyMinesweeperBoard,
  placeMinesSafely,
  revealMinesweeperCell,
  toggleMinesweeperFlag,
  type MinesweeperCell,
} from '../../utils/classicGameEngines';
import { soundEngine } from '../../utils/soundEngine';

interface RanjauLogikaGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

type DifficultyKey = 'relaxed' | 'classic';

const DIFFICULTIES: Record<DifficultyKey, { rows: number; cols: number; mines: number; labelId: string; labelEn: string }> = {
  relaxed: { rows: 8, cols: 8, mines: 8, labelId: 'Santai 8×8 (8 Ranjau)', labelEn: 'Relaxed 8×8 (8 Mines)' },
  classic: { rows: 10, cols: 10, mines: 15, labelId: 'Klasik 10×10 (15 Ranjau)', labelEn: 'Classic 10×10 (15 Mines)' },
};

const NUMBER_COLORS: Record<number, string> = {
  1: 'text-blue-600 dark:text-blue-400',
  2: 'text-emerald-600 dark:text-emerald-400',
  3: 'text-rose-600 dark:text-rose-400',
  4: 'text-indigo-700 dark:text-indigo-300',
  5: 'text-amber-700 dark:text-amber-400',
  6: 'text-teal-600 dark:text-teal-400',
  7: 'text-slate-900 dark:text-white',
  8: 'text-slate-600 dark:text-slate-300',
};

export function RanjauLogikaGame({ lang, onScoreSubmit }: RanjauLogikaGameProps) {
  const arenaPaused = useGamePaused();
  const [difficulty, setDifficulty] = useState<DifficultyKey>('relaxed');
  const cfg = DIFFICULTIES[difficulty];

  const [board, setBoard] = useState<MinesweeperCell[][]>(() =>
    createEmptyMinesweeperBoard(cfg.rows, cfg.cols),
  );
  const [started, setStarted] = useState(false);
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');
  const [inputMode, setInputMode] = useState<'open' | 'flag'>('open');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [flagHint, setFlagHint] = useState(false);
  const submittedRef = useRef(false);

  useEffect(() => {
    document.body.dataset.state = status;
    return () => {
      delete document.body.dataset.state;
    };
  }, [status]);

  useEffect(() => {
    if (!started || status !== 'playing' || arenaPaused) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [arenaPaused, started, status]);

  const resetGame = (nextDiff: DifficultyKey = difficulty) => {
    const nextCfg = DIFFICULTIES[nextDiff];
    setDifficulty(nextDiff);
    setBoard(createEmptyMinesweeperBoard(nextCfg.rows, nextCfg.cols));
    setStarted(false);
    setStatus('playing');
    setElapsedSec(0);
    setFlagHint(false);
    submittedRef.current = false;
    soundEngine.playClick();
  };

  const flagCount = board.flat().filter((c) => c.flagged).length;
  const minesRemaining = Math.max(0, cfg.mines - flagCount);

  const handleCellAction = (row: number, col: number, forceFlag = false) => {
    if (status !== 'playing') return;

    if (forceFlag || inputMode === 'flag') {
      if (!started) {
        setFlagHint(true);
        soundEngine.playHit();
        return;
      }
      setFlagHint(false);
      soundEngine.playClick();
      setBoard((prev) => toggleMinesweeperFlag(prev, row, col));
      return;
    }

    setFlagHint(false);
    let workingBoard = board;
    if (!started) {
      workingBoard = placeMinesSafely(board, cfg.mines, row, col);
      setStarted(true);
    }

    const result = revealMinesweeperCell(workingBoard, row, col);
    setBoard(result.board);

    if (result.hitMine) {
      soundEngine.playHit();
      setStatus('lost');
      return;
    }

    if (result.revealedCount > 0) {
      soundEngine.playClick();
    }

    if (checkMinesweeperWin(result.board)) {
      soundEngine.playSuccess();
      setStatus('won');
      if (!submittedRef.current) {
        submittedRef.current = true;
        const basePoints = difficulty === 'classic' ? 1200 : 800;
        const score = Math.max(250, basePoints - elapsedSec * 3);
        onScoreSubmit(score, `${cfg.rows}×${cfg.cols} · ${elapsedSec}s`);
      }
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-3 sm:p-6 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732]">
      {/* Mode & HUD Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex flex-wrap gap-2">
          {(Object.keys(DIFFICULTIES) as DifficultyKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => resetGame(key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                difficulty === key
                  ? 'bg-blue-600 border-blue-600 text-white'
                  : 'border-slate-200 dark:border-[#2A3040] text-slate-700 dark:text-slate-300 hover:border-blue-500'
              }`}
            >
              {lang === 'id' ? DIFFICULTIES[key].labelId : DIFFICULTIES[key].labelEn}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-4 text-sm">
          <div>
            <span className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
              {lang === 'id' ? 'Sisa Ranjau' : 'Mines Left'}
            </span>
            <strong className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
              {minesRemaining}
            </strong>
          </div>
          <div>
            <span className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
              {lang === 'id' ? 'Waktu' : 'Time'}
            </span>
            <strong className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
              {elapsedSec}s
            </strong>
          </div>
          <button
            type="button"
            onClick={() => resetGame()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2A3040] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lang === 'id' ? 'Ulangi' : 'Reset'}</span>
          </button>
        </div>
      </div>

      {/* Action Mode Switch (Touch & Senior Friendly) */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4 p-2 rounded-xl bg-slate-50 dark:bg-[#0D1016] border border-slate-200 dark:border-[#232732]">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setInputMode('open');
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              inputMode === 'open'
                ? 'bg-slate-900 dark:bg-blue-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-[#1B202C]'
            }`}
          >
            <MousePointerClick className="w-3.5 h-3.5" />
            <span>{lang === 'id' ? 'Mode Buka Petak' : 'Open Cell Mode'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setInputMode('flag');
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              inputMode === 'flag'
                ? 'bg-amber-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-[#1B202C]'
            }`}
          >
            <Flag className="w-3.5 h-3.5" />
            <span>{lang === 'id' ? 'Mode Bendera' : 'Flag Mode'}</span>
          </button>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {flagHint
            ? lang === 'id'
              ? 'Buka 1 petak aman dulu (Mode Buka Petak) sebelum memasang bendera.'
              : 'Open 1 safe cell first (Open Cell Mode) before placing flags.'
            : lang === 'id'
              ? 'Klik pertama selalu aman · Klik kanan untuk bendera'
              : 'First click is always safe · Right-click to flag'}
        </p>
      </div>

      {/* Status Banner */}
      {status !== 'playing' && (
        <div
          className={`mb-4 px-4 py-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-sm font-semibold ${
            status === 'won'
              ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/60 text-emerald-900 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/60 text-rose-900 dark:text-rose-200'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            {status === 'won' ? <Trophy className="w-4 h-4" /> : <Bomb className="w-4 h-4" />}
            {status === 'won'
              ? lang === 'id'
                ? `Selamat! Semua petak aman berhasil dibuka dalam ${elapsedSec} detik.`
                : `Victory! All safe cells cleared in ${elapsedSec} seconds.`
              : lang === 'id'
                ? 'Ranjau terpicu! Coba lagi dengan strategi baru.'
                : 'Mine triggered! Try another round.'}
          </span>
          <button
            type="button"
            onClick={() => resetGame()}
            className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold cursor-pointer"
          >
            {lang === 'id' ? 'Main Lagi' : 'Play Again'}
          </button>
        </div>
      )}

      {/* Minesweeper Board */}
      <div
        className="grid gap-0.5 sm:gap-1 mx-auto select-none w-full"
        style={{
          gridTemplateColumns: `repeat(${cfg.cols}, minmax(0, 1fr))`,
          maxWidth: difficulty === 'relaxed' ? '440px' : '480px',
        }}
      >
        {board.map((row, rIdx) =>
          row.map((cell, cIdx) => {
            const isExploded = status === 'lost' && cell.isMine && cell.revealed;
            return (
              <button
                key={`${rIdx}-${cIdx}`}
                type="button"
                aria-label={`Row ${rIdx + 1} Col ${cIdx + 1}`}
                onClick={() => handleCellAction(rIdx, cIdx, false)}
                onContextMenu={(e) => {
                  e.preventDefault();
                  handleCellAction(rIdx, cIdx, true);
                }}
                className={`aspect-square w-full min-h-[28px] sm:min-h-[42px] rounded-md font-mono font-bold text-xs sm:text-base flex items-center justify-center transition-colors cursor-pointer border ${
                  cell.revealed
                    ? isExploded
                      ? 'bg-rose-600 border-rose-700 text-white'
                      : 'bg-slate-100 dark:bg-[#0B0D11] border-slate-200 dark:border-[#1E2330]'
                    : cell.flagged
                      ? 'bg-amber-100 dark:bg-amber-950/40 border-amber-400 dark:border-amber-700 text-amber-700 dark:text-amber-300'
                      : 'bg-slate-200/80 dark:bg-[#1E2432] border-slate-300 dark:border-[#2E3648] hover:bg-blue-100 dark:hover:bg-blue-950/40'
                }`}
              >
                {cell.revealed ? (
                  cell.isMine ? (
                    <Bomb className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  ) : cell.adjacent > 0 ? (
                    <span className={NUMBER_COLORS[cell.adjacent] || ''}>{cell.adjacent}</span>
                  ) : null
                ) : cell.flagged ? (
                  <Flag className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                ) : null}
              </button>
            );
          }),
        )}
      </div>
    </div>
  );
}

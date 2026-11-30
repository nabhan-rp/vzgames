import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw, Undo2 } from 'lucide-react';
import type { Language } from '../../types/games';
import {
  hasMoves2048,
  moveBoard2048,
  spawnTile2048,
  type Direction2048,
} from '../../utils/puzzleEngines';
import { soundEngine } from '../../utils/soundEngine';

interface Taktik2048GameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

function createInitialBoard(): number[][] {
  const empty = Array.from({ length: 4 }, () => Array(4).fill(0));
  return spawnTile2048(spawnTile2048(empty));
}

function tileClasses(val: number): string {
  switch (val) {
    case 0:
      return 'bg-slate-100 dark:bg-[#171B24] text-transparent border-slate-200 dark:border-[#232836]';
    case 2:
      return 'bg-white dark:bg-[#1E2432] text-slate-900 dark:text-slate-100 border-slate-300 dark:border-[#323B50]';
    case 4:
      return 'bg-blue-50 dark:bg-blue-950/60 text-blue-950 dark:text-blue-100 border-blue-200 dark:border-blue-800';
    case 8:
      return 'bg-blue-500 text-white border-blue-600';
    case 16:
      return 'bg-blue-600 text-white border-blue-700';
    case 32:
      return 'bg-emerald-600 text-white border-emerald-700';
    case 64:
      return 'bg-teal-600 text-white border-teal-700';
    case 128:
      return 'bg-amber-500 text-white border-amber-600';
    case 256:
      return 'bg-amber-600 text-white border-amber-700';
    default:
      return 'bg-rose-600 text-white border-rose-700';
  }
}

export function Taktik2048Game({ lang, onScoreSubmit }: Taktik2048GameProps) {
  const [board, setBoard] = useState<number[][]>(createInitialBoard);
  const [prevBoard, setPrevBoard] = useState<number[][] | null>(null);
  const [score, setScore] = useState(0);
  const [prevScore, setPrevScore] = useState(0);
  const [best, setBest] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const submittedRef = useRef(false);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const maxTile = Math.max(...board.flat());

  useEffect(() => {
    document.body.dataset.state = gameOver ? 'gameover' : 'playing';
    return () => {
      delete document.body.dataset.state;
    };
  }, [gameOver]);

  const reset = useCallback(() => {
    setBoard(createInitialBoard());
    setPrevBoard(null);
    setScore(0);
    setPrevScore(0);
    setGameOver(false);
    submittedRef.current = false;
    soundEngine.playClick();
  }, []);

  const handleMove = useCallback(
    (dir: Direction2048) => {
      if (gameOver) return;
      const result = moveBoard2048(board, dir);
      if (!result.moved) return;

      setPrevBoard(board);
      setPrevScore(score);
      const spawned = spawnTile2048(result.board);
      const nextScore = score + result.gained;
      setBoard(spawned);
      setScore(nextScore);
      setBest((b) => Math.max(b, nextScore));

      if (result.gained > 0) {
        soundEngine.playPickup();
      } else {
        soundEngine.playClick();
      }

      if (!hasMoves2048(spawned)) {
        setGameOver(true);
        if (!submittedRef.current) {
          submittedRef.current = true;
          const top = Math.max(...spawned.flat());
          onScoreSubmit(nextScore, `Ubin ${top}`);
        }
      }
    },
    [board, gameOver, onScoreSubmit, score]
  );

  const undo = () => {
    if (!prevBoard) return;
    setBoard(prevBoard);
    setScore(prevScore);
    setPrevBoard(null);
    setGameOver(false);
    soundEngine.playClick();
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const map: Record<string, Direction2048> = {
        ArrowLeft: 'left',
        KeyA: 'left',
        ArrowRight: 'right',
        KeyD: 'right',
        ArrowUp: 'up',
        KeyW: 'up',
        ArrowDown: 'down',
        KeyS: 'down',
      };
      const dir = map[e.code];
      if (dir) {
        e.preventDefault();
        handleMove(dir);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleMove]);

  return (
    <div className="max-w-md mx-auto py-2 flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-[#232732]">
        <div className="flex items-center gap-5">
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {lang === 'id' ? 'Skor' : 'Score'}
            </div>
            <div className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
              {score}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {lang === 'id' ? 'Tertinggi' : 'Best'}
            </div>
            <div className="font-mono text-2xl font-bold text-blue-600 dark:text-blue-400 tabular-nums">
              {best}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {lang === 'id' ? 'Ubin Maks' : 'Top Tile'}
            </div>
            <div className="font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {maxTile}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={!prevBoard}
            onClick={undo}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2A3040] text-xs font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-[#1B202C] cursor-pointer whitespace-nowrap shrink-0"
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span>Undo</span>
          </button>
          <button
            type="button"
            onClick={reset}
            aria-label="Restart 2048"
            className="p-2 rounded-lg border border-slate-200 dark:border-[#2A3040] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1B202C] cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 4x4 Tile Grid (touch swipe enabled for mobile) */}
      <div
        onTouchStart={(e) => {
          const t = e.touches[0];
          if (t) touchStartRef.current = { x: t.clientX, y: t.clientY };
        }}
        onTouchEnd={(e) => {
          const start = touchStartRef.current;
          touchStartRef.current = null;
          const t = e.changedTouches[0];
          if (!start || !t) return;
          const dx = t.clientX - start.x;
          const dy = t.clientY - start.y;
          if (Math.max(Math.abs(dx), Math.abs(dy)) < 26) return;
          if (Math.abs(dx) > Math.abs(dy)) {
            handleMove(dx > 0 ? 'right' : 'left');
          } else {
            handleMove(dy > 0 ? 'down' : 'up');
          }
        }}
        className="relative p-3 rounded-2xl bg-slate-200/70 dark:bg-[#12151C] border border-slate-200 dark:border-[#232732] touch-none"
      >
        <div dir="ltr" className="grid grid-cols-4 gap-2 sm:gap-2.5">
          {board.map((row, r) =>
            row.map((val, c) => (
              <div
                key={`${r}-${c}`}
                className={`aspect-square rounded-xl border flex items-center justify-center font-mono text-xl sm:text-3xl font-bold tabular-nums select-none transition-colors ${tileClasses(
                  val
                )}`}
              >
                {val > 0 ? val : ''}
              </div>
            ))
          )}
        </div>

        {gameOver && (
          <div className="absolute inset-0 rounded-2xl bg-slate-950/75 flex flex-col items-center justify-center p-6 text-center">
            <h3 className="font-display text-2xl font-bold text-white">
              {lang === 'id' ? 'Tidak Ada Langkah Tersisa' : 'No Moves Remaining'}
            </h3>
            <p className="mt-1 font-mono text-sm text-slate-300 tabular-nums">
              Skor {score} · Ubin {maxTile}
            </p>
            <button
              type="button"
              data-start="true"
              onClick={reset}
              className="mt-4 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
            >
              {lang === 'id' ? 'Main Lagi' : 'Play Again'}
            </button>
          </div>
        )}
      </div>

      {/* Accessible On-Screen Direction Controls */}
      <div dir="ltr" className="grid grid-cols-3 gap-2 max-w-[210px] mx-auto w-full">
        <div />
        <button
          type="button"
          onClick={() => handleMove('up')}
          aria-label="Move Up"
          className="h-11 rounded-lg bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#252B39] flex items-center justify-center text-slate-800 dark:text-slate-100 hover:border-blue-500 cursor-pointer"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
        <div />
        <button
          type="button"
          onClick={() => handleMove('left')}
          aria-label="Move Left"
          className="h-11 rounded-lg bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#252B39] flex items-center justify-center text-slate-800 dark:text-slate-100 hover:border-blue-500 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => handleMove('down')}
          aria-label="Move Down"
          className="h-11 rounded-lg bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#252B39] flex items-center justify-center text-slate-800 dark:text-slate-100 hover:border-blue-500 cursor-pointer"
        >
          <ArrowDown className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => handleMove('right')}
          aria-label="Move Right"
          className="h-11 rounded-lg bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#252B39] flex items-center justify-center text-slate-800 dark:text-slate-100 hover:border-blue-500 cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
      <p className="text-center text-xs text-slate-500 dark:text-slate-400">
        {lang === 'id'
          ? 'Geser (swipe) di papan, gunakan tombol panah / WASD, atau tombol arah di atas.'
          : 'Swipe directly on the board, use Arrow keys / WASD, or tap the directional buttons.'}
      </p>
    </div>
  );
}

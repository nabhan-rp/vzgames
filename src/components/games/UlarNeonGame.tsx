import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Pause, Play, RotateCcw } from 'lucide-react';
import { useGamePaused } from '../../context/GamePauseContext';
import type { Language } from '../../types/games';
import { soundEngine } from '../../utils/soundEngine';

interface UlarNeonGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

type SpeedPreset = 'relaxed' | 'normal' | 'fast';
type Point = { x: number; y: number };

const GRID_SIZE = 20;
const CELL_PX = 22;
const CANVAS_PX = GRID_SIZE * CELL_PX;

const SPEED_MS: Record<SpeedPreset, { ms: number; labelId: string; labelEn: string }> = {
  relaxed: { ms: 165, labelId: 'Santai', labelEn: 'Relaxed' },
  normal: { ms: 115, labelId: 'Normal', labelEn: 'Normal' },
  fast: { ms: 78, labelId: 'Cepat', labelEn: 'Fast' },
};

function spawnFreeCell(occupied: Point[]): Point {
  const taken = new Set(occupied.map((p) => `${p.x},${p.y}`));
  const free: Point[] = [];
  for (let x = 0; x < GRID_SIZE; x += 1) {
    for (let y = 0; y < GRID_SIZE; y += 1) {
      if (!taken.has(`${x},${y}`)) free.push({ x, y });
    }
  }
  return free.length > 0 ? free[Math.floor(Math.random() * free.length)] : { x: 10, y: 10 };
}

export function UlarNeonGame({ lang, onScoreSubmit }: UlarNeonGameProps) {
  const arenaPaused = useGamePaused();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [speed, setSpeed] = useState<SpeedPreset>('normal');
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [phase, setPhase] = useState<'ready' | 'playing' | 'paused' | 'gameover'>('ready');

  const snakeRef = useRef<Point[]>([
    { x: 10, y: 10 },
    { x: 9, y: 10 },
    { x: 8, y: 10 },
  ]);
  const dirRef = useRef<Point>({ x: 1, y: 0 });
  const queuedDirRef = useRef<Point>({ x: 1, y: 0 });
  const foodRef = useRef<Point>({ x: 15, y: 10 });
  const bonusRef = useRef<{ pos: Point; ticksLeft: number } | null>(null);
  const scoreRef = useRef(0);
  const submittedRef = useRef(false);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    document.body.dataset.state = phase;
    return () => {
      delete document.body.dataset.state;
    };
  }, [phase]);

  const drawFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Dark obsidian stage
    ctx.fillStyle = '#0D1017';
    ctx.fillRect(0, 0, CANVAS_PX, CANVAS_PX);

    // Subtle grid dots
    ctx.fillStyle = 'rgba(148, 163, 184, 0.12)';
    for (let x = 0; x < GRID_SIZE; x += 1) {
      for (let y = 0; y < GRID_SIZE; y += 1) {
        ctx.fillRect(x * CELL_PX + CELL_PX / 2 - 1, y * CELL_PX + CELL_PX / 2 - 1, 2, 2);
      }
    }

    // Standard food
    const food = foodRef.current;
    ctx.fillStyle = '#10B981';
    ctx.beginPath();
    ctx.arc(
      food.x * CELL_PX + CELL_PX / 2,
      food.y * CELL_PX + CELL_PX / 2,
      CELL_PX * 0.36,
      0,
      Math.PI * 2,
    );
    ctx.fill();

    // Bonus golden fruit
    if (bonusRef.current) {
      const b = bonusRef.current.pos;
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(
        b.x * CELL_PX + CELL_PX / 2,
        b.y * CELL_PX + CELL_PX / 2,
        CELL_PX * 0.42,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }

    // Snake body
    const snake = snakeRef.current;
    snake.forEach((seg, idx) => {
      const isHead = idx === 0;
      ctx.fillStyle = isHead ? '#38BDF8' : idx % 2 === 0 ? '#2563EB' : '#1D4ED8';
      const pad = isHead ? 1.5 : 2.5;
      ctx.beginPath();
      ctx.roundRect(
        seg.x * CELL_PX + pad,
        seg.y * CELL_PX + pad,
        CELL_PX - pad * 2,
        CELL_PX - pad * 2,
        isHead ? 6 : 4,
      );
      ctx.fill();
    });
  }, []);

  const resetAndStart = useCallback(
    (nextSpeed: SpeedPreset = speed) => {
      setSpeed(nextSpeed);
      snakeRef.current = [
        { x: 10, y: 10 },
        { x: 9, y: 10 },
        { x: 8, y: 10 },
      ];
      dirRef.current = { x: 1, y: 0 };
      queuedDirRef.current = { x: 1, y: 0 };
      foodRef.current = spawnFreeCell(snakeRef.current);
      bonusRef.current = null;
      scoreRef.current = 0;
      submittedRef.current = false;
      setScore(0);
      setPhase('playing');
      soundEngine.playClick();
      drawFrame();
    },
    [drawFrame, speed],
  );

  const changeDirection = useCallback((nx: number, ny: number) => {
    if (phase === 'gameover' || phase === 'paused') return;
    const cur = dirRef.current;
    if (cur.x + nx === 0 && cur.y + ny === 0) return;
    queuedDirRef.current = { x: nx, y: ny };
    if (phase === 'ready') setPhase('playing');
  }, [phase]);

  useEffect(() => {
    drawFrame();
  }, [drawFrame]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        changeDirection(0, -1);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        changeDirection(0, 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        changeDirection(-1, 0);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        changeDirection(1, 0);
      } else if (e.key === ' ') {
        e.preventDefault();
        setPhase((p) => (p === 'playing' ? 'paused' : p === 'paused' ? 'playing' : p));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [changeDirection]);

  // Fixed-step game tick
  useEffect(() => {
    if (phase !== 'playing' || arenaPaused) return;
    const interval = window.setInterval(() => {
      dirRef.current = queuedDirRef.current;
      const snake = snakeRef.current;
      const head = snake[0];
      const nextHead = { x: head.x + dirRef.current.x, y: head.y + dirRef.current.y };

      const hitWall =
        nextHead.x < 0 || nextHead.x >= GRID_SIZE || nextHead.y < 0 || nextHead.y >= GRID_SIZE;
      const hitSelf = snake.some((seg) => seg.x === nextHead.x && seg.y === nextHead.y);

      if (hitWall || hitSelf) {
        soundEngine.playHit();
        setPhase('gameover');
        setBestScore((b) => Math.max(b, scoreRef.current));
        if (!submittedRef.current && scoreRef.current > 0) {
          submittedRef.current = true;
          onScoreSubmit(scoreRef.current, lang === 'id' ? `Panjang ${snake.length}` : `Length ${snake.length}`);
        }
        return;
      }

      const nextSnake = [nextHead, ...snake];
      let grew = false;

      if (nextHead.x === foodRef.current.x && nextHead.y === foodRef.current.y) {
        grew = true;
        scoreRef.current += 20;
        setScore(scoreRef.current);
        soundEngine.playPickup();
        foodRef.current = spawnFreeCell(nextSnake);
        if (!bonusRef.current && Math.random() < 0.28) {
          bonusRef.current = {
            pos: spawnFreeCell([...nextSnake, foodRef.current]),
            ticksLeft: 38,
          };
        }
      } else if (
        bonusRef.current &&
        nextHead.x === bonusRef.current.pos.x &&
        nextHead.y === bonusRef.current.pos.y
      ) {
        grew = true;
        scoreRef.current += 60;
        setScore(scoreRef.current);
        soundEngine.playSuccess();
        bonusRef.current = null;
      }

      if (!grew) {
        nextSnake.pop();
      }

      if (bonusRef.current) {
        bonusRef.current.ticksLeft -= 1;
        if (bonusRef.current.ticksLeft <= 0) {
          bonusRef.current = null;
        }
      }

      snakeRef.current = nextSnake;
      drawFrame();
    }, SPEED_MS[speed].ms);

    return () => window.clearInterval(interval);
  }, [arenaPaused, drawFrame, lang, onScoreSubmit, phase, speed]);

  return (
    <div className="max-w-xl mx-auto p-3.5 sm:p-6 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732]">
      {/* Speed & Score Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex gap-1.5">
          {(Object.keys(SPEED_MS) as SpeedPreset[]).map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => resetAndStart(preset)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                speed === preset
                  ? 'bg-blue-600 border-blue-600 text-white'
                  : 'border-slate-200 dark:border-[#2A3040] text-slate-700 dark:text-slate-300'
              }`}
            >
              {lang === 'id' ? SPEED_MS[preset].labelId : SPEED_MS[preset].labelEn}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-4 text-sm">
          <div>
            <span className="block text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {lang === 'id' ? 'Skor' : 'Score'}
            </span>
            <strong className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
              {score}
            </strong>
          </div>
          <div>
            <span className="block text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {lang === 'id' ? 'Terbaik' : 'Best'}
            </span>
            <strong className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
              {Math.max(bestScore, score)}
            </strong>
          </div>
          <button
            type="button"
            onClick={() =>
              phase === 'playing'
                ? setPhase('paused')
                : phase === 'paused'
                  ? setPhase('playing')
                  : resetAndStart()
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 dark:bg-blue-600 text-white text-xs font-semibold cursor-pointer"
          >
            {phase === 'playing' ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>
              {phase === 'playing'
                ? lang === 'id'
                  ? 'Jeda'
                  : 'Pause'
                : phase === 'paused'
                  ? lang === 'id'
                    ? 'Lanjut'
                    : 'Resume'
                  : lang === 'id'
                    ? 'Mulai'
                    : 'Start'}
            </span>
          </button>
        </div>
      </div>

      {/* Canvas Arena (touch swipe supported) */}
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
          if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
          if (Math.abs(dx) > Math.abs(dy)) {
            changeDirection(dx > 0 ? 1 : -1, 0);
          } else {
            changeDirection(0, dy > 0 ? 1 : -1);
          }
        }}
        className="relative mx-auto w-full max-w-[440px] aspect-square rounded-xl overflow-hidden border border-slate-800 bg-[#0D1017] touch-none"
      >
        <canvas
          ref={canvasRef}
          width={CANVAS_PX}
          height={CANVAS_PX}
          className="w-full h-full block"
        />

        {(phase === 'ready' || phase === 'gameover' || phase === 'paused') && (
          <div className="absolute inset-0 bg-slate-950/75 flex flex-col items-center justify-center p-6 text-center text-white">
            <h3 className="font-display text-2xl font-bold">
              {phase === 'gameover'
                ? lang === 'id'
                  ? `Permainan Berakhir · Skor ${score}`
                  : `Game Over · Score ${score}`
                : phase === 'paused'
                  ? lang === 'id'
                    ? 'Permainan Dijeda'
                    : 'Paused'
                  : lang === 'id'
                    ? 'Ular Neon'
                    : 'Neon Snake'}
            </h3>
            <p className="mt-1.5 text-xs text-slate-300 max-w-xs">
              {lang === 'id'
                ? 'Kumpulkan orb hijau (+20) dan buah emas (+60). Gunakan tombol panah / WASD atau kontrol layar.'
                : 'Collect green orbs (+20) and golden fruit (+60). Use Arrow/WASD keys or the on-screen pad.'}
            </p>
            <button
              type="button"
              onClick={() => (phase === 'paused' ? setPhase('playing') : resetAndStart())}
              className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold cursor-pointer"
            >
              {phase === 'gameover' ? <RotateCcw className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>
                {phase === 'gameover'
                  ? lang === 'id'
                    ? 'Main Lagi'
                    : 'Play Again'
                  : phase === 'paused'
                    ? lang === 'id'
                      ? 'Lanjutkan'
                      : 'Resume'
                    : lang === 'id'
                      ? 'Mulai Sekarang'
                      : 'Start Now'}
              </span>
            </button>
          </div>
        )}
      </div>

      {/* On-Screen Touch D-Pad */}
      <div className="mt-4 flex flex-col items-center gap-1.5 select-none">
        <button
          type="button"
          aria-label="Up"
          onClick={() => changeDirection(0, -1)}
          className="w-12 h-11 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-slate-50 dark:bg-[#171B24] flex items-center justify-center text-slate-800 dark:text-slate-100 hover:border-blue-500 cursor-pointer"
        >
          <ArrowUp className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Left"
            onClick={() => changeDirection(-1, 0)}
            className="w-12 h-11 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-slate-50 dark:bg-[#171B24] flex items-center justify-center text-slate-800 dark:text-slate-100 hover:border-blue-500 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            aria-label="Down"
            onClick={() => changeDirection(0, 1)}
            className="w-12 h-11 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-slate-50 dark:bg-[#171B24] flex items-center justify-center text-slate-800 dark:text-slate-100 hover:border-blue-500 cursor-pointer"
          >
            <ArrowDown className="w-5 h-5" />
          </button>
          <button
            type="button"
            aria-label="Right"
            onClick={() => changeDirection(1, 0)}
            className="w-12 h-11 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-slate-50 dark:bg-[#171B24] flex items-center justify-center text-slate-800 dark:text-slate-100 hover:border-blue-500 cursor-pointer"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}

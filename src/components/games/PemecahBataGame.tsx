import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Heart, Play, RotateCcw, Trophy } from 'lucide-react';
import { useGamePaused } from '../../context/GamePauseContext';
import type { Language } from '../../types/games';
import { soundEngine } from '../../utils/soundEngine';

interface PemecahBataGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

interface Brick {
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  color: string;
}

interface PowerUp {
  x: number;
  y: number;
  vy: number;
}

const WIDTH = 600;
const HEIGHT = 420;

function createBricksForLevel(level: number): Brick[] {
  const cols = 8;
  const rows = level === 1 ? 4 : level === 2 ? 5 : 6;
  const padX = 28;
  const gap = 8;
  const brickW = (WIDTH - padX * 2 - gap * (cols - 1)) / cols;
  const brickH = 22;
  const palette = ['#38BDF8', '#3B82F6', '#10B981', '#F59E0B', '#F43F5E', '#A855F7'];
  const bricks: Brick[] = [];

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (level === 2 && (r + c) % 4 === 0 && r > 0) continue;
      if (level === 3 && r === 2 && (c === 3 || c === 4)) continue;
      const tough = level >= 2 && r === 0 ? 2 : level === 3 && r === 1 ? 2 : 1;
      bricks.push({
        x: padX + c * (brickW + gap),
        y: 44 + r * (brickH + gap),
        w: brickW,
        h: brickH,
        hp: tough,
        color: palette[r % palette.length],
      });
    }
  }
  return bricks;
}

export function PemecahBataGame({ lang, onScoreSubmit }: PemecahBataGameProps) {
  const arenaPaused = useGamePaused();
  const arenaPausedRef = useRef(arenaPaused);
  arenaPausedRef.current = arenaPaused;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'ready' | 'playing' | 'won' | 'lost'>('ready');
  const [level, setLevel] = useState(1);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);

  const paddleXRef = useRef(WIDTH / 2);
  const paddleWRef = useRef(96);
  const wideTimerRef = useRef(0);
  const ballRef = useRef({ x: WIDTH / 2, y: HEIGHT - 56, vx: 210, vy: -245, r: 8 });
  const bricksRef = useRef<Brick[]>(createBricksForLevel(1));
  const powerUpsRef = useRef<PowerUp[]>([]);
  const keysRef = useRef<{ left: boolean; right: boolean }>({ left: false, right: false });
  const scoreRef = useRef(0);
  const livesRef = useRef(3);
  const levelRef = useRef(1);
  const submittedRef = useRef(false);

  useEffect(() => {
    document.body.dataset.state = phase;
    return () => {
      delete document.body.dataset.state;
    };
  }, [phase]);

  const resetBallOnPaddle = () => {
    ballRef.current = {
      x: paddleXRef.current,
      y: HEIGHT - 54,
      vx: (Math.random() < 0.5 ? -1 : 1) * (190 + levelRef.current * 22),
      vy: -(240 + levelRef.current * 20),
      r: 8,
    };
  };

  const startFreshGame = useCallback(() => {
    levelRef.current = 1;
    scoreRef.current = 0;
    livesRef.current = 3;
    paddleXRef.current = WIDTH / 2;
    paddleWRef.current = 96;
    wideTimerRef.current = 0;
    bricksRef.current = createBricksForLevel(1);
    powerUpsRef.current = [];
    submittedRef.current = false;
    resetBallOnPaddle();
    setLevel(1);
    setScore(0);
    setLives(3);
    setPhase('playing');
    soundEngine.playClick();
  }, []);

  const updatePointerX = (clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const rel = ((clientX - rect.left) / rect.width) * WIDTH;
    const half = paddleWRef.current / 2;
    paddleXRef.current = Math.max(half + 6, Math.min(WIDTH - half - 6, rel));
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const draw = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = '#0D1017';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Bricks
      for (const b of bricksRef.current) {
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.roundRect(b.x, b.y, b.w, b.h, 5);
        ctx.fill();
        if (b.hp > 1) {
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }

      // Power-ups (Wide Paddle)
      for (const p of powerUpsRef.current) {
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.roundRect(p.x - 14, p.y - 7, 28, 14, 7);
        ctx.fill();
        ctx.fillStyle = '#0F172A';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('WIDE', p.x, p.y + 3.5);
      }

      // Paddle
      const pw = paddleWRef.current;
      ctx.fillStyle = wideTimerRef.current > 0 ? '#F59E0B' : '#F8FAFC';
      ctx.beginPath();
      ctx.roundRect(paddleXRef.current - pw / 2, HEIGHT - 34, pw, 12, 6);
      ctx.fill();

      // Ball
      const ball = ballRef.current;
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
      ctx.fill();
    };

    const tick = (now: number) => {
      const dt = arenaPausedRef.current ? 0 : Math.min((now - lastTime) / 1000, 0.04);
      lastTime = now;

      if (phase === 'playing' && !arenaPausedRef.current) {
        const speed = 380;
        const half = paddleWRef.current / 2;
        if (keysRef.current.left) {
          paddleXRef.current = Math.max(half + 6, paddleXRef.current - speed * dt);
        }
        if (keysRef.current.right) {
          paddleXRef.current = Math.min(WIDTH - half - 6, paddleXRef.current + speed * dt);
        }

        if (wideTimerRef.current > 0) {
          wideTimerRef.current -= dt;
          if (wideTimerRef.current <= 0) {
            paddleWRef.current = 96;
          }
        }

        // Move ball
        const ball = ballRef.current;
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;

        // Wall collisions
        if (ball.x - ball.r < 0) {
          ball.x = ball.r;
          ball.vx = Math.abs(ball.vx);
        } else if (ball.x + ball.r > WIDTH) {
          ball.x = WIDTH - ball.r;
          ball.vx = -Math.abs(ball.vx);
        }
        if (ball.y - ball.r < 0) {
          ball.y = ball.r;
          ball.vy = Math.abs(ball.vy);
        }

        // Paddle collision
        const paddleTop = HEIGHT - 34;
        if (
          ball.vy > 0 &&
          ball.y + ball.r >= paddleTop &&
          ball.y - ball.r <= paddleTop + 12 &&
          ball.x >= paddleXRef.current - half - 4 &&
          ball.x <= paddleXRef.current + half + 4
        ) {
          const hitOffset = (ball.x - paddleXRef.current) / half;
          const speedMag = Math.min(430, Math.hypot(ball.vx, ball.vy) * 1.01);
          const angle = hitOffset * (Math.PI / 3);
          ball.vx = Math.sin(angle) * speedMag;
          ball.vy = -Math.cos(angle) * speedMag;
          ball.y = paddleTop - ball.r;
          soundEngine.playClick();
        }

        // Brick collisions
        for (let i = bricksRef.current.length - 1; i >= 0; i -= 1) {
          const b = bricksRef.current[i];
          if (
            ball.x + ball.r > b.x &&
            ball.x - ball.r < b.x + b.w &&
            ball.y + ball.r > b.y &&
            ball.y - ball.r < b.y + b.h
          ) {
            b.hp -= 1;
            ball.vy = -ball.vy;
            if (Math.abs(ball.vy) < 95) {
              ball.vy = ball.vy >= 0 ? 110 : -110;
            }
            if (b.hp <= 0) {
              bricksRef.current.splice(i, 1);
              scoreRef.current += 25;
              setScore(scoreRef.current);
              soundEngine.playPickup();
              if (Math.random() < 0.18) {
                powerUpsRef.current.push({ x: b.x + b.w / 2, y: b.y + b.h / 2, vy: 135 });
              }
            } else {
              soundEngine.playClick();
            }
            break;
          }
        }

        // Prevent flat horizontal bounce loops
        if (Math.abs(ball.vy) < 95) {
          ball.vy = ball.vy >= 0 ? 110 : -110;
        }

        // Power-up drops
        for (let i = powerUpsRef.current.length - 1; i >= 0; i -= 1) {
          const p = powerUpsRef.current[i];
          p.y += p.vy * dt;
          if (
            p.y >= paddleTop - 8 &&
            p.y <= paddleTop + 16 &&
            Math.abs(p.x - paddleXRef.current) <= half + 12
          ) {
            paddleWRef.current = 144;
            wideTimerRef.current = 9;
            scoreRef.current += 40;
            setScore(scoreRef.current);
            soundEngine.playSuccess();
            powerUpsRef.current.splice(i, 1);
          } else if (p.y > HEIGHT + 20) {
            powerUpsRef.current.splice(i, 1);
          }
        }

        // Level cleared check
        if (bricksRef.current.length === 0) {
          if (levelRef.current < 3) {
            levelRef.current += 1;
            setLevel(levelRef.current);
            bricksRef.current = createBricksForLevel(levelRef.current);
            powerUpsRef.current = [];
            scoreRef.current += 150;
            setScore(scoreRef.current);
            soundEngine.playSuccess();
            resetBallOnPaddle();
          } else {
            soundEngine.playSuccess();
            setPhase('won');
            if (!submittedRef.current) {
              submittedRef.current = true;
              onScoreSubmit(scoreRef.current + 300, lang === 'id' ? 'Tamat 3 Level' : 'Cleared 3 Levels');
            }
          }
        }

        // Missed ball
        if (ball.y - ball.r > HEIGHT) {
          livesRef.current -= 1;
          setLives(livesRef.current);
          soundEngine.playHit();
          if (livesRef.current <= 0) {
            setPhase('lost');
            if (!submittedRef.current && scoreRef.current > 0) {
              submittedRef.current = true;
              onScoreSubmit(scoreRef.current, `Level ${levelRef.current}`);
            }
          } else {
            resetBallOnPaddle();
          }
        }
      }

      draw();
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [lang, onScoreSubmit, phase]);

  return (
    <div className="max-w-2xl mx-auto p-3.5 sm:p-6 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732]">
      {/* HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-5 text-sm">
          <div>
            <span className="block text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {lang === 'id' ? 'Level' : 'Level'}
            </span>
            <strong className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
              {level} / 3
            </strong>
          </div>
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
              {lang === 'id' ? 'Nyawa' : 'Lives'}
            </span>
            <div className="flex items-center gap-1 mt-0.5">
              {Array.from({ length: 3 }).map((_, i) => (
                <Heart
                  key={i}
                  className={`w-4 h-4 ${
                    i < lives ? 'text-rose-500 fill-rose-500' : 'text-slate-300 dark:text-slate-700'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={startFreshGame}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2A3040] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{lang === 'id' ? 'Ulangi' : 'Restart'}</span>
        </button>
      </div>

      {/* Canvas Arena */}
      <div className="relative rounded-xl overflow-hidden border border-slate-800 bg-[#0D1017]">
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          onMouseMove={(e) => updatePointerX(e.clientX)}
          onTouchStart={(e) => {
            if (e.touches[0]) updatePointerX(e.touches[0].clientX);
          }}
          onTouchMove={(e) => {
            if (e.touches[0]) updatePointerX(e.touches[0].clientX);
          }}
          className="w-full h-auto aspect-[600/420] block touch-none"
        />

        {phase !== 'playing' && (
          <div className="absolute inset-0 bg-slate-950/75 flex flex-col items-center justify-center p-3 sm:p-6 text-center text-white">
            {phase === 'won' && <Trophy className="w-8 h-8 sm:w-10 sm:h-10 text-amber-400 mb-1.5 sm:mb-2" />}
            <h3 className="font-display text-lg sm:text-2xl font-bold">
              {phase === 'won'
                ? lang === 'id'
                  ? 'Semua 3 Level Tuntas!'
                  : 'All 3 Levels Cleared!'
                : phase === 'lost'
                  ? lang === 'id'
                    ? `Permainan Berakhir · Skor ${score}`
                    : `Game Over · Score ${score}`
                  : lang === 'id'
                    ? 'Pemecah Bata'
                    : 'Brick Breaker'}
            </h3>
            <p className="mt-1 sm:mt-1.5 text-[11px] sm:text-xs text-slate-300 max-w-sm leading-snug">
              {lang === 'id'
                ? 'Geser layar, gunakan tombol Kiri/Kanan di bawah, atau panah keyboard. Tangkap kapsul WIDE untuk memperlebar papan.'
                : 'Drag on screen, use the Left/Right buttons below, or keyboard arrows. Catch WIDE capsules to expand your paddle.'}
            </p>
            <button
              type="button"
              onClick={startFreshGame}
              className="mt-3 sm:mt-4 inline-flex items-center gap-2 px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-semibold cursor-pointer"
            >
              <Play className="w-4 h-4" />
              <span>
                {phase === 'ready'
                  ? lang === 'id'
                    ? 'Mulai Pecahkan Bata'
                    : 'Start Breaking'
                  : lang === 'id'
                    ? 'Main Lagi'
                    : 'Play Again'}
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Dedicated Mobile Left / Right Hold Controls */}
      <div className="mt-3 grid grid-cols-2 gap-3 sm:hidden select-none">
        <button
          type="button"
          aria-label={lang === 'id' ? 'Geser Kiri' : 'Move Left'}
          onPointerDown={() => {
            keysRef.current.left = true;
          }}
          onPointerUp={() => {
            keysRef.current.left = false;
          }}
          onPointerLeave={() => {
            keysRef.current.left = false;
          }}
          onPointerCancel={() => {
            keysRef.current.left = false;
          }}
          className="min-h-[50px] rounded-xl bg-slate-100 dark:bg-[#1B202C] border border-slate-200 dark:border-[#2A3040] text-slate-800 dark:text-slate-100 font-semibold text-sm inline-flex items-center justify-center gap-2 active:bg-blue-600 active:text-white touch-none cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{lang === 'id' ? 'Kiri' : 'Left'}</span>
        </button>
        <button
          type="button"
          aria-label={lang === 'id' ? 'Geser Kanan' : 'Move Right'}
          onPointerDown={() => {
            keysRef.current.right = true;
          }}
          onPointerUp={() => {
            keysRef.current.right = false;
          }}
          onPointerLeave={() => {
            keysRef.current.right = false;
          }}
          onPointerCancel={() => {
            keysRef.current.right = false;
          }}
          className="min-h-[50px] rounded-xl bg-slate-100 dark:bg-[#1B202C] border border-slate-200 dark:border-[#2A3040] text-slate-800 dark:text-slate-100 font-semibold text-sm inline-flex items-center justify-center gap-2 active:bg-blue-600 active:text-white touch-none cursor-pointer"
        >
          <span>{lang === 'id' ? 'Kanan' : 'Right'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

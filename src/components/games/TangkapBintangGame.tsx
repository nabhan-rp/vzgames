import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Heart, Play, RotateCcw } from 'lucide-react';
import { useGamePaused } from '../../context/GamePauseContext';
import type { Language } from '../../types/games';

interface TangkapBintangGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

interface FallingItem {
  x: number;
  y: number;
  vy: number;
  kind: 'star' | 'mango' | 'storm';
}

const W = 520;
const H = 380;
const BASKET_W = 86;

export function TangkapBintangGame({ lang, onScoreSubmit }: TangkapBintangGameProps) {
  const arenaPaused = useGamePaused();
  const arenaPausedRef = useRef(arenaPaused);
  arenaPausedRef.current = arenaPaused;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'ready' | 'playing' | 'gameover'>('ready');
  const [score, setScore] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [combo, setCombo] = useState(0);

  const stRef = useRef({
    phase: 'ready' as 'ready' | 'playing' | 'gameover',
    basketX: W / 2,
    items: [] as FallingItem[],
    frame: 0,
    score: 0,
    hearts: 3,
    combo: 0,
    leftPressed: false,
    rightPressed: false,
  });

  const finishGame = useCallback(() => {
    const st = stRef.current;
    if (st.phase === 'gameover') return;
    st.phase = 'gameover';
    setPhase('gameover');
    if (st.score > 0) {
      onScoreSubmit(st.score, lang === 'id' ? 'Bintang & Buah' : 'Stars & Fruit');
    }
  }, [lang, onScoreSubmit]);

  const startGame = useCallback(() => {
    const st = stRef.current;
    st.phase = 'playing';
    st.basketX = W / 2;
    st.items = [];
    st.frame = 0;
    st.score = 0;
    st.hearts = 3;
    st.combo = 0;
    setScore(0);
    setHearts(3);
    setCombo(0);
    setPhase('playing');
  }, []);

  const nudgeBasket = (delta: number) => {
    const st = stRef.current;
    st.basketX = Math.max(BASKET_W / 2, Math.min(W - BASKET_W / 2, st.basketX + delta));
  };

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') stRef.current.leftPressed = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') stRef.current.rightPressed = true;
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') stRef.current.leftPressed = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') stRef.current.rightPressed = false;
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, []);

  useEffect(() => {
    let rafId = 0;
    const tick = () => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      const st = stRef.current;

      if (ctx) {
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#1e3a8a');
        bg.addColorStop(1, '#312e81');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Background stars
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        for (let i = 0; i < 16; i += 1) {
          ctx.fillRect((i * 79) % W, (i * 53) % (H - 80), 2, 2);
        }

        if (st.phase === 'playing' && !arenaPausedRef.current) {
          st.frame += 1;
          if (st.leftPressed) nudgeBasket(-6.5);
          if (st.rightPressed) nudgeBasket(6.5);

          const spawnEvery = Math.max(24, 46 - Math.floor(st.score / 250) * 2);
          if (st.frame % spawnEvery === 1) {
            const roll = Math.random();
            const kind: FallingItem['kind'] =
              roll < 0.24 ? 'storm' : roll < 0.62 ? 'star' : 'mango';
            st.items.push({
              x: 28 + Math.random() * (W - 56),
              y: -18,
              vy: 2.3 + Math.random() * 1.4 + Math.min(2.2, st.score / 600),
              kind,
            });
          }

          const catchY = H - 46;
          const remaining: FallingItem[] = [];

          for (const item of st.items) {
            item.y += item.vy;
            const inBasketX = Math.abs(item.x - st.basketX) < BASKET_W / 2 + 12;
            const inBasketY = item.y >= catchY - 12 && item.y <= catchY + 22;

            if (inBasketX && inBasketY) {
              if (item.kind === 'storm') {
                st.hearts -= 1;
                st.combo = 0;
                setHearts(st.hearts);
                setCombo(0);
                if (st.hearts <= 0) finishGame();
              } else {
                st.combo += 1;
                const bonus = Math.min(4, Math.floor(st.combo / 5));
                const base = item.kind === 'star' ? 20 : 15;
                st.score += base + bonus * 5;
                setScore(st.score);
                setCombo(st.combo);
              }
              continue;
            }

            if (item.y < H + 24) {
              remaining.push(item);
            }
          }
          st.items = remaining;
        }

        // Draw falling items
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '26px sans-serif';
        for (const item of st.items) {
          const icon = item.kind === 'star' ? '⭐' : item.kind === 'mango' ? '🥭' : '⛈️';
          ctx.fillText(icon, item.x, item.y);
        }

        // Draw basket
        const bx = st.basketX - BASKET_W / 2;
        const by = H - 44;
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.roundRect(bx, by, BASKET_W, 26, [6, 6, 14, 14]);
        ctx.fill();
        ctx.fillStyle = '#fde68a';
        ctx.fillRect(bx + 6, by + 4, BASKET_W - 12, 5);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [finishGame]);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (stRef.current.phase !== 'playing') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * W;
    stRef.current.basketX = Math.max(BASKET_W / 2, Math.min(W - BASKET_W / 2, relX));
  };

  return (
    <div className="max-w-2xl mx-auto rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] p-4 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4 text-xs sm:text-sm font-mono">
          <span className="font-bold text-slate-900 dark:text-white tabular-nums">
            {lang === 'id' ? 'Skor' : 'Score'}: {score}
          </span>
          <span className="font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
            Combo ×{Math.max(1, Math.floor(combo / 5) + 1)}
          </span>
          <span className="inline-flex items-center gap-1 text-rose-500" aria-label={`Hearts ${hearts}`}>
            {Array.from({ length: 3 }).map((_, idx) => (
              <Heart
                key={idx}
                className={`w-4 h-4 ${idx < hearts ? 'fill-rose-500 text-rose-500' : 'text-slate-300 dark:text-slate-700'}`}
              />
            ))}
          </span>
        </div>

        <button
          type="button"
          onClick={startGame}
          className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold cursor-pointer"
        >
          {phase === 'gameover' ? <RotateCcw className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          <span>{phase === 'playing' ? (lang === 'id' ? 'Ulang' : 'Restart') : lang === 'id' ? 'Mulai' : 'Play'}</span>
        </button>
      </div>

      <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-[#252B3B]">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onPointerMove={handlePointerMove}
          onPointerDown={handlePointerMove}
          className="w-full h-auto block touch-none select-none cursor-ew-resize"
        />

        {phase !== 'playing' && (
          <div className="absolute inset-0 bg-slate-950/60 flex flex-col items-center justify-center p-4 text-center text-white">
            <h3 className="font-display text-2xl font-bold">
              {phase === 'gameover'
                ? lang === 'id'
                  ? `Hebat! Skor Akhir ${score}`
                  : `Great Job! Final Score ${score}`
                : lang === 'id'
                ? 'Tangkap Bintang & Buah'
                : 'Catch Stars & Fruit'}
            </h3>
            <p className="mt-2 text-xs sm:text-sm text-slate-200 max-w-sm">
              {lang === 'id'
                ? 'Geser jari di layar atau tekan panah kiri/kanan untuk menangkap ⭐ dan 🥭, hindari awan petir ⛈️!'
                : 'Slide across the screen or use left/right arrows to catch ⭐ and 🥭 while dodging storm clouds ⛈️!'}
            </p>
            <button
              type="button"
              onClick={startGame}
              className="mt-4 px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-bold cursor-pointer"
            >
              {phase === 'gameover'
                ? lang === 'id'
                  ? 'Main Lagi'
                  : 'Play Again'
                : lang === 'id'
                ? 'Mulai Tangkap!'
                : 'Start Catching!'}
            </button>
          </div>
        )}
      </div>

      {/* Extra Big Kid-Friendly Left/Right Buttons for Mobile */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onPointerDown={() => {
            stRef.current.leftPressed = true;
          }}
          onPointerUp={() => {
            stRef.current.leftPressed = false;
          }}
          onPointerLeave={() => {
            stRef.current.leftPressed = false;
          }}
          onClick={() => nudgeBasket(-38)}
          className="min-h-[48px] rounded-xl bg-slate-100 dark:bg-[#1C212E] hover:bg-blue-600 hover:text-white flex items-center justify-center gap-2 text-sm font-semibold text-slate-800 dark:text-white cursor-pointer select-none"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>{lang === 'id' ? 'Geser Kiri' : 'Move Left'}</span>
        </button>
        <button
          type="button"
          onPointerDown={() => {
            stRef.current.rightPressed = true;
          }}
          onPointerUp={() => {
            stRef.current.rightPressed = false;
          }}
          onPointerLeave={() => {
            stRef.current.rightPressed = false;
          }}
          onClick={() => nudgeBasket(38)}
          className="min-h-[48px] rounded-xl bg-slate-100 dark:bg-[#1C212E] hover:bg-blue-600 hover:text-white flex items-center justify-center gap-2 text-sm font-semibold text-slate-800 dark:text-white cursor-pointer select-none"
        >
          <span>{lang === 'id' ? 'Geser Kanan' : 'Move Right'}</span>
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}

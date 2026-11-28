import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, Trophy } from 'lucide-react';
import { useGamePaused } from '../../context/GamePauseContext';
import type { Language } from '../../types/games';

interface TerbangNusantaraGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

interface GateObstacle {
  x: number;
  gapY: number;
  gapHeight: number;
  passed: boolean;
  starCollected: boolean;
}

const CANVAS_W = 540;
const CANVAS_H = 380;

export function TerbangNusantaraGame({ lang, onScoreSubmit }: TerbangNusantaraGameProps) {
  const arenaPaused = useGamePaused();
  const arenaPausedRef = useRef(arenaPaused);
  arenaPausedRef.current = arenaPaused;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'ready' | 'playing' | 'gameover'>('ready');
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [stars, setStars] = useState(0);

  const stateRef = useRef({
    phase: 'ready' as 'ready' | 'playing' | 'gameover',
    y: CANVAS_H / 2,
    vy: 0,
    gates: [] as GateObstacle[],
    frame: 0,
    score: 0,
    stars: 0,
  });

  const endGame = useCallback(() => {
    const st = stateRef.current;
    if (st.phase === 'gameover') return;
    st.phase = 'gameover';
    setPhase('gameover');
    setBestScore((prev) => Math.max(prev, st.score));
    if (st.score > 0) {
      onScoreSubmit(
        st.score,
        lang === 'id' ? `${st.stars} bintang emas` : `${st.stars} golden stars`
      );
    }
  }, [lang, onScoreSubmit]);

  const startOrFlap = useCallback(() => {
    const st = stateRef.current;
    if (st.phase === 'ready' || st.phase === 'gameover') {
      st.phase = 'playing';
      st.y = CANVAS_H / 2 - 20;
      st.vy = -5.6;
      st.gates = [];
      st.frame = 0;
      st.score = 0;
      st.stars = 0;
      setScore(0);
      setStars(0);
      setPhase('playing');
      return;
    }
    st.vy = -5.8;
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        startOrFlap();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [startOrFlap]);

  useEffect(() => {
    let rafId = 0;

    const loop = () => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      const st = stateRef.current;

      if (ctx) {
        // Sky gradient
        const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
        grad.addColorStop(0, '#0f172a');
        grad.addColorStop(0.55, '#0c4a6e');
        grad.addColorStop(1, '#134e4a');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

        // Distant clouds
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        for (let i = 0; i < 4; i += 1) {
          const cx = ((i * 170 - st.frame * 0.45) % (CANVAS_W + 120) + (CANVAS_W + 120)) % (CANVAS_W + 120) - 60;
          const cy = 54 + (i % 2) * 34;
          ctx.beginPath();
          ctx.arc(cx, cy, 24, 0, Math.PI * 2);
          ctx.arc(cx + 22, cy - 6, 20, 0, Math.PI * 2);
          ctx.arc(cx + 42, cy + 2, 18, 0, Math.PI * 2);
          ctx.fill();
        }

        if (st.phase === 'playing' && !arenaPausedRef.current) {
          st.frame += 1;
          st.vy += 0.27;
          st.y += st.vy;

          const speed = Math.min(4.6, 2.7 + st.score * 0.008);

          if (st.frame % 92 === 1) {
            const gapHeight = Math.max(106, 134 - Math.floor(st.score / 250) * 4);
            const gapY = 76 + Math.random() * (CANVAS_H - gapHeight - 110);
            st.gates.push({
              x: CANVAS_W + 24,
              gapY,
              gapHeight,
              passed: false,
              starCollected: false,
            });
          }

          const gliderX = 112;
          const gliderR = 13;

          for (const g of st.gates) {
            g.x -= speed;

            // Collect star in center of gap
            if (!g.starCollected) {
              const starX = g.x + 24;
              const starY = g.gapY + g.gapHeight / 2;
              const dist = Math.hypot(gliderX - starX, st.y - starY);
              if (dist < 24) {
                g.starCollected = true;
                st.stars += 1;
                st.score += 35;
                setStars(st.stars);
                setScore(st.score);
              }
            }

            if (!g.passed && g.x + 48 < gliderX) {
              g.passed = true;
              st.score += 15;
              setScore(st.score);
            }

            // Collision with top/bottom bamboo gates
            if (gliderX + gliderR > g.x && gliderX - gliderR < g.x + 48) {
              if (st.y - gliderR < g.gapY || st.y + gliderR > g.gapY + g.gapHeight) {
                endGame();
              }
            }
          }

          st.gates = st.gates.filter((g) => g.x > -64);

          if (st.y < 14 || st.y > CANVAS_H - 18) {
            endGame();
          }
        } else if (st.phase === 'ready') {
          st.frame += 1;
          st.y = CANVAS_H / 2 + Math.sin(st.frame * 0.07) * 10;
        }

        // Draw bamboo gates & golden stars
        for (const g of st.gates) {
          ctx.fillStyle = '#10b981';
          ctx.fillRect(g.x, 0, 48, g.gapY);
          ctx.fillRect(g.x, g.gapY + g.gapHeight, 48, CANVAS_H - (g.gapY + g.gapHeight));

          ctx.fillStyle = '#047857';
          ctx.fillRect(g.x - 4, g.gapY - 12, 56, 12);
          ctx.fillRect(g.x - 4, g.gapY + g.gapHeight, 56, 12);

          if (!g.starCollected) {
            ctx.fillStyle = '#facc15';
            ctx.beginPath();
            ctx.arc(g.x + 24, g.gapY + g.gapHeight / 2, 10, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.arc(g.x + 21, g.gapY + g.gapHeight / 2 - 3, 3.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Draw Nusantara Glider
        ctx.save();
        ctx.translate(112, st.y);
        const tilt = Math.max(-0.45, Math.min(0.65, st.vy * 0.07));
        ctx.rotate(tilt);

        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(20, 0);
        ctx.lineTo(-14, -12);
        ctx.lineTo(-8, 0);
        ctx.lineTo(-14, 12);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(16, 0);
        ctx.lineTo(-6, -4);
        ctx.lineTo(-6, 4);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Ground strip
        ctx.fillStyle = '#064e3b';
        ctx.fillRect(0, CANVAS_H - 12, CANVAS_W, 12);
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [endGame]);

  return (
    <div className="max-w-2xl mx-auto rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] p-4 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-5 font-mono text-xs sm:text-sm">
          <span className="font-bold text-slate-900 dark:text-white tabular-nums">
            {lang === 'id' ? 'Skor' : 'Score'}: {score}
          </span>
          <span className="font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
            ★ {stars}
          </span>
          <span className="text-slate-500 dark:text-slate-400 tabular-nums">
            {lang === 'id' ? 'Terbaik' : 'Best'}: {bestScore}
          </span>
        </div>

        <button
          type="button"
          onClick={startOrFlap}
          className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
        >
          {phase === 'gameover' ? <RotateCcw className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          <span>
            {phase === 'playing'
              ? lang === 'id'
                ? 'Kepak (+)'
                : 'Boost'
              : phase === 'gameover'
              ? lang === 'id'
                ? 'Terbang Lagi'
                : 'Fly Again'
              : lang === 'id'
              ? 'Mulai Terbang'
              : 'Launch'}
          </span>
        </button>
      </div>

      <div
        onPointerDown={startOrFlap}
        role="button"
        tabIndex={0}
        aria-label={lang === 'id' ? 'Ketuk area ini untuk terbang naik' : 'Tap to glide upward'}
        className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-[#252B3B] select-none touch-none cursor-pointer"
      >
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          className="w-full h-auto block"
        />

        {phase !== 'playing' && (
          <div className="absolute inset-0 bg-slate-950/55 flex flex-col items-center justify-center p-4 text-center text-white">
            <h3 className="font-display text-2xl font-bold">
              {phase === 'gameover'
                ? lang === 'id'
                  ? 'Penerbangan Selesai!'
                  : 'Flight Complete!'
                : 'Terbang Nusantara'}
            </h3>
            {phase === 'gameover' && (
              <p className="mt-1 inline-flex items-center gap-1.5 font-mono text-sm text-amber-300">
                <Trophy className="w-4 h-4" />
                <span>
                  {score} pts · ★ {stars}
                </span>
              </p>
            )}
            <p className="mt-2 text-xs sm:text-sm text-slate-200 max-w-sm">
              {lang === 'id'
                ? 'Ketuk layar atau tekan Spasi untuk menjaga pesawat melayang melewati gerbang bambu & kumpulkan bintang.'
                : 'Tap the canvas or press Space to glide cleanly through bamboo gates and collect golden stars.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

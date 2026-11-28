import { useCallback, useEffect, useRef, useState } from 'react';
import { Heart, Play, RotateCcw, Shield } from 'lucide-react';
import { useGamePaused } from '../../context/GamePauseContext';
import type { Language } from '../../types/games';

interface PenjagaGalaksiGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fromEnemy?: boolean;
}

interface EnemyShip {
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  kind: 'scout' | 'cruiser' | 'diver';
  phase: number;
  shootCd: number;
}

interface PowerUp {
  x: number;
  y: number;
  kind: 'triple' | 'shield';
}

interface Spark {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

const W = 520;
const H = 440;

export function PenjagaGalaksiGame({ lang, onScoreSubmit }: PenjagaGalaksiGameProps) {
  const arenaPaused = useGamePaused();
  const arenaPausedRef = useRef(arenaPaused);
  arenaPausedRef.current = arenaPaused;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'ready' | 'playing' | 'gameover'>('ready');
  const [score, setScore] = useState(0);
  const [wave, setWave] = useState(1);
  const [hp, setHp] = useState(4);
  const [shieldActive, setShieldActive] = useState(false);

  const stRef = useRef({
    phase: 'ready' as 'ready' | 'playing' | 'gameover',
    playerX: W / 2,
    playerY: H - 46,
    hp: 4,
    shieldTime: 0,
    tripleTime: 0,
    score: 0,
    wave: 1,
    fireCd: 0,
    spawnTimer: 0,
    elapsed: 0,
    bullets: [] as Bullet[],
    enemies: [] as EnemyShip[],
    powerups: [] as PowerUp[],
    sparks: Array.from({ length: 48 }, (): Spark => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      color: '#38bdf8',
    })),
    sparkIdx: 0,
    keys: new Set<string>(),
  });

  const emitSparks = (x: number, y: number, color: string, count = 8) => {
    const st = stRef.current;
    for (let i = 0; i < count; i += 1) {
      const sp = st.sparks[st.sparkIdx];
      st.sparkIdx = (st.sparkIdx + 1) % st.sparks.length;
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 60 + Math.random() * 110;
      sp.active = true;
      sp.x = x;
      sp.y = y;
      sp.vx = Math.cos(ang) * spd;
      sp.vy = Math.sin(ang) * spd;
      sp.life = 0.35;
      sp.color = color;
    }
  };

  const endGame = useCallback(() => {
    const st = stRef.current;
    if (st.phase === 'gameover') return;
    st.phase = 'gameover';
    setPhase('gameover');
    if (st.score > 0) {
      onScoreSubmit(st.score, lang === 'id' ? `Gelombang ${st.wave}` : `Wave ${st.wave}`);
    }
  }, [lang, onScoreSubmit]);

  const startGame = useCallback(() => {
    const st = stRef.current;
    st.phase = 'playing';
    st.playerX = W / 2;
    st.playerY = H - 46;
    st.hp = 4;
    st.shieldTime = 2;
    st.tripleTime = 0;
    st.score = 0;
    st.wave = 1;
    st.fireCd = 0;
    st.spawnTimer = 0.5;
    st.elapsed = 0;
    st.bullets = [];
    st.enemies = [];
    st.powerups = [];
    setScore(0);
    setWave(1);
    setHp(4);
    setShieldActive(true);
    setPhase('playing');
  }, []);

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (['ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      stRef.current.keys.add(e.key.toLowerCase());
    };
    const onUp = (e: KeyboardEvent) => {
      stRef.current.keys.delete(e.key.toLowerCase());
    };
    const onBlur = () => stRef.current.keys.clear();
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const frame = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      const st = stRef.current;

      if (ctx) {
        // Space background
        ctx.fillStyle = '#070b18';
        ctx.fillRect(0, 0, W, H);

        // Scrolling starfield
        ctx.fillStyle = 'rgba(226, 232, 240, 0.45)';
        for (let i = 0; i < 36; i += 1) {
          const sx = (i * 97) % W;
          const sy = ((i * 61 + ts * (0.04 + (i % 3) * 0.02)) % H);
          ctx.fillRect(sx, sy, i % 4 === 0 ? 2 : 1.5, i % 4 === 0 ? 2 : 1.5);
        }

        if (st.phase === 'playing' && !arenaPausedRef.current) {
          st.elapsed += dt;
          const nextWave = Math.floor(st.score / 500) + 1;
          if (nextWave !== st.wave) {
            st.wave = nextWave;
            setWave(nextWave);
          }

          if (st.keys.has('arrowleft') || st.keys.has('a')) st.playerX -= 270 * dt;
          if (st.keys.has('arrowright') || st.keys.has('d')) st.playerX += 270 * dt;
          st.playerX = Math.max(24, Math.min(W - 24, st.playerX));

          if (st.shieldTime > 0) {
            st.shieldTime = Math.max(0, st.shieldTime - dt);
            if (st.shieldTime === 0) setShieldActive(false);
          }
          if (st.tripleTime > 0) st.tripleTime = Math.max(0, st.tripleTime - dt);

          // Auto-fire blaster
          st.fireCd -= dt;
          if (st.fireCd <= 0) {
            st.fireCd = 0.2;
            st.bullets.push({ x: st.playerX, y: st.playerY - 16, vx: 0, vy: -420 });
            if (st.tripleTime > 0) {
              st.bullets.push({ x: st.playerX - 10, y: st.playerY - 10, vx: -85, vy: -400 });
              st.bullets.push({ x: st.playerX + 10, y: st.playerY - 10, vx: 85, vy: -400 });
            }
          }

          // Spawn 3 distinct enemy archetypes
          st.spawnTimer -= dt;
          if (st.spawnTimer <= 0) {
            st.spawnTimer = Math.max(0.45, 1.15 - st.wave * 0.08);
            const roll = Math.random();
            const kind: EnemyShip['kind'] =
              roll < 0.5 ? 'scout' : roll < 0.8 ? 'diver' : 'cruiser';
            st.enemies.push({
              x: 34 + Math.random() * (W - 68),
              y: -22,
              vx: kind === 'scout' ? (Math.random() < 0.5 ? -80 : 80) : 0,
              vy: kind === 'diver' ? 145 + st.wave * 10 : kind === 'cruiser' ? 58 + st.wave * 4 : 90 + st.wave * 6,
              hp: kind === 'cruiser' ? 3 : 1,
              maxHp: kind === 'cruiser' ? 3 : 1,
              kind,
              phase: Math.random() * Math.PI * 2,
              shootCd: 1.2 + Math.random() * 0.8,
            });
          }

          // Update bullets
          for (const b of st.bullets) {
            b.x += b.vx * dt;
            b.y += b.vy * dt;
          }
          st.bullets = st.bullets.filter((b) => b.y > -20 && b.y < H + 20 && b.x > -20 && b.x < W + 20);

          // Update enemies & collisions
          const aliveEnemies: EnemyShip[] = [];
          for (const e of st.enemies) {
            e.phase += dt * 4;
            if (e.kind === 'scout') {
              e.x += Math.sin(e.phase) * 110 * dt;
            } else if (e.kind === 'diver') {
              const dir = Math.sign(st.playerX - e.x);
              e.x += dir * 65 * dt;
            }
            e.x = Math.max(20, Math.min(W - 20, e.x));
            e.y += e.vy * dt;

            if (e.kind === 'cruiser') {
              e.shootCd -= dt;
              if (e.shootCd <= 0) {
                e.shootCd = 1.9;
                st.bullets.push({ x: e.x, y: e.y + 18, vx: 0, vy: 210, fromEnemy: true });
              }
            }

            // Hit by player bullets
            let dead = false;
            for (let i = st.bullets.length - 1; i >= 0; i -= 1) {
              const b = st.bullets[i];
              if (b.fromEnemy) continue;
              if (Math.hypot(b.x - e.x, b.y - e.y) < (e.kind === 'cruiser' ? 22 : 16)) {
                st.bullets.splice(i, 1);
                e.hp -= 1;
                emitSparks(e.x, e.y, '#fbbf24', 5);
                if (e.hp <= 0) {
                  dead = true;
                  const pts = e.kind === 'cruiser' ? 90 : e.kind === 'diver' ? 55 : 35;
                  st.score += pts;
                  setScore(st.score);
                  emitSparks(e.x, e.y, '#f43f5e', 12);
                  if (Math.random() < 0.16) {
                    st.powerups.push({
                      x: e.x,
                      y: e.y,
                      kind: Math.random() < 0.65 ? 'triple' : 'shield',
                    });
                  }
                  break;
                }
              }
            }
            if (dead) continue;

            // Collide with player
            if (Math.hypot(e.x - st.playerX, e.y - st.playerY) < 24) {
              if (st.shieldTime <= 0) {
                st.hp -= 1;
                setHp(st.hp);
                emitSparks(st.playerX, st.playerY, '#38bdf8', 14);
                if (st.hp <= 0) endGame();
              }
              continue;
            }

            if (e.y < H + 30) aliveEnemies.push(e);
          }
          st.enemies = aliveEnemies;

          // Enemy bullets hit player
          for (let i = st.bullets.length - 1; i >= 0; i -= 1) {
            const b = st.bullets[i];
            if (!b.fromEnemy) continue;
            if (Math.hypot(b.x - st.playerX, b.y - st.playerY) < 18) {
              st.bullets.splice(i, 1);
              if (st.shieldTime <= 0) {
                st.hp -= 1;
                setHp(st.hp);
                emitSparks(st.playerX, st.playerY, '#f43f5e', 10);
                if (st.hp <= 0) endGame();
              }
            }
          }

          // Power-ups
          const nextPowerups: PowerUp[] = [];
          for (const p of st.powerups) {
            p.y += 95 * dt;
            if (Math.hypot(p.x - st.playerX, p.y - st.playerY) < 26) {
              if (p.kind === 'triple') {
                st.tripleTime = 8;
              } else {
                st.shieldTime = 6;
                setShieldActive(true);
              }
              emitSparks(p.x, p.y, '#22c55e', 10);
              continue;
            }
            if (p.y < H + 20) nextPowerups.push(p);
          }
          st.powerups = nextPowerups;
        }

        // Draw sparks
        for (const sp of st.sparks) {
          if (!sp.active) continue;
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.life -= dt;
          if (sp.life <= 0) {
            sp.active = false;
            continue;
          }
          ctx.fillStyle = sp.color;
          ctx.globalAlpha = Math.max(0, sp.life * 2.5);
          ctx.fillRect(sp.x - 2, sp.y - 2, 4, 4);
        }
        ctx.globalAlpha = 1;

        // Draw powerups
        for (const p of st.powerups) {
          ctx.fillStyle = p.kind === 'triple' ? '#f59e0b' : '#10b981';
          ctx.beginPath();
          ctx.arc(p.x, p.y, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#0f172a';
          ctx.font = 'bold 11px monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(p.kind === 'triple' ? '3×' : 'S', p.x, p.y + 0.5);
        }

        // Draw enemies
        for (const e of st.enemies) {
          if (e.kind === 'cruiser') {
            ctx.fillStyle = '#a855f7';
            ctx.fillRect(e.x - 18, e.y - 12, 36, 22);
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(e.x - 12, e.y - 18, (24 * e.hp) / e.maxHp, 3);
          } else if (e.kind === 'diver') {
            ctx.fillStyle = '#f43f5e';
            ctx.beginPath();
            ctx.moveTo(e.x, e.y + 15);
            ctx.lineTo(e.x - 13, e.y - 11);
            ctx.lineTo(e.x + 13, e.y - 11);
            ctx.closePath();
            ctx.fill();
          } else {
            ctx.fillStyle = '#fb923c';
            ctx.beginPath();
            ctx.arc(e.x, e.y, 12, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Draw bullets
        for (const b of st.bullets) {
          ctx.fillStyle = b.fromEnemy ? '#f43f5e' : '#38bdf8';
          ctx.fillRect(b.x - 2.5, b.y - 6, 5, 12);
        }

        // Draw player starfighter
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(st.playerX, st.playerY - 18);
        ctx.lineTo(st.playerX - 16, st.playerY + 14);
        ctx.lineTo(st.playerX, st.playerY + 6);
        ctx.lineTo(st.playerX + 16, st.playerY + 14);
        ctx.closePath();
        ctx.fill();

        if (st.shieldTime > 0) {
          ctx.strokeStyle = '#34d399';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(st.playerX, st.playerY, 24, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, [endGame]);

  const handlePointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (stRef.current.phase !== 'playing') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * W;
    stRef.current.playerX = Math.max(24, Math.min(W - 24, x));
  };

  return (
    <div className="max-w-xl mx-auto rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4 font-mono text-xs sm:text-sm">
          <span className="font-bold text-slate-900 dark:text-white tabular-nums">
            {lang === 'id' ? 'Skor' : 'Score'}: {score}
          </span>
          <span className="text-blue-600 dark:text-blue-400 font-semibold tabular-nums">
            {lang === 'id' ? 'Gel.' : 'Wave'} {wave}
          </span>
          <span className="inline-flex items-center gap-1">
            {Array.from({ length: 4 }).map((_, i) => (
              <Heart
                key={i}
                className={`w-4 h-4 ${i < hp ? 'fill-rose-500 text-rose-500' : 'text-slate-300 dark:text-slate-700'}`}
              />
            ))}
          </span>
          {shieldActive && (
            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
              <Shield className="w-3.5 h-3.5" />
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={startGame}
          className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
        >
          {phase === 'gameover' ? <RotateCcw className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          <span>{phase === 'playing' ? (lang === 'id' ? 'Ulang' : 'Restart') : lang === 'id' ? 'Mulai' : 'Launch'}</span>
        </button>
      </div>

      <div className="relative rounded-2xl overflow-hidden border border-slate-700">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onPointerMove={handlePointer}
          onPointerDown={handlePointer}
          className="w-full h-auto block touch-none select-none cursor-crosshair"
        />
        {phase !== 'playing' && (
          <div className="absolute inset-0 bg-slate-950/70 flex flex-col items-center justify-center p-5 text-center text-white">
            <h3 className="font-display text-2xl font-bold">
              {phase === 'gameover'
                ? lang === 'id'
                  ? `Misi Berakhir — Skor ${score}`
                  : `Mission Ended — Score ${score}`
                : 'Penjaga Galaksi 2D'}
            </h3>
            <p className="mt-2 text-xs sm:text-sm text-slate-200 max-w-sm">
              {lang === 'id'
                ? 'Geser pesawat dengan jari/mouse atau tombol ← →. Tembakan otomatis aktif — tangkap kapsul 3× dan Perisai!'
                : 'Steer with mouse/touch drag or ← → keys. Auto-blaster active — collect 3× spread and Shield orbs!'}
            </p>
            <button
              type="button"
              onClick={startGame}
              className="mt-4 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold cursor-pointer"
            >
              {phase === 'gameover'
                ? lang === 'id'
                  ? 'Terbang Ulang'
                  : 'Play Again'
                : lang === 'id'
                ? 'Mulai Pertempuran'
                : 'Start Mission'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

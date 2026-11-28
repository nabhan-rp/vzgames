import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Bomb, Play, RotateCcw } from 'lucide-react';
import { useGamePaused } from '../../context/GamePauseContext';
import type { Language } from '../../types/games';
import {
  BOMBER_COLS,
  BOMBER_ROWS,
  computeBomberBlastCells,
  createBomberStage,
  type BomberTile,
} from '../../utils/multiplayerEngine';

interface BomTaktisGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

interface ActiveBomb {
  r: number;
  c: number;
  fuse: number;
  range: number;
}

interface ActiveFlame {
  r: number;
  c: number;
  timer: number;
}

interface BomberEnemy {
  id: number;
  r: number;
  c: number;
  dr: number;
  dc: number;
  moveTimer: number;
}

interface PowerUp {
  r: number;
  c: number;
  kind: 'range' | 'bomb';
}

const CELL = 46;
const CW = BOMBER_COLS * CELL;
const CH = BOMBER_ROWS * CELL;

export function BomTaktisGame({ lang, onScoreSubmit }: BomTaktisGameProps) {
  const arenaPaused = useGamePaused();
  const arenaPausedRef = useRef(arenaPaused);
  arenaPausedRef.current = arenaPaused;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'ready' | 'playing' | 'gameover' | 'stageclear'>('ready');
  const [hud, setHud] = useState({ stage: 1, score: 0, range: 2, maxBombs: 1, enemiesLeft: 3 });

  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  const stateRef = useRef({
    stage: 1,
    grid: createBomberStage(1).grid as BomberTile[][],
    player: { r: 1, c: 1, range: 2, maxBombs: 1 },
    enemies: [] as BomberEnemy[],
    bombs: [] as ActiveBomb[],
    flames: [] as ActiveFlame[],
    powerUps: [] as PowerUp[],
    score: 0,
    submitted: false,
  });

  const loadStage = useCallback((stageNum: number, keepScore = false) => {
    const built = createBomberStage(stageNum);
    const prev = stateRef.current;
    stateRef.current = {
      stage: stageNum,
      grid: built.grid,
      player: {
        r: 1,
        c: 1,
        range: keepScore ? prev.player.range : 2,
        maxBombs: keepScore ? prev.player.maxBombs : 1,
      },
      enemies: built.enemySpawns.map(([r, c], idx) => ({
        id: idx + 1,
        r,
        c,
        dr: 0,
        dc: -1,
        moveTimer: 0.45 + idx * 0.1,
      })),
      bombs: [],
      flames: [],
      powerUps: [],
      score: keepScore ? prev.score : 0,
      submitted: false,
    };
    setHud({
      stage: stageNum,
      score: stateRef.current.score,
      range: stateRef.current.player.range,
      maxBombs: stateRef.current.player.maxBombs,
      enemiesLeft: built.enemySpawns.length,
    });
    setPhase('playing');
  }, []);

  const movePlayer = useCallback((dr: number, dc: number) => {
    if (phaseRef.current !== 'playing') return;
    const s = stateRef.current;
    const nr = s.player.r + dr;
    const nc = s.player.c + dc;
    if (nr < 0 || nr >= BOMBER_ROWS || nc < 0 || nc >= BOMBER_COLS) return;
    if (s.grid[nr][nc] !== 0) return;
    if (s.bombs.some((b) => b.r === nr && b.c === nc)) return;

    s.player.r = nr;
    s.player.c = nc;

    // Collect power-up
    const puIdx = s.powerUps.findIndex((p) => p.r === nr && p.c === nc);
    if (puIdx !== -1) {
      const pu = s.powerUps[puIdx];
      if (pu.kind === 'range') s.player.range = Math.min(5, s.player.range + 1);
      else s.player.maxBombs = Math.min(4, s.player.maxBombs + 1);
      s.score += 100;
      s.powerUps.splice(puIdx, 1);
    }
  }, []);

  const plantBomb = useCallback(() => {
    if (phaseRef.current !== 'playing') return;
    const s = stateRef.current;
    if (s.bombs.length >= s.player.maxBombs) return;
    if (s.bombs.some((b) => b.r === s.player.r && b.c === s.player.c)) return;
    s.bombs.push({
      r: s.player.r,
      c: s.player.c,
      fuse: 2.0,
      range: s.player.range,
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phaseRef.current !== 'playing') return;
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
        e.preventDefault();
      }
      if (k === 'w' || k === 'arrowup') movePlayer(-1, 0);
      else if (k === 's' || k === 'arrowdown') movePlayer(1, 0);
      else if (k === 'a' || k === 'arrowleft') movePlayer(0, -1);
      else if (k === 'd' || k === 'arrowright') movePlayer(0, 1);
      else if (k === ' ') plantBomb();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [movePlayer, plantBomb]);

  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let hudAccum = 0;

    const triggerGameOver = () => {
      const s = stateRef.current;
      if (s.submitted) return;
      s.submitted = true;
      onScoreSubmit(s.score, `Stage ${s.stage}`);
      setPhase('gameover');
    };

    const step = (dt: number) => {
      const s = stateRef.current;

      // Step bombs
      for (let i = s.bombs.length - 1; i >= 0; i -= 1) {
        s.bombs[i].fuse -= dt;
        if (s.bombs[i].fuse <= 0) {
          const bomb = s.bombs.splice(i, 1)[0];
          const blast = computeBomberBlastCells(s.grid, bomb.r, bomb.c, bomb.range);
          for (const [fr, fc] of blast.flames) {
            s.flames.push({ r: fr, c: fc, timer: 0.42 });
          }
          for (const [cr, cc] of blast.destroyedCrates) {
            s.grid[cr][cc] = 0;
            s.score += 30;
            if ((cr * 7 + cc * 13 + s.stage) % 4 === 0) {
              s.powerUps.push({
                r: cr,
                c: cc,
                kind: (cr + cc) % 2 === 0 ? 'range' : 'bomb',
              });
            }
          }
        }
      }

      // Step flames
      for (let i = s.flames.length - 1; i >= 0; i -= 1) {
        s.flames[i].timer -= dt;
        if (s.flames[i].timer <= 0) s.flames.splice(i, 1);
      }

      // Check player hit by flame
      if (s.flames.some((f) => f.r === s.player.r && f.c === s.player.c)) {
        triggerGameOver();
        return;
      }

      // Step patrolling bots
      const dirs: [number, number][] = [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ];
      for (let i = s.enemies.length - 1; i >= 0; i -= 1) {
        const e = s.enemies[i];
        if (s.flames.some((f) => f.r === e.r && f.c === e.c)) {
          s.enemies.splice(i, 1);
          s.score += 200;
          continue;
        }
        e.moveTimer -= dt;
        if (e.moveTimer <= 0) {
          e.moveTimer = Math.max(0.28, 0.56 - s.stage * 0.04);
          const canContinue =
            s.grid[e.r + e.dr]?.[e.c + e.dc] === 0 &&
            !s.bombs.some((b) => b.r === e.r + e.dr && b.c === e.c + e.dc);
          if (canContinue && Math.random() < 0.72) {
            e.r += e.dr;
            e.c += e.dc;
          } else {
            const open = dirs.filter(
              ([dr, dc]) =>
                s.grid[e.r + dr]?.[e.c + dc] === 0 &&
                !s.bombs.some((b) => b.r === e.r + dr && b.c === e.c + dc)
            );
            if (open.length > 0) {
              const pick = open[Math.floor(Math.random() * open.length)];
              e.dr = pick[0];
              e.dc = pick[1];
              e.r += e.dr;
              e.c += e.dc;
            }
          }
        }
        if (e.r === s.player.r && e.c === s.player.c) {
          triggerGameOver();
          return;
        }
      }

      if (s.enemies.length === 0) {
        s.score += 400;
        setPhase('stageclear');
      }

      hudAccum += dt;
      if (hudAccum >= 0.12) {
        hudAccum = 0;
        setHud({
          stage: s.stage,
          score: s.score,
          range: s.player.range,
          maxBombs: s.player.maxBombs,
          enemiesLeft: s.enemies.length,
        });
      }
    };

    const draw = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const s = stateRef.current;

      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, CW, CH);

      for (let r = 0; r < BOMBER_ROWS; r += 1) {
        for (let c = 0; c < BOMBER_COLS; c += 1) {
          const x = c * CELL;
          const y = r * CELL;
          const tile = s.grid[r][c];
          if (tile === 1) {
            ctx.fillStyle = '#334155';
            ctx.fillRect(x + 1, y + 1, CELL - 2, CELL - 2);
            ctx.fillStyle = '#475569';
            ctx.fillRect(x + 4, y + 4, CELL - 8, CELL - 12);
          } else if (tile === 2) {
            ctx.fillStyle = '#92400E';
            ctx.fillRect(x + 2, y + 2, CELL - 4, CELL - 4);
            ctx.strokeStyle = '#D97706';
            ctx.lineWidth = 2;
            ctx.strokeRect(x + 5, y + 5, CELL - 10, CELL - 10);
          } else {
            ctx.fillStyle = (r + c) % 2 === 0 ? '#111827' : '#151E30';
            ctx.fillRect(x, y, CELL, CELL);
          }
        }
      }

      // Power-ups
      for (const pu of s.powerUps) {
        const cx = pu.c * CELL + CELL / 2;
        const cy = pu.r * CELL + CELL / 2;
        ctx.fillStyle = pu.kind === 'range' ? '#f59e0b' : '#38bdf8';
        ctx.beginPath();
        ctx.arc(cx, cy, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 12px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(pu.kind === 'range' ? 'F+' : 'B+', cx, cy);
      }

      // Bombs
      for (const b of s.bombs) {
        const cx = b.c * CELL + CELL / 2;
        const cy = b.r * CELL + CELL / 2;
        const pulse = 13 + Math.sin(b.fuse * 14) * 2.5;
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#f97316';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Flames
      for (const f of s.flames) {
        ctx.fillStyle = 'rgba(249, 115, 22, 0.85)';
        ctx.fillRect(f.c * CELL + 3, f.r * CELL + 3, CELL - 6, CELL - 6);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(f.c * CELL + 11, f.r * CELL + 11, CELL - 22, CELL - 22);
      }

      // Enemies
      for (const e of s.enemies) {
        const cx = e.c * CELL + CELL / 2;
        const cy = e.r * CELL + CELL / 2;
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath();
        ctx.arc(cx, cy, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.fillRect(cx - 6, cy - 4, 4, 4);
        ctx.fillRect(cx + 2, cy - 4, 4, 4);
      }

      // Player
      const px = s.player.c * CELL + CELL / 2;
      const py = s.player.r * CELL + CELL / 2;
      ctx.fillStyle = '#3b82f6';
      ctx.beginPath();
      ctx.arc(px, py, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dbeafe';
      ctx.beginPath();
      ctx.arc(px, py - 3, 6, 0, Math.PI * 2);
      ctx.fill();
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      if (phaseRef.current === 'playing' && !arenaPausedRef.current) step(dt);
      draw();
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [onScoreSubmit]);

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] text-xs font-mono">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-bold text-slate-900 dark:text-white">Stage {hud.stage}</span>
          <span className="text-rose-600 dark:text-rose-400 font-bold">
            Bot: {hud.enemiesLeft}
          </span>
          <span className="text-amber-600 dark:text-amber-400">Api {hud.range}</span>
          <span className="text-sky-600 dark:text-sky-400">Bom {hud.maxBombs}</span>
          <span className="font-bold text-blue-600 dark:text-blue-400">Skor {hud.score}</span>
        </div>
        <button
          type="button"
          onClick={() => loadStage(1, false)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-[#2A3040] text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{lang === 'id' ? 'Ulang' : 'Reset'}</span>
        </button>
      </div>

      <div className="relative rounded-2xl overflow-hidden border border-slate-800 bg-[#0F172A]">
        <canvas ref={canvasRef} width={CW} height={CH} className="w-full h-auto block select-none" />

        {phase === 'ready' && (
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center text-white">
            <h2 className="font-display text-2xl font-bold">
              {lang === 'id' ? 'Penjinak Labirin Bom' : 'Tactical Bomber Maze'}
            </h2>
            <p className="mt-2 max-w-md text-xs text-slate-300">
              {lang === 'id'
                ? 'Gerak dengan WASD / Panah atau D-Pad, tekan Spasi atau tombol BOM untuk meledakkan peti kayu dan menyingkirkan semua robot patroli.'
                : 'Move with WASD / Arrows or D-Pad, press Space or BOMB to blast wooden crates and eliminate every patrolling bot.'}
            </p>
            <button
              type="button"
              onClick={() => loadStage(1, false)}
              className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold cursor-pointer"
            >
              <Play className="w-4 h-4" />
              <span>{lang === 'id' ? 'Mulai Misi' : 'Start Mission'}</span>
            </button>
          </div>
        )}

        {phase === 'stageclear' && (
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center text-white">
            <h3 className="font-display text-2xl font-bold text-emerald-400">
              {lang === 'id' ? `Stage ${hud.stage} Bersih!` : `Stage ${hud.stage} Cleared!`}
            </h3>
            <p className="mt-1 text-xs font-mono text-slate-300">Skor: {hud.score}</p>
            <button
              type="button"
              onClick={() => loadStage(hud.stage + 1, true)}
              className="mt-4 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold cursor-pointer"
            >
              {lang === 'id' ? `Lanjut Stage ${hud.stage + 1}` : `Next Stage ${hud.stage + 1}`}
            </button>
          </div>
        )}

        {phase === 'gameover' && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center text-white">
            <h3 className="font-display text-2xl font-bold text-rose-400">
              {lang === 'id' ? 'Terkena Ledakan / Robot!' : 'Caught in Blast / Bot!'}
            </h3>
            <p className="mt-1 text-xs font-mono text-slate-300">
              Stage {hud.stage} · Skor Akhir {hud.score}
            </p>
            <button
              type="button"
              onClick={() => loadStage(1, false)}
              className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{lang === 'id' ? 'Coba Lagi' : 'Try Again'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Touch D-Pad + Bomb Button */}
      <div className="flex items-center justify-between gap-4 px-4 py-3 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732]">
        <div className="grid grid-cols-3 gap-1.5 w-36 select-none">
          <div />
          <button
            type="button"
            aria-label="Up"
            onClick={() => movePlayer(-1, 0)}
            className="h-11 rounded-lg bg-slate-100 dark:bg-[#1C212E] border border-slate-200 dark:border-[#2A3040] flex items-center justify-center active:bg-blue-600 active:text-white cursor-pointer"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
          <div />
          <button
            type="button"
            aria-label="Left"
            onClick={() => movePlayer(0, -1)}
            className="h-11 rounded-lg bg-slate-100 dark:bg-[#1C212E] border border-slate-200 dark:border-[#2A3040] flex items-center justify-center active:bg-blue-600 active:text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Down"
            onClick={() => movePlayer(1, 0)}
            className="h-11 rounded-lg bg-slate-100 dark:bg-[#1C212E] border border-slate-200 dark:border-[#2A3040] flex items-center justify-center active:bg-blue-600 active:text-white cursor-pointer"
          >
            <ArrowDown className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Right"
            onClick={() => movePlayer(0, 1)}
            className="h-11 rounded-lg bg-slate-100 dark:bg-[#1C212E] border border-slate-200 dark:border-[#2A3040] flex items-center justify-center active:bg-blue-600 active:text-white cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={plantBomb}
          className="min-h-[54px] px-6 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
        >
          <Bomb className="w-4 h-4" />
          <span>{lang === 'id' ? 'TANAM BOM' : 'PLANT BOMB'}</span>
        </button>
      </div>
    </div>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { useGamePaused } from '../../context/GamePauseContext';
import type { Language } from '../../types/games';
import { soundEngine } from '../../utils/soundEngine';

interface OrbitReflexGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

type Phase = 'title' | 'playing' | 'paused' | 'gameover';

interface Hazard {
  active: boolean;
  kind: 'sweeper' | 'seeker' | 'barrier';
  angle: number;
  radius: number;
  speed: number;
  telegraph: number;
  x: number;
  y: number;
}

interface Orb {
  angle: number;
  ring: number; // 0 = inner, 1 = outer
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

const CANVAS_W = 860;
const CANVAS_H = 520;
const CX = CANVAS_W / 2;
const CY = CANVAS_H / 2;
const RINGS = [108, 178];

export function OrbitReflexGame({ lang, onScoreSubmit }: OrbitReflexGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const scoreSubmitRef = useRef(onScoreSubmit);
  scoreSubmitRef.current = onScoreSubmit;

  const [phase, setPhase] = useState<Phase>(() => {
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('autostart') === '1') {
      return 'playing';
    }
    return 'title';
  });
  const [hud, setHud] = useState({ score: 0, best: 0, hp: 3, wave: 1, combo: 1 });
  const [muted, setMuted] = useState(soundEngine.isMuted());

  const arenaPaused = useGamePaused();
  const arenaPausedRef = useRef(arenaPaused);
  arenaPausedRef.current = arenaPaused;

  const phaseRef = useRef<Phase>(phase);
  phaseRef.current = phase;

  // Mutable simulation state isolated from 60Hz React renders
  const simRef = useRef({
    playerAngle: -Math.PI / 2,
    playerDir: 1,
    ringIdx: 1,
    currentRadius: RINGS[1],
    hp: 3,
    invuln: 0,
    score: 0,
    best: 0,
    wave: 1,
    combo: 1,
    elapsed: 0,
    spawnTimer: 1.4,
    hitstop: 0,
    shake: 0,
    orb: { angle: Math.PI / 2, ring: 1 } as Orb,
    hazards: Array.from({ length: 18 }, (): Hazard => ({
      active: false,
      kind: 'sweeper',
      angle: 0,
      radius: 0,
      speed: 0,
      telegraph: 0,
      x: 0,
      y: 0,
    })),
    particles: Array.from({ length: 64 }, (): Particle => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 0.4,
      color: '#3b82f6',
    })),
    particleHead: 0,
  });

  const emitBurst = useCallback((x: number, y: number, color: string, count: number) => {
    const sim = simRef.current;
    for (let i = 0; i < count; i += 1) {
      const p = sim.particles[sim.particleHead];
      sim.particleHead = (sim.particleHead + 1) % sim.particles.length;
      const a = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 160;
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(a) * spd;
      p.vy = Math.sin(a) * spd;
      p.life = 0.32 + Math.random() * 0.22;
      p.maxLife = p.life;
      p.color = color;
    }
  }, []);

  const syncHud = useCallback(() => {
    const s = simRef.current;
    setHud({
      score: Math.round(s.score),
      best: Math.round(s.best),
      hp: s.hp,
      wave: s.wave,
      combo: s.combo,
    });
  }, []);

  const startGame = useCallback(() => {
    const s = simRef.current;
    s.playerAngle = -Math.PI / 2;
    s.playerDir = 1;
    s.ringIdx = 1;
    s.currentRadius = RINGS[1];
    s.hp = 3;
    s.invuln = 0.8;
    s.score = 0;
    s.wave = 1;
    s.combo = 1;
    s.elapsed = 0;
    s.spawnTimer = 1.6;
    s.hitstop = 0;
    s.shake = 0;
    s.orb = { angle: Math.PI / 2, ring: 0 };
    s.hazards.forEach((h) => {
      h.active = false;
    });
    s.particles.forEach((p) => {
      p.active = false;
    });
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    phaseRef.current = 'playing';
    setPhase('playing');
    document.body.dataset.state = 'playing';
    syncHud();
    soundEngine.playClick();
  }, [syncHud]);

  const toggleRing = useCallback(() => {
    if (phaseRef.current !== 'playing') return;
    const s = simRef.current;
    s.ringIdx = s.ringIdx === 0 ? 1 : 0;
    soundEngine.playTone(s.ringIdx === 1 ? 560 : 420, 0.07, 'triangle', 0.05);
  }, []);

  const reverseDir = useCallback(() => {
    if (phaseRef.current !== 'playing') return;
    simRef.current.playerDir *= -1;
    soundEngine.playTone(340, 0.06, 'sine', 0.04);
  }, []);

  useEffect(() => {
    document.body.dataset.state = phase;
    return () => {
      delete document.body.dataset.state;
    };
  }, [phase]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.repeat) return;
      if (phaseRef.current === 'title' && (e.code === 'Space' || e.code === 'Enter')) {
        e.preventDefault();
        startGame();
        return;
      }
      if (e.code === 'KeyP' || e.code === 'Escape') {
        if (phaseRef.current === 'playing') {
          e.preventDefault();
          phaseRef.current = 'paused';
          setPhase('paused');
        } else if (phaseRef.current === 'paused') {
          e.preventDefault();
          phaseRef.current = 'playing';
          setPhase('playing');
        }
        return;
      }
      if (e.code === 'KeyR' && phaseRef.current !== 'title') {
        e.preventDefault();
        startGame();
        return;
      }
      if (e.code === 'KeyM') {
        setMuted(soundEngine.toggleMute());
        return;
      }
      if (phaseRef.current === 'playing') {
        if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'ArrowDown' || e.code === 'KeyW' || e.code === 'KeyS') {
          e.preventDefault();
          toggleRing();
        } else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight' || e.code === 'KeyA' || e.code === 'KeyD') {
          e.preventDefault();
          reverseDir();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [reverseDir, startGame, toggleRing]);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const spawnHazard = () => {
      const s = simRef.current;
      const slot = s.hazards.find((h) => !h.active);
      if (!slot) return;
      const roll = Math.random();
      const kind: Hazard['kind'] =
        s.wave >= 2 && roll < 0.34 ? 'seeker' : roll < 0.67 ? 'sweeper' : 'barrier';

      slot.active = true;
      slot.kind = kind;
      slot.telegraph = 0.55; // Visible telegraph before active hitbox
      if (kind === 'sweeper') {
        slot.angle = s.playerAngle + Math.PI + (Math.random() - 0.5) * 0.8;
        slot.radius = RINGS[Math.random() < 0.5 ? 0 : 1];
        slot.speed = (1.1 + s.wave * 0.14) * (Math.random() < 0.5 ? 1 : -1);
      } else if (kind === 'seeker') {
        slot.angle = Math.random() * Math.PI * 2;
        slot.radius = 20;
        slot.speed = 92 + s.wave * 14;
      } else {
        slot.angle = s.playerAngle + s.playerDir * (1.5 + Math.random() * 0.8);
        slot.radius = RINGS[s.ringIdx];
        slot.speed = 0;
      }
      slot.x = CX + Math.cos(slot.angle) * slot.radius;
      slot.y = CY + Math.sin(slot.angle) * slot.radius;
      soundEngine.playTone(230, 0.08, 'triangle', 0.03);
    };

    const frame = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = arenaPausedRef.current ? 0 : Math.min(rawDt, 0.05);
      const s = simRef.current;

      if (!arenaPausedRef.current) {
        // Update particles & camera shake even during hitstop
        if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 2.4);
        for (const p of s.particles) {
          if (!p.active) continue;
          p.life -= dt;
          if (p.life <= 0) {
            p.active = false;
            continue;
          }
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vx *= 0.94;
          p.vy *= 0.94;
        }
      }

      if (phaseRef.current === 'title' && !arenaPausedRef.current) {
        // Live world ambient orbital showcase on Title screen
        s.playerAngle += dt * 0.85;
        s.currentRadius = RINGS[1];
      } else if (phaseRef.current === 'playing' && !arenaPausedRef.current) {
        if (s.hitstop > 0) {
          s.hitstop = Math.max(0, s.hitstop - dt);
        } else {
          s.elapsed += dt;
          const nextWave = 1 + Math.floor(s.elapsed / 16);
          if (nextWave !== s.wave) {
            s.wave = nextWave;
            syncHud();
          }

          if (s.invuln > 0) s.invuln = Math.max(0, s.invuln - dt);

          const targetR = RINGS[s.ringIdx];
          s.currentRadius += (targetR - s.currentRadius) * Math.min(1, dt * 16);
          const angSpeed = (1.65 + s.wave * 0.09) * (s.ringIdx === 0 ? 1.24 : 1);
          s.playerAngle += s.playerDir * angSpeed * dt;

          const px = CX + Math.cos(s.playerAngle) * s.currentRadius;
          const py = CY + Math.sin(s.playerAngle) * s.currentRadius;

          // Collect energy orb
          const ox = CX + Math.cos(s.orb.angle) * RINGS[s.orb.ring];
          const oy = CY + Math.sin(s.orb.angle) * RINGS[s.orb.ring];
          if (Math.hypot(px - ox, py - oy) < 26) {
            s.score += 50 * s.combo;
            s.combo = Math.min(8, s.combo + 1);
            if (s.score > s.best) s.best = s.score;
            emitBurst(ox, oy, '#38bdf8', 12);
            soundEngine.playPickup();
            s.orb = {
              angle: s.playerAngle + Math.PI * (0.65 + Math.random() * 0.7),
              ring: Math.random() < 0.5 ? 0 : 1,
            };
            syncHud();
          }

          // Spawn hazards with gentle opening ramp
          s.spawnTimer -= dt;
          if (s.spawnTimer <= 0) {
            spawnHazard();
            s.spawnTimer = Math.max(0.75, 2.0 - s.wave * 0.16);
          }

          // Update hazards & check collisions
          for (const h of s.hazards) {
            if (!h.active) continue;
            if (h.telegraph > 0) {
              h.telegraph -= dt;
              continue;
            }
            if (h.kind === 'sweeper') {
              h.angle += h.speed * dt;
              h.x = CX + Math.cos(h.angle) * h.radius;
              h.y = CY + Math.sin(h.angle) * h.radius;
              if (Math.random() < dt * 0.25) h.active = false;
            } else if (h.kind === 'seeker') {
              h.radius += h.speed * dt;
              h.x = CX + Math.cos(h.angle) * h.radius;
              h.y = CY + Math.sin(h.angle) * h.radius;
              if (h.radius > 235) h.active = false;
            } else {
              // Stationary orbital barrier despawns after a bit
              h.speed += dt;
              if (h.speed > 4.5) h.active = false;
            }

            if (s.invuln <= 0 && Math.hypot(px - h.x, py - h.y) < 22) {
              h.active = false;
              s.hp -= 1;
              s.combo = 1;
              s.invuln = 1.05;
              s.hitstop = 0.06;
              s.shake = 0.65;
              emitBurst(px, py, '#ef4444', 20);
              soundEngine.playHit();
              syncHud();
              if (s.hp <= 0) {
                phaseRef.current = 'gameover';
                setPhase('gameover');
                document.body.dataset.state = 'gameover';
                scoreSubmitRef.current(Math.round(s.score), `Gelombang ${s.wave}`);
              }
            }
          }
        }
      }

      // Render 2D Canvas
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.save();
          if (s.shake > 0) {
            const mag = s.shake * s.shake * 14;
            ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
          }

          ctx.fillStyle = '#0B0D11';
          ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

          // Subtle geometric guide rings
          for (const r of RINGS) {
            ctx.beginPath();
            ctx.arc(CX, CY, r, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
            ctx.lineWidth = 2;
            ctx.stroke();
          }

          // Core nucleus
          ctx.beginPath();
          ctx.arc(CX, CY, 24, 0, Math.PI * 2);
          ctx.fillStyle = '#1E293B';
          ctx.fill();
          ctx.strokeStyle = '#3B82F6';
          ctx.lineWidth = 2;
          ctx.stroke();

          // Collectible Energy Orb
          const ox = CX + Math.cos(s.orb.angle) * RINGS[s.orb.ring];
          const oy = CY + Math.sin(s.orb.angle) * RINGS[s.orb.ring];
          ctx.beginPath();
          ctx.arc(ox, oy, 11, 0, Math.PI * 2);
          ctx.fillStyle = '#38BDF8';
          ctx.fill();
          ctx.strokeStyle = '#E0F2FE';
          ctx.lineWidth = 2;
          ctx.stroke();

          // Hazards with distinct silhouettes & telegraph rings
          for (const h of s.hazards) {
            if (!h.active) continue;
            if (h.telegraph > 0) {
              ctx.beginPath();
              ctx.arc(h.x, h.y, 18 * (h.telegraph / 0.55) + 6, 0, Math.PI * 2);
              ctx.strokeStyle = 'rgba(245, 158, 11, 0.85)';
              ctx.lineWidth = 2;
              ctx.stroke();
              continue;
            }
            ctx.save();
            ctx.translate(h.x, h.y);
            if (h.kind === 'sweeper') {
              ctx.rotate(h.angle);
              ctx.fillStyle = '#EF4444';
              ctx.fillRect(-10, -10, 20, 20);
            } else if (h.kind === 'seeker') {
              ctx.beginPath();
              ctx.moveTo(0, -13);
              ctx.lineTo(12, 10);
              ctx.lineTo(-12, 10);
              ctx.closePath();
              ctx.fillStyle = '#F59E0B';
              ctx.fill();
            } else {
              ctx.beginPath();
              ctx.arc(0, 0, 12, 0, Math.PI * 2);
              ctx.fillStyle = '#F43F5E';
              ctx.fill();
              ctx.strokeStyle = '#FDA4AF';
              ctx.lineWidth = 2;
              ctx.stroke();
            }
            ctx.restore();
          }

          // Player craft
          const px = CX + Math.cos(s.playerAngle) * s.currentRadius;
          const py = CY + Math.sin(s.playerAngle) * s.currentRadius;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(s.playerAngle + (s.playerDir > 0 ? Math.PI / 2 : -Math.PI / 2));
          ctx.globalAlpha = s.invuln > 0 && Math.floor(s.invuln * 18) % 2 === 0 ? 0.45 : 1;
          ctx.beginPath();
          ctx.moveTo(15, 0);
          ctx.lineTo(-11, -10);
          ctx.lineTo(-6, 0);
          ctx.lineTo(-11, 10);
          ctx.closePath();
          ctx.fillStyle = '#F8FAFC';
          ctx.fill();
          ctx.strokeStyle = '#3B82F6';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.restore();

          // Pooled particles
          for (const p of s.particles) {
            if (!p.active) continue;
            ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
            ctx.fillStyle = p.color;
            ctx.fillRect(p.x - 2.5, p.y - 2.5, 5, 5);
          }
          ctx.globalAlpha = 1;
          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [emitBurst, syncHud]);

  return (
    <div className="max-w-4xl mx-auto">
      <div className="relative rounded-2xl overflow-hidden border border-slate-800 bg-[#0B0D11]">
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          data-testid="orbit-canvas"
          onClick={() => {
            if (phase === 'playing') toggleRing();
          }}
          className="block w-full h-auto aspect-[860/520] cursor-pointer select-none"
        />

        {/* World-matched Perimeter HUD (Playing) */}
        {phase !== 'title' && (
          <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-2 sm:p-4">
            <div className="flex items-start justify-between gap-2 sm:gap-4">
              <div className="flex items-center gap-2.5 sm:gap-5 bg-[#0B0D11]/85 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-xl border border-slate-800">
                <div>
                  <div className="text-[9px] sm:text-[10px] font-mono tracking-wider text-slate-400">SKOR</div>
                  <div className="font-mono text-base sm:text-2xl font-bold text-white tabular-nums" data-testid="orbit-score">
                    {hud.score}
                  </div>
                </div>
                <div>
                  <div className="text-[9px] sm:text-[10px] font-mono tracking-wider text-slate-400">KOMBO</div>
                  <div className="font-mono text-sm sm:text-xl font-bold text-sky-400 tabular-nums">×{hud.combo}</div>
                </div>
                <div>
                  <div className="text-[9px] sm:text-[10px] font-mono tracking-wider text-slate-400">WAVE</div>
                  <div className="font-mono text-sm sm:text-xl font-bold text-slate-200 tabular-nums">{hud.wave}</div>
                </div>
                <div className="flex items-center gap-1 sm:gap-1.5 pl-1.5 sm:pl-2 border-l border-slate-800" aria-label={`HP ${hud.hp} of 3`}>
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      className={`w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 rounded-sm border ${
                        i < hud.hp
                          ? 'bg-emerald-500 border-emerald-300'
                          : 'bg-transparent border-slate-600'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5">
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setMuted(soundEngine.toggleMute());
                  }}
                  aria-label="Toggle Sound"
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-[#13161C] border border-slate-700 text-slate-200 hover:bg-slate-800 flex items-center justify-center cursor-pointer"
                >
                  {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    const next = phase === 'paused' ? 'playing' : 'paused';
                    phaseRef.current = next;
                    setPhase(next);
                  }}
                  aria-label="Pause"
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-[#13161C] border border-slate-700 text-slate-200 hover:bg-slate-800 flex items-center justify-center cursor-pointer"
                >
                  {phase === 'paused' ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    startGame();
                  }}
                  aria-label="Restart"
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-[#13161C] border border-slate-700 text-slate-200 hover:bg-slate-800 flex items-center justify-center cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="hidden sm:flex items-center justify-between text-xs text-slate-400">
              <span>
                {lang === 'id'
                  ? 'Spasi / Klik: Pindah Jalur Orbit · A/D / Panah: Balik Arah · P: Jeda'
                  : 'Space / Click: Switch Orbit Ring · A/D / Arrows: Reverse · P: Pause'}
              </span>
            </div>
          </div>
        )}

        {/* Title Overlay */}
        {phase === 'title' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-3 sm:p-6 text-center bg-[#0B0D11]/76">
            <svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden="true" className="hidden sm:block mb-3">
              <circle cx="32" cy="32" r="26" stroke="#3B82F6" strokeWidth="2.5" strokeDasharray="6 4" />
              <circle cx="32" cy="32" r="14" stroke="#94A3B8" strokeWidth="2" />
              <polygon points="32,4 38,16 32,13 26,16" fill="#F8FAFC" />
              <circle cx="32" cy="32" r="5" fill="#38BDF8" />
            </svg>
            <h2 className="font-display text-xl sm:text-4xl font-extrabold tracking-tight text-white">
              Orbit Reflex
            </h2>
            <p className="mt-1 sm:mt-2 max-w-md text-xs sm:text-sm text-slate-300 leading-snug">
              {lang === 'id'
                ? 'Berpindah antara orbit dalam dan luar untuk menangkap inti biru serta menghindari 3 jenis ancaman berkala.'
                : 'Switch between inner and outer rings to collect blue cores while dodging 3 hazard archetypes.'}
            </p>
            <button
              type="button"
              data-start="true"
              onClick={startGame}
              className="mt-3 sm:mt-5 px-5 sm:px-6 py-2 sm:py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-display font-bold text-xs sm:text-sm tracking-wide cursor-pointer"
            >
              {lang === 'id' ? 'Mulai Bermain' : 'Start Game'}
            </button>
            <p className="hidden sm:block mt-4 text-xs text-slate-400">
              {lang === 'id'
                ? 'Spasi / Klik Pindah Orbit · Panah Kiri/Kanan Balik Arah · Esc Jeda'
                : 'Space / Click Switch Ring · Left/Right Reverse · Esc Pause'}
            </p>
          </div>
        )}

        {/* Pause Modal */}
        {phase === 'paused' && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0B0D11]/80 p-4">
            <div className="w-full max-w-sm rounded-2xl bg-[#13161C] border border-slate-700 p-6 text-center">
              <h3 className="font-display text-xl font-bold text-white">
                {lang === 'id' ? 'Permainan Dijeda' : 'Game Paused'}
              </h3>
              <p className="mt-1 text-xs text-slate-400 font-mono tabular-nums">
                Skor {hud.score} · Wave {hud.wave}
              </p>
              <div className="mt-5 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    phaseRef.current = 'playing';
                    setPhase('playing');
                  }}
                  className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
                >
                  {lang === 'id' ? 'Lanjutkan' : 'Resume'}
                </button>
                <button
                  type="button"
                  onClick={startGame}
                  className="w-full py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-sm font-semibold cursor-pointer"
                >
                  {lang === 'id' ? 'Ulangi dari Awal' : 'Restart'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Game Over Modal */}
        {phase === 'gameover' && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0B0D11]/82 p-4">
            <div className="w-full max-w-sm rounded-2xl bg-[#13161C] border border-slate-700 p-6 text-center">
              <h3 className="font-display text-2xl font-bold text-white">
                {lang === 'id' ? 'Sesi Selesai' : 'Run Complete'}
              </h3>
              <div className="mt-4 grid grid-cols-3 gap-2">
                <div className="p-3 rounded-lg bg-[#0B0D11] border border-slate-800">
                  <div className="text-[10px] font-mono text-slate-400">SKOR</div>
                  <div className="mt-1 font-mono text-lg font-bold text-white tabular-nums">{hud.score}</div>
                </div>
                <div className="p-3 rounded-lg bg-[#0B0D11] border border-slate-800">
                  <div className="text-[10px] font-mono text-slate-400">REKOR</div>
                  <div className="mt-1 font-mono text-lg font-bold text-sky-400 tabular-nums">{hud.best}</div>
                </div>
                <div className="p-3 rounded-lg bg-[#0B0D11] border border-slate-800">
                  <div className="text-[10px] font-mono text-slate-400">WAVE</div>
                  <div className="mt-1 font-mono text-lg font-bold text-emerald-400 tabular-nums">{hud.wave}</div>
                </div>
              </div>
              <button
                type="button"
                data-start="true"
                onClick={startGame}
                className="mt-5 w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
              >
                {lang === 'id' ? 'Main Lagi' : 'Try Again'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Dedicated Mobile Touch Controls (below canvas so thumbs never block orbital view) */}
      <div className="mt-3 grid grid-cols-2 gap-3 sm:hidden">
        <button
          type="button"
          onClick={toggleRing}
          disabled={phase !== 'playing'}
          className="min-h-[52px] rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-45 text-white font-display font-bold text-sm cursor-pointer active:scale-[0.98] transition-transform"
        >
          {lang === 'id' ? 'Pindah Orbit' : 'Switch Orbit'}
        </button>
        <button
          type="button"
          onClick={reverseDir}
          disabled={phase !== 'playing'}
          className="min-h-[52px] rounded-xl bg-slate-900 dark:bg-[#1A202E] border border-slate-700 disabled:opacity-45 text-white font-display font-bold text-sm cursor-pointer active:scale-[0.98] transition-transform"
        >
          {lang === 'id' ? 'Balik Arah' : 'Reverse Dir'}
        </button>
      </div>
    </div>
  );
}

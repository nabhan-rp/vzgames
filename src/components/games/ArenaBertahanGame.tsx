import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Play, RotateCcw, Shield, Sparkles, Zap } from 'lucide-react';
import { useGamePaused } from '../../context/GamePauseContext';
import type { Language } from '../../types/games';

interface ArenaBertahanGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

type EnemyKind = 'swarmer' | 'kiter' | 'charger';

interface Enemy {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  radius: number;
  cooldown: number;
  chargeTimer: number;
}

interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fromEnemy: boolean;
  life: number;
  radius: number;
}

interface XpGem {
  x: number;
  y: number;
  value: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

type UpgradeId = 'fire_rate' | 'multi_shot' | 'speed' | 'medkit';

const ARENA_W = 640;
const ARENA_H = 420;

export function ArenaBertahanGame({ lang, onScoreSubmit }: ArenaBertahanGameProps) {
  const arenaPaused = useGamePaused();
  const arenaPausedRef = useRef(arenaPaused);
  arenaPausedRef.current = arenaPaused;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'ready' | 'playing' | 'levelup' | 'gameover'>('ready');
  const [hud, setHud] = useState({
    hp: 6,
    maxHp: 6,
    level: 1,
    xp: 0,
    xpToNext: 6,
    score: 0,
    wave: 1,
    kills: 0,
    dashReady: true,
  });
  const [bestScore, setBestScore] = useState(0);

  const keysRef = useRef<Set<string>>(new Set());
  const dpadRef = useRef({ up: false, down: false, left: false, right: false });
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: ARENA_W / 2,
    y: ARENA_H / 2,
    active: false,
  });
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  const stateRef = useRef({
    player: {
      x: ARENA_W / 2,
      y: ARENA_H / 2,
      vx: 0,
      vy: 0,
      hp: 6,
      maxHp: 6,
      speed: 195,
      fireDelay: 0.34,
      fireTimer: 0,
      bulletsPerShot: 1,
      invuln: 0,
      dashCooldown: 0,
      dashBurst: 0,
      aimAngle: 0,
    },
    enemies: [] as Enemy[],
    bullets: [] as Bullet[],
    gems: [] as XpGem[],
    sparks: [] as Spark[],
    nextId: 1,
    elapsed: 0,
    spawnTimer: 0.8,
    score: 0,
    kills: 0,
    level: 1,
    xp: 0,
    xpToNext: 6,
    shake: 0,
    submitted: false,
  });

  const resetAndStart = useCallback(() => {
    stateRef.current = {
      player: {
        x: ARENA_W / 2,
        y: ARENA_H / 2,
        vx: 0,
        vy: 0,
        hp: 6,
        maxHp: 6,
        speed: 195,
        fireDelay: 0.34,
        fireTimer: 0.1,
        bulletsPerShot: 1,
        invuln: 0.6,
        dashCooldown: 0,
        dashBurst: 0,
        aimAngle: 0,
      },
      enemies: [],
      bullets: [],
      gems: [],
      sparks: [],
      nextId: 1,
      elapsed: 0,
      spawnTimer: 0.4,
      score: 0,
      kills: 0,
      level: 1,
      xp: 0,
      xpToNext: 6,
      shake: 0,
      submitted: false,
    };
    setHud({
      hp: 6,
      maxHp: 6,
      level: 1,
      xp: 0,
      xpToNext: 6,
      score: 0,
      wave: 1,
      kills: 0,
      dashReady: true,
    });
    setPhase('playing');
  }, []);

  const triggerDash = useCallback(() => {
    const s = stateRef.current;
    if (phaseRef.current !== 'playing') return;
    if (s.player.dashCooldown > 0) return;
    s.player.dashCooldown = 2.6;
    s.player.dashBurst = 0.18;
    s.player.invuln = Math.max(s.player.invuln, 0.32);
    for (let i = 0; i < 10; i += 1) {
      const ang = (Math.PI * 2 * i) / 10;
      s.sparks.push({
        x: s.player.x,
        y: s.player.y,
        vx: Math.cos(ang) * 110,
        vy: Math.sin(ang) * 110,
        life: 0.32,
        color: '#38bdf8',
      });
    }
  }, []);

  const applyUpgrade = useCallback((id: UpgradeId) => {
    const p = stateRef.current.player;
    if (id === 'fire_rate') {
      p.fireDelay = Math.max(0.14, p.fireDelay * 0.8);
    } else if (id === 'multi_shot') {
      p.bulletsPerShot = Math.min(5, p.bulletsPerShot + 1);
    } else if (id === 'speed') {
      p.speed = Math.min(310, p.speed + 28);
    } else if (id === 'medkit') {
      p.maxHp = Math.min(10, p.maxHp + 1);
      p.hp = Math.min(p.maxHp, p.hp + 2);
    }
    p.invuln = Math.max(p.invuln, 0.5);
    setPhase('playing');
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
        if (phaseRef.current === 'playing') e.preventDefault();
      }
      if (k === ' ') {
        triggerDash();
      }
      keysRef.current.add(k);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [triggerDash]);

  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let hudSyncAccum = 0;

    const spawnSparks = (x: number, y: number, color: string, count = 8) => {
      const s = stateRef.current;
      for (let i = 0; i < count; i += 1) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 45 + Math.random() * 130;
        s.sparks.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.25 + Math.random() * 0.2,
          color,
        });
      }
      if (s.sparks.length > 90) {
        s.sparks.splice(0, s.sparks.length - 90);
      }
    };

    const spawnEnemy = (wave: number) => {
      const s = stateRef.current;
      const edge = Math.floor(Math.random() * 4);
      let x = 0;
      let y = 0;
      if (edge === 0) {
        x = Math.random() * ARENA_W;
        y = 14;
      } else if (edge === 1) {
        x = Math.random() * ARENA_W;
        y = ARENA_H - 14;
      } else if (edge === 2) {
        x = 14;
        y = Math.random() * ARENA_H;
      } else {
        x = ARENA_W - 14;
        y = Math.random() * ARENA_H;
      }

      const roll = Math.random();
      let kind: EnemyKind = 'swarmer';
      if (wave >= 2 && roll > 0.68) kind = 'kiter';
      if (wave >= 3 && roll > 0.85) kind = 'charger';

      const baseHp =
        kind === 'charger'
          ? 4 + Math.floor(wave / 2)
          : kind === 'kiter'
          ? 2 + Math.floor(wave / 3)
          : 1 + Math.floor(wave / 4);

      s.enemies.push({
        id: s.nextId++,
        kind,
        x,
        y,
        vx: 0,
        vy: 0,
        hp: baseHp,
        maxHp: baseHp,
        radius: kind === 'charger' ? 15 : kind === 'kiter' ? 12 : 10,
        cooldown: 1.4 + Math.random() * 1.2,
        chargeTimer: 0,
      });
    };

    const stepSimulation = (dt: number) => {
      const s = stateRef.current;
      const p = s.player;
      s.elapsed += dt;
      const wave = 1 + Math.floor(s.elapsed / 18);

      if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
      if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt);
      if (p.dashBurst > 0) p.dashBurst = Math.max(0, p.dashBurst - dt);
      if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 22);

      // Movement vector
      let ix = 0;
      let iy = 0;
      if (keysRef.current.has('w') || keysRef.current.has('arrowup') || dpadRef.current.up) iy -= 1;
      if (keysRef.current.has('s') || keysRef.current.has('arrowdown') || dpadRef.current.down) iy += 1;
      if (keysRef.current.has('a') || keysRef.current.has('arrowleft') || dpadRef.current.left) ix -= 1;
      if (keysRef.current.has('d') || keysRef.current.has('arrowright') || dpadRef.current.right) ix += 1;

      const mag = Math.hypot(ix, iy);
      if (mag > 0) {
        ix /= mag;
        iy /= mag;
      }

      const speedMult = p.dashBurst > 0 ? 2.6 : 1;
      const targetVx = ix * p.speed * speedMult;
      const targetVy = iy * p.speed * speedMult;
      p.vx += (targetVx - p.vx) * Math.min(1, dt * 14);
      p.vy += (targetVy - p.vy) * Math.min(1, dt * 14);
      p.x = Math.max(18, Math.min(ARENA_W - 18, p.x + p.vx * dt));
      p.y = Math.max(18, Math.min(ARENA_H - 18, p.y + p.vy * dt));

      // Determine aim direction (nearest enemy if touch/keyboard, or pointer if active)
      let aimX = pointerRef.current.x;
      let aimY = pointerRef.current.y;
      if (!pointerRef.current.active && s.enemies.length > 0) {
        let nearest = s.enemies[0];
        let bestDist = Infinity;
        for (const e of s.enemies) {
          const d = Math.hypot(e.x - p.x, e.y - p.y);
          if (d < bestDist) {
            bestDist = d;
            nearest = e;
          }
        }
        aimX = nearest.x;
        aimY = nearest.y;
      }
      p.aimAngle = Math.atan2(aimY - p.y, aimX - p.x);

      // Auto-fire weapon
      p.fireTimer -= dt;
      if (p.fireTimer <= 0 && (s.enemies.length > 0 || pointerRef.current.active)) {
        p.fireTimer = p.fireDelay;
        const count = p.bulletsPerShot;
        const spread = 0.14;
        for (let i = 0; i < count; i += 1) {
          const offset = (i - (count - 1) / 2) * spread;
          const ang = p.aimAngle + offset;
          s.bullets.push({
            x: p.x + Math.cos(ang) * 14,
            y: p.y + Math.sin(ang) * 14,
            vx: Math.cos(ang) * 410,
            vy: Math.sin(ang) * 410,
            fromEnemy: false,
            life: 1.4,
            radius: 4,
          });
        }
      }

      // Enemy spawner
      s.spawnTimer -= dt;
      if (s.spawnTimer <= 0 && s.enemies.length < 22) {
        spawnEnemy(wave);
        if (wave >= 4 && Math.random() < 0.35) spawnEnemy(wave);
        s.spawnTimer = Math.max(0.42, 1.35 - wave * 0.11);
      }

      // Update enemies
      for (const e of s.enemies) {
        const dx = p.x - e.x;
        const dy = p.y - e.y;
        const dist = Math.max(1, Math.hypot(dx, dy));
        const ux = dx / dist;
        const uy = dy / dist;

        if (e.kind === 'swarmer') {
          const spd = 72 + wave * 6;
          e.vx = ux * spd;
          e.vy = uy * spd;
        } else if (e.kind === 'kiter') {
          const desiredDist = 170;
          const radial = dist > desiredDist + 24 ? 1 : dist < desiredDist - 24 ? -0.8 : 0;
          const strafe = 0.65;
          e.vx = (ux * radial - uy * strafe) * 78;
          e.vy = (uy * radial + ux * strafe) * 78;
          e.cooldown -= dt;
          if (e.cooldown <= 0) {
            e.cooldown = Math.max(1.5, 2.4 - wave * 0.08);
            s.bullets.push({
              x: e.x,
              y: e.y,
              vx: ux * 195,
              vy: uy * 195,
              fromEnemy: true,
              life: 2.6,
              radius: 5,
            });
          }
        } else {
          // Charger policy: pause/telegraph then burst
          if (e.chargeTimer > 0) {
            e.chargeTimer -= dt;
          } else {
            e.cooldown -= dt;
            e.vx = ux * 46;
            e.vy = uy * 46;
            if (e.cooldown <= 0) {
              e.cooldown = 2.6;
              e.chargeTimer = 0.52;
              e.vx = ux * 240;
              e.vy = uy * 240;
            }
          }
        }

        e.x = Math.max(e.radius, Math.min(ARENA_W - e.radius, e.x + e.vx * dt));
        e.y = Math.max(e.radius, Math.min(ARENA_H - e.radius, e.y + e.vy * dt));

        // Enemy collision with player
        if (Math.hypot(e.x - p.x, e.y - p.y) < e.radius + 12 && p.invuln <= 0) {
          p.hp -= 1;
          p.invuln = 0.95;
          s.shake = 7;
          spawnSparks(p.x, p.y, '#fb7185', 14);
        }
      }

      // Update bullets
      for (let i = s.bullets.length - 1; i >= 0; i -= 1) {
        const b = s.bullets[i];
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.life -= dt;

        if (
          b.life <= 0 ||
          b.x < -10 ||
          b.x > ARENA_W + 10 ||
          b.y < -10 ||
          b.y > ARENA_H + 10
        ) {
          s.bullets.splice(i, 1);
          continue;
        }

        if (b.fromEnemy) {
          if (Math.hypot(b.x - p.x, b.y - p.y) < b.radius + 11 && p.invuln <= 0) {
            p.hp -= 1;
            p.invuln = 0.95;
            s.shake = 6;
            spawnSparks(p.x, p.y, '#fb7185', 12);
            s.bullets.splice(i, 1);
          }
        } else {
          let hit = false;
          for (let j = s.enemies.length - 1; j >= 0; j -= 1) {
            const e = s.enemies[j];
            if (Math.hypot(b.x - e.x, b.y - e.y) < b.radius + e.radius) {
              e.hp -= 1;
              hit = true;
              spawnSparks(b.x, b.y, '#60a5fa', 5);
              if (e.hp <= 0) {
                s.kills += 1;
                const pts = e.kind === 'charger' ? 75 : e.kind === 'kiter' ? 50 : 25;
                s.score += pts;
                s.gems.push({
                  x: e.x,
                  y: e.y,
                  value: e.kind === 'charger' ? 3 : e.kind === 'kiter' ? 2 : 1,
                });
                spawnSparks(
                  e.x,
                  e.y,
                  e.kind === 'charger' ? '#f59e0b' : e.kind === 'kiter' ? '#a855f7' : '#f43f5e',
                  12
                );
                s.enemies.splice(j, 1);
              }
              break;
            }
          }
          if (hit) s.bullets.splice(i, 1);
        }
      }

      // Update XP gems with pickup magnet
      for (let i = s.gems.length - 1; i >= 0; i -= 1) {
        const g = s.gems[i];
        const dx = p.x - g.x;
        const dy = p.y - g.y;
        const d = Math.hypot(dx, dy);
        if (d < 85 && d > 1) {
          g.x += (dx / d) * 240 * dt;
          g.y += (dy / d) * 240 * dt;
        }
        if (d < 18) {
          s.xp += g.value;
          s.score += g.value * 10;
          s.gems.splice(i, 1);
          if (s.xp >= s.xpToNext) {
            s.xp -= s.xpToNext;
            s.level += 1;
            s.xpToNext = Math.round(s.xpToNext * 1.4 + 3);
            setPhase('levelup');
          }
        }
      }

      // Update sparks
      for (let i = s.sparks.length - 1; i >= 0; i -= 1) {
        const sp = s.sparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.life -= dt;
        if (sp.life <= 0) s.sparks.splice(i, 1);
      }

      // Check Game Over
      if (p.hp <= 0 && !s.submitted) {
        s.submitted = true;
        const finalScore = s.score + Math.round(s.elapsed * 5);
        s.score = finalScore;
        setBestScore((prev) => Math.max(prev, finalScore));
        onScoreSubmit(finalScore, lang === 'id' ? `Wave ${wave}` : `Wave ${wave}`);
        setPhase('gameover');
      }

      hudSyncAccum += dt;
      if (hudSyncAccum >= 0.1 || p.hp <= 0) {
        hudSyncAccum = 0;
        setHud({
          hp: Math.max(0, p.hp),
          maxHp: p.maxHp,
          level: s.level,
          xp: s.xp,
          xpToNext: s.xpToNext,
          score: s.score,
          wave,
          kills: s.kills,
          dashReady: p.dashCooldown <= 0,
        });
      }
    };

    const draw = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const s = stateRef.current;
      const p = s.player;

      ctx.save();
      if (s.shake > 0.2) {
        ctx.translate((Math.random() - 0.5) * s.shake, (Math.random() - 0.5) * s.shake);
      }

      // Arena floor
      ctx.fillStyle = '#0B1020';
      ctx.fillRect(0, 0, ARENA_W, ARENA_H);

      // Subtle tactical grid
      ctx.strokeStyle = 'rgba(51, 65, 85, 0.28)';
      ctx.lineWidth = 1;
      for (let gx = 40; gx < ARENA_W; gx += 40) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, ARENA_H);
        ctx.stroke();
      }
      for (let gy = 40; gy < ARENA_H; gy += 40) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(ARENA_W, gy);
        ctx.stroke();
      }

      // XP Gems
      for (const g of s.gems) {
        ctx.fillStyle = '#34d399';
        ctx.beginPath();
        ctx.moveTo(g.x, g.y - 5);
        ctx.lineTo(g.x + 5, g.y);
        ctx.lineTo(g.x, g.y + 5);
        ctx.lineTo(g.x - 5, g.y);
        ctx.closePath();
        ctx.fill();
      }

      // Sparks
      for (const sp of s.sparks) {
        ctx.globalAlpha = Math.max(0, Math.min(1, sp.life * 3));
        ctx.fillStyle = sp.color;
        ctx.fillRect(sp.x - 2, sp.y - 2, 4, 4);
      }
      ctx.globalAlpha = 1;

      // Enemies
      for (const e of s.enemies) {
        ctx.save();
        ctx.translate(e.x, e.y);
        if (e.kind === 'swarmer') {
          ctx.fillStyle = '#f43f5e';
          ctx.beginPath();
          ctx.moveTo(0, -e.radius);
          ctx.lineTo(e.radius, 0);
          ctx.lineTo(0, e.radius);
          ctx.lineTo(-e.radius, 0);
          ctx.closePath();
          ctx.fill();
        } else if (e.kind === 'kiter') {
          ctx.fillStyle = '#a855f7';
          ctx.beginPath();
          for (let k = 0; k < 6; k += 1) {
            const ang = (Math.PI / 3) * k;
            const rx = Math.cos(ang) * e.radius;
            const ry = Math.sin(ang) * e.radius;
            if (k === 0) ctx.moveTo(rx, ry);
            else ctx.lineTo(rx, ry);
          }
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillStyle = e.chargeTimer > 0 ? '#fde047' : '#f59e0b';
          ctx.fillRect(-e.radius, -e.radius, e.radius * 2, e.radius * 2);
        }
        // Mini HP bar for damaged multi-HP enemies
        if (e.hp < e.maxHp) {
          ctx.fillStyle = 'rgba(15,23,42,0.8)';
          ctx.fillRect(-12, -e.radius - 7, 24, 3);
          ctx.fillStyle = '#22c55e';
          ctx.fillRect(-12, -e.radius - 7, (24 * e.hp) / e.maxHp, 3);
        }
        ctx.restore();
      }

      // Bullets
      for (const b of s.bullets) {
        ctx.fillStyle = b.fromEnemy ? '#f472b6' : '#38bdf8';
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Player
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.aimAngle);
      if (p.invuln > 0 && Math.floor(p.invuln * 16) % 2 === 0) {
        ctx.globalAlpha = 0.45;
      }
      // Dash glow
      if (p.dashBurst > 0) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#3b82f6';
      ctx.beginPath();
      ctx.moveTo(15, 0);
      ctx.lineTo(-10, -10);
      ctx.lineTo(-6, 0);
      ctx.lineTo(-10, 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(2, 0, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.restore();
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      if (phaseRef.current === 'playing' && !arenaPausedRef.current) {
        stepSimulation(dt);
      }
      draw();
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [lang, onScoreSubmit]);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * ARENA_W;
    const y = ((e.clientY - rect.top) / rect.height) * ARENA_H;
    pointerRef.current = { x, y, active: true };
  };

  const setDir = (dir: keyof typeof dpadRef.current, active: boolean) => {
    dpadRef.current[dir] = active;
  };

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      {/* Compact Game HUD */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono font-bold text-rose-600 dark:text-rose-400">
            HP {hud.hp}/{hud.maxHp}
          </span>
          <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">
            Lv.{hud.level} ({hud.xp}/{hud.xpToNext} XP)
          </span>
          <span className="font-mono text-slate-600 dark:text-slate-300">
            Wave {hud.wave}
          </span>
          <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
            {lang === 'id' ? 'Skor' : 'Score'} {hud.score}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`font-mono font-semibold ${
              hud.dashReady
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-slate-400'
            }`}
          >
            {hud.dashReady ? 'Dash Ready' : 'Cooldown'}
          </span>
          <button
            type="button"
            onClick={resetAndStart}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-[#2A3040] text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lang === 'id' ? 'Ulang' : 'Reset'}</span>
          </button>
        </div>
      </div>

      {/* Arena Canvas Container */}
      <div className="relative rounded-2xl overflow-hidden border border-slate-800 bg-[#0B1020] shadow-sm">
        <canvas
          ref={canvasRef}
          width={ARENA_W}
          height={ARENA_H}
          onPointerMove={handlePointerMove}
          onPointerLeave={() => {
            pointerRef.current.active = false;
          }}
          className="w-full h-auto block touch-none select-none cursor-crosshair"
        />

        {phase === 'ready' && (
          <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center text-white">
            <p className="font-mono text-xs text-sky-400 uppercase tracking-wider">
              Action Roguelite · 60fps
            </p>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold">
              {lang === 'id' ? 'Arena Bertahan Neon' : 'Neon Survival Arena'}
            </h2>
            <p className="mt-2 max-w-md text-xs sm:text-sm text-slate-300 leading-relaxed">
              {lang === 'id'
                ? 'Gerak dengan WASD / Panah atau D-Pad, arahkan kursor untuk menembak otomatis, tekan Spasi untuk Dash kebal sesaat, dan kumpulkan kristal XP hijau untuk naik level.'
                : 'Move with WASD / Arrows or D-Pad, aim to auto-fire, press Space for an invulnerable Dash, and collect emerald XP crystals to level up.'}
            </p>
            <button
              type="button"
              onClick={resetAndStart}
              data-testid="arena-start-btn"
              className="mt-5 inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold cursor-pointer"
            >
              <Play className="w-4 h-4" />
              <span>{lang === 'id' ? 'Mulai Bertahan' : 'Start Survival'}</span>
            </button>
          </div>
        )}

        {phase === 'levelup' && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-xs flex flex-col items-center justify-center p-4 sm:p-6 text-white">
            <div className="inline-flex items-center gap-1.5 text-emerald-400 font-mono text-xs font-bold">
              <Sparkles className="w-4 h-4" />
              <span>{lang === 'id' ? `NAIK LEVEL ${hud.level}!` : `LEVEL ${hud.level} UP!`}</span>
            </div>
            <h3 className="mt-1 font-display text-xl font-bold">
              {lang === 'id' ? 'Pilih 1 Peningkatan Taktis' : 'Choose 1 Tactical Upgrade'}
            </h3>
            <div className="mt-4 grid grid-cols-2 gap-2.5 w-full max-w-md">
              <button
                type="button"
                onClick={() => applyUpgrade('fire_rate')}
                className="p-3 rounded-xl bg-slate-900 border border-sky-500/60 hover:bg-slate-800 text-left cursor-pointer"
              >
                <div className="text-xs font-bold text-sky-400">
                  {lang === 'id' ? 'Tembak Cepat' : 'Rapid Fire'}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-300">
                  {lang === 'id' ? '+20% kecepatan tembak' : '+20% attack speed'}
                </div>
              </button>
              <button
                type="button"
                onClick={() => applyUpgrade('multi_shot')}
                className="p-3 rounded-xl bg-slate-900 border border-violet-500/60 hover:bg-slate-800 text-left cursor-pointer"
              >
                <div className="text-xs font-bold text-violet-400">
                  {lang === 'id' ? 'Peluru Ganda' : 'Multi-Shot'}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-300">
                  {lang === 'id' ? '+1 proyektil menyebar' : '+1 spread projectile'}
                </div>
              </button>
              <button
                type="button"
                onClick={() => applyUpgrade('speed')}
                className="p-3 rounded-xl bg-slate-900 border border-amber-500/60 hover:bg-slate-800 text-left cursor-pointer"
              >
                <div className="text-xs font-bold text-amber-400">
                  {lang === 'id' ? 'Sepatu Turbo' : 'Turbo Thruster'}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-300">
                  {lang === 'id' ? '+15% kelincahan gerak' : '+15% movement speed'}
                </div>
              </button>
              <button
                type="button"
                onClick={() => applyUpgrade('medkit')}
                className="p-3 rounded-xl bg-slate-900 border border-emerald-500/60 hover:bg-slate-800 text-left cursor-pointer"
              >
                <div className="text-xs font-bold text-emerald-400">
                  {lang === 'id' ? 'Medkit Darurat' : 'Field Medkit'}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-300">
                  {lang === 'id' ? '+1 Max HP & pulih +2 HP' : '+1 Max HP & heal +2 HP'}
                </div>
              </button>
            </div>
          </div>
        )}

        {phase === 'gameover' && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center text-white">
            <p className="font-mono text-xs text-rose-400 uppercase">
              {lang === 'id' ? 'Pertahanan Tumbang' : 'Arena Overrun'}
            </p>
            <h3 className="mt-1 font-display text-2xl font-bold">
              {lang === 'id' ? 'Skor Akhir:' : 'Final Score:'} {hud.score}
            </h3>
            <p className="mt-1 text-xs text-slate-300 font-mono">
              Wave {hud.wave} · {hud.kills} {lang === 'id' ? 'musuh dikalahkan' : 'enemies defeated'} · Best {bestScore}
            </p>
            <button
              type="button"
              onClick={resetAndStart}
              className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{lang === 'id' ? 'Main Lagi' : 'Play Again'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Mobile & Touch Controls */}
      <div className="flex items-center justify-between gap-4 px-4 py-3 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732]">
        <div className="grid grid-cols-3 gap-1.5 w-36 select-none touch-none">
          <div />
          <button
            type="button"
            aria-label="Move up"
            onPointerDown={() => setDir('up', true)}
            onPointerUp={() => setDir('up', false)}
            onPointerLeave={() => setDir('up', false)}
            className="h-11 rounded-lg bg-slate-100 dark:bg-[#1C212E] border border-slate-200 dark:border-[#2A3040] flex items-center justify-center active:bg-blue-600 active:text-white cursor-pointer"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
          <div />
          <button
            type="button"
            aria-label="Move left"
            onPointerDown={() => setDir('left', true)}
            onPointerUp={() => setDir('left', false)}
            onPointerLeave={() => setDir('left', false)}
            className="h-11 rounded-lg bg-slate-100 dark:bg-[#1C212E] border border-slate-200 dark:border-[#2A3040] flex items-center justify-center active:bg-blue-600 active:text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Move down"
            onPointerDown={() => setDir('down', true)}
            onPointerUp={() => setDir('down', false)}
            onPointerLeave={() => setDir('down', false)}
            className="h-11 rounded-lg bg-slate-100 dark:bg-[#1C212E] border border-slate-200 dark:border-[#2A3040] flex items-center justify-center active:bg-blue-600 active:text-white cursor-pointer"
          >
            <ArrowDown className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Move right"
            onPointerDown={() => setDir('right', true)}
            onPointerUp={() => setDir('right', false)}
            onPointerLeave={() => setDir('right', false)}
            className="h-11 rounded-lg bg-slate-100 dark:bg-[#1C212E] border border-slate-200 dark:border-[#2A3040] flex items-center justify-center active:bg-blue-600 active:text-white cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 hidden sm:block text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
            <Shield className="w-3.5 h-3.5 text-blue-500" />
            <span>{lang === 'id' ? 'Tipe Musuh' : 'Enemy Classes'}</span>
          </div>
          <p className="mt-1">
            {lang === 'id'
              ? 'Merah: Pengejar Cepat · Ungu: Penembak Jarak Jauh · Kuning: Penggempur Lapis Baja.'
              : 'Rose: Fast Swarmer · Violet: Ranged Kiter · Amber: Armored Charger.'}
          </p>
        </div>

        <button
          type="button"
          onClick={triggerDash}
          disabled={!hud.dashReady || phase !== 'playing'}
          className="min-h-[52px] px-5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-45 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed shrink-0"
        >
          <Zap className="w-4 h-4" />
          <span>DASH</span>
        </button>
      </div>
    </div>
  );
}

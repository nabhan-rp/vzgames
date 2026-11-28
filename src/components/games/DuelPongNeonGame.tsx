import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { useGamePaused } from '../../context/GamePauseContext';
import type { Language } from '../../types/games';
import { useMultiplayerRoom } from '../../hooks/useMultiplayerRoom';
import type { PongRoomState } from '../../utils/multiplayerEngine';
import { MultiplayerRoomBar, type PlayMode } from './MultiplayerRoomBar';

interface DuelPongNeonGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

const W = 640;
const H = 380;
const PADDLE_H = 74;
const PADDLE_W = 12;
const WIN_SCORE = 7;

export function DuelPongNeonGame({ lang, onScoreSubmit }: DuelPongNeonGameProps) {
  const arenaPaused = useGamePaused();
  const arenaPausedRef = useRef(arenaPaused);
  arenaPausedRef.current = arenaPaused;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<PlayMode>('bot');
  const [running, setRunning] = useState(false);
  const [scores, setScores] = useState<{ 1: number; 2: number }>({ 1: 0, 2: 0 });
  const [winner, setWinner] = useState<1 | 2 | null>(null);

  const keysRef = useRef<Set<string>>(new Set());
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const runningRef = useRef(running);
  runningRef.current = running;

  const gameRef = useRef({
    p1Y: H / 2 - PADDLE_H / 2,
    p2Y: H / 2 - PADDLE_H / 2,
    ballX: W / 2,
    ballY: H / 2,
    ballVx: 270,
    ballVy: 135,
    s1: 0,
    s2: 0,
    rally: 0,
    syncTimer: 0,
  });

  const mp = useMultiplayerRoom<PongRoomState>('duel-pong-neon', (payload, fromSeat) => {
    const g = gameRef.current;
    if (fromSeat === 2 && typeof payload.p2Y === 'number') {
      g.p2Y = Math.max(8, Math.min(H - PADDLE_H - 8, payload.p2Y));
    }
    if (fromSeat === 1) {
      if (typeof payload.p1Y === 'number') g.p1Y = payload.p1Y;
      if (typeof payload.ballX === 'number') g.ballX = payload.ballX;
      if (typeof payload.ballY === 'number') g.ballY = payload.ballY;
      if (typeof payload.s1 === 'number' && typeof payload.s2 === 'number') {
        g.s1 = payload.s1;
        g.s2 = payload.s2;
        setScores({ 1: g.s1, 2: g.s2 });
      }
      if (payload.running === true && !runningRef.current) {
        setRunning(true);
      }
    }
  });

  const mpRef = useRef(mp);
  mpRef.current = mp;

  // Sync authoritative winner/scores from WebSocket room state
  useEffect(() => {
    if (mode !== 'online2p' || !mp.remoteState) return;
    gameRef.current.s1 = mp.remoteState.scores[1];
    gameRef.current.s2 = mp.remoteState.scores[2];
    setScores(mp.remoteState.scores);
    setWinner(mp.remoteState.winner);
    if (mp.remoteState.winner !== null) {
      setRunning(false);
    }
  }, [mode, mp.remoteState]);

  const resetBall = (toward: 1 | -1) => {
    const g = gameRef.current;
    g.ballX = W / 2;
    g.ballY = H / 2;
    const angle = (Math.random() - 0.5) * 0.7;
    g.ballVx = Math.cos(angle) * 285 * toward;
    g.ballVy = Math.sin(angle) * 285;
  };

  const startMatch = useCallback(() => {
    const g = gameRef.current;
    g.p1Y = H / 2 - PADDLE_H / 2;
    g.p2Y = H / 2 - PADDLE_H / 2;
    g.s1 = 0;
    g.s2 = 0;
    g.rally = 0;
    resetBall(Math.random() > 0.5 ? 1 : -1);
    setScores({ 1: 0, 2: 0 });
    setWinner(null);
    setRunning(true);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'w', 's'].includes(k) && runningRef.current) {
        e.preventDefault();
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
  }, []);

  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const step = (dt: number) => {
      const g = gameRef.current;
      const curMode = modeRef.current;
      const net = mpRef.current;
      const paddleSpeed = 340;

      // Local input handling
      const p1Up = keysRef.current.has('w') || (curMode === 'bot' && keysRef.current.has('arrowup'));
      const p1Down = keysRef.current.has('s') || (curMode === 'bot' && keysRef.current.has('arrowdown'));
      const p2Up = keysRef.current.has('arrowup') || (curMode === 'online2p' && net.seat === 2 && keysRef.current.has('w'));
      const p2Down = keysRef.current.has('arrowdown') || (curMode === 'online2p' && net.seat === 2 && keysRef.current.has('s'));

      if (curMode !== 'online2p' || net.seat === 1) {
        if (p1Up) g.p1Y -= paddleSpeed * dt;
        if (p1Down) g.p1Y += paddleSpeed * dt;
        g.p1Y = Math.max(8, Math.min(H - PADDLE_H - 8, g.p1Y));
      }

      if (curMode === 'local2p') {
        if (p2Up) g.p2Y -= paddleSpeed * dt;
        if (p2Down) g.p2Y += paddleSpeed * dt;
        g.p2Y = Math.max(8, Math.min(H - PADDLE_H - 8, g.p2Y));
      } else if (curMode === 'bot') {
        const targetY = g.ballY - PADDLE_H / 2;
        const diff = targetY - g.p2Y;
        const maxBotStep = 235 * dt;
        g.p2Y += Math.max(-maxBotStep, Math.min(maxBotStep, diff));
        g.p2Y = Math.max(8, Math.min(H - PADDLE_H - 8, g.p2Y));
      } else if (curMode === 'online2p' && net.seat === 2) {
        if (p2Up) g.p2Y -= paddleSpeed * dt;
        if (p2Down) g.p2Y += paddleSpeed * dt;
        g.p2Y = Math.max(8, Math.min(H - PADDLE_H - 8, g.p2Y));
        g.syncTimer += dt;
        if (g.syncTimer >= 0.04) {
          g.syncTimer = 0;
          net.sendSync({ p2Y: Math.round(g.p2Y) });
        }
        return; // Guest renders host-synced ball
      }

      // Physics (Solo, Local 2P, or Online Host Seat 1)
      g.ballX += g.ballVx * dt;
      g.ballY += g.ballVy * dt;

      if (g.ballY <= 9) {
        g.ballY = 9;
        g.ballVy = Math.abs(g.ballVy);
      } else if (g.ballY >= H - 9) {
        g.ballY = H - 9;
        g.ballVy = -Math.abs(g.ballVy);
      }

      // Left paddle collision
      if (
        g.ballVx < 0 &&
        g.ballX - 8 <= 22 + PADDLE_W &&
        g.ballX + 8 >= 22 &&
        g.ballY >= g.p1Y - 6 &&
        g.ballY <= g.p1Y + PADDLE_H + 6
      ) {
        const rel = (g.ballY - (g.p1Y + PADDLE_H / 2)) / (PADDLE_H / 2);
        const speed = Math.min(540, Math.hypot(g.ballVx, g.ballVy) * 1.06);
        const ang = rel * 0.85;
        g.ballVx = Math.cos(ang) * speed;
        g.ballVy = Math.sin(ang) * speed;
        g.ballX = 22 + PADDLE_W + 9;
        g.rally += 1;
      }

      // Right paddle collision
      if (
        g.ballVx > 0 &&
        g.ballX + 8 >= W - 22 - PADDLE_W &&
        g.ballX - 8 <= W - 22 &&
        g.ballY >= g.p2Y - 6 &&
        g.ballY <= g.p2Y + PADDLE_H + 6
      ) {
        const rel = (g.ballY - (g.p2Y + PADDLE_H / 2)) / (PADDLE_H / 2);
        const speed = Math.min(540, Math.hypot(g.ballVx, g.ballVy) * 1.06);
        const ang = rel * 0.85;
        g.ballVx = -Math.cos(ang) * speed;
        g.ballVy = Math.sin(ang) * speed;
        g.ballX = W - 22 - PADDLE_W - 9;
        g.rally += 1;
      }

      // Scoring
      if (g.ballX < 0 || g.ballX > W) {
        const scorer: 1 | 2 = g.ballX > W ? 1 : 2;
        g.s1 += scorer === 1 ? 1 : 0;
        g.s2 += scorer === 2 ? 1 : 0;
        setScores({ 1: g.s1, 2: g.s2 });
        if (curMode === 'online2p' && net.seat === 1) {
          net.sendMove({ scorer });
        }
        if (g.s1 >= WIN_SCORE || g.s2 >= WIN_SCORE) {
          const winSeat: 1 | 2 = g.s1 >= WIN_SCORE ? 1 : 2;
          setWinner(winSeat);
          setRunning(false);
          if (curMode === 'bot' && winSeat === 1) {
            onScoreSubmit(g.s1 * 100 + g.rally * 15, `${g.s1}-${g.s2}`);
          }
        } else {
          resetBall(scorer === 1 ? -1 : 1);
        }
      }

      if (curMode === 'online2p' && net.seat === 1) {
        g.syncTimer += dt;
        if (g.syncTimer >= 0.04) {
          g.syncTimer = 0;
          net.sendSync({
            p1Y: Math.round(g.p1Y),
            ballX: Math.round(g.ballX),
            ballY: Math.round(g.ballY),
            s1: g.s1,
            s2: g.s2,
            running: true,
          });
        }
      }
    };

    const draw = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const g = gameRef.current;

      ctx.fillStyle = '#090D16';
      ctx.fillRect(0, 0, W, H);

      // Center dashed line
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(W / 2, 10);
      ctx.lineTo(W / 2, H - 10);
      ctx.stroke();
      ctx.setLineDash([]);

      // Big score watermark
      ctx.fillStyle = 'rgba(226, 232, 240, 0.14)';
      ctx.font = 'bold 56px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(String(g.s1), W / 2 - 70, 74);
      ctx.fillText(String(g.s2), W / 2 + 70, 74);

      // Paddles
      ctx.fillStyle = '#3b82f6';
      ctx.fillRect(22, g.p1Y, PADDLE_W, PADDLE_H);
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(W - 22 - PADDLE_W, g.p2Y, PADDLE_W, PADDLE_H);

      // Ball
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(g.ballX, g.ballY, 8, 0, Math.PI * 2);
      ctx.fill();
    };

    const loop = (now: number) => {
      const dt = Math.min(0.04, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      if (runningRef.current && !arenaPausedRef.current) step(dt);
      draw();
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [onScoreSubmit]);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * W;
    const y = ((e.clientY - rect.top) / rect.height) * H - PADDLE_H / 2;
    const clamped = Math.max(8, Math.min(H - PADDLE_H - 8, y));

    if (mode === 'bot') {
      gameRef.current.p1Y = clamped;
    } else if (mode === 'local2p') {
      if (x < W / 2) gameRef.current.p1Y = clamped;
      else gameRef.current.p2Y = clamped;
    } else if (mode === 'online2p') {
      if (mp.seat === 1) gameRef.current.p1Y = clamped;
      else if (mp.seat === 2) gameRef.current.p2Y = clamped;
    }
  };

  const canStartOnline = mode !== 'online2p' || (mp.players.length === 2 && mp.seat === 1);

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={lang}
        mode={mode}
        onSelectMode={(m) => {
          setMode(m);
          setRunning(false);
          setWinner(null);
          setScores({ 1: 0, 2: 0 });
        }}
        roomCode={mp.roomCode}
        seat={mp.seat}
        players={mp.players}
        connecting={mp.connecting}
        error={mp.error}
        onCreateRoom={(name) => mp.createRoom(name)}
        onJoinRoom={(code, name) => mp.joinRoom(code, name)}
        onRematch={() => {
          mp.requestRematch();
          startMatch();
        }}
        onLeaveRoom={mp.leaveRoom}
      />

      <div className="relative rounded-2xl overflow-hidden border border-slate-800 bg-[#090D16]">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onPointerMove={handlePointerMove}
          onPointerDown={handlePointerMove}
          className="w-full h-auto block touch-none select-none cursor-ns-resize"
        />

        {!running && (
          <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center text-white">
            <h2 className="font-display text-2xl font-bold">
              {winner
                ? lang === 'id'
                  ? `P${winner} Memenangkan Laga (${scores[1]}–${scores[2]})!`
                  : `P${winner} Wins the Match (${scores[1]}–${scores[2]})!`
                : lang === 'id'
                ? 'Tenis Neon 2P'
                : 'Neon Pong 2P'}
            </h2>
            <p className="mt-2 max-w-md text-xs text-slate-300">
              {mode === 'local2p'
                ? lang === 'id'
                  ? 'P1 Biru: W/S atau geser sisi kiri layar · P2 Merah: ↑/↓ atau geser sisi kanan layar.'
                  : 'P1 Blue: W/S or drag left side · P2 Rose: ↑/↓ or drag right side.'
                : mode === 'online2p'
                ? lang === 'id'
                  ? 'Buat/gabung room dulu. Saat 2/2 terhubung, Host (P1) memulai pertandingan!'
                  : 'Join a room first. Once 2/2 connected, Host (P1) starts the match!'
                : lang === 'id'
                ? 'Gerakkan raket Biru dengan W/S, Panah, atau sentuhan jari. Pertama meraih 7 poin menang!'
                : 'Move Blue paddle with W/S, Arrows, or touch drag. First to 7 points wins!'}
            </p>
            <button
              type="button"
              disabled={!canStartOnline}
              onClick={startMatch}
              className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-45 text-white text-sm font-bold cursor-pointer disabled:cursor-not-allowed"
            >
              {winner ? <RotateCcw className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>
                {mode === 'online2p' && mp.players.length < 2
                  ? lang === 'id'
                    ? 'Menunggu Pemain 2...'
                    : 'Waiting for Player 2...'
                  : mode === 'online2p' && mp.seat === 2
                  ? lang === 'id'
                    ? 'Menunggu Host (P1) Mulai...'
                    : 'Waiting for Host (P1)...'
                  : winner
                  ? lang === 'id'
                    ? 'Main Lagi'
                    : 'Play Again'
                  : lang === 'id'
                  ? 'Mulai Pertandingan'
                  : 'Start Match'}
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

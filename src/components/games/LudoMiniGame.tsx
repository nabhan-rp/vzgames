import { useEffect, useState } from 'react';
import { Dices, RotateCcw } from 'lucide-react';
import type { Language } from '../../types/games';
import { useMultiplayerRoom } from '../../hooks/useMultiplayerRoom';
import {
  LUDO_FINISH_POS,
  LUDO_SAFE_GLOBAL_INDICES,
  LUDO_TRACK_LEN,
  applyLudoTokenMove,
  createLudoMiniState,
  getLudoLegalTokenIndices,
  ludoGlobalTile,
  rollLudoDice,
  type LudoMiniState,
  type PlayerSeat,
} from '../../utils/multiplayerEngine';
import { MultiplayerRoomBar, type PlayMode } from './MultiplayerRoomBar';

interface LudoMiniGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

// Map 28 perimeter track indices onto an 8x8 square border (top 0..7, right 8..13, bottom 14..21, left 22..27)
const TRACK_COORDS: [number, number][] = [
  [0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [0, 7],
  [1, 7], [2, 7], [3, 7], [4, 7], [5, 7], [6, 7],
  [7, 7], [7, 6], [7, 5], [7, 4], [7, 3], [7, 2], [7, 1], [7, 0],
  [6, 0], [5, 0], [4, 0], [3, 0], [2, 0], [1, 0],
];

const COORD_TO_TRACK = new Map<string, number>(
  TRACK_COORDS.map(([r, c], idx) => [`${r},${c}`, idx])
);

export function LudoMiniGame({ lang, onScoreSubmit }: LudoMiniGameProps) {
  const [mode, setMode] = useState<PlayMode>('bot');
  const [localState, setLocalState] = useState<LudoMiniState>(() => createLudoMiniState());
  const [submitted, setSubmitted] = useState(false);

  const mp = useMultiplayerRoom<LudoMiniState>('ludo-mini-nusantara');
  const state = mode === 'online2p' && mp.remoteState ? mp.remoteState : localState;

  // Bot AI turn handling
  useEffect(() => {
    if (mode !== 'bot' || localState.winner !== null || localState.turn !== 2) return;
    const timer = setTimeout(() => {
      if (localState.phase === 'roll') {
        const rolled = rollLudoDice(localState, 2);
        if (rolled) setLocalState(rolled);
      } else if (localState.dice) {
        const legal = getLudoLegalTokenIndices(localState, 2, localState.dice);
        if (legal.length > 0) {
          // Prefer moving the furthest token or bringing out from base
          const chosen = legal.sort((a, b) => localState.tokens[2][b] - localState.tokens[2][a])[0];
          const moved = applyLudoTokenMove(localState, 2, chosen);
          if (moved) setLocalState(moved);
        }
      }
    }, 550);
    return () => clearTimeout(timer);
  }, [localState, mode]);

  useEffect(() => {
    if (state.winner === null || submitted) return;
    if (
      (mode === 'bot' && state.winner === 1) ||
      (mode === 'online2p' && state.winner === mp.seat)
    ) {
      setSubmitted(true);
      onScoreSubmit(900, lang === 'id' ? 'Juara Ludo' : 'Ludo Champion');
    }
  }, [lang, mode, mp.seat, onScoreSubmit, state.winner, submitted]);

  const resetLocal = () => {
    setLocalState(createLudoMiniState());
    setSubmitted(false);
  };

  const isOnlineWaiting = mode === 'online2p' && (!mp.roomCode || mp.players.length < 2);
  const myTurn =
    state.winner === null &&
    (mode === 'local2p' ||
      (mode === 'bot' && state.turn === 1) ||
      (mode === 'online2p' && !isOnlineWaiting && mp.seat === state.turn));

  const legalIndices =
    state.phase === 'choose' && state.dice
      ? getLudoLegalTokenIndices(state, state.turn, state.dice)
      : [];

  const handleRoll = () => {
    if (!myTurn || state.phase !== 'roll') return;
    if (mode === 'online2p') {
      mp.sendMove({ type: 'roll' });
      return;
    }
    const next = rollLudoDice(localState, localState.turn);
    if (next) setLocalState(next);
  };

  const handlePickToken = (tokenIdx: number) => {
    if (!myTurn || state.phase !== 'choose' || !legalIndices.includes(tokenIdx)) return;
    if (mode === 'online2p') {
      mp.sendMove({ type: 'move', tokenIdx });
      return;
    }
    const next = applyLudoTokenMove(localState, localState.turn, tokenIdx);
    if (next) setLocalState(next);
  };

  const renderTrackTokens = (trackIdx: number) => {
    const badges: { seat: PlayerSeat; idx: number }[] = [];
    for (const seat of [1, 2] as PlayerSeat[]) {
      state.tokens[seat].forEach((prog, idx) => {
        if (ludoGlobalTile(seat, prog) === trackIdx) {
          badges.push({ seat, idx });
        }
      });
    }
    return badges;
  };

  const describePos = (prog: number) => {
    if (prog === -1) return lang === 'id' ? 'Markas (perlu 6)' : 'Base (needs 6)';
    if (prog >= LUDO_FINISH_POS) return lang === 'id' ? 'FINISH!' : 'HOME!';
    if (prog >= LUDO_TRACK_LEN) {
      return lang === 'id' ? `Jalur Akhir ${prog - LUDO_TRACK_LEN + 1}/4` : `Home Stretch ${prog - LUDO_TRACK_LEN + 1}/4`;
    }
    return `${lang === 'id' ? 'Langkah' : 'Step'} ${prog + 1}/${LUDO_TRACK_LEN}`;
  };

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={lang}
        mode={mode}
        onSelectMode={(m) => {
          setMode(m);
          resetLocal();
        }}
        roomCode={mp.roomCode}
        seat={mp.seat}
        players={mp.players}
        connecting={mp.connecting}
        error={mp.error}
        onCreateRoom={(name) => mp.createRoom(name)}
        onJoinRoom={(code, name) => mp.joinRoom(code, name)}
        onRematch={() => mp.requestRematch()}
        onLeaveRoom={mp.leaveRoom}
      />

      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] text-xs">
        <div className="flex items-center gap-3 font-mono">
          <span className="font-bold text-blue-600 dark:text-blue-400">
            P1: {state.tokens[1].filter((p) => p === LUDO_FINISH_POS).length}/2
          </span>
          <span className="text-slate-400">vs</span>
          <span className="font-bold text-rose-600 dark:text-rose-400">
            {mode === 'bot' ? 'Bot' : 'P2'}: {state.tokens[2].filter((p) => p === LUDO_FINISH_POS).length}/2
          </span>
          {state.dice && (
            <span className="text-slate-600 dark:text-slate-300">
              · Dadu: <strong>{state.dice}</strong>
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!myTurn || state.phase !== 'roll'}
            onClick={handleRoll}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-45 text-white font-bold cursor-pointer disabled:cursor-not-allowed"
          >
            <Dices className="w-4 h-4" />
            <span>
              {state.winner
                ? `P${state.winner} Menang!`
                : state.phase === 'choose'
                ? lang === 'id'
                  ? `Pilih Pion P${state.turn}`
                  : `Pick P${state.turn} Token`
                : lang === 'id'
                ? `Lempar Dadu (P${state.turn})`
                : `Roll Dice (P${state.turn})`}
            </span>
          </button>

          {mode !== 'online2p' && (
            <button
              type="button"
              onClick={resetLocal}
              className="min-h-[40px] inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-[#2A3040] text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Board + Token Selector */}
      <div className="grid grid-cols-1 md:grid-cols-[1.15fr_0.85fr] gap-4 items-start">
        {/* 8x8 Ludo Loop Grid */}
        <div className="p-3 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732]">
          <div className="grid grid-cols-8 gap-1 aspect-square max-w-[380px] mx-auto">
            {Array.from({ length: 64 }, (_, flatIdx) => {
              const r = Math.floor(flatIdx / 8);
              const c = flatIdx % 8;
              const trackIdx = COORD_TO_TRACK.get(`${r},${c}`);

              if (trackIdx === undefined) {
                // Center home diamond indicator
                const isCenter = (r === 3 || r === 4) && (c === 3 || c === 4);
                return (
                  <div
                    key={flatIdx}
                    className={`rounded-md flex items-center justify-center text-[10px] font-mono ${
                      isCenter
                        ? 'bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 text-amber-700 dark:text-amber-300 font-bold'
                        : 'bg-transparent'
                    }`}
                  >
                    {r === 3 && c === 3 ? 'LU' : r === 3 && c === 4 ? 'DO' : isCenter ? '★' : ''}
                  </div>
                );
              }

              const isSafe = LUDO_SAFE_GLOBAL_INDICES.has(trackIdx);
              const tokensHere = renderTrackTokens(trackIdx);
              return (
                <div
                  key={flatIdx}
                  className={`relative rounded-md border flex items-center justify-center gap-0.5 text-[10px] font-mono ${
                    trackIdx === 0
                      ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-300 dark:border-blue-800'
                      : trackIdx === 14
                      ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800'
                      : isSafe
                      ? 'bg-amber-50 dark:bg-amber-950/35 border-amber-300 dark:border-amber-800'
                      : 'bg-slate-50 dark:bg-[#181C26] border-slate-200 dark:border-[#262C3B]'
                  }`}
                >
                  {tokensHere.length === 0 && isSafe && (
                    <span className="text-amber-500">★</span>
                  )}
                  {tokensHere.map((tk) => (
                    <span
                      key={`${tk.seat}-${tk.idx}`}
                      className={`w-4 h-4 rounded-full text-white text-[9px] font-bold flex items-center justify-center shadow-xs ${
                        tk.seat === 1 ? 'bg-blue-600' : 'bg-rose-600'
                      }`}
                    >
                      {tk.idx + 1}
                    </span>
                  ))}
                </div>
              );
            })}
          </div>
        </div>

        {/* Interactive Token Controls */}
        <div className="p-4 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
          <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white">
            {lang === 'id' ? 'Status & Pilih Pion' : 'Tokens & Move Selector'}
          </h3>

          {([1, 2] as PlayerSeat[]).map((seat) => (
            <div key={seat} className="space-y-2">
              <div
                className={`text-xs font-bold font-mono ${
                  seat === 1 ? 'text-blue-600 dark:text-blue-400' : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {seat === 1 ? 'P1 (Biru)' : mode === 'bot' ? 'Bot AI (Merah)' : 'P2 (Merah)'}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {state.tokens[seat].map((prog, idx) => {
                  const selectable =
                    myTurn &&
                    state.turn === seat &&
                    state.phase === 'choose' &&
                    legalIndices.includes(idx);
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={!selectable}
                      onClick={() => handlePickToken(idx)}
                      className={`p-2.5 rounded-xl border text-left text-xs transition-all cursor-pointer disabled:cursor-default ${
                        selectable
                          ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-500 ring-2 ring-blue-400/50 hover:scale-[1.02]'
                          : 'bg-slate-50 dark:bg-[#181C26] border-slate-200 dark:border-[#262C3B] opacity-85'
                      }`}
                    >
                      <div className="font-bold text-slate-900 dark:text-white">
                        {lang === 'id' ? `Pion #${idx + 1}` : `Token #${idx + 1}`}
                      </div>
                      <div className="mt-0.5 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                        {describePos(prog)}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            {lang === 'id'
              ? 'Keluar dari markas membutuhkan dadu 6. Petak ★ aman dari tangkapan lawan. Bawa kedua pion ke FINISH untuk menang!'
              : 'Roll a 6 to exit base. ★ squares protect tokens from capture. Bring both tokens HOME to win!'}
          </p>
        </div>
      </div>
    </div>
  );
}

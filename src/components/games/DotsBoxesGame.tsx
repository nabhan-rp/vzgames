import { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { Language } from '../../types/games';
import { useMultiplayerRoom } from '../../hooks/useMultiplayerRoom';
import {
  DB_BOXES,
  applyDotsBoxesEdge,
  chooseDotsBoxesBotMove,
  createDotsBoxesState,
  type DotsBoxesState,
} from '../../utils/multiplayerEngine';
import { MultiplayerRoomBar, type PlayMode } from './MultiplayerRoomBar';

interface DotsBoxesGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

export function DotsBoxesGame({ lang, onScoreSubmit }: DotsBoxesGameProps) {
  const [mode, setMode] = useState<PlayMode>('bot');
  const [localState, setLocalState] = useState<DotsBoxesState>(() => createDotsBoxesState());
  const [scoreSubmitted, setScoreSubmitted] = useState(false);

  const mp = useMultiplayerRoom<DotsBoxesState>('dots-and-boxes');
  const state = mode === 'online2p' && mp.remoteState ? mp.remoteState : localState;

  // Bot turn loop when Bot owns extra turns in vs Bot mode
  useEffect(() => {
    if (mode !== 'bot' || localState.winner !== null || localState.turn !== 2) return;
    const timer = setTimeout(() => {
      const move = chooseDotsBoxesBotMove(localState);
      if (move) {
        const next = applyDotsBoxesEdge(localState, move.kind, move.r, move.c, 2);
        if (next) setLocalState(next);
      }
    }, 320);
    return () => clearTimeout(timer);
  }, [localState, mode]);

  useEffect(() => {
    if (state.winner === null || scoreSubmitted) return;
    if (
      (mode === 'bot' && state.winner === 1) ||
      (mode === 'online2p' && state.winner === mp.seat)
    ) {
      setScoreSubmitted(true);
      const myBoxes = mode === 'online2p' && mp.seat === 2 ? state.scores[2] : state.scores[1];
      onScoreSubmit(myBoxes * 80, `${myBoxes} Kotak`);
    }
  }, [mode, mp.seat, onScoreSubmit, scoreSubmitted, state.scores, state.winner]);

  const resetLocal = () => {
    setLocalState(createDotsBoxesState());
    setScoreSubmitted(false);
  };

  const isOnlineWaiting = mode === 'online2p' && (!mp.roomCode || mp.players.length < 2);
  const canMove =
    state.winner === null &&
    (mode === 'local2p' ||
      (mode === 'bot' && state.turn === 1) ||
      (mode === 'online2p' && !isOnlineWaiting && mp.seat === state.turn));

  const handleEdgeClick = (kind: 'h' | 'v', r: number, c: number) => {
    if (!canMove) return;
    if (mode === 'online2p') {
      mp.sendMove({ kind, r, c });
      return;
    }
    const next = applyDotsBoxesEdge(localState, kind, r, c, localState.turn);
    if (next) setLocalState(next);
  };

  return (
    <div className="max-w-xl mx-auto space-y-4">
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

      {/* Scoreboard Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] text-xs">
        <div className="flex items-center gap-4 font-mono">
          <span
            className={`font-bold ${
              state.turn === 1 && !state.winner ? 'underline underline-offset-4' : ''
            } text-blue-600 dark:text-blue-400`}
          >
            P1: {state.scores[1]}
          </span>
          <span className="text-slate-400">vs</span>
          <span
            className={`font-bold ${
              state.turn === 2 && !state.winner ? 'underline underline-offset-4' : ''
            } text-rose-600 dark:text-rose-400`}
          >
            {mode === 'bot' ? 'Bot' : 'P2'}: {state.scores[2]}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="font-semibold text-slate-700 dark:text-slate-200">
            {state.winner === 'draw'
              ? lang === 'id'
                ? 'Seri 8–8!'
                : '8–8 Draw!'
              : state.winner
              ? lang === 'id'
                ? `P${state.winner} Menang!`
                : `P${state.winner} Wins!`
              : isOnlineWaiting
              ? lang === 'id'
                ? 'Menunggu P2...'
                : 'Waiting for P2...'
              : lang === 'id'
              ? `Giliran P${state.turn}`
              : `P${state.turn}'s Turn`}
          </span>

          {mode !== 'online2p' && (
            <button
              type="button"
              onClick={resetLocal}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-[#2A3040] text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{lang === 'id' ? 'Ulang' : 'Reset'}</span>
            </button>
          )}
        </div>
      </div>

      {/* 5x5 Dots / 4x4 Boxes Interactive Board */}
      <div className="p-5 sm:p-7 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] flex justify-center">
        <div className="w-full max-w-[360px] select-none">
          {Array.from({ length: DB_BOXES * 2 + 1 }, (_, gridRow) => {
            const isDotRow = gridRow % 2 === 0;
            const r = Math.floor(gridRow / 2);
            return (
              <div key={gridRow} className="flex items-center justify-between">
                {Array.from({ length: DB_BOXES * 2 + 1 }, (_, gridCol) => {
                  const isDotCol = gridCol % 2 === 0;
                  const c = Math.floor(gridCol / 2);

                  if (isDotRow && isDotCol) {
                    return (
                      <div
                        key={gridCol}
                        className="w-3.5 h-3.5 rounded-full bg-slate-800 dark:bg-slate-200 shrink-0"
                      />
                    );
                  }

                  if (isDotRow && !isDotCol) {
                    const owner = state.hEdges[r][c];
                    const isLast =
                      state.lastEdge?.kind === 'h' &&
                      state.lastEdge.r === r &&
                      state.lastEdge.c === c;
                    return (
                      <button
                        key={gridCol}
                        type="button"
                        disabled={!canMove || owner !== 0}
                        onClick={() => handleEdgeClick('h', r, c)}
                        aria-label={`Horizontal edge ${r},${c}`}
                        className="flex-1 h-7 flex items-center justify-center group cursor-pointer disabled:cursor-default"
                      >
                        <span
                          className={`w-full h-2 rounded-full transition-colors ${
                            owner === 1
                              ? 'bg-blue-600'
                              : owner === 2
                              ? 'bg-rose-500'
                              : 'bg-slate-200 dark:bg-[#232938] group-hover:bg-blue-400/70'
                          } ${isLast ? 'ring-2 ring-amber-400' : ''}`}
                        />
                      </button>
                    );
                  }

                  if (!isDotRow && isDotCol) {
                    const owner = state.vEdges[r][c];
                    const isLast =
                      state.lastEdge?.kind === 'v' &&
                      state.lastEdge.r === r &&
                      state.lastEdge.c === c;
                    return (
                      <button
                        key={gridCol}
                        type="button"
                        disabled={!canMove || owner !== 0}
                        onClick={() => handleEdgeClick('v', r, c)}
                        aria-label={`Vertical edge ${r},${c}`}
                        className="w-3.5 h-12 sm:h-14 flex items-center justify-center group cursor-pointer disabled:cursor-default shrink-0"
                      >
                        <span
                          className={`h-full w-2 rounded-full transition-colors ${
                            owner === 1
                              ? 'bg-blue-600'
                              : owner === 2
                              ? 'bg-rose-500'
                              : 'bg-slate-200 dark:bg-[#232938] group-hover:bg-blue-400/70'
                          } ${isLast ? 'ring-2 ring-amber-400' : ''}`}
                        />
                      </button>
                    );
                  }

                  // Box cell interior
                  const boxOwner = state.boxes[r][c];
                  return (
                    <div
                      key={gridCol}
                      className={`flex-1 h-12 sm:h-14 mx-1 rounded-lg flex items-center justify-center font-mono text-xs font-bold transition-colors ${
                        boxOwner === 1
                          ? 'bg-blue-100 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                          : boxOwner === 2
                          ? 'bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
                          : 'bg-transparent'
                      }`}
                    >
                      {boxOwner === 1 ? 'P1' : boxOwner === 2 ? (mode === 'bot' ? 'AI' : 'P2') : ''}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      <p className="text-center text-xs text-slate-500 dark:text-slate-400">
        {lang === 'id'
          ? 'Ketuk garis abu-abu di antara dua titik. Menutup sisi ke-4 sebuah kotak memberi +1 poin dan giliran tambahan!'
          : 'Tap any grey edge between dots. Closing the 4th side of a box scores +1 point and grants an extra turn!'}
      </p>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { Language } from '../../types/games';
import { useMultiplayerRoom } from '../../hooks/useMultiplayerRoom';
import {
  applyTttMove,
  chooseTttBotMove,
  createTttState,
  type TttState,
} from '../../utils/multiplayerEngine';
import { MultiplayerRoomBar, type PlayMode } from './MultiplayerRoomBar';

interface TicTacToeDuelGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

export function TicTacToeDuelGame({ lang, onScoreSubmit }: TicTacToeDuelGameProps) {
  const [mode, setMode] = useState<PlayMode>('bot');
  const [boardSize, setBoardSize] = useState<3 | 5>(3);
  const [localState, setLocalState] = useState<TttState>(() => createTttState(3));
  const [submittedKey, setSubmittedKey] = useState<string>('');

  const mp = useMultiplayerRoom<TttState>('tic-tac-toe-duel');
  const activeState: TttState =
    mode === 'online2p' && mp.remoteState ? mp.remoteState : localState;

  const winSet = new Set(activeState.winLine);

  const resetLocal = (nextSize: 3 | 5 = boardSize) => {
    setBoardSize(nextSize);
    setLocalState(createTttState(nextSize));
    setSubmittedKey('');
  };

  // Report score once on player win in bot/online mode
  useEffect(() => {
    if (activeState.winner === null) return;
    const key = `${mode}-${activeState.moves}-${activeState.winner}`;
    if (key === submittedKey) return;
    if (
      (mode === 'bot' && activeState.winner === 1) ||
      (mode === 'online2p' && activeState.winner === mp.seat)
    ) {
      setSubmittedKey(key);
      const pts = activeState.size === 5 ? 650 : 450;
      onScoreSubmit(pts, activeState.size === 5 ? '5×5 Menang' : '3×3 Menang');
    } else if (activeState.winner === 'draw' && mode === 'bot') {
      setSubmittedKey(key);
      onScoreSubmit(250, lang === 'id' ? 'Seri vs Minimax' : 'Draw vs Minimax');
    }
  }, [activeState, lang, mode, mp.seat, onScoreSubmit, submittedKey]);

  const handleCellClick = (index: number) => {
    if (activeState.winner !== null) return;

    if (mode === 'online2p') {
      if (!mp.roomCode || mp.players.length < 2 || mp.seat !== activeState.turn) return;
      mp.sendMove({ index });
      return;
    }

    if (mode === 'local2p') {
      const next = applyTttMove(localState, index, localState.turn);
      if (next) setLocalState(next);
      return;
    }

    // vs Bot mode
    if (localState.turn !== 1) return;
    const afterPlayer = applyTttMove(localState, index, 1);
    if (!afterPlayer) return;
    if (afterPlayer.winner !== null) {
      setLocalState(afterPlayer);
      return;
    }
    const botIdx = chooseTttBotMove(afterPlayer);
    if (botIdx !== null) {
      const afterBot = applyTttMove(afterPlayer, botIdx, 2);
      setLocalState(afterBot || afterPlayer);
    } else {
      setLocalState(afterPlayer);
    }
  };

  const isOnlineWaiting = mode === 'online2p' && (!mp.roomCode || mp.players.length < 2);
  const canInteract =
    activeState.winner === null &&
    (mode === 'local2p' ||
      (mode === 'bot' && activeState.turn === 1) ||
      (mode === 'online2p' && !isOnlineWaiting && mp.seat === activeState.turn));

  return (
    <div className="max-w-xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={lang}
        mode={mode}
        onSelectMode={(nextMode) => {
          setMode(nextMode);
          setLocalState(createTttState(boardSize));
        }}
        roomCode={mp.roomCode}
        seat={mp.seat}
        players={mp.players}
        connecting={mp.connecting}
        error={mp.error}
        onCreateRoom={(name) => mp.createRoom(name, { size: boardSize })}
        onJoinRoom={(code, name) => mp.joinRoom(code, name)}
        onRematch={() => mp.requestRematch({ size: boardSize })}
        onLeaveRoom={mp.leaveRoom}
      />

      {/* Board Mode & Turn Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] text-xs">
        <div className="flex items-center gap-1.5">
          {([3, 5] as const).map((sz) => (
            <button
              key={sz}
              type="button"
              disabled={mode === 'online2p' && Boolean(mp.roomCode)}
              onClick={() => resetLocal(sz)}
              className={`px-2.5 py-1 rounded-lg font-mono font-semibold border cursor-pointer disabled:opacity-50 ${
                activeState.size === sz
                  ? 'bg-slate-900 dark:bg-blue-600 text-white border-slate-900 dark:border-blue-600'
                  : 'border-slate-200 dark:border-[#2A3040] text-slate-600 dark:text-slate-300'
              }`}
            >
              {sz}×{sz} ({sz === 3 ? '3 baris' : '4 baris'})
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            {activeState.winner === 'draw'
              ? lang === 'id'
                ? 'Hasil: Seri!'
                : 'Result: Draw!'
              : activeState.winner
              ? lang === 'id'
                ? `Pemenang: P${activeState.winner} (${activeState.winner === 1 ? 'X' : 'O'})`
                : `Winner: P${activeState.winner} (${activeState.winner === 1 ? 'X' : 'O'})`
              : isOnlineWaiting
              ? lang === 'id'
                ? 'Menunggu lawan...'
                : 'Waiting for opponent...'
              : lang === 'id'
              ? `Giliran: P${activeState.turn} (${activeState.turn === 1 ? 'X' : 'O'})`
              : `Turn: P${activeState.turn} (${activeState.turn === 1 ? 'X' : 'O'})`}
          </span>

          {mode !== 'online2p' && (
            <button
              type="button"
              onClick={() => resetLocal(boardSize)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-[#2A3040] text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{lang === 'id' ? 'Ulang' : 'Reset'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Tactile Grid */}
      <div className="p-4 sm:p-6 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732]">
        <div
          className="grid gap-2.5 mx-auto max-w-[380px]"
          style={{ gridTemplateColumns: `repeat(${activeState.size}, minmax(0, 1fr))` }}
        >
          {activeState.board.map((cell, idx) => {
            const isWin = winSet.has(idx);
            return (
              <button
                key={idx}
                type="button"
                disabled={!canInteract || cell !== 0}
                onClick={() => handleCellClick(idx)}
                data-testid={`ttt-cell-${idx}`}
                className={`aspect-square rounded-xl border-2 font-display font-bold flex items-center justify-center transition-all cursor-pointer disabled:cursor-default ${
                  activeState.size === 3 ? 'text-4xl sm:text-5xl' : 'text-2xl sm:text-3xl'
                } ${
                  isWin
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 scale-[1.03]'
                    : 'bg-slate-50 dark:bg-[#181C26] border-slate-200 dark:border-[#262C3B] hover:border-blue-500'
                } ${
                  cell === 1
                    ? 'text-blue-600 dark:text-blue-400'
                    : cell === 2
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-transparent'
                }`}
              >
                {cell === 1 ? 'X' : cell === 2 ? 'O' : '·'}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

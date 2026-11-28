import { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useGamePaused } from '../../context/GamePauseContext';
import type { Language } from '../../types/games';
import { useMultiplayerRoom } from '../../hooks/useMultiplayerRoom';
import {
  applyMathDuelAnswer,
  createMathDuelState,
  generateMathDuelQuestion,
  type MathDuelState,
  type PlayerSeat,
} from '../../utils/multiplayerEngine';
import { MultiplayerRoomBar, type PlayMode } from './MultiplayerRoomBar';

interface MathDuelArenaGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

export function MathDuelArenaGame({ lang, onScoreSubmit }: MathDuelArenaGameProps) {
  const arenaPaused = useGamePaused();
  const [mode, setMode] = useState<PlayMode>('bot');
  const [localState, setLocalState] = useState<MathDuelState>(() => createMathDuelState(Date.now(), 10));
  const [scoreSubmitted, setScoreSubmitted] = useState(false);

  const mp = useMultiplayerRoom<MathDuelState>('math-duel-arena');
  const state = mode === 'online2p' && mp.remoteState ? mp.remoteState : localState;

  // Bot auto-answers in 'bot' mode every ~2.5 seconds
  useEffect(() => {
    if (mode !== 'bot' || localState.winner !== null || arenaPaused) return;
    const timer = setInterval(() => {
      setLocalState((prev) => {
        if (prev.winner !== null) return prev;
        const q = generateMathDuelQuestion(prev.seed, prev.questionIndex[2]);
        const accuracy = Math.random() < 0.85;
        const chosen = accuracy ? q.answer : q.options.find((o) => o !== q.answer) ?? q.answer;
        return applyMathDuelAnswer(prev, 2, chosen).state;
      });
    }, 2600);
    return () => clearInterval(timer);
  }, [arenaPaused, localState.winner, mode]);

  useEffect(() => {
    if (state.winner === null || scoreSubmitted) return;
    if (
      (mode === 'bot' && state.winner === 1) ||
      (mode === 'online2p' && state.winner === mp.seat)
    ) {
      setScoreSubmitted(true);
      onScoreSubmit(1000, lang === 'id' ? 'Juara 10/10' : '10/10 Winner');
    }
  }, [lang, mode, mp.seat, onScoreSubmit, scoreSubmitted, state.winner]);

  const resetLocal = () => {
    setLocalState(createMathDuelState(Date.now(), 10));
    setScoreSubmitted(false);
  };

  const handleAnswer = (seat: PlayerSeat, value: number) => {
    if (state.winner !== null) return;
    if (mode === 'online2p') {
      if (!mp.roomCode || mp.players.length < 2 || mp.seat !== seat) return;
      mp.sendMove({ value });
      return;
    }
    setLocalState((prev) => applyMathDuelAnswer(prev, seat, value).state);
  };

  const mySeat: PlayerSeat = mode === 'online2p' && mp.seat === 2 ? 2 : 1;
  const q1 = generateMathDuelQuestion(state.seed, state.questionIndex[1]);
  const q2 = generateMathDuelQuestion(state.seed, state.questionIndex[2]);
  const isOnlineWaiting = mode === 'online2p' && (!mp.roomCode || mp.players.length < 2);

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

      {/* Race Progress Bars */}
      <div className="p-4 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-blue-600 dark:text-blue-400 font-mono">
            P1: {state.scores[1]} / {state.target}
          </span>
          <span className="font-semibold text-rose-600 dark:text-rose-400 font-mono">
            {mode === 'bot' ? 'Bot' : 'P2'}: {state.scores[2]} / {state.target}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="h-2.5 rounded-full bg-slate-100 dark:bg-[#1C212E] overflow-hidden">
            <div
              className="h-full bg-blue-600 transition-all"
              style={{ width: `${(state.scores[1] / state.target) * 100}%` }}
            />
          </div>
          <div className="h-2.5 rounded-full bg-slate-100 dark:bg-[#1C212E] overflow-hidden">
            <div
              className="h-full bg-rose-500 transition-all"
              style={{ width: `${(state.scores[2] / state.target) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {state.winner !== null && (
        <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-300 dark:border-emerald-800 flex flex-wrap items-center justify-between gap-2 text-sm font-bold text-emerald-900 dark:text-emerald-200">
          <span>
            {lang === 'id'
              ? `P${state.winner} Menang Balapan Hitung (${state.scores[1]}–${state.scores[2]})!`
              : `P${state.winner} Wins the Math Race (${state.scores[1]}–${state.scores[2]})!`}
          </span>
          {mode !== 'online2p' && (
            <button
              type="button"
              onClick={resetLocal}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{lang === 'id' ? 'Balapan Lagi' : 'Race Again'}</span>
            </button>
          )}
        </div>
      )}

      {/* Split-Screen Local 2P OR Single Player View (Bot / Online) */}
      {mode === 'local2p' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {([1, 2] as const).map((seat) => {
            const q = seat === 1 ? q1 : q2;
            return (
              <div
                key={seat}
                className={`p-5 rounded-2xl bg-white dark:bg-[#13161C] border-2 ${
                  seat === 1
                    ? 'border-blue-500/50'
                    : 'border-rose-500/50'
                } space-y-4 text-center`}
              >
                <div className="font-mono text-xs font-bold text-slate-500">
                  {seat === 1 ? 'PEMAIN 1 (BIRU)' : 'PEMAIN 2 (MERAH)'}
                </div>
                <div className="font-display text-3xl font-bold text-slate-900 dark:text-white">
                  {q.prompt} = ?
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {q.options.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      disabled={state.winner !== null}
                      onClick={() => handleAnswer(seat, opt)}
                      className="min-h-[48px] rounded-xl bg-slate-50 dark:bg-[#181C26] border border-slate-200 dark:border-[#2A3040] hover:border-blue-500 font-mono text-lg font-bold text-slate-900 dark:text-white cursor-pointer disabled:opacity-45"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="p-6 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] text-center space-y-5">
          {isOnlineWaiting ? (
            <p className="py-8 text-sm text-slate-500 dark:text-slate-400">
              {lang === 'id'
                ? 'Buat atau gabung Room Online terlebih dahulu. Balapan dimulai otomatis saat 2/2 pemain terhubung!'
                : 'Create or join an Online Room first. The race begins automatically once 2/2 players connect!'}
            </p>
          ) : (
            <>
              <div className="font-mono text-xs text-slate-500">
                {lang === 'id' ? `Soal Anda (P${mySeat})` : `Your Question (P${mySeat})`} ·{' '}
                {lang === 'id' ? 'Salah -1 poin' : 'Wrong -1 pt'}
              </div>
              <div className="font-display text-4xl font-bold text-slate-900 dark:text-white">
                {(mySeat === 1 ? q1 : q2).prompt} = ?
              </div>
              <div className="grid grid-cols-2 gap-3 max-w-md mx-auto">
                {(mySeat === 1 ? q1 : q2).options.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    disabled={state.winner !== null}
                    onClick={() => handleAnswer(mySeat, opt)}
                    className="min-h-[54px] rounded-xl bg-slate-50 dark:bg-[#181C26] border border-slate-200 dark:border-[#2A3040] hover:border-blue-500 font-mono text-xl font-bold text-slate-900 dark:text-white cursor-pointer disabled:opacity-45"
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

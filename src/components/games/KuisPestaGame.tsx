import { useEffect, useState } from 'react';
import { Award, RotateCcw } from 'lucide-react';
import { useGamePaused } from '../../context/GamePauseContext';
import type { Language } from '../../types/games';
import { useMultiplayerRoom } from '../../hooks/useMultiplayerRoom';
import {
  PARTY_QUIZ_BANK,
  applyPartyQuizAnswer,
  createPartyQuizState,
  type PartyQuizState,
} from '../../utils/multiplayerEngine';
import { MultiplayerRoomBar, type PlayMode } from './MultiplayerRoomBar';

interface KuisPestaGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

const DEFAULT_BOT_ROSTER = [
  { seat: 1, name: 'Anda (P1)' },
  { seat: 2, name: 'Bot Nadia' },
  { seat: 3, name: 'Bot Farhan' },
  { seat: 4, name: 'Bot Sinta' },
];

export function KuisPestaGame({ lang, onScoreSubmit }: KuisPestaGameProps) {
  const arenaPaused = useGamePaused();
  const [mode, setMode] = useState<PlayMode>('bot');
  const [localTurnSeat, setLocalTurnSeat] = useState<number>(1);
  const [localState, setLocalState] = useState<PartyQuizState>(() =>
    createPartyQuizState(DEFAULT_BOT_ROSTER, Date.now(), 6)
  );
  const [submitted, setSubmitted] = useState(false);

  const mp = useMultiplayerRoom<PartyQuizState>('kuis-pesta-pertempuran');
  const state = mode === 'online2p' && mp.remoteState ? mp.remoteState : localState;

  const resetLocal = (nextMode: PlayMode = mode) => {
    const roster =
      nextMode === 'local2p'
        ? [
            { seat: 1, name: 'Pemain 1' },
            { seat: 2, name: 'Pemain 2' },
            { seat: 3, name: 'Pemain 3' },
          ]
        : DEFAULT_BOT_ROSTER;
    setLocalState(createPartyQuizState(roster, Date.now(), 6));
    setLocalTurnSeat(1);
    setSubmitted(false);
  };

  // Bot auto-progression in vs Bot mode
  useEffect(() => {
    if (mode !== 'bot' || localState.winnerSeat !== null || arenaPaused) return;
    const timer = setInterval(() => {
      setLocalState((prev) => {
        let next = prev;
        for (const botSeat of [2, 3, 4]) {
          const c = next.contestants[botSeat];
          if (c && !c.finished && Math.random() < 0.65) {
            const qBankIdx = next.questionIndices[c.qIdx];
            const item = PARTY_QUIZ_BANK[qBankIdx];
            const right = Math.random() < 0.72;
            const pick = right ? item.answerIdx : (item.answerIdx + 1) % 4;
            next = applyPartyQuizAnswer(next, botSeat, pick) || next;
          }
        }
        return next;
      });
    }, 1800);
    return () => clearInterval(timer);
  }, [arenaPaused, localState.winnerSeat, mode]);

  const mySeat = mode === 'online2p' ? mp.seat || 1 : mode === 'local2p' ? localTurnSeat : 1;
  const myProgress = state.contestants[mySeat] || {
    seat: mySeat,
    name: `P${mySeat}`,
    qIdx: 0,
    score: 0,
    streak: 0,
    finished: false,
  };

  useEffect(() => {
    if (!myProgress.finished || submitted) return;
    setSubmitted(true);
    if (myProgress.score > 0) {
      onScoreSubmit(myProgress.score, `${ state.questionIndices.length } Soal Party`);
    }
  }, [myProgress.finished, myProgress.score, onScoreSubmit, state.questionIndices.length, submitted]);

  const isOnlineWaiting = mode === 'online2p' && (!mp.roomCode || mp.players.length < 2);
  const currentBankIdx =
    myProgress.qIdx < state.questionIndices.length
      ? state.questionIndices[myProgress.qIdx]
      : state.questionIndices[0];
  const currentQuestion = PARTY_QUIZ_BANK[currentBankIdx] || PARTY_QUIZ_BANK[0];

  const handleChoice = (choiceIdx: number) => {
    if (myProgress.finished) return;
    if (mode === 'online2p') {
      if (isOnlineWaiting) return;
      mp.sendMove({ choiceIdx });
      return;
    }
    const next = applyPartyQuizAnswer(localState, mySeat, choiceIdx);
    if (next) {
      setLocalState(next);
      if (mode === 'local2p') {
        const unfinished = Object.values(next.contestants).filter((c) => !c.finished);
        if (unfinished.length > 0) {
          const nextSeat =
            unfinished.find((c) => c.seat > mySeat)?.seat || unfinished[0].seat;
          setLocalTurnSeat(nextSeat);
        }
      }
    }
  };

  const leaderboard = Object.values(state.contestants).sort((a, b) => b.score - a.score);

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={lang}
        mode={mode}
        maxPlayers={mp.maxPlayers}
        onSelectMode={(m) => {
          setMode(m);
          resetLocal(m);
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

      {/* Live Multi-User Leaderboard (2-8 Players) */}
      <div className="p-4 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-display font-bold text-slate-900 dark:text-white">
            {lang === 'id'
              ? `Klasemen Kuis Pesta (${leaderboard.length} Peserta)`
              : `Party Quiz Standings (${leaderboard.length} Contestants)`}
          </span>
          {mode !== 'online2p' && (
            <button
              type="button"
              onClick={() => resetLocal(mode)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-[#2A3040] text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{lang === 'id' ? 'Ulang' : 'Reset'}</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {leaderboard.map((c, idx) => (
            <div
              key={c.seat}
              className={`p-2.5 rounded-xl border text-xs font-mono ${
                c.seat === mySeat
                  ? 'bg-blue-50/70 dark:bg-blue-950/30 border-blue-400 dark:border-blue-700'
                  : 'bg-slate-50 dark:bg-[#181C26] border-slate-200 dark:border-[#252B3B]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900 dark:text-white truncate">
                  #{idx + 1} {c.name}
                </span>
                <span className="text-blue-600 dark:text-blue-400 font-bold">{c.score}</span>
              </div>
              <div className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
                {c.finished
                  ? lang === 'id'
                    ? 'Selesai!'
                    : 'Finished!'
                  : `${lang === 'id' ? 'Soal' : 'Q'} ${c.qIdx + 1}/${state.questionIndices.length}`}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Question Card */}
      <div className="p-6 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-5">
        {isOnlineWaiting ? (
          <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
            {lang === 'id'
              ? 'Buat room (dengan akun SSO) atau masukkan Kode Akses 6 huruf. Kuis Pesta dimulai saat minimal 2 pemain bergabung (hingga 8 pemain)!'
              : 'Create a room (with SSO) or enter a 6-char Access Code. Party Quiz starts once at least 2 players join (up to 8 players)!'}
          </p>
        ) : myProgress.finished ? (
          <div className="py-6 text-center space-y-2">
            <Award className="w-10 h-10 text-amber-500 mx-auto" />
            <h3 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              {lang === 'id'
                ? `Skor Akhir Anda: ${myProgress.score} Poin`
                : `Your Final Score: ${myProgress.score} Points`}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {state.winnerSeat
                ? lang === 'id'
                  ? `Juara 1 Arena: ${state.contestants[state.winnerSeat]?.name || `P${state.winnerSeat}`}!`
                  : `Arena Champion: ${state.contestants[state.winnerSeat]?.name || `P${state.winnerSeat}`}!`
                : lang === 'id'
                ? 'Menunggu peserta lain menyelesaikan soal terakhir...'
                : 'Waiting for other contestants to finish their final question...'}
            </p>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between text-xs font-mono text-slate-500">
              <span>
                {lang === 'id'
                  ? `Giliran: ${myProgress.name} · Soal ${myProgress.qIdx + 1} dari ${state.questionIndices.length}`
                  : `Player: ${myProgress.name} · Question ${myProgress.qIdx + 1} of ${state.questionIndices.length}`}
              </span>
              <span>Streak: ×{myProgress.streak}</span>
            </div>

            <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              {lang === 'id' ? currentQuestion.qId : currentQuestion.qEn}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(lang === 'id' ? currentQuestion.optionsId : currentQuestion.optionsEn).map(
                (opt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleChoice(idx)}
                    data-testid={`party-quiz-opt-${idx}`}
                    className="min-h-[52px] px-4 py-3 rounded-xl bg-slate-50 dark:bg-[#181C26] border border-slate-200 dark:border-[#2A3040] hover:border-blue-500 text-left text-sm font-semibold text-slate-900 dark:text-white cursor-pointer transition-colors"
                  >
                    <span className="font-mono text-xs text-blue-600 dark:text-blue-400 mr-2">
                      {String.fromCharCode(65 + idx)}.
                    </span>
                    <span>{opt}</span>
                  </button>
                )
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

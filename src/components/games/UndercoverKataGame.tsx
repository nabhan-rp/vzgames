import { useEffect, useState } from 'react';
import { Eye, EyeOff, RotateCcw, Send, ShieldAlert, UserCheck } from 'lucide-react';
import type { Language } from '../../types/games';
import { useMultiplayerRoom } from '../../hooks/useMultiplayerRoom';
import {
  UNDERCOVER_WORD_PAIRS,
  castUndercoverVote,
  createUndercoverState,
  submitUndercoverClue,
  type UndercoverState,
} from '../../utils/multiplayerEngine';
import { MultiplayerRoomBar, type PlayMode } from './MultiplayerRoomBar';

interface UndercoverKataGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

export function UndercoverKataGame({ lang, onScoreSubmit }: UndercoverKataGameProps) {
  const [mode, setMode] = useState<PlayMode>('bot');
  const [localPlayerCount, setLocalPlayerCount] = useState<number>(4);
  const [localState, setLocalState] = useState<UndercoverState>(() =>
    createUndercoverState([{ seat: 1, name: 'Anda (Agen 1)' }], Date.now(), 5)
  );
  const [showSecretWord, setShowSecretWord] = useState(true);
  const [clueInput, setClueInput] = useState('');
  const [submittedScoreKey, setSubmittedScoreKey] = useState('');

  const mp = useMultiplayerRoom<UndercoverState>('undercover-kata-rahasia');
  const state = mode === 'online2p' && mp.remoteState ? mp.remoteState : localState;
  const pair = UNDERCOVER_WORD_PAIRS[state.pairIndex] || UNDERCOVER_WORD_PAIRS[0];

  const resetLocalMatch = (nextMode: PlayMode = mode, nextLocalCount = localPlayerCount) => {
    const humans =
      nextMode === 'local2p'
        ? Array.from({ length: nextLocalCount }, (_, i) => ({
            seat: i + 1,
            name: `${lang === 'id' ? 'Pemain' : 'Player'} ${i + 1}`,
          }))
        : [{ seat: 1, name: lang === 'id' ? 'Anda (Agen 1)' : 'You (Agent 1)' }];
    setLocalState(createUndercoverState(humans, Date.now(), 5));
    setClueInput('');
    setShowSecretWord(nextMode !== 'local2p');
    setSubmittedScoreKey('');
  };

  const activeSeat =
    mode === 'online2p'
      ? mp.seat || 1
      : mode === 'local2p'
      ? state.phase === 'clue'
        ? state.turnSeat
        : state.agents.find((a) => a.alive && !a.isBot && a.votedFor === null)?.seat || 1
      : 1;

  const myAgent = state.agents.find((a) => a.seat === activeSeat) || state.agents[0];
  const mySecretWord =
    myAgent?.role === 'undercover'
      ? lang === 'id'
        ? pair.undercoverId
        : pair.undercoverEn
      : lang === 'id'
      ? pair.civilianId
      : pair.civilianEn;

  useEffect(() => {
    if (!state.winner || !myAgent) return;
    const key = `${mode}-${state.pairIndex}-${state.round}-${state.winner}`;
    if (key === submittedScoreKey) return;
    const didWin =
      (state.winner === 'civilian' && myAgent.role === 'civilian') ||
      (state.winner === 'undercover' && myAgent.role === 'undercover');
    if (didWin) {
      setSubmittedScoreKey(key);
      const pts = myAgent.role === 'undercover' ? 950 : 750;
      onScoreSubmit(
        pts,
        myAgent.role === 'undercover'
          ? lang === 'id'
            ? 'Menang Penyusup'
            : 'Undercover Win'
          : lang === 'id'
          ? 'Tangkap Penyusup'
          : 'Caught Impostor'
      );
    }
  }, [lang, mode, myAgent, onScoreSubmit, state.pairIndex, state.round, state.winner, submittedScoreKey]);

  const isOnlineWaiting = mode === 'online2p' && (!mp.roomCode || mp.players.length < 2);

  const handleSendClue = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = clueInput.trim();
    if (!trimmed || state.phase !== 'clue' || state.winner !== null) return;
    if (mode === 'online2p') {
      if (isOnlineWaiting) return;
      mp.sendMove({ type: 'clue', clue: trimmed });
      setClueInput('');
      return;
    }
    const next = submitUndercoverClue(localState, activeSeat, trimmed);
    if (next) {
      setLocalState(next);
      setClueInput('');
      if (mode === 'local2p') setShowSecretWord(false);
    }
  };

  const handleVote = (suspectSeat: number) => {
    if (state.phase !== 'vote' || state.winner !== null) return;
    if (mode === 'online2p') {
      if (isOnlineWaiting) return;
      mp.sendMove({ type: 'vote', suspectSeat });
      return;
    }
    const next = castUndercoverVote(localState, activeSeat, suspectSeat);
    if (next) setLocalState(next);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={lang}
        mode={mode}
        maxPlayers={mp.maxPlayers}
        onSelectMode={(m) => {
          setMode(m);
          resetLocalMatch(m, localPlayerCount);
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

      {/* Round & Secret Word Card */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2 font-mono">
            <span className="font-bold text-blue-600 dark:text-blue-400">
              {lang === 'id' ? `Ronde ${state.round}` : `Round ${state.round}`}
            </span>
            <span className="text-slate-400">·</span>
            <span className="text-slate-600 dark:text-slate-300">
              {lang === 'id' ? `Tema: ${pair.categoryId}` : `Theme: ${pair.categoryEn}`}
            </span>
            <span className="text-slate-400">·</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {state.phase === 'clue'
                ? lang === 'id'
                  ? 'Fase 1: Beri Petunjuk Kata'
                  : 'Phase 1: Give Word Clue'
                : state.phase === 'vote'
                ? lang === 'id'
                  ? 'Fase 2: Darurat! Vote Agen Penyusup'
                  : 'Phase 2: Emergency Vote!'
                : lang === 'id'
                ? 'Ronde Selesai'
                : 'Match Complete'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {mode === 'local2p' && (
              <select
                value={localPlayerCount}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  setLocalPlayerCount(n);
                  resetLocalMatch('local2p', n);
                }}
                aria-label="Local player count"
                className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-[#181C26] border border-slate-200 dark:border-[#2A3040] font-mono text-xs"
              >
                {[3, 4, 5, 6].map((cnt) => (
                  <option key={cnt} value={cnt}>
                    {cnt} Pemain Lokal
                  </option>
                ))}
              </select>
            )}
            {mode !== 'online2p' && (
              <button
                type="button"
                onClick={() => resetLocalMatch(mode, localPlayerCount)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-[#2A3040] text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{lang === 'id' ? 'Kata Baru' : 'New Word'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Secret Word Box */}
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#181C26] border border-slate-200 dark:border-[#262C3B] flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
              {lang === 'id'
                ? `Kartu Rahasia untuk ${myAgent?.name || `P${activeSeat}`} (Jangan sebut kata persisnya!)`
                : `Secret Word Card for ${myAgent?.name || `P${activeSeat}`} (Do not say the exact word!)`}
            </div>
            <div
              data-testid="undercover-secret-word"
              className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight"
            >
              {showSecretWord ? mySecretWord : '••••••••••••'}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowSecretWord((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#13161C] text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            {showSecretWord ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>
              {showSecretWord
                ? lang === 'id'
                  ? 'Sembunyikan Kata'
                  : 'Hide Word'
                : lang === 'id'
                ? 'Intip Kata Rahasia'
                : 'Peek Secret Word'}
            </span>
          </button>
        </div>

        {state.lastSummary && (
          <div className="px-3.5 py-2 rounded-lg bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/70 text-xs font-semibold text-amber-900 dark:text-amber-200">
            {state.lastSummary}
          </div>
        )}

        {state.winner && (
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm font-bold text-emerald-900 dark:text-emerald-200">
              {state.winner === 'civilian'
                ? lang === 'id'
                  ? `TIM WARGA MENANG! Penyusup berhasil ditangkap (Kata Warga: ${pair.civilianId} · Kata Penyusup: ${pair.undercoverId}).`
                  : `CIVILIANS WIN! The Undercover agent was caught (Civilian: ${pair.civilianEn} · Undercover: ${pair.undercoverEn}).`
                : lang === 'id'
                ? `AGEN PENYUSUP MENANG! Berhasil menyamar sampai akhir (Kata Warga: ${pair.civilianId} · Kata Penyusup: ${pair.undercoverId}).`
                : `UNDERCOVER WINS! Infiltrated until the end (Civilian: ${pair.civilianEn} · Undercover: ${pair.undercoverEn}).`}
            </div>
          </div>
        )}
      </div>

      {/* Phase 1: Clue Input Form */}
      {state.phase === 'clue' && state.winner === null && (
        <form
          onSubmit={handleSendClue}
          className="p-4 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] flex flex-wrap items-center gap-2.5"
        >
          <input
            type="text"
            value={clueInput}
            onChange={(e) => setClueInput(e.target.value)}
            maxLength={36}
            disabled={isOnlineWaiting || !myAgent?.alive}
            data-testid="undercover-clue-input"
            placeholder={
              isOnlineWaiting
                ? lang === 'id'
                  ? 'Menunggu minimal 2 pemain di room...'
                  : 'Waiting for at least 2 players in room...'
                : lang === 'id'
                ? `Tulis 1-2 kata petunjuk untuk "${showSecretWord ? mySecretWord : 'Kata Anda'}"...`
                : `Write a 1-2 word clue for your secret word...`
            }
            className="flex-1 min-w-[200px] px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#181C26] border border-slate-200 dark:border-[#2A3040] text-sm text-slate-900 dark:text-white"
          />
          <button
            type="button"
            onClick={() => {
              const sample =
                myAgent?.role === 'undercover'
                  ? pair.underClues[state.round % pair.underClues.length]
                  : pair.civClues[state.round % pair.civClues.length];
              setClueInput(sample);
            }}
            className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-[#2A3040] text-xs font-semibold text-slate-600 dark:text-slate-300 hover:border-blue-500 cursor-pointer"
          >
            {lang === 'id' ? 'Ide Petunjuk' : 'Suggest Clue'}
          </button>
          <button
            type="submit"
            disabled={isOnlineWaiting || !clueInput.trim() || !myAgent?.alive}
            data-testid="undercover-submit-clue-btn"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-45 text-white text-xs font-bold cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{lang === 'id' ? 'Kirim Petunjuk' : 'Send Clue'}</span>
          </button>
        </form>
      )}

      {/* Agent Roster & Emergency Voting Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
        {state.agents.map((ag) => {
          const canVoteThis =
            state.phase === 'vote' &&
            state.winner === null &&
            !isOnlineWaiting &&
            ag.alive &&
            ag.seat !== activeSeat &&
            myAgent?.alive;

          return (
            <div
              key={ag.seat}
              className={`p-4 rounded-xl border transition-all flex flex-col justify-between gap-3 ${
                !ag.alive
                  ? 'bg-slate-100/70 dark:bg-[#11141B] border-slate-200 dark:border-[#1E232F] opacity-60'
                  : ag.seat === activeSeat
                  ? 'bg-blue-50/50 dark:bg-blue-950/20 border-blue-400 dark:border-blue-700'
                  : 'bg-white dark:bg-[#13161C] border-slate-200 dark:border-[#232732]'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display font-bold text-sm text-slate-900 dark:text-white">
                    #{ag.seat} · {ag.name}
                  </span>
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    {!ag.alive
                      ? ag.role === 'undercover'
                        ? 'PENYUSUP'
                        : 'WARGA'
                      : state.winner
                      ? ag.role === 'undercover'
                        ? 'PENYUSUP'
                        : 'WARGA'
                      : ag.isBot
                      ? 'Bot AI'
                      : 'Agen'}
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#181C26] border border-slate-200/70 dark:border-[#242A38] text-xs">
                  <span className="text-slate-400 font-mono text-[10px] block">
                    {lang === 'id' ? 'Petunjuk:' : 'Clue:'}
                  </span>
                  <span className="font-semibold text-slate-800 dark:text-slate-100">
                    {ag.clue || (lang === 'id' ? 'Menunggu petunjuk...' : 'Waiting for clue...')}
                  </span>
                </div>
              </div>

              {canVoteThis && (
                <button
                  type="button"
                  onClick={() => handleVote(ag.seat)}
                  data-testid={`undercover-vote-${ag.seat}`}
                  className="w-full min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>
                    {lang === 'id' ? `Tuduh #${ag.seat} Penyusup` : `Vote #${ag.seat} Impostor`}
                  </span>
                </button>
              )}

              {!canVoteThis && ag.alive && ag.seat === activeSeat && (
                <div className="inline-flex items-center gap-1 text-[11px] font-mono text-blue-600 dark:text-blue-400">
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>{lang === 'id' ? 'Identitas Anda' : 'Your Agent'}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

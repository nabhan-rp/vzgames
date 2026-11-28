import { useEffect, useRef, useState } from 'react';
import { Flag, RotateCcw, Zap } from 'lucide-react';
import { useGamePaused } from '../../context/GamePauseContext';
import type { Language } from '../../types/games';
import { useMultiplayerRoom } from '../../hooks/useMultiplayerRoom';
import {
  TYPING_RACE_TRACKS,
  applyTypingRaceProgress,
  createTypingRaceState,
  type TypingRaceState,
} from '../../utils/multiplayerEngine';
import { MultiplayerRoomBar, type PlayMode } from './MultiplayerRoomBar';

interface BalapKetikGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

const BOT_RACERS = [
  { seat: 1, name: 'Anda (P1)' },
  { seat: 2, name: 'Bot Kilat' },
  { seat: 3, name: 'Bot Turbo' },
  { seat: 4, name: 'Bot Nusantara' },
];

export function BalapKetikGame({ lang, onScoreSubmit }: BalapKetikGameProps) {
  const arenaPaused = useGamePaused();
  const [mode, setMode] = useState<PlayMode>('bot');
  const [localState, setLocalState] = useState<TypingRaceState>(() =>
    createTypingRaceState(BOT_RACERS, Date.now())
  );
  const [typedText, setTypedText] = useState('');
  const [startTime, setStartTime] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const mp = useMultiplayerRoom<TypingRaceState>('balap-ketik-cepat');
  const state = mode === 'online2p' && mp.remoteState ? mp.remoteState : localState;
  const trackObj = TYPING_RACE_TRACKS[state.trackIndex] || TYPING_RACE_TRACKS[0];
  const targetText = lang === 'id' ? trackObj.id : trackObj.en;

  const startTimeRef = useRef<number | null>(null);
  startTimeRef.current = startTime;

  const resetRace = () => {
    setLocalState(createTypingRaceState(BOT_RACERS, Date.now()));
    setTypedText('');
    setStartTime(null);
    setSubmitted(false);
  };

  // Bot racer pacing in vs Bot mode
  useEffect(() => {
    if (mode !== 'bot' || localState.winnerSeat !== null || arenaPaused) return;
    const timer = setInterval(() => {
      setLocalState((prev) => {
        let next = prev;
        const botSpeeds: Record<number, { step: number; wpm: number }> = {
          2: { step: 8, wpm: 58 },
          3: { step: 6, wpm: 46 },
          4: { step: 5, wpm: 38 },
        };
        for (const botSeat of [2, 3, 4]) {
          const r = next.racers[botSeat];
          if (r && r.progressPct < 100) {
            const cfg = botSpeeds[botSeat];
            const nextPct = Math.min(100, r.progressPct + cfg.step);
            next = applyTypingRaceProgress(next, botSeat, nextPct, cfg.wpm);
          }
        }
        return next;
      });
    }, 900);
    return () => clearInterval(timer);
  }, [arenaPaused, localState.winnerSeat, mode]);

  const mySeat = mode === 'online2p' ? mp.seat || 1 : 1;
  const myRacer = state.racers[mySeat];

  useEffect(() => {
    if (!myRacer || myRacer.progressPct < 100 || submitted) return;
    setSubmitted(true);
    onScoreSubmit(Math.max(250, myRacer.wpm * 12), `${myRacer.wpm} WPM`);
  }, [myRacer, onScoreSubmit, submitted]);

  const isOnlineWaiting = mode === 'online2p' && (!mp.roomCode || mp.players.length < 2);

  const handleTypingChange = (val: string) => {
    if (isOnlineWaiting) return;
    const now = Date.now();
    const t0 = startTimeRef.current ?? now;
    if (!startTimeRef.current) setStartTime(t0);

    setTypedText(val);

    // Count matching prefix length
    let matched = 0;
    for (let i = 0; i < val.length && i < targetText.length; i += 1) {
      if (val[i] === targetText[i]) matched += 1;
      else break;
    }

    const pct = Math.min(100, Math.round((matched / targetText.length) * 100));
    const elapsedMinutes = Math.max(0.05, (now - t0) / 60000);
    const wordsTyped = matched / 5;
    const wpm = Math.min(240, Math.round(wordsTyped / elapsedMinutes));

    if (mode === 'online2p') {
      mp.sendMove({ progressPct: pct, wpm });
    } else {
      setLocalState((prev) => applyTypingRaceProgress(prev, 1, pct, wpm));
    }
  };

  const racersList = Object.values(state.racers).sort((a, b) => a.seat - b.seat);

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={lang}
        mode={mode}
        maxPlayers={mp.maxPlayers}
        onSelectMode={(m) => {
          setMode(m);
          resetRace();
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
          setTypedText('');
          setStartTime(null);
        }}
        onLeaveRoom={mp.leaveRoom}
      />

      {/* Multi-User Race Lanes (2-6 Players) */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-display font-bold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
            <Flag className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span>
              {lang === 'id'
                ? `Lintasan Balap Ketik (${racersList.length} Pembalap)`
                : `Typing Race Track (${racersList.length} Racers)`}
            </span>
          </span>
          {mode !== 'online2p' && (
            <button
              type="button"
              onClick={resetRace}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-[#2A3040] text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{lang === 'id' ? 'Lintasan Baru' : 'New Track'}</span>
            </button>
          )}
        </div>

        <div className="space-y-2.5">
          {racersList.map((r) => (
            <div key={r.seat} className="space-y-1">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  P{r.seat} · {r.name}{' '}
                  {r.rank ? (
                    <span className="text-emerald-600 dark:text-emerald-400">
                      (Juara #{r.rank})
                    </span>
                  ) : null}
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  {r.wpm} WPM · {r.progressPct}%
                </span>
              </div>
              <div className="h-3 rounded-full bg-slate-100 dark:bg-[#1A1F2C] overflow-hidden">
                <div
                  className={`h-full transition-all ${
                    r.seat === mySeat ? 'bg-blue-600' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${r.progressPct}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Typing Prompt & Input Box */}
      <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#181C26] border border-slate-200 dark:border-[#252B3B] font-mono text-sm sm:text-base leading-relaxed select-none">
          {targetText.split('').map((ch, idx) => {
            const typedChar = typedText[idx];
            const cls =
              typedChar === undefined
                ? 'text-slate-500 dark:text-slate-400'
                : typedChar === ch
                ? 'text-emerald-600 dark:text-emerald-400 font-bold'
                : 'bg-rose-500/20 text-rose-600 dark:text-rose-400 underline';
            return (
              <span key={idx} className={cls}>
                {ch}
              </span>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="text"
            value={typedText}
            disabled={isOnlineWaiting || myRacer?.progressPct === 100}
            onChange={(e) => handleTypingChange(e.target.value)}
            data-testid="typing-race-input"
            placeholder={
              isOnlineWaiting
                ? lang === 'id'
                  ? 'Menunggu pemain lain bergabung ke room...'
                  : 'Waiting for other players to join room...'
                : lang === 'id'
                ? 'Ketik kalimat di atas secepat dan setepat mungkin...'
                : 'Type the sentence above as fast and accurately as possible...'
            }
            className="flex-1 min-w-[220px] px-4 py-3 rounded-xl bg-slate-50 dark:bg-[#181C26] border border-slate-200 dark:border-[#2A3040] font-mono text-sm text-slate-900 dark:text-white"
          />

          <button
            type="button"
            disabled={isOnlineWaiting || myRacer?.progressPct === 100}
            onClick={() => {
              const nextLen = Math.min(targetText.length, typedText.length + 18);
              handleTypingChange(targetText.slice(0, nextLen));
            }}
            data-testid="typing-turbo-burst-btn"
            className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-45 text-white text-xs font-bold cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>{lang === 'id' ? 'Dorong Turbo (+18 Huruf)' : 'Turbo Burst (+18 Chars)'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

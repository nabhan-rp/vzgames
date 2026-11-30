import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Calculator,
  CheckCircle2,
  Coffee,
  Compass,
  Crown,
  Droplets,
  Eye,
  Palette,
  RotateCcw,
  Ship,
  Star,
  Sun,
  Target,
  Trophy,
  Volume2,
  Wind,
} from 'lucide-react';
import { ARENA_CHROME_I18N } from '../../data/allGamesI18n';
import {
  CULTURAL_GAME_COPY,
  getCommonUi,
  type CulturalGameKey,
  type FiveLangText,
} from '../../data/culturalGamesI18n';
import {
  ANAGRAM_WORD_BANK,
  HERB_SPICE_QUIZ_BANK,
  LIBRARY_CHAPTERS,
  PROVERB_QUIZ_BANK,
  TEA_INGREDIENTS,
  TEA_RECIPES,
  TRAVELER_CHAPTERS,
  WEAVING_MOTIFS,
} from '../../data/culturalGamesWave2I18n';
import { useMultiplayerRoom } from '../../hooks/useMultiplayerRoom';
import type { GameLanguage } from '../../types/games';
import {
  CONSTELLATION_PATTERNS,
  HISAB_QUESTIONS,
  applyAnagramSubmit,
  applyAstrolabeGuess,
  applyAtelierAction,
  applyDominoMove,
  applyHisabAnswer,
  applyKiteDashClaim,
  applyKoiPondPlace,
  applyMirrorToggle,
  applyOrchardAction,
  applyPalaceKeepMove,
  applyPinisiAction,
  applyStarMemorySubmit,
  applySultanBid,
  applySunbowShot,
  applyTeaBrewSubmit,
  applyWave2NarrativeVote,
  applyWave2QuizAnswer,
  applyWeavingPairPick,
  canPlayDominoTile,
  chooseAstrolabeBotGuess,
  chooseAtelierBotAction,
  chooseDominoBotMove,
  chooseKiteDashBotCell,
  chooseKoiPondBotMove,
  chooseMirrorBotCell,
  chooseOrchardBotAction,
  choosePalaceKeepBotMove,
  choosePinisiBotAction,
  chooseSultanBotCard,
  chooseSunbowBotPower,
  chooseWeavingBotPair,
  computeAtelierScore,
  computeOrchardScore,
  createAnagramDuelState,
  createAstrolabeLockState,
  createAtelierState,
  createDominoStarState,
  createHisabSprintState,
  createKiteDashState,
  createKoiPondState,
  createMirrorGridState,
  createOrchardState,
  createPalaceKeepState,
  createPinisiArmadaState,
  createStarMemoryState,
  createSultanAuctionState,
  createSunbowOasisState,
  createTeaBrewState,
  createWave2NarrativeState,
  createWave2QuizState,
  createWeavingMemoryState,
  isValidAnagramAnswer,
  scrambleWordDeterministic,
  type AnagramDuelState,
  type AstrolabeLockState,
  type AtelierAction,
  type AtelierState,
  type BowPower,
  type DominoStarState,
  type HisabSprintState,
  type KiteDashState,
  type KoiPondState,
  type MirrorGridState,
  type OrchardAction,
  type OrchardState,
  type PalaceKeepState,
  type PalacePieceKind,
  type PinisiAction,
  type PinisiArmadaState,
  type PondItemKind,
  type StarMemoryState,
  type SultanAuctionState,
  type SunbowOasisState,
  type TeaBrewState,
  type Wave2NarrativeState,
  type Wave2QuizState,
  type WeavingMemoryState,
} from '../../utils/culturalWave2Engines';
import { soundEngine } from '../../utils/soundEngine';
import { MultiplayerRoomBar, type PlayMode } from './MultiplayerRoomBar';

export interface Wave2GameProps {
  gameLang: GameLanguage;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

const SEAT_CARD_ACTIVE: Record<number, string> = {
  1: 'border-amber-500 bg-amber-50/75 dark:bg-amber-950/35 text-amber-950 dark:text-amber-200',
  2: 'border-teal-500 bg-teal-50/75 dark:bg-teal-950/35 text-teal-950 dark:text-teal-200',
  3: 'border-rose-500 bg-rose-50/75 dark:bg-rose-950/35 text-rose-950 dark:text-rose-200',
  4: 'border-blue-500 bg-blue-50/75 dark:bg-blue-950/35 text-blue-950 dark:text-blue-200',
  5: 'border-emerald-500 bg-emerald-50/75 dark:bg-emerald-950/35 text-emerald-950 dark:text-emerald-200',
  6: 'border-indigo-500 bg-indigo-50/75 dark:bg-indigo-950/35 text-indigo-950 dark:text-indigo-200',
};

function makeLocalRoster(mode: PlayMode, gameLang: GameLanguage, register: 'casual' | 'refined') {
  const ui = getCommonUi(gameLang, register);
  return mode === 'bot'
    ? [
        { seat: 1, name: ui.you },
        { seat: 2, name: ui.bot },
      ]
    : [
        { seat: 1, name: ui.player(1) },
        { seat: 2, name: ui.player(2) },
      ];
}

function Wave2Header({
  gameKey,
  gameLang,
  roundText,
  statusText,
  canReset,
  onReset,
}: {
  gameKey: CulturalGameKey;
  gameLang: GameLanguage;
  roundText?: string;
  statusText: string;
  canReset: boolean;
  onReset: () => void;
}) {
  const meta = CULTURAL_GAME_COPY[gameKey];
  const ui = getCommonUi(gameLang, meta.register);
  return (
    <div className="space-y-2 pb-3 border-b border-slate-200 dark:border-[#232732]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-amber-700 dark:text-amber-400">
              {meta.title[gameLang]}
            </span>
            {roundText && (
              <>
                <span aria-hidden="true">·</span>
                <span className={`${gameLang === 'ar' ? 'font-arabic' : 'font-mono'} tabular-nums`}>
                  {roundText}
                </span>
              </>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {meta.ruleHint[gameLang]}
          </p>
        </div>
        {canReset && (
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onReset();
            }}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#181C26] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-amber-500 cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            <span>{ui.reset}</span>
          </button>
        )}
      </div>
      <p
        data-testid="cultural-status-line"
        className="text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-[#181C26] border border-slate-200/80 dark:border-[#232732] rounded-lg px-3 py-2"
      >
        {statusText}
      </p>
    </div>
  );
}

function Wave2WinnerBanner({
  winnerSeat,
  players,
  gameLang,
  register,
  showRestart,
  onRestart,
}: {
  winnerSeat: number | 'draw' | null;
  players: Array<{ seat: number; name: string }>;
  gameLang: GameLanguage;
  register: 'casual' | 'refined';
  showRestart: boolean;
  onRestart: () => void;
}) {
  if (winnerSeat === null) return null;
  const ui = getCommonUi(gameLang, register);
  const label =
    winnerSeat === 'draw'
      ? ui.drawBanner
      : ui.winnerBanner(players.find((p) => p.seat === winnerSeat)?.name || `P${winnerSeat}`);

  return (
    <div
      data-testid="cultural-winner-banner"
      className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-300 dark:border-amber-700/70 flex flex-wrap items-center justify-between gap-2.5"
    >
      <div className="flex items-center gap-2 text-sm font-bold text-amber-950 dark:text-amber-200">
        <Trophy className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
        <span>{label}</span>
      </div>
      {showRestart && (
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onRestart();
          }}
          className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5 shrink-0" />
          <span>{ui.playAgain}</span>
        </button>
      )}
    </div>
  );
}

function PlayerScoreStrip({
  players,
  activeSeat,
  gameLang,
  ptsLabel,
}: {
  players: Array<{ seat: number; name: string; score: number; extra?: string }>;
  activeSeat: number | null;
  gameLang: GameLanguage;
  ptsLabel: string;
}) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
      {players.map((p) => {
        const isActive = activeSeat === p.seat;
        const style = isActive
          ? SEAT_CARD_ACTIVE[p.seat] || SEAT_CARD_ACTIVE[1]
          : 'border-slate-200 dark:border-[#232732] bg-slate-50/70 dark:bg-[#181C26] text-slate-700 dark:text-slate-200';
        return (
          <div
            key={p.seat}
            className={`px-3 py-2 rounded-xl border transition-colors min-w-0 ${style}`}
          >
            <div className="text-[11px] font-semibold truncate">{p.name}</div>
            <div className="mt-0.5 flex items-baseline justify-between gap-1">
              <span
                className={`text-sm font-bold tabular-nums ${gameLang === 'ar' ? 'font-arabic' : 'font-mono'}`}
              >
                {p.score} {ptsLabel}
              </span>
              {p.extra && <span className="text-[11px] opacity-80 truncate">{p.extra}</span>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function useSubmitFinalScore(
  winnerSeat: number | 'draw' | null,
  myScore: number,
  metricLabel: string,
  onScoreSubmit: (score: number, metricLabel: string) => void
) {
  const reportedRef = useRef(false);
  useEffect(() => {
    if (winnerSeat !== null && !reportedRef.current) {
      reportedRef.current = true;
      onScoreSubmit(Math.max(0, Math.round(myScore)), metricLabel);
    }
    if (winnerSeat === null) {
      reportedRef.current = false;
    }
  }, [winnerSeat, myScore, metricLabel, onScoreSubmit]);
}

// =============================================================================
// 1. LAYANG ANGIN SENJA (Arcade & Refleks)
// =============================================================================
const KITE_LABELS: Record<'thermal' | 'golden_ribbon' | 'squall' | 'gust', FiveLangText> = {
  thermal: { id: 'Termal', en: 'Thermal', jv: 'Angin', su: 'Termal', ar: 'دافئ' },
  golden_ribbon: { id: 'Pita Emas', en: 'Gold Ribbon', jv: 'Pita Emas', su: 'Pita Emas', ar: 'شريط ذهبي' },
  squall: { id: 'Badai', en: 'Squall', jv: 'Bledheg', su: 'Guludug', ar: 'عاصفة' },
  gust: { id: 'Hembusan', en: 'Gust+', jv: 'Semilir+', su: 'Angin+', ar: 'هبّة+' },
};

export function LayangAnginSenjaGame({ gameLang, onScoreSubmit }: Wave2GameProps) {
  const [mode, setMode] = useState<PlayMode>('bot');
  const [seed, setSeed] = useState(17);
  const [localState, setLocalState] = useState<KiteDashState>(() =>
    createKiteDashState(makeLocalRoster('bot', gameLang, 'casual'), 17)
  );
  const mp = useMultiplayerRoom<KiteDashState>('layang-angin-senja');
  const ui = getCommonUi(gameLang, 'casual');

  const isOnline = mode === 'online2p' && Boolean(mp.roomCode && mp.remoteState);
  const state = isOnline && mp.remoteState ? mp.remoteState : localState;
  const mySeat = isOnline ? mp.seat || 1 : 1;

  const resetLocal = useCallback(
    (nextMode: PlayMode) => {
      const nextSeed = seed + 3;
      setSeed(nextSeed);
      setLocalState(createKiteDashState(makeLocalRoster(nextMode, gameLang, 'casual'), nextSeed));
    },
    [gameLang, seed]
  );

  useEffect(() => {
    if (mode !== 'online2p') {
      setLocalState((prev) => ({
        ...prev,
        players: prev.players.map((p, i) => ({
          ...p,
          name: makeLocalRoster(mode, gameLang, 'casual')[i]?.name || p.name,
        })),
      }));
    }
  }, [gameLang, mode]);

  useEffect(() => {
    if (mode !== 'bot' || localState.winnerSeat !== null || localState.turnSeat !== 2) return;
    const t = setTimeout(() => {
      const pick = chooseKiteDashBotCell(localState);
      const next = applyKiteDashClaim(localState, 2, pick);
      if (next) {
        soundEngine.playPickup();
        setLocalState(next);
      }
    }, 360);
    return () => clearTimeout(t);
  }, [mode, localState]);

  const myScore = state.players.find((p) => p.seat === mySeat)?.score ?? 0;
  useSubmitFinalScore(state.winnerSeat, myScore, ui.pts, onScoreSubmit);

  const handleClaim = (idx: number) => {
    if (state.winnerSeat !== null) return;
    if (isOnline) {
      if (state.turnSeat !== mySeat) return;
      soundEngine.playPickup();
      mp.sendMove({ cellIdx: idx });
      return;
    }
    const seat = mode === 'bot' ? 1 : state.turnSeat;
    if (state.turnSeat !== seat) return;
    const next = applyKiteDashClaim(localState, seat, idx);
    if (next) {
      soundEngine.playPickup();
      setLocalState(next);
    }
  };

  const turnPlayer = state.players.find((p) => p.seat === state.turnSeat);
  const statusText =
    state.winnerSeat !== null
      ? state.winnerSeat === 'draw'
        ? ui.drawBanner
        : ui.winnerBanner(state.players.find((p) => p.seat === state.winnerSeat)?.name || '')
      : isOnline && state.turnSeat !== mySeat
      ? ui.waitTurn
      : ui.turnOf(turnPlayer?.name || '');

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={gameLang}
        mode={mode}
        onSelectMode={(next) => {
          setMode(next);
          if (next !== 'online2p') resetLocal(next);
        }}
        roomCode={mp.roomCode}
        seat={mp.seat}
        maxPlayers={4}
        players={mp.players}
        connecting={mp.connecting}
        error={mp.error}
        onCreateRoom={(name) => mp.createRoom(name)}
        onJoinRoom={(code, name) => mp.joinRoom(code, name)}
        onRematch={() => mp.requestRematch()}
        onLeaveRoom={mp.leaveRoom}
      />

      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
        <Wave2Header
          gameKey="layang-angin-senja"
          gameLang={gameLang}
          roundText={`${state.claimedCount}/${state.maxClaims}`}
          statusText={statusText}
          canReset={!isOnline}
          onReset={() => resetLocal(mode)}
        />

        <PlayerScoreStrip
          players={state.players}
          activeSeat={state.winnerSeat === null ? state.turnSeat : null}
          gameLang={gameLang}
          ptsLabel={ui.pts}
        />

        <div className="grid grid-cols-4 gap-2">
          {state.cells.map((cell, idx) => {
            const claimed = cell.claimedBy !== null;
            const kindStyle =
              cell.kind === 'golden_ribbon'
                ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/35 text-amber-900 dark:text-amber-200'
                : cell.kind === 'squall'
                ? 'border-rose-300 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/30 text-rose-800 dark:text-rose-200'
                : cell.kind === 'gust'
                ? 'border-teal-400 bg-teal-50 dark:bg-teal-950/30 text-teal-900 dark:text-teal-200'
                : 'border-sky-200 dark:border-sky-900 bg-sky-50/70 dark:bg-sky-950/25 text-sky-900 dark:text-sky-200';
            return (
              <button
                key={idx}
                type="button"
                disabled={claimed || state.winnerSeat !== null}
                onClick={() => handleClaim(idx)}
                className={`min-h-[68px] p-2 rounded-xl border text-center flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer disabled:cursor-default ${
                  claimed
                    ? 'border-slate-200 dark:border-[#232732] bg-slate-100/80 dark:bg-[#181C26] text-slate-400 dark:text-slate-500 opacity-75'
                    : `${kindStyle} hover:scale-[1.02]`
                }`}
              >
                <span className="text-base" aria-hidden="true">
                  {claimed
                    ? `P${cell.claimedBy}`
                    : cell.kind === 'golden_ribbon'
                    ? '🪁'
                    : cell.kind === 'squall'
                    ? '⚡'
                    : cell.kind === 'gust'
                    ? '💨'
                    : '🌤️'}
                </span>
                <span className="text-[11px] font-semibold leading-tight">
                  {KITE_LABELS[cell.kind][gameLang]}
                </span>
                <span className="text-[11px] font-bold tabular-nums">
                  {cell.points > 0 ? `+${cell.points}` : cell.points}
                </span>
              </button>
            );
          })}
        </div>

        <Wave2WinnerBanner
          winnerSeat={state.winnerSeat}
          players={state.players}
          gameLang={gameLang}
          register="casual"
          showRestart={!isOnline}
          onRestart={() => resetLocal(mode)}
        />
      </div>
    </div>
  );
}

// =============================================================================
// 2. PANAH SURYA OASIS (Action & Aksi)
// =============================================================================
const BOW_POWER_LABELS: Record<BowPower, FiveLangText> = {
  low: { id: 'Tarikan Rendah', en: 'Low Draw', jv: 'Tarikan Cendhèk', su: 'Tarikan Handap', ar: 'شدّ خفيف' },
  mid: { id: 'Tarikan Sedang', en: 'Mid Draw', jv: 'Tarikan Sedheng', su: 'Tarikan Sedeng', ar: 'شدّ متوسط' },
  high: { id: 'Tarikan Tinggi', en: 'High Draw', jv: 'Tarikan Dhuwur', su: 'Tarikan Luhur', ar: 'شدّ قوي' },
};

const WIND_LABELS: Record<'-1' | '0' | '1', FiveLangText> = {
  '-1': { id: 'Angin Kiri (-1)', en: 'Left Wind (-1)', jv: 'Angin Kiwa (-1)', su: 'Angin Kénca (-1)', ar: 'رياح يسار (-1)' },
  '0': { id: 'Angin Tenang (0)', en: 'Calm Wind (0)', jv: 'Angin Anteng (0)', su: 'Angin Tenang (0)', ar: 'رياح هادئة (0)' },
  '1': { id: 'Angin Kanan (+1)', en: 'Right Wind (+1)', jv: 'Angin Tengen (+1)', su: 'Angin Katuhu (+1)', ar: 'رياح يمين (+1)' },
};

export function PanahSuryaOasisGame({ gameLang, onScoreSubmit }: Wave2GameProps) {
  const [mode, setMode] = useState<PlayMode>('bot');
  const [localState, setLocalState] = useState<SunbowOasisState>(() =>
    createSunbowOasisState(makeLocalRoster('bot', gameLang, 'casual'))
  );
  const mp = useMultiplayerRoom<SunbowOasisState>('panah-surya-oasis');
  const ui = getCommonUi(gameLang, 'casual');

  const isOnline = mode === 'online2p' && Boolean(mp.roomCode && mp.remoteState);
  const state = isOnline && mp.remoteState ? mp.remoteState : localState;
  const mySeat = isOnline ? mp.seat || 1 : 1;

  const resetLocal = useCallback(
    (nextMode: PlayMode) => {
      setLocalState(createSunbowOasisState(makeLocalRoster(nextMode, gameLang, 'casual')));
    },
    [gameLang]
  );

  useEffect(() => {
    if (mode !== 'online2p') {
      setLocalState((prev) => ({
        ...prev,
        players: prev.players.map((p, i) => ({
          ...p,
          name: makeLocalRoster(mode, gameLang, 'casual')[i]?.name || p.name,
        })),
      }));
    }
  }, [gameLang, mode]);

  const activeSeat = isOnline
    ? mySeat
    : state.players.find((p) => !state.submittedSeats.includes(p.seat))?.seat ?? 1;

  const myScore = state.players.find((p) => p.seat === mySeat)?.score ?? 0;
  useSubmitFinalScore(state.winnerSeat, myScore, ui.pts, onScoreSubmit);

  const handleShoot = (power: BowPower) => {
    if (state.winnerSeat !== null) return;
    if (isOnline) {
      if (state.submittedSeats.includes(mySeat)) return;
      soundEngine.playClick();
      mp.sendMove({ power });
      return;
    }
    let next = applySunbowShot(localState, activeSeat, power);
    if (!next) return;
    soundEngine.playPickup();
    if (mode === 'bot' && next.winnerSeat === null && !next.submittedSeats.includes(2)) {
      const botPower = chooseSunbowBotPower(next);
      const afterBot = applySunbowShot(next, 2, botPower);
      if (afterBot) next = afterBot;
    }
    setLocalState(next);
  };

  const activePlayer = state.players.find((p) => p.seat === activeSeat);
  const statusText =
    state.winnerSeat !== null
      ? state.winnerSeat === 'draw'
        ? ui.drawBanner
        : ui.winnerBanner(state.players.find((p) => p.seat === state.winnerSeat)?.name || '')
      : isOnline && state.submittedSeats.includes(mySeat)
      ? ui.waitTurn
      : ui.turnOf(activePlayer?.name || '');

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={gameLang}
        mode={mode}
        onSelectMode={(next) => {
          setMode(next);
          if (next !== 'online2p') resetLocal(next);
        }}
        roomCode={mp.roomCode}
        seat={mp.seat}
        maxPlayers={4}
        players={mp.players}
        connecting={mp.connecting}
        error={mp.error}
        onCreateRoom={(name) => mp.createRoom(name)}
        onJoinRoom={(code, name) => mp.joinRoom(code, name)}
        onRematch={() => mp.requestRematch()}
        onLeaveRoom={mp.leaveRoom}
      />

      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
        <Wave2Header
          gameKey="panah-surya-oasis"
          gameLang={gameLang}
          roundText={ui.round(state.round, state.maxRounds)}
          statusText={statusText}
          canReset={!isOnline}
          onReset={() => resetLocal(mode)}
        />

        <PlayerScoreStrip
          players={state.players.map((p) => ({
            ...p,
            extra: p.lastHit !== null ? `+${p.lastHit}` : undefined,
          }))}
          activeSeat={state.winnerSeat === null ? activeSeat : null}
          gameLang={gameLang}
          ptsLabel={ui.pts}
        />

        <div className="p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/60 space-y-3">
          <div className="flex items-center justify-between text-xs font-semibold text-amber-900 dark:text-amber-200">
            <span className="inline-flex items-center gap-1.5">
              <Wind className="w-4 h-4" />
              {WIND_LABELS[String(state.windDrift) as '-1' | '0' | '1'][gameLang]}
            </span>
            <span className="inline-flex items-center gap-1">
              <Target className="w-4 h-4 text-rose-600 dark:text-rose-400" />
              <span>#{state.targetZone + 1}</span>
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[0, 1, 2].map((zone) => {
              const isTarget = state.targetZone === zone;
              return (
                <div
                  key={zone}
                  className={`py-4 rounded-xl border text-center font-bold text-sm ${
                    isTarget
                      ? 'border-amber-500 bg-amber-200/75 dark:bg-amber-900/50 text-amber-950 dark:text-amber-100'
                      : 'border-slate-200 dark:border-[#232732] bg-white/80 dark:bg-[#181C26] text-slate-500'
                  }`}
                >
                  {isTarget ? '🎯 +50' : `○ ${zone + 1}`}
                </div>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {(['low', 'mid', 'high'] as BowPower[]).map((pwr) => (
            <button
              key={pwr}
              type="button"
              disabled={state.winnerSeat !== null || (isOnline && state.submittedSeats.includes(mySeat))}
              onClick={() => handleShoot(pwr)}
              className="min-h-[48px] px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
            >
              🏹 {BOW_POWER_LABELS[pwr][gameLang]}
            </button>
          ))}
        </div>

        <Wave2WinnerBanner
          winnerSeat={state.winnerSeat}
          players={state.players}
          gameLang={gameLang}
          register="casual"
          showRestart={!isOnline}
          onRestart={() => resetLocal(mode)}
        />
      </div>
    </div>
  );
}

// =============================================================================
// 3. PINISI PELINTAS BADAI (Action & Aksi)
// =============================================================================
const PINISI_ACTIONS: Array<{ id: PinisiAction; icon: string; label: FiveLangText; desc: FiveLangText }> = [
  {
    id: 'broadside',
    icon: '💥',
    label: { id: 'Meriam Lambung', en: 'Broadside', jv: 'Mriyem Lambung', su: 'Meriam Lambung', ar: 'مدفعية الجانب' },
    desc: { id: '26 DMG', en: '26 DMG', jv: '26 DMG', su: '26 DMG', ar: '26 ضرر' },
  },
  {
    id: 'grappling',
    icon: '⚓',
    label: { id: 'Kail Serbu', en: 'Grapple Hook', jv: 'Jangkar Serbu', su: 'Kail Serbu', ar: 'خطاف الهجوم' },
    desc: { id: '20 DMG', en: '20 DMG', jv: '20 DMG', su: '20 DMG', ar: '20 ضرر' },
  },
  {
    id: 'storm_sail',
    icon: '⛵',
    label: { id: 'Layar Badai', en: 'Storm Sail', jv: 'Layar Badai', su: 'Layar Badai', ar: 'شراع العاصفة' },
    desc: { id: '+20 Perisai', en: '+20 Shield', jv: '+20 Tamèng', su: '+20 Taméng', ar: '+20 درع' },
  },
  {
    id: 'repair_hull',
    icon: '🛠️',
    label: { id: 'Reparasi Kapal', en: 'Repair Hull', jv: 'Dandani Kapal', su: 'Ome Kapal', ar: 'إصلاح الهيكل' },
    desc: { id: '+18 HP', en: '+18 HP', jv: '+18 HP', su: '+18 HP', ar: '+18 صحة' },
  },
];

export function KapalPinisiBadaiGame({ gameLang, onScoreSubmit }: Wave2GameProps) {
  const [mode, setMode] = useState<PlayMode>('bot');
  const [localState, setLocalState] = useState<PinisiArmadaState>(() =>
    createPinisiArmadaState(makeLocalRoster('bot', gameLang, 'casual'))
  );
  const mp = useMultiplayerRoom<PinisiArmadaState>('kapal-pinisi-badai');
  const ui = getCommonUi(gameLang, 'casual');

  const isOnline = mode === 'online2p' && Boolean(mp.roomCode && mp.remoteState);
  const state = isOnline && mp.remoteState ? mp.remoteState : localState;
  const mySeat = isOnline ? mp.seat || 1 : 1;

  const resetLocal = useCallback(
    (nextMode: PlayMode) => {
      setLocalState(createPinisiArmadaState(makeLocalRoster(nextMode, gameLang, 'casual')));
    },
    [gameLang]
  );

  useEffect(() => {
    if (mode !== 'online2p') {
      setLocalState((prev) => ({
        ...prev,
        players: prev.players.map((p, i) => ({
          ...p,
          name: makeLocalRoster(mode, gameLang, 'casual')[i]?.name || p.name,
        })),
      }));
    }
  }, [gameLang, mode]);

  useEffect(() => {
    if (mode !== 'bot' || localState.winnerSeat !== null || localState.turnSeat !== 2) return;
    const t = setTimeout(() => {
      const cmd = choosePinisiBotAction(localState, 2);
      const next = applyPinisiAction(localState, 2, cmd);
      if (next) {
        soundEngine.playPickup();
        setLocalState(next);
      }
    }, 380);
    return () => clearTimeout(t);
  }, [mode, localState]);

  const myPlayer = state.players.find((p) => p.seat === mySeat);
  useSubmitFinalScore(state.winnerSeat, (myPlayer?.hp ?? 0) * 2 + (myPlayer?.score ?? 0), ui.pts, onScoreSubmit);

  const handleAct = (action: PinisiAction) => {
    if (state.winnerSeat !== null) return;
    if (isOnline) {
      if (state.turnSeat !== mySeat) return;
      soundEngine.playPickup();
      mp.sendMove({ action });
      return;
    }
    const seat = mode === 'bot' ? 1 : state.turnSeat;
    if (state.turnSeat !== seat) return;
    const next = applyPinisiAction(localState, seat, action);
    if (next) {
      soundEngine.playPickup();
      setLocalState(next);
    }
  };

  const turnPlayer = state.players.find((p) => p.seat === state.turnSeat);
  const statusText =
    state.winnerSeat !== null
      ? state.winnerSeat === 'draw'
        ? ui.drawBanner
        : ui.winnerBanner(state.players.find((p) => p.seat === state.winnerSeat)?.name || '')
      : isOnline && state.turnSeat !== mySeat
      ? ui.waitTurn
      : ui.turnOf(turnPlayer?.name || '');

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={gameLang}
        mode={mode}
        onSelectMode={(next) => {
          setMode(next);
          if (next !== 'online2p') resetLocal(next);
        }}
        roomCode={mp.roomCode}
        seat={mp.seat}
        maxPlayers={4}
        players={mp.players}
        connecting={mp.connecting}
        error={mp.error}
        onCreateRoom={(name) => mp.createRoom(name)}
        onJoinRoom={(code, name) => mp.joinRoom(code, name)}
        onRematch={() => mp.requestRematch()}
        onLeaveRoom={mp.leaveRoom}
      />

      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
        <Wave2Header
          gameKey="kapal-pinisi-badai"
          gameLang={gameLang}
          roundText={ui.round(state.round, state.maxRounds)}
          statusText={statusText}
          canReset={!isOnline}
          onReset={() => resetLocal(mode)}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {state.players.map((p) => {
            const active = state.winnerSeat === null && state.turnSeat === p.seat;
            return (
              <div
                key={p.seat}
                className={`p-3.5 rounded-xl border ${
                  active
                    ? SEAT_CARD_ACTIVE[p.seat] || SEAT_CARD_ACTIVE[1]
                    : 'border-slate-200 dark:border-[#232732] bg-slate-50/70 dark:bg-[#181C26]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs font-bold">
                  <span className="inline-flex items-center gap-1.5">
                    <Ship className="w-4 h-4 shrink-0" />
                    {p.name}
                  </span>
                  <span className="tabular-nums">
                    HP {p.hp}/100 · 🛡️ {p.shield}
                  </span>
                </div>
                <div className="mt-2 h-2.5 rounded-full bg-slate-200 dark:bg-[#232732] overflow-hidden">
                  <div
                    className="h-full bg-teal-600 dark:bg-teal-400 transition-all"
                    style={{ width: `${Math.max(0, Math.min(100, p.hp))}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-2">
          {PINISI_ACTIONS.map((a) => (
            <button
              key={a.id}
              type="button"
              disabled={state.winnerSeat !== null || (isOnline && state.turnSeat !== mySeat)}
              onClick={() => handleAct(a.id)}
              className="min-h-[54px] p-3 rounded-xl border border-slate-200 dark:border-[#2A3040] bg-slate-50 dark:bg-[#181C26] hover:border-amber-500 text-left flex items-center justify-between gap-2 cursor-pointer disabled:opacity-50"
            >
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                {a.icon} {a.label[gameLang]}
              </span>
              <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 shrink-0">
                {a.desc[gameLang]}
              </span>
            </button>
          ))}
        </div>

        <Wave2WinnerBanner
          winnerSeat={state.winnerSeat}
          players={state.players}
          gameLang={gameLang}
          register="casual"
          showRestart={!isOnline}
          onRestart={() => resetLocal(mode)}
        />
      </div>
    </div>
  );
}

// =============================================================================
// 4. PION KERATON & QASR (Strategi & Papan)
// =============================================================================
const PALACE_PIECES: Array<{ id: PalacePieceKind; glyph: string; label: FiveLangText }> = [
  { id: 'sentry', glyph: '🛡️', label: { id: 'Pengawal (+15)', en: 'Sentry (+15)', jv: 'Prajurit (+15)', su: 'Pangawal (+15)', ar: 'حارس (+15)' } },
  { id: 'knight', glyph: '♞', label: { id: 'Kesatria (Rebut)', en: 'Knight (Capture)', jv: 'Kesatria (Rebut)', su: 'Kasatria (Rebut)', ar: 'فارس (أسر)' } },
  { id: 'citadel', glyph: '🏰', label: { id: 'Menara (+25/+8)', en: 'Citadel (+25/+8)', jv: 'Menara (+25/+8)', su: 'Menara (+25/+8)', ar: 'قلعة (+25/+8)' } },
];

export function CaturBentengKeratonGame({ gameLang, onScoreSubmit }: Wave2GameProps) {
  const [mode, setMode] = useState<PlayMode>('bot');
  const [piece, setPiece] = useState<PalacePieceKind>('knight');
  const [localState, setLocalState] = useState<PalaceKeepState>(() =>
    createPalaceKeepState(makeLocalRoster('bot', gameLang, 'refined'))
  );
  const mp = useMultiplayerRoom<PalaceKeepState>('catur-benteng-keraton');
  const ui = getCommonUi(gameLang, 'refined');

  const isOnline = mode === 'online2p' && Boolean(mp.roomCode && mp.remoteState);
  const state = isOnline && mp.remoteState ? mp.remoteState : localState;
  const mySeat = isOnline ? mp.seat || 1 : 1;

  const resetLocal = useCallback(
    (nextMode: PlayMode) => {
      setLocalState(createPalaceKeepState(makeLocalRoster(nextMode, gameLang, 'refined')));
    },
    [gameLang]
  );

  useEffect(() => {
    if (mode !== 'online2p') {
      setLocalState((prev) => ({
        ...prev,
        players: prev.players.map((p, i) => ({
          ...p,
          name: makeLocalRoster(mode, gameLang, 'refined')[i]?.name || p.name,
        })),
      }));
    }
  }, [gameLang, mode]);

  useEffect(() => {
    if (mode !== 'bot' || localState.winnerSeat !== null || localState.turnSeat !== 2) return;
    const t = setTimeout(() => {
      const mv = choosePalaceKeepBotMove(localState, 2);
      const next = applyPalaceKeepMove(localState, 2, mv.cellIdx, mv.piece);
      if (next) {
        soundEngine.playPickup();
        setLocalState(next);
      }
    }, 380);
    return () => clearTimeout(t);
  }, [mode, localState]);

  const myScore = state.players.find((p) => p.seat === mySeat)?.score ?? 0;
  useSubmitFinalScore(state.winnerSeat, myScore, ui.pts, onScoreSubmit);

  const handlePlace = (idx: number) => {
    if (state.winnerSeat !== null || state.board[idx].owner !== null) return;
    if (isOnline) {
      if (state.turnSeat !== mySeat) return;
      soundEngine.playPickup();
      mp.sendMove({ cellIdx: idx, piece });
      return;
    }
    const seat = mode === 'bot' ? 1 : state.turnSeat;
    if (state.turnSeat !== seat) return;
    const next = applyPalaceKeepMove(localState, seat, idx, piece);
    if (next) {
      soundEngine.playPickup();
      setLocalState(next);
    }
  };

  const turnPlayer = state.players.find((p) => p.seat === state.turnSeat);
  const statusText =
    state.winnerSeat !== null
      ? state.winnerSeat === 'draw'
        ? ui.drawBanner
        : ui.winnerBanner(state.players.find((p) => p.seat === state.winnerSeat)?.name || '')
      : isOnline && state.turnSeat !== mySeat
      ? ui.waitTurn
      : ui.turnOf(turnPlayer?.name || '');

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={gameLang}
        mode={mode}
        onSelectMode={(next) => {
          setMode(next);
          if (next !== 'online2p') resetLocal(next);
        }}
        roomCode={mp.roomCode}
        seat={mp.seat}
        maxPlayers={4}
        players={mp.players}
        connecting={mp.connecting}
        error={mp.error}
        onCreateRoom={(name) => mp.createRoom(name)}
        onJoinRoom={(code, name) => mp.joinRoom(code, name)}
        onRematch={() => mp.requestRematch()}
        onLeaveRoom={mp.leaveRoom}
      />

      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
        <Wave2Header
          gameKey="catur-benteng-keraton"
          gameLang={gameLang}
          roundText={`${state.movesPlayed}/${state.maxMoves}`}
          statusText={statusText}
          canReset={!isOnline}
          onReset={() => resetLocal(mode)}
        />

        <PlayerScoreStrip
          players={state.players}
          activeSeat={state.winnerSeat === null ? state.turnSeat : null}
          gameLang={gameLang}
          ptsLabel={ui.pts}
        />

        <div className="grid grid-cols-3 gap-2">
          {PALACE_PIECES.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setPiece(p.id);
              }}
              aria-pressed={piece === p.id}
              className={`min-h-[44px] px-2 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                piece === p.id
                  ? 'border-amber-500 bg-amber-600 text-white'
                  : 'border-slate-200 dark:border-[#2A3040] bg-slate-50 dark:bg-[#181C26] text-slate-700 dark:text-slate-200'
              }`}
            >
              {p.glyph} {p.label[gameLang]}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-5 gap-1.5 max-w-md mx-auto">
          {state.board.map((cell, idx) => {
            const ownerStyle =
              cell.owner === 1
                ? 'border-amber-500 bg-amber-100 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200'
                : cell.owner === 2
                ? 'border-teal-500 bg-teal-100 dark:bg-teal-950/50 text-teal-900 dark:text-teal-200'
                : cell.owner === 3
                ? 'border-rose-500 bg-rose-100 dark:bg-rose-950/50 text-rose-900 dark:text-rose-200'
                : cell.owner === 4
                ? 'border-blue-500 bg-blue-100 dark:bg-blue-950/50 text-blue-900 dark:text-blue-200'
                : 'border-slate-200 dark:border-[#2A3040] bg-slate-50 dark:bg-[#181C26] hover:border-amber-500';
            const glyph =
              cell.piece === 'citadel' ? '🏰' : cell.piece === 'knight' ? '♞' : cell.piece === 'sentry' ? '🛡️' : '·';
            return (
              <button
                key={idx}
                type="button"
                disabled={cell.owner !== null || state.winnerSeat !== null}
                onClick={() => handlePlace(idx)}
                aria-label={`Cell ${idx + 1}`}
                className={`aspect-square min-h-[48px] rounded-lg border flex flex-col items-center justify-center text-base font-bold cursor-pointer disabled:cursor-default ${ownerStyle}`}
              >
                <span>{glyph}</span>
                {cell.owner && <span className="text-[10px] leading-none">P{cell.owner}</span>}
              </button>
            );
          })}
        </div>

        <Wave2WinnerBanner
          winnerSeat={state.winnerSeat}
          players={state.players}
          gameLang={gameLang}
          register="refined"
          showRestart={!isOnline}
          onRestart={() => resetLocal(mode)}
        />
      </div>
    </div>
  );
}

// =============================================================================
// 5. LELANG KARTU SULTAN (Kartu & Dek)
// =============================================================================
const RELIC_LABEL: FiveLangText = {
  id: 'Nilai Pusaka Babak Ini',
  en: 'Current Relic Treasure',
  jv: 'Ajining Pusaka Babak Iki',
  su: 'Ajén Pusaka Babak Ieu',
  ar: 'قيمة تحفة هذه الجولة',
};

export function KartuSultanPasarGame({ gameLang, onScoreSubmit }: Wave2GameProps) {
  const [mode, setMode] = useState<PlayMode>('bot');
  const [localState, setLocalState] = useState<SultanAuctionState>(() =>
    createSultanAuctionState(makeLocalRoster('bot', gameLang, 'casual'))
  );
  const mp = useMultiplayerRoom<SultanAuctionState>('kartu-sultan-pasar');
  const ui = getCommonUi(gameLang, 'casual');

  const isOnline = mode === 'online2p' && Boolean(mp.roomCode && mp.remoteState);
  const state = isOnline && mp.remoteState ? mp.remoteState : localState;
  const mySeat = isOnline ? mp.seat || 1 : 1;

  const resetLocal = useCallback(
    (nextMode: PlayMode) => {
      setLocalState(createSultanAuctionState(makeLocalRoster(nextMode, gameLang, 'casual')));
    },
    [gameLang]
  );

  useEffect(() => {
    if (mode !== 'online2p') {
      setLocalState((prev) => ({
        ...prev,
        players: prev.players.map((p, i) => ({
          ...p,
          name: makeLocalRoster(mode, gameLang, 'casual')[i]?.name || p.name,
        })),
      }));
    }
  }, [gameLang, mode]);

  const activeSeat = isOnline
    ? mySeat
    : state.players.find((p) => state.pendingBids[p.seat] === undefined)?.seat ?? 1;

  const activePlayer = state.players.find((p) => p.seat === activeSeat);
  const myScore = state.players.find((p) => p.seat === mySeat)?.score ?? 0;
  useSubmitFinalScore(state.winnerSeat, myScore, ui.pts, onScoreSubmit);

  const handleBid = (cardVal: number) => {
    if (state.winnerSeat !== null) return;
    if (isOnline) {
      if (state.pendingBids[mySeat] !== undefined) return;
      soundEngine.playPickup();
      mp.sendMove({ cardValue: cardVal });
      return;
    }
    let next = applySultanBid(localState, activeSeat, cardVal);
    if (!next) return;
    soundEngine.playPickup();
    if (mode === 'bot' && next.winnerSeat === null && next.pendingBids[2] === undefined) {
      const botCard = chooseSultanBotCard(next, 2);
      const afterBot = applySultanBid(next, 2, botCard);
      if (afterBot) next = afterBot;
    }
    setLocalState(next);
  };

  const currentRelic = state.relicValues[(state.round - 1) % state.relicValues.length];
  const statusText =
    state.winnerSeat !== null
      ? state.winnerSeat === 'draw'
        ? ui.drawBanner
        : ui.winnerBanner(state.players.find((p) => p.seat === state.winnerSeat)?.name || '')
      : isOnline && state.pendingBids[mySeat] !== undefined
      ? ui.waitTurn
      : ui.turnOf(activePlayer?.name || '');

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={gameLang}
        mode={mode}
        onSelectMode={(next) => {
          setMode(next);
          if (next !== 'online2p') resetLocal(next);
        }}
        roomCode={mp.roomCode}
        seat={mp.seat}
        maxPlayers={4}
        players={mp.players}
        connecting={mp.connecting}
        error={mp.error}
        onCreateRoom={(name) => mp.createRoom(name)}
        onJoinRoom={(code, name) => mp.joinRoom(code, name)}
        onRematch={() => mp.requestRematch()}
        onLeaveRoom={mp.leaveRoom}
      />

      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
        <Wave2Header
          gameKey="kartu-sultan-pasar"
          gameLang={gameLang}
          roundText={ui.round(state.round, state.maxRounds)}
          statusText={statusText}
          canReset={!isOnline}
          onReset={() => resetLocal(mode)}
        />

        <PlayerScoreStrip
          players={state.players}
          activeSeat={state.winnerSeat === null ? activeSeat : null}
          gameLang={gameLang}
          ptsLabel={ui.pts}
        />

        <div className="p-4 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700/60 text-center">
          <div className="text-xs font-semibold text-amber-800 dark:text-amber-300">
            {RELIC_LABEL[gameLang]}
          </div>
          <div className="mt-1 inline-flex items-center gap-2 text-2xl font-display font-bold text-amber-950 dark:text-amber-100 tabular-nums">
            <Crown className="w-6 h-6 text-amber-600 dark:text-amber-400" />
            <span>+{currentRelic} {ui.pts}</span>
          </div>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-9 gap-2">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((val) => {
            const available = activePlayer?.hand.includes(val) ?? false;
            return (
              <button
                key={val}
                type="button"
                disabled={!available || state.winnerSeat !== null || (isOnline && state.pendingBids[mySeat] !== undefined)}
                onClick={() => handleBid(val)}
                className={`min-h-[54px] rounded-xl border font-bold text-lg tabular-nums cursor-pointer transition-all ${
                  available
                    ? 'border-amber-400 bg-white dark:bg-[#181C26] text-amber-900 dark:text-amber-200 hover:bg-amber-600 hover:text-white'
                    : 'border-slate-200 dark:border-[#232732] bg-slate-100 dark:bg-[#101319] text-slate-400 opacity-45 cursor-default'
                }`}
              >
                {val}
              </button>
            );
          })}
        </div>

        <Wave2WinnerBanner
          winnerSeat={state.winnerSeat}
          players={state.players}
          gameLang={gameLang}
          register="casual"
          showRestart={!isOnline}
          onRestart={() => resetLocal(mode)}
        />
      </div>
    </div>
  );
}

// =============================================================================
// 6. DOMINO BINTANG TIMUR (Kartu & Dek)
// =============================================================================
const DOMINO_SIDE_LABELS: Record<'left' | 'right' | 'draw', FiveLangText> = {
  left: { id: 'Pasang Kiri', en: 'Place Left', jv: 'Pasang Kiwa', su: 'Pasang Kénca', ar: 'ضع يساراً' },
  right: { id: 'Pasang Kanan', en: 'Place Right', jv: 'Pasang Tengen', su: 'Pasang Katuhu', ar: 'ضع يميناً' },
  draw: { id: 'Ambil / Lewat', en: 'Draw / Pass', jv: 'Jupuk / Liwat', su: 'Candak / Liwat', ar: 'سحب / تمرير' },
};

export function DominoBintangLimaGame({ gameLang, onScoreSubmit }: Wave2GameProps) {
  const [mode, setMode] = useState<PlayMode>('bot');
  const [side, setSide] = useState<'left' | 'right'>('right');
  const [localState, setLocalState] = useState<DominoStarState>(() =>
    createDominoStarState(makeLocalRoster('bot', gameLang, 'casual'))
  );
  const mp = useMultiplayerRoom<DominoStarState>('domino-bintang-lima');
  const ui = getCommonUi(gameLang, 'casual');

  const isOnline = mode === 'online2p' && Boolean(mp.roomCode && mp.remoteState);
  const state = isOnline && mp.remoteState ? mp.remoteState : localState;
  const mySeat = isOnline ? mp.seat || 1 : 1;

  const resetLocal = useCallback(
    (nextMode: PlayMode) => {
      setLocalState(createDominoStarState(makeLocalRoster(nextMode, gameLang, 'casual')));
    },
    [gameLang]
  );

  useEffect(() => {
    if (mode !== 'online2p') {
      setLocalState((prev) => ({
        ...prev,
        players: prev.players.map((p, i) => ({
          ...p,
          name: makeLocalRoster(mode, gameLang, 'casual')[i]?.name || p.name,
        })),
      }));
    }
  }, [gameLang, mode]);

  useEffect(() => {
    if (mode !== 'bot' || localState.winnerSeat !== null || localState.turnSeat !== 2) return;
    const t = setTimeout(() => {
      const mv = chooseDominoBotMove(localState, 2);
      const next = applyDominoMove(localState, 2, mv);
      if (next) {
        soundEngine.playPickup();
        setLocalState(next);
      }
    }, 420);
    return () => clearTimeout(t);
  }, [mode, localState]);

  const activeSeat = isOnline ? mySeat : mode === 'bot' ? 1 : state.turnSeat;
  const activePlayer = state.players.find((p) => p.seat === activeSeat);
  const myScore = state.players.find((p) => p.seat === mySeat)?.score ?? 0;
  useSubmitFinalScore(state.winnerSeat, myScore, ui.pts, onScoreSubmit);

  const handleTilePlay = (tileIdx: number) => {
    if (state.winnerSeat !== null || state.turnSeat !== activeSeat) return;
    const tile = activePlayer?.hand[tileIdx];
    if (!tile) return;
    const chosenSide: 'left' | 'right' = canPlayDominoTile(state, tile, side)
      ? side
      : canPlayDominoTile(state, tile, 'left')
      ? 'left'
      : 'right';
    if (!canPlayDominoTile(state, tile, chosenSide)) return;

    if (isOnline) {
      soundEngine.playPickup();
      mp.sendMove({ kind: 'play', tileIdx, side: chosenSide });
      return;
    }
    const next = applyDominoMove(localState, activeSeat, {
      kind: 'play',
      tileIdx,
      side: chosenSide,
    });
    if (next) {
      soundEngine.playPickup();
      setLocalState(next);
    }
  };

  const handleDrawPass = () => {
    if (state.winnerSeat !== null || state.turnSeat !== activeSeat) return;
    if (isOnline) {
      soundEngine.playClick();
      mp.sendMove({ kind: 'draw_pass' });
      return;
    }
    const next = applyDominoMove(localState, activeSeat, { kind: 'draw_pass' });
    if (next) {
      soundEngine.playClick();
      setLocalState(next);
    }
  };

  const turnPlayer = state.players.find((p) => p.seat === state.turnSeat);
  const statusText =
    state.winnerSeat !== null
      ? state.winnerSeat === 'draw'
        ? ui.drawBanner
        : ui.winnerBanner(state.players.find((p) => p.seat === state.winnerSeat)?.name || '')
      : isOnline && state.turnSeat !== mySeat
      ? ui.waitTurn
      : ui.turnOf(turnPlayer?.name || '');

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={gameLang}
        mode={mode}
        onSelectMode={(next) => {
          setMode(next);
          if (next !== 'online2p') resetLocal(next);
        }}
        roomCode={mp.roomCode}
        seat={mp.seat}
        maxPlayers={4}
        players={mp.players}
        connecting={mp.connecting}
        error={mp.error}
        onCreateRoom={(name) => mp.createRoom(name)}
        onJoinRoom={(code, name) => mp.joinRoom(code, name)}
        onRematch={() => mp.requestRematch()}
        onLeaveRoom={mp.leaveRoom}
      />

      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
        <Wave2Header
          gameKey="domino-bintang-lima"
          gameLang={gameLang}
          roundText={`🀱 ${state.boneyard.length}`}
          statusText={statusText}
          canReset={!isOnline}
          onReset={() => resetLocal(mode)}
        />

        <PlayerScoreStrip
          players={state.players.map((p) => ({ ...p, extra: `${p.hand.length} 🀱` }))}
          activeSeat={state.winnerSeat === null ? state.turnSeat : null}
          gameLang={gameLang}
          ptsLabel={ui.pts}
        />

        {/* Domino Table Chain */}
        <div
          dir="ltr"
          className="p-3.5 rounded-xl bg-teal-50/70 dark:bg-teal-950/25 border border-teal-200 dark:border-teal-800/60 min-h-[82px] flex flex-wrap items-center justify-center gap-1.5"
        >
          {state.chain.length === 0 ? (
            <span className="text-xs font-medium text-teal-800 dark:text-teal-300">
              {state.leftEnd === null ? '✦' : ''}
            </span>
          ) : (
            state.chain.map((tile, i) => (
              <span
                key={i}
                className="inline-flex items-center rounded-lg border border-amber-400 bg-white dark:bg-[#181C26] text-xs font-bold text-slate-800 dark:text-slate-100 shadow-xs"
              >
                <span className="px-2 py-1.5 border-r border-slate-200 dark:border-[#2A3040] tabular-nums">
                  {tile.a}
                </span>
                <span className="px-2 py-1.5 tabular-nums">{tile.b}</span>
              </span>
            ))
          )}
        </div>

        {/* Side toggle + Draw/Pass */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#181C26]">
            {(['left', 'right'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSide(s)}
                aria-pressed={side === s}
                className={`min-h-[38px] px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                  side === s
                    ? 'bg-amber-600 text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {DOMINO_SIDE_LABELS[s][gameLang]}
                {state.leftEnd !== null && s === 'left' ? ` (${state.leftEnd})` : ''}
                {state.rightEnd !== null && s === 'right' ? ` (${state.rightEnd})` : ''}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={state.winnerSeat !== null || state.turnSeat !== activeSeat}
            onClick={handleDrawPass}
            className="min-h-[40px] px-3.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#181C26] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-amber-500 cursor-pointer disabled:opacity-45"
          >
            {DOMINO_SIDE_LABELS.draw[gameLang]}
          </button>
        </div>

        {/* Active Player Hand */}
        <div dir="ltr" className="flex flex-wrap items-center gap-2">
          {(activePlayer?.hand || []).map((tile, idx) => {
            const playable =
              state.winnerSeat === null &&
              state.turnSeat === activeSeat &&
              (canPlayDominoTile(state, tile, 'left') || canPlayDominoTile(state, tile, 'right'));
            return (
              <button
                key={`${tile.a}-${tile.b}-${idx}`}
                type="button"
                disabled={!playable}
                onClick={() => handleTilePlay(idx)}
                className={`min-h-[48px] inline-flex items-center rounded-xl border text-sm font-bold tabular-nums transition-all ${
                  playable
                    ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-100 hover:bg-amber-600 hover:text-white cursor-pointer'
                    : 'border-slate-200 dark:border-[#232732] bg-slate-100 dark:bg-[#181C26] text-slate-400 opacity-55 cursor-default'
                }`}
              >
                <span className="px-3 py-2 border-r border-current/20">{tile.a}</span>
                <span className="px-3 py-2">{tile.b}</span>
              </button>
            );
          })}
        </div>

        <Wave2WinnerBanner
          winnerSeat={state.winnerSeat}
          players={state.players}
          gameLang={gameLang}
          register="casual"
          showRestart={!isOnline}
          onRestart={() => resetLocal(mode)}
        />
      </div>
    </div>
  );
}

// =============================================================================
// 7 & 13. SHARED 5-LANGUAGE QUIZ ARENA (Herbal/Rempah & Peribahasa 5 Bangsa)
// =============================================================================
function Wave2QuizArena({
  gameKey,
  bankKind,
  gameLang,
  onScoreSubmit,
}: Wave2GameProps & { gameKey: 'jelajah-herbal-rempah' | 'peribahasa-lima-basa'; bankKind: 'herbs' | 'proverbs' }) {
  const [mode, setMode] = useState<PlayMode>('bot');
  const [localState, setLocalState] = useState<Wave2QuizState>(() =>
    createWave2QuizState(makeLocalRoster('bot', gameLang, 'refined'), bankKind)
  );
  const mp = useMultiplayerRoom<Wave2QuizState>(gameKey);
  const ui = getCommonUi(gameLang, 'refined');

  const isOnline = mode === 'online2p' && Boolean(mp.roomCode && mp.remoteState);
  const state = isOnline && mp.remoteState ? mp.remoteState : localState;
  const mySeat = isOnline ? mp.seat || 1 : 1;
  const bank = bankKind === 'herbs' ? HERB_SPICE_QUIZ_BANK : PROVERB_QUIZ_BANK;
  const item = bank[state.questionIdx] || bank[0];

  const resetLocal = useCallback(
    (nextMode: PlayMode) => {
      setLocalState(createWave2QuizState(makeLocalRoster(nextMode, gameLang, 'refined'), bankKind));
    },
    [bankKind, gameLang]
  );

  useEffect(() => {
    if (mode !== 'online2p') {
      setLocalState((prev) => ({
        ...prev,
        players: prev.players.map((p, i) => ({
          ...p,
          name: makeLocalRoster(mode, gameLang, 'refined')[i]?.name || p.name,
        })),
      }));
    }
  }, [gameLang, mode]);

  const activeSeat = isOnline
    ? mySeat
    : state.players.find((p) => !state.answeredSeats.includes(p.seat))?.seat ?? 1;

  const myScore = state.players.find((p) => p.seat === mySeat)?.score ?? 0;
  useSubmitFinalScore(state.winnerSeat, myScore, ui.pts, onScoreSubmit);

  const handlePick = (choiceIdx: number) => {
    if (state.winnerSeat !== null) return;
    if (isOnline) {
      if (state.answeredSeats.includes(mySeat)) return;
      soundEngine.playClick();
      mp.sendMove({ choiceIdx });
      return;
    }
    let next = applyWave2QuizAnswer(localState, activeSeat, choiceIdx);
    if (!next) return;
    if (choiceIdx === item.correctIdx) soundEngine.playSuccess();
    else soundEngine.playHit();
    if (mode === 'bot' && next.winnerSeat === null && !next.answeredSeats.includes(2)) {
      const botPick = next.questionIdx % 3 === 0 ? (item.correctIdx + 1) % 4 : item.correctIdx;
      const afterBot = applyWave2QuizAnswer(next, 2, botPick);
      if (afterBot) next = afterBot;
    }
    setLocalState(next);
  };

  const activePlayer = state.players.find((p) => p.seat === activeSeat);
  const statusText =
    state.winnerSeat !== null
      ? state.winnerSeat === 'draw'
        ? ui.drawBanner
        : ui.winnerBanner(state.players.find((p) => p.seat === state.winnerSeat)?.name || '')
      : isOnline && state.answeredSeats.includes(mySeat)
      ? ui.waitTurn
      : ui.turnOf(activePlayer?.name || '');

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={gameLang}
        mode={mode}
        onSelectMode={(next) => {
          setMode(next);
          if (next !== 'online2p') resetLocal(next);
        }}
        roomCode={mp.roomCode}
        seat={mp.seat}
        maxPlayers={6}
        players={mp.players}
        connecting={mp.connecting}
        error={mp.error}
        onCreateRoom={(name) => mp.createRoom(name)}
        onJoinRoom={(code, name) => mp.joinRoom(code, name)}
        onRematch={() => mp.requestRematch()}
        onLeaveRoom={mp.leaveRoom}
      />

      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
        <Wave2Header
          gameKey={gameKey}
          gameLang={gameLang}
          roundText={ui.round(state.questionIdx + 1, state.totalQuestions)}
          statusText={statusText}
          canReset={!isOnline}
          onReset={() => resetLocal(mode)}
        />

        <PlayerScoreStrip
          players={state.players.map((p) => ({
            ...p,
            extra: p.streak > 1 ? `🔥${p.streak}` : undefined,
          }))}
          activeSeat={state.winnerSeat === null ? activeSeat : null}
          gameLang={gameLang}
          ptsLabel={ui.pts}
        />

        {state.winnerSeat === null && (
          <div className="space-y-3">
            <div className="p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/50">
              <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-relaxed">
                {item.question[gameLang]}
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {item.options.map((opt, idx) => (
                <button
                  key={idx}
                  type="button"
                  disabled={isOnline && state.answeredSeats.includes(mySeat)}
                  onClick={() => handlePick(idx)}
                  className="min-h-[52px] p-3.5 rounded-xl border border-slate-200 dark:border-[#2A3040] bg-slate-50 dark:bg-[#181C26] hover:border-amber-500 hover:bg-amber-50/60 dark:hover:bg-amber-950/25 text-start text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 cursor-pointer disabled:opacity-50"
                >
                  {opt[gameLang]}
                </button>
              ))}
            </div>
          </div>
        )}

        <Wave2WinnerBanner
          winnerSeat={state.winnerSeat}
          players={state.players}
          gameLang={gameLang}
          register="refined"
          showRestart={!isOnline}
          onRestart={() => resetLocal(mode)}
        />
      </div>
    </div>
  );
}

export function JelajahHerbalRempahGame(props: Wave2GameProps) {
  return <Wave2QuizArena {...props} gameKey="jelajah-herbal-rempah" bankKind="herbs" />;
}

export function PeribahasaLimaBasaGame(props: Wave2GameProps) {
  return <Wave2QuizArena {...props} gameKey="peribahasa-lima-basa" bankKind="proverbs" />;
}

// =============================================================================
// 8. HISAB & ARITMETIKA CEPAT (Edukasi & Sains)
// =============================================================================
export function HitungHisabKilatGame({ gameLang, onScoreSubmit }: Wave2GameProps) {
  const [mode, setMode] = useState<PlayMode>('bot');
  const [localState, setLocalState] = useState<HisabSprintState>(() =>
    createHisabSprintState(makeLocalRoster('bot', gameLang, 'refined'))
  );
  const mp = useMultiplayerRoom<HisabSprintState>('hitung-hisab-kilat');
  const ui = getCommonUi(gameLang, 'refined');

  const isOnline = mode === 'online2p' && Boolean(mp.roomCode && mp.remoteState);
  const state = isOnline && mp.remoteState ? mp.remoteState : localState;
  const mySeat = isOnline ? mp.seat || 1 : 1;
  const q = HISAB_QUESTIONS[state.round] || HISAB_QUESTIONS[0];

  const resetLocal = useCallback(
    (nextMode: PlayMode) => {
      setLocalState(createHisabSprintState(makeLocalRoster(nextMode, gameLang, 'refined')));
    },
    [gameLang]
  );

  useEffect(() => {
    if (mode !== 'online2p') {
      setLocalState((prev) => ({
        ...prev,
        players: prev.players.map((p, i) => ({
          ...p,
          name: makeLocalRoster(mode, gameLang, 'refined')[i]?.name || p.name,
        })),
      }));
    }
  }, [gameLang, mode]);

  const activeSeat = isOnline
    ? mySeat
    : state.players.find((p) => !state.answeredSeats.includes(p.seat))?.seat ?? 1;

  const myScore = state.players.find((p) => p.seat === mySeat)?.score ?? 0;
  useSubmitFinalScore(state.winnerSeat, myScore, ui.pts, onScoreSubmit);

  const handleAnswer = (val: number) => {
    if (state.winnerSeat !== null) return;
    if (isOnline) {
      if (state.answeredSeats.includes(mySeat)) return;
      soundEngine.playClick();
      mp.sendMove({ value: val });
      return;
    }
    let next = applyHisabAnswer(localState, activeSeat, val);
    if (!next) return;
    if (val === q.answer) soundEngine.playSuccess();
    else soundEngine.playHit();
    if (mode === 'bot' && next.winnerSeat === null && !next.answeredSeats.includes(2)) {
      const botVal = next.round % 3 === 1 ? q.options[0] : q.answer;
      const afterBot = applyHisabAnswer(next, 2, botVal);
      if (afterBot) next = afterBot;
    }
    setLocalState(next);
  };

  const activePlayer = state.players.find((p) => p.seat === activeSeat);
  const statusText =
    state.winnerSeat !== null
      ? state.winnerSeat === 'draw'
        ? ui.drawBanner
        : ui.winnerBanner(state.players.find((p) => p.seat === state.winnerSeat)?.name || '')
      : isOnline && state.answeredSeats.includes(mySeat)
      ? ui.waitTurn
      : ui.turnOf(activePlayer?.name || '');

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={gameLang}
        mode={mode}
        onSelectMode={(next) => {
          setMode(next);
          if (next !== 'online2p') resetLocal(next);
        }}
        roomCode={mp.roomCode}
        seat={mp.seat}
        maxPlayers={6}
        players={mp.players}
        connecting={mp.connecting}
        error={mp.error}
        onCreateRoom={(name) => mp.createRoom(name)}
        onJoinRoom={(code, name) => mp.joinRoom(code, name)}
        onRematch={() => mp.requestRematch()}
        onLeaveRoom={mp.leaveRoom}
      />

      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
        <Wave2Header
          gameKey="hitung-hisab-kilat"
          gameLang={gameLang}
          roundText={ui.round(state.round + 1, state.totalRounds)}
          statusText={statusText}
          canReset={!isOnline}
          onReset={() => resetLocal(mode)}
        />

        <PlayerScoreStrip
          players={state.players.map((p) => ({
            ...p,
            extra: p.streak > 1 ? `🔥${p.streak}` : undefined,
          }))}
          activeSeat={state.winnerSeat === null ? activeSeat : null}
          gameLang={gameLang}
          ptsLabel={ui.pts}
        />

        {state.winnerSeat === null && (
          <div className="space-y-3">
            <div
              dir="ltr"
              className="p-5 rounded-xl bg-slate-900 dark:bg-[#0D1118] text-amber-300 text-center font-mono text-2xl sm:text-3xl font-bold tracking-wide"
            >
              <Calculator className="w-5 h-5 inline-block mr-2 text-teal-400 align-middle" />
              {q.prompt}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {q.options.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  disabled={isOnline && state.answeredSeats.includes(mySeat)}
                  onClick={() => handleAnswer(opt)}
                  className="min-h-[54px] rounded-xl border border-slate-200 dark:border-[#2A3040] bg-slate-50 dark:bg-[#181C26] hover:border-amber-500 hover:bg-amber-600 hover:text-white text-lg font-bold tabular-nums cursor-pointer disabled:opacity-50"
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        )}

        <Wave2WinnerBanner
          winnerSeat={state.winnerSeat}
          players={state.players}
          gameLang={gameLang}
          register="refined"
          showRestart={!isOnline}
          onRestart={() => resetLocal(mode)}
        />
      </div>
    </div>
  );
}

// =============================================================================
// 9. KEDAI TEH & QAHWA (Kasual & Santai)
// =============================================================================
const BREW_BTN_LABEL: FiveLangText = {
  id: 'Seduh & Sajikan (3 Bahan)',
  en: 'Brew & Serve (3 Items)',
  jv: 'Seduh lan Sajikan (3 Bahan)',
  su: 'Seduh & Suguhkeun (3 Bahan)',
  ar: 'حضّر وقدّم (3 مكونات)',
};

export function RacikTehRempahGame({ gameLang, onScoreSubmit }: Wave2GameProps) {
  const [mode, setMode] = useState<PlayMode>('bot');
  const [picked, setPicked] = useState<string[]>([]);
  const [localState, setLocalState] = useState<TeaBrewState>(() =>
    createTeaBrewState(makeLocalRoster('bot', gameLang, 'casual'))
  );
  const mp = useMultiplayerRoom<TeaBrewState>('racik-teh-rempah');
  const ui = getCommonUi(gameLang, 'casual');

  const isOnline = mode === 'online2p' && Boolean(mp.roomCode && mp.remoteState);
  const state = isOnline && mp.remoteState ? mp.remoteState : localState;
  const mySeat = isOnline ? mp.seat || 1 : 1;
  const recipe = TEA_RECIPES[state.orderIdx] || TEA_RECIPES[0];

  const resetLocal = useCallback(
    (nextMode: PlayMode) => {
      setPicked([]);
      setLocalState(createTeaBrewState(makeLocalRoster(nextMode, gameLang, 'casual')));
    },
    [gameLang]
  );

  useEffect(() => {
    if (mode !== 'online2p') {
      setLocalState((prev) => ({
        ...prev,
        players: prev.players.map((p, i) => ({
          ...p,
          name: makeLocalRoster(mode, gameLang, 'casual')[i]?.name || p.name,
        })),
      }));
    }
  }, [gameLang, mode]);

  const activeSeat = isOnline
    ? mySeat
    : state.players.find((p) => !state.servedSeats.includes(p.seat))?.seat ?? 1;

  const myScore = state.players.find((p) => p.seat === mySeat)?.score ?? 0;
  useSubmitFinalScore(state.winnerSeat, myScore, ui.pts, onScoreSubmit);

  const toggleIngredient = (id: string) => {
    soundEngine.playClick();
    setPicked((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 3 ? [...prev, id] : prev
    );
  };

  const handleServe = () => {
    if (picked.length !== 3 || state.winnerSeat !== null) return;
    if (isOnline) {
      if (state.servedSeats.includes(mySeat)) return;
      soundEngine.playSuccess();
      mp.sendMove({ ingredients: picked });
      setPicked([]);
      return;
    }
    let next = applyTeaBrewSubmit(localState, activeSeat, picked);
    if (!next) return;
    soundEngine.playSuccess();
    setPicked([]);
    if (mode === 'bot' && next.winnerSeat === null && !next.servedSeats.includes(2)) {
      const botIngs =
        next.orderIdx % 2 === 0
          ? [...recipe.ingredients]
          : [recipe.ingredients[0], recipe.ingredients[1], 'mint'];
      const afterBot = applyTeaBrewSubmit(next, 2, botIngs);
      if (afterBot) next = afterBot;
    }
    setLocalState(next);
  };

  const activePlayer = state.players.find((p) => p.seat === activeSeat);
  const statusText =
    state.winnerSeat !== null
      ? state.winnerSeat === 'draw'
        ? ui.drawBanner
        : ui.winnerBanner(state.players.find((p) => p.seat === state.winnerSeat)?.name || '')
      : isOnline && state.servedSeats.includes(mySeat)
      ? ui.waitTurn
      : ui.turnOf(activePlayer?.name || '');

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={gameLang}
        mode={mode}
        onSelectMode={(next) => {
          setMode(next);
          if (next !== 'online2p') resetLocal(next);
        }}
        roomCode={mp.roomCode}
        seat={mp.seat}
        maxPlayers={4}
        players={mp.players}
        connecting={mp.connecting}
        error={mp.error}
        onCreateRoom={(name) => mp.createRoom(name)}
        onJoinRoom={(code, name) => mp.joinRoom(code, name)}
        onRematch={() => mp.requestRematch()}
        onLeaveRoom={mp.leaveRoom}
      />

      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
        <Wave2Header
          gameKey="racik-teh-rempah"
          gameLang={gameLang}
          roundText={ui.round(state.orderIdx + 1, state.totalOrders)}
          statusText={statusText}
          canReset={!isOnline}
          onReset={() => resetLocal(mode)}
        />

        <PlayerScoreStrip
          players={state.players}
          activeSeat={state.winnerSeat === null ? activeSeat : null}
          gameLang={gameLang}
          ptsLabel={ui.pts}
        />

        {state.winnerSeat === null && (
          <div className="space-y-3">
            <div className="p-4 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700/60">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-display font-bold text-base text-amber-950 dark:text-amber-100">
                  <Coffee className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span>{recipe.name[gameLang]}</span>
                </div>
                <span className="text-xs font-bold text-amber-700 dark:text-amber-300 tabular-nums">
                  +{recipe.points} {ui.pts}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {recipe.ingredients.map((reqId) => {
                  const ing = TEA_INGREDIENTS.find((x) => x.id === reqId);
                  return (
                    <span
                      key={reqId}
                      className="px-2 py-0.5 rounded-md bg-white/80 dark:bg-[#181C26] text-[11px] font-semibold text-amber-900 dark:text-amber-200 border border-amber-200 dark:border-amber-800/60"
                    >
                      {ing?.emoji} {ing?.label[gameLang]}
                    </span>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {TEA_INGREDIENTS.map((ing) => {
                const selected = picked.includes(ing.id);
                return (
                  <button
                    key={ing.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleIngredient(ing.id)}
                    className={`min-h-[48px] px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                      selected
                        ? 'border-amber-500 bg-amber-600 text-white'
                        : 'border-slate-200 dark:border-[#2A3040] bg-slate-50 dark:bg-[#181C26] text-slate-700 dark:text-slate-200 hover:border-amber-500'
                    }`}
                  >
                    <span aria-hidden="true">{ing.emoji}</span>
                    <span className="truncate">{ing.label[gameLang]}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              disabled={picked.length !== 3 || (isOnline && state.servedSeats.includes(mySeat))}
              onClick={handleServe}
              className="w-full min-h-[46px] rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-45 text-white text-sm font-bold cursor-pointer"
            >
              {BREW_BTN_LABEL[gameLang]} ({picked.length}/3)
            </button>
          </div>
        )}

        <Wave2WinnerBanner
          winnerSeat={state.winnerSeat}
          players={state.players}
          gameLang={gameLang}
          register="casual"
          showRestart={!isOnline}
          onRestart={() => resetLocal(mode)}
        />
      </div>
    </div>
  );
}

// =============================================================================
// 10. KOLAM KOI & TERATAI (Kasual & Santai)
// =============================================================================
const POND_ITEMS: Array<{ id: PondItemKind; emoji: string; label: FiveLangText }> = [
  { id: 'lotus', emoji: '🪷', label: { id: 'Teratai', en: 'Lotus', jv: 'Tunjung', su: 'Tarate', ar: 'لوتس' } },
  { id: 'koi', emoji: '🐟', label: { id: 'Ikan Koi', en: 'Koi Fish', jv: 'Iwak Koi', su: 'Lauk Koi', ar: 'سمك كوي' } },
  { id: 'lantern', emoji: '🏮', label: { id: 'Lentera Sudut', en: 'Corner Lantern', jv: 'Lentera Pojok', su: 'Lentera Juruk', ar: 'فانوس الزاوية' } },
];

export function KolamKoiTerataiGame({ gameLang, onScoreSubmit }: Wave2GameProps) {
  const [mode, setMode] = useState<PlayMode>('bot');
  const [item, setItem] = useState<PondItemKind>('koi');
  const [localState, setLocalState] = useState<KoiPondState>(() =>
    createKoiPondState(makeLocalRoster('bot', gameLang, 'casual'))
  );
  const mp = useMultiplayerRoom<KoiPondState>('kolam-koi-teratai');
  const ui = getCommonUi(gameLang, 'casual');

  const isOnline = mode === 'online2p' && Boolean(mp.roomCode && mp.remoteState);
  const state = isOnline && mp.remoteState ? mp.remoteState : localState;
  const mySeat = isOnline ? mp.seat || 1 : 1;

  const resetLocal = useCallback(
    (nextMode: PlayMode) => {
      setLocalState(createKoiPondState(makeLocalRoster(nextMode, gameLang, 'casual')));
    },
    [gameLang]
  );

  useEffect(() => {
    if (mode !== 'online2p') {
      setLocalState((prev) => ({
        ...prev,
        players: prev.players.map((p, i) => ({
          ...p,
          name: makeLocalRoster(mode, gameLang, 'casual')[i]?.name || p.name,
        })),
      }));
    }
  }, [gameLang, mode]);

  useEffect(() => {
    if (mode !== 'bot' || localState.winnerSeat !== null || localState.turnSeat !== 2) return;
    const t = setTimeout(() => {
      const mv = chooseKoiPondBotMove(localState, 2);
      const next = applyKoiPondPlace(localState, 2, mv.cellIdx, mv.item);
      if (next) {
        soundEngine.playPickup();
        setLocalState(next);
      }
    }, 360);
    return () => clearTimeout(t);
  }, [mode, localState]);

  const myScore = state.players.find((p) => p.seat === mySeat)?.score ?? 0;
  useSubmitFinalScore(state.winnerSeat, myScore, ui.pts, onScoreSubmit);

  const handlePlace = (idx: number) => {
    if (state.winnerSeat !== null || state.cells[idx].item !== null) return;
    if (isOnline) {
      if (state.turnSeat !== mySeat) return;
      soundEngine.playPickup();
      mp.sendMove({ cellIdx: idx, item });
      return;
    }
    const seat = mode === 'bot' ? 1 : state.turnSeat;
    if (state.turnSeat !== seat) return;
    const next = applyKoiPondPlace(localState, seat, idx, item);
    if (next) {
      soundEngine.playPickup();
      setLocalState(next);
    }
  };

  const turnPlayer = state.players.find((p) => p.seat === state.turnSeat);
  const statusText =
    state.winnerSeat !== null
      ? state.winnerSeat === 'draw'
        ? ui.drawBanner
        : ui.winnerBanner(state.players.find((p) => p.seat === state.winnerSeat)?.name || '')
      : isOnline && state.turnSeat !== mySeat
      ? ui.waitTurn
      : ui.turnOf(turnPlayer?.name || '');

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={gameLang}
        mode={mode}
        onSelectMode={(next) => {
          setMode(next);
          if (next !== 'online2p') resetLocal(next);
        }}
        roomCode={mp.roomCode}
        seat={mp.seat}
        maxPlayers={4}
        players={mp.players}
        connecting={mp.connecting}
        error={mp.error}
        onCreateRoom={(name) => mp.createRoom(name)}
        onJoinRoom={(code, name) => mp.joinRoom(code, name)}
        onRematch={() => mp.requestRematch()}
        onLeaveRoom={mp.leaveRoom}
      />

      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
        <Wave2Header
          gameKey="kolam-koi-teratai"
          gameLang={gameLang}
          roundText={`${state.placedCount}/16`}
          statusText={statusText}
          canReset={!isOnline}
          onReset={() => resetLocal(mode)}
        />

        <PlayerScoreStrip
          players={state.players}
          activeSeat={state.winnerSeat === null ? state.turnSeat : null}
          gameLang={gameLang}
          ptsLabel={ui.pts}
        />

        <div className="grid grid-cols-3 gap-2">
          {POND_ITEMS.map((it) => (
            <button
              key={it.id}
              type="button"
              aria-pressed={item === it.id}
              onClick={() => {
                soundEngine.playClick();
                setItem(it.id);
              }}
              className={`min-h-[44px] px-2.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                item === it.id
                  ? 'border-teal-500 bg-teal-600 text-white'
                  : 'border-slate-200 dark:border-[#2A3040] bg-slate-50 dark:bg-[#181C26] text-slate-700 dark:text-slate-200'
              }`}
            >
              {it.emoji} {it.label[gameLang]}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-4 gap-2 max-w-sm mx-auto p-3 rounded-2xl bg-teal-900/10 dark:bg-teal-950/35 border border-teal-200 dark:border-teal-800/50">
          {state.cells.map((cell, idx) => {
            const emoji =
              cell.item === 'lotus' ? '🪷' : cell.item === 'koi' ? '🐟' : cell.item === 'lantern' ? '🏮' : '';
            return (
              <button
                key={idx}
                type="button"
                disabled={cell.item !== null || state.winnerSeat !== null}
                onClick={() => handlePlace(idx)}
                aria-label={`Pond ${idx + 1}`}
                className={`aspect-square min-h-[58px] rounded-xl border flex flex-col items-center justify-center text-xl transition-colors cursor-pointer disabled:cursor-default ${
                  cell.item
                    ? 'border-teal-400 bg-white dark:bg-[#181C26]'
                    : 'border-teal-300/60 dark:border-teal-800/70 bg-teal-50/70 dark:bg-teal-950/40 hover:border-amber-500'
                }`}
              >
                <span>{emoji || '〰️'}</span>
                {cell.owner && <span className="text-[10px] font-bold text-slate-500">P{cell.owner}</span>}
              </button>
            );
          })}
        </div>

        <Wave2WinnerBanner
          winnerSeat={state.winnerSeat}
          players={state.players}
          gameLang={gameLang}
          register="casual"
          showRestart={!isOnline}
          onRestart={() => resetLocal(mode)}
        />
      </div>
    </div>
  );
}

// =============================================================================
// 11. SANDI ASTROLAB KUNO (Logika & Teka-Teki)
// =============================================================================
const ASTRO_RING_LABELS: [FiveLangText, FiveLangText, FiveLangText] = [
  { id: 'Cincin Surya', en: 'Sun Ring', jv: 'Cincin Surya', su: 'Cincin Surya', ar: 'حلقة الشمس' },
  { id: 'Cincin Bulan', en: 'Moon Ring', jv: 'Cincin Wulan', su: 'Cincin Bulan', ar: 'حلقة القمر' },
  { id: 'Cincin Bintang', en: 'Star Ring', jv: 'Cincin Lintang', su: 'Cincin Béntang', ar: 'حلقة النجم' },
];

export function GerbangSandiAstrolabGame({ gameLang, onScoreSubmit }: Wave2GameProps) {
  const [mode, setMode] = useState<PlayMode>('bot');
  const [seed, setSeed] = useState(11);
  const [rings, setRings] = useState<[number, number, number]>([1, 2, 3]);
  const [localState, setLocalState] = useState<AstrolabeLockState>(() =>
    createAstrolabeLockState(makeLocalRoster('bot', gameLang, 'refined'), 11)
  );
  const mp = useMultiplayerRoom<AstrolabeLockState>('gerbang-sandi-astrolab');
  const ui = getCommonUi(gameLang, 'refined');

  const isOnline = mode === 'online2p' && Boolean(mp.roomCode && mp.remoteState);
  const state = isOnline && mp.remoteState ? mp.remoteState : localState;
  const mySeat = isOnline ? mp.seat || 1 : 1;

  const resetLocal = useCallback(
    (nextMode: PlayMode) => {
      const nextSeed = seed + 5;
      setSeed(nextSeed);
      setLocalState(createAstrolabeLockState(makeLocalRoster(nextMode, gameLang, 'refined'), nextSeed));
    },
    [gameLang, seed]
  );

  useEffect(() => {
    if (mode !== 'online2p') {
      setLocalState((prev) => ({
        ...prev,
        players: prev.players.map((p, i) => ({
          ...p,
          name: makeLocalRoster(mode, gameLang, 'refined')[i]?.name || p.name,
        })),
      }));
    }
  }, [gameLang, mode]);

  useEffect(() => {
    if (mode !== 'bot' || localState.winnerSeat !== null || localState.turnSeat !== 2) return;
    const t = setTimeout(() => {
      const guess = chooseAstrolabeBotGuess(localState);
      const next = applyAstrolabeGuess(localState, 2, guess);
      if (next) {
        soundEngine.playPickup();
        setLocalState(next);
      }
    }, 400);
    return () => clearTimeout(t);
  }, [mode, localState]);

  const myScore = state.players.find((p) => p.seat === mySeat)?.score ?? 0;
  useSubmitFinalScore(state.winnerSeat, myScore, ui.pts, onScoreSubmit);

  const handleSubmit = () => {
    if (state.winnerSeat !== null) return;
    if (isOnline) {
      if (state.turnSeat !== mySeat) return;
      soundEngine.playPickup();
      mp.sendMove({ rings });
      return;
    }
    const seat = mode === 'bot' ? 1 : state.turnSeat;
    if (state.turnSeat !== seat) return;
    const next = applyAstrolabeGuess(localState, seat, rings);
    if (next) {
      soundEngine.playPickup();
      setLocalState(next);
    }
  };

  const turnPlayer = state.players.find((p) => p.seat === state.turnSeat);
  const statusText =
    state.winnerSeat !== null
      ? state.winnerSeat === 'draw'
        ? ui.drawBanner
        : ui.winnerBanner(state.players.find((p) => p.seat === state.winnerSeat)?.name || '')
      : isOnline && state.turnSeat !== mySeat
      ? ui.waitTurn
      : ui.turnOf(turnPlayer?.name || '');

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={gameLang}
        mode={mode}
        onSelectMode={(next) => {
          setMode(next);
          if (next !== 'online2p') resetLocal(next);
        }}
        roomCode={mp.roomCode}
        seat={mp.seat}
        maxPlayers={4}
        players={mp.players}
        connecting={mp.connecting}
        error={mp.error}
        onCreateRoom={(name) => mp.createRoom(name)}
        onJoinRoom={(code, name) => mp.joinRoom(code, name)}
        onRematch={() => mp.requestRematch()}
        onLeaveRoom={mp.leaveRoom}
      />

      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
        <Wave2Header
          gameKey="gerbang-sandi-astrolab"
          gameLang={gameLang}
          roundText={`${state.attempts.length}/12`}
          statusText={statusText}
          canReset={!isOnline}
          onReset={() => resetLocal(mode)}
        />

        <PlayerScoreStrip
          players={state.players}
          activeSeat={state.winnerSeat === null ? state.turnSeat : null}
          gameLang={gameLang}
          ptsLabel={ui.pts}
        />

        <div className="grid grid-cols-3 gap-2.5">
          {[0, 1, 2].map((ringIdx) => (
            <div
              key={ringIdx}
              className="p-3 rounded-xl border border-amber-300 dark:border-amber-800/60 bg-amber-50/50 dark:bg-amber-950/20 text-center space-y-2"
            >
              <div className="text-[11px] font-semibold text-amber-900 dark:text-amber-300">
                {ASTRO_RING_LABELS[ringIdx][gameLang]}
              </div>
              <div className="text-2xl font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                {rings[ringIdx]}
              </div>
              <div className="flex items-center justify-center gap-1.5">
                <button
                  type="button"
                  aria-label={`Decrease ring ${ringIdx + 1}`}
                  onClick={() =>
                    setRings((prev) => {
                      const next: [number, number, number] = [...prev] as [number, number, number];
                      next[ringIdx] = (next[ringIdx] + 5) % 6;
                      return next;
                    })
                  }
                  className="min-h-[38px] min-w-[38px] rounded-lg border border-slate-300 dark:border-[#2A3040] bg-white dark:bg-[#181C26] font-bold cursor-pointer"
                >
                  −
                </button>
                <button
                  type="button"
                  aria-label={`Increase ring ${ringIdx + 1}`}
                  onClick={() =>
                    setRings((prev) => {
                      const next: [number, number, number] = [...prev] as [number, number, number];
                      next[ringIdx] = (next[ringIdx] + 1) % 6;
                      return next;
                    })
                  }
                  className="min-h-[38px] min-w-[38px] rounded-lg border border-slate-300 dark:border-[#2A3040] bg-white dark:bg-[#181C26] font-bold cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          disabled={state.winnerSeat !== null || (isOnline && state.turnSeat !== mySeat)}
          onClick={handleSubmit}
          className="w-full min-h-[46px] rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-45 text-white text-sm font-bold cursor-pointer"
        >
          <Compass className="w-4 h-4 inline-block mr-1.5 align-middle" />
          {ui.confirm}
        </button>

        {state.attempts.length > 0 && (
          <div className="space-y-1.5 max-h-40 overflow-y-auto">
            {[...state.attempts].reverse().map((att, i) => (
              <div
                key={i}
                className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#181C26] border border-slate-200/80 dark:border-[#232732] text-xs"
              >
                <span className="font-mono font-bold">
                  P{att.seat} · [{att.rings.join(' - ')}]
                </span>
                <span className="font-semibold text-teal-700 dark:text-teal-400 tabular-nums">
                  ✓ {att.alignedCount}/3 · Δ {att.sumDelta > 0 ? `+${att.sumDelta}` : att.sumDelta}
                </span>
              </div>
            ))}
          </div>
        )}

        <Wave2WinnerBanner
          winnerSeat={state.winnerSeat}
          players={state.players}
          gameLang={gameLang}
          register="refined"
          showRestart={!isOnline}
          onRestart={() => resetLocal(mode)}
        />
      </div>
    </div>
  );
}

// =============================================================================
// 12. CERMIN CAHAYA MENARA (Logika & Teka-Teki)
// =============================================================================
export function LabirinCahayaCerminGame({ gameLang, onScoreSubmit }: Wave2GameProps) {
  const [mode, setMode] = useState<PlayMode>('bot');
  const [localState, setLocalState] = useState<MirrorGridState>(() =>
    createMirrorGridState(makeLocalRoster('bot', gameLang, 'refined'))
  );
  const mp = useMultiplayerRoom<MirrorGridState>('labirin-cahaya-cermin');
  const ui = getCommonUi(gameLang, 'refined');

  const isOnline = mode === 'online2p' && Boolean(mp.roomCode && mp.remoteState);
  const state = isOnline && mp.remoteState ? mp.remoteState : localState;
  const mySeat = isOnline ? mp.seat || 1 : 1;

  const resetLocal = useCallback(
    (nextMode: PlayMode) => {
      setLocalState(createMirrorGridState(makeLocalRoster(nextMode, gameLang, 'refined')));
    },
    [gameLang]
  );

  useEffect(() => {
    if (mode !== 'online2p') {
      setLocalState((prev) => ({
        ...prev,
        players: prev.players.map((p, i) => ({
          ...p,
          name: makeLocalRoster(mode, gameLang, 'refined')[i]?.name || p.name,
        })),
      }));
    }
  }, [gameLang, mode]);

  useEffect(() => {
    if (mode !== 'bot' || localState.winnerSeat !== null || localState.turnSeat !== 2) return;
    const t = setTimeout(() => {
      const idx = chooseMirrorBotCell(localState);
      const next = applyMirrorToggle(localState, 2, idx);
      if (next) {
        soundEngine.playPickup();
        setLocalState(next);
      }
    }, 450);
    return () => clearTimeout(t);
  }, [mode, localState]);

  const myScore = state.players.find((p) => p.seat === mySeat)?.score ?? 0;
  useSubmitFinalScore(state.winnerSeat, myScore, ui.pts, onScoreSubmit);

  const handleToggle = (idx: number) => {
    if (state.winnerSeat !== null || idx === state.prismCell) return;
    if (isOnline) {
      if (state.turnSeat !== mySeat) return;
      soundEngine.playPickup();
      mp.sendMove({ cellIdx: idx });
      return;
    }
    const seat = mode === 'bot' ? 1 : state.turnSeat;
    if (state.turnSeat !== seat) return;
    const next = applyMirrorToggle(localState, seat, idx);
    if (next) {
      soundEngine.playPickup();
      setLocalState(next);
    }
  };

  const beamSet = useMemo(() => new Set(state.beamCells), [state.beamCells]);
  const turnPlayer = state.players.find((p) => p.seat === state.turnSeat);
  const statusText =
    state.winnerSeat !== null
      ? state.winnerSeat === 'draw'
        ? ui.drawBanner
        : ui.winnerBanner(state.players.find((p) => p.seat === state.winnerSeat)?.name || '')
      : isOnline && state.turnSeat !== mySeat
      ? ui.waitTurn
      : ui.turnOf(turnPlayer?.name || '');

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={gameLang}
        mode={mode}
        onSelectMode={(next) => {
          setMode(next);
          if (next !== 'online2p') resetLocal(next);
        }}
        roomCode={mp.roomCode}
        seat={mp.seat}
        maxPlayers={4}
        players={mp.players}
        connecting={mp.connecting}
        error={mp.error}
        onCreateRoom={(name) => mp.createRoom(name)}
        onJoinRoom={(code, name) => mp.joinRoom(code, name)}
        onRematch={() => mp.requestRematch()}
        onLeaveRoom={mp.leaveRoom}
      />

      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
        <Wave2Header
          gameKey="labirin-cahaya-cermin"
          gameLang={gameLang}
          roundText={`${state.moves}/${state.maxMoves}`}
          statusText={statusText}
          canReset={!isOnline}
          onReset={() => resetLocal(mode)}
        />

        <PlayerScoreStrip
          players={state.players}
          activeSeat={state.winnerSeat === null ? state.turnSeat : null}
          gameLang={gameLang}
          ptsLabel={ui.pts}
        />

        <div dir="ltr" className="max-w-sm mx-auto space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-amber-700 dark:text-amber-400">
            <span>☀️ Row 1 →</span>
            <span>◆ Prism {state.hitPrism ? '✓' : ''}</span>
            <span>→ 💎 Row 4 {state.hitTarget ? '✓' : ''}</span>
          </div>
          <div className="grid grid-cols-4 gap-2 p-3 rounded-2xl bg-slate-900 dark:bg-[#0D1118]">
            {state.mirrors.map((tile, idx) => {
              const lit = beamSet.has(idx);
              const isPrism = idx === state.prismCell;
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={isPrism || state.winnerSeat !== null}
                  onClick={() => handleToggle(idx)}
                  aria-label={`Mirror cell ${idx + 1}`}
                  className={`aspect-square min-h-[58px] rounded-xl border text-2xl font-mono font-bold flex items-center justify-center transition-all cursor-pointer disabled:cursor-default ${
                    isPrism
                      ? lit
                        ? 'border-amber-400 bg-amber-500/35 text-amber-200'
                        : 'border-teal-500/70 bg-teal-950/60 text-teal-300'
                      : lit
                      ? 'border-amber-400 bg-amber-500/25 text-amber-200'
                      : 'border-slate-700 bg-slate-800/80 text-slate-300 hover:border-amber-400'
                  }`}
                >
                  {isPrism ? '◆' : tile === 'backslash' ? '\\' : tile === 'slash' ? '/' : '·'}
                </button>
              );
            })}
          </div>
        </div>

        <Wave2WinnerBanner
          winnerSeat={state.winnerSeat}
          players={state.players}
          gameLang={gameLang}
          register="refined"
          showRestart={!isOnline}
          onRestart={() => resetLocal(mode)}
        />
      </div>
    </div>
  );
}

// =============================================================================
// 14. SUSUN KATA REMPAH (Bahasa & Kata — 5-Language Anagram with Arabic RTL)
// =============================================================================
const ANAGRAM_UI: Record<'clear' | 'skip', FiveLangText> = {
  clear: { id: 'Hapus', en: 'Clear', jv: 'Busek', su: 'Hapus', ar: 'مسح' },
  skip: { id: 'Lewati', en: 'Skip', jv: 'Liwati', su: 'Liwat', ar: 'تخطي' },
};

export function SusunAksaraPasarGame({ gameLang, onScoreSubmit }: Wave2GameProps) {
  const [mode, setMode] = useState<PlayMode>('bot');
  const [pickedIndices, setPickedIndices] = useState<number[]>([]);
  const [feedbackErr, setFeedbackErr] = useState(false);
  const [localState, setLocalState] = useState<AnagramDuelState>(() =>
    createAnagramDuelState(makeLocalRoster('bot', gameLang, 'casual'))
  );
  const mp = useMultiplayerRoom<AnagramDuelState>('susun-aksara-pasar');
  const ui = getCommonUi(gameLang, 'casual');

  const isOnline = mode === 'online2p' && Boolean(mp.roomCode && mp.remoteState);
  const state = isOnline && mp.remoteState ? mp.remoteState : localState;
  const mySeat = isOnline ? mp.seat || 1 : 1;

  const wordIdx = state.wordIndices[state.round] ?? 0;
  const entry = ANAGRAM_WORD_BANK[wordIdx % ANAGRAM_WORD_BANK.length];
  const targetWord = entry.word[gameLang];
  const scrambled = useMemo(
    () => scrambleWordDeterministic(targetWord, state.round + 3),
    [targetWord, state.round]
  );

  // Clear picked letter indices whenever language or round changes
  useEffect(() => {
    setPickedIndices([]);
    setFeedbackErr(false);
  }, [gameLang, state.round]);

  const resetLocal = useCallback(
    (nextMode: PlayMode) => {
      setPickedIndices([]);
      setFeedbackErr(false);
      setLocalState(createAnagramDuelState(makeLocalRoster(nextMode, gameLang, 'casual')));
    },
    [gameLang]
  );

  useEffect(() => {
    if (mode !== 'online2p') {
      setLocalState((prev) => ({
        ...prev,
        players: prev.players.map((p, i) => ({
          ...p,
          name: makeLocalRoster(mode, gameLang, 'casual')[i]?.name || p.name,
        })),
      }));
    }
  }, [gameLang, mode]);

  const activeSeat = isOnline
    ? mySeat
    : state.players.find((p) => !state.solvedSeats.includes(p.seat))?.seat ?? 1;

  const myScore = state.players.find((p) => p.seat === mySeat)?.score ?? 0;
  useSubmitFinalScore(state.winnerSeat, myScore, ui.pts, onScoreSubmit);

  const builtWord = pickedIndices.map((idx) => scrambled[idx]).join('');

  const submitResult = (isCorrect: boolean) => {
    if (state.winnerSeat !== null) return;
    if (isOnline) {
      if (state.solvedSeats.includes(mySeat)) return;
      mp.sendMove({ isCorrect });
      setPickedIndices([]);
      return;
    }
    let next = applyAnagramSubmit(localState, activeSeat, isCorrect);
    if (!next) return;
    setPickedIndices([]);
    setFeedbackErr(false);
    if (mode === 'bot' && next.winnerSeat === null && !next.solvedSeats.includes(2)) {
      const botOk = next.round % 3 !== 2;
      const afterBot = applyAnagramSubmit(next, 2, botOk);
      if (afterBot) next = afterBot;
    }
    setLocalState(next);
  };

  const handleCheckWord = () => {
    const ok = isValidAnagramAnswer(wordIdx, builtWord);
    if (ok) {
      soundEngine.playSuccess();
      submitResult(true);
    } else {
      soundEngine.playHit();
      setFeedbackErr(true);
      setPickedIndices([]);
    }
  };

  const activePlayer = state.players.find((p) => p.seat === activeSeat);
  const statusText =
    state.winnerSeat !== null
      ? state.winnerSeat === 'draw'
        ? ui.drawBanner
        : ui.winnerBanner(state.players.find((p) => p.seat === state.winnerSeat)?.name || '')
      : isOnline && state.solvedSeats.includes(mySeat)
      ? ui.waitTurn
      : ui.turnOf(activePlayer?.name || '');

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={gameLang}
        mode={mode}
        onSelectMode={(next) => {
          setMode(next);
          if (next !== 'online2p') resetLocal(next);
        }}
        roomCode={mp.roomCode}
        seat={mp.seat}
        maxPlayers={6}
        players={mp.players}
        connecting={mp.connecting}
        error={mp.error}
        onCreateRoom={(name) => mp.createRoom(name)}
        onJoinRoom={(code, name) => mp.joinRoom(code, name)}
        onRematch={() => mp.requestRematch()}
        onLeaveRoom={mp.leaveRoom}
      />

      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
        <Wave2Header
          gameKey="susun-aksara-pasar"
          gameLang={gameLang}
          roundText={ui.round(state.round + 1, state.totalRounds)}
          statusText={statusText}
          canReset={!isOnline}
          onReset={() => resetLocal(mode)}
        />

        <PlayerScoreStrip
          players={state.players}
          activeSeat={state.winnerSeat === null ? activeSeat : null}
          gameLang={gameLang}
          ptsLabel={ui.pts}
        />

        {state.winnerSeat === null && (
          <div className="space-y-3">
            <div className="p-3.5 rounded-xl bg-amber-50/75 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/60 text-center">
              <p className="text-xs sm:text-sm font-semibold text-amber-950 dark:text-amber-200">
                💡 {entry.hint[gameLang]}
              </p>
              <div
                className={`mt-3 min-h-[48px] px-4 py-2 rounded-xl border-2 border-dashed flex items-center justify-center text-xl font-bold tracking-widest ${
                  gameLang === 'ar' ? 'font-arabic tracking-normal' : 'font-mono'
                } ${
                  feedbackErr
                    ? 'border-rose-400 bg-rose-50 dark:bg-rose-950/30 text-rose-700'
                    : 'border-amber-400 bg-white dark:bg-[#181C26] text-slate-900 dark:text-white'
                }`}
              >
                {builtWord || '…'}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2">
              {scrambled.map((ch, idx) => {
                const used = pickedIndices.includes(idx);
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={used}
                    onClick={() => {
                      soundEngine.playClick();
                      setFeedbackErr(false);
                      setPickedIndices((prev) => [...prev, idx]);
                    }}
                    className={`min-h-[48px] min-w-[48px] px-3 rounded-xl border text-lg font-bold cursor-pointer transition-all ${
                      gameLang === 'ar' ? 'font-arabic' : 'font-mono'
                    } ${
                      used
                        ? 'border-slate-200 dark:border-[#232732] bg-slate-100 dark:bg-[#101319] text-slate-400 opacity-40 cursor-default'
                        : 'border-amber-400 bg-white dark:bg-[#181C26] text-slate-900 dark:text-white hover:bg-amber-600 hover:text-white'
                    }`}
                  >
                    {ch}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setPickedIndices([])}
                className="min-h-[44px] rounded-xl border border-slate-200 dark:border-[#2A3040] bg-slate-50 dark:bg-[#181C26] text-xs font-semibold cursor-pointer"
              >
                {ANAGRAM_UI.clear[gameLang]}
              </button>
              <button
                type="button"
                disabled={builtWord.length === 0}
                onClick={handleCheckWord}
                className="min-h-[44px] rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-45 text-white text-xs font-bold cursor-pointer"
              >
                {ui.submit}
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  submitResult(false);
                }}
                className="min-h-[44px] rounded-xl border border-slate-200 dark:border-[#2A3040] bg-slate-50 dark:bg-[#181C26] text-xs font-semibold cursor-pointer"
              >
                {ANAGRAM_UI.skip[gameLang]}
              </button>
            </div>
          </div>
        )}

        <Wave2WinnerBanner
          winnerSeat={state.winnerSeat}
          players={state.players}
          gameLang={gameLang}
          register="casual"
          showRestart={!isOnline}
          onRestart={() => resetLocal(mode)}
        />
      </div>
    </div>
  );
}

// =============================================================================
// 15. PASANGAN MOTIF TENUN (Memori & Fokus)
// =============================================================================
export function PasanganMotifTenunGame({ gameLang, onScoreSubmit }: Wave2GameProps) {
  const [mode, setMode] = useState<PlayMode>('bot');
  const [seed, setSeed] = useState(5);
  const [firstPick, setFirstPick] = useState<number | null>(null);
  const [flashPair, setFlashPair] = useState<[number, number] | null>(null);
  const [localState, setLocalState] = useState<WeavingMemoryState>(() =>
    createWeavingMemoryState(makeLocalRoster('bot', gameLang, 'casual'), 5)
  );
  const mp = useMultiplayerRoom<WeavingMemoryState>('pasangan-motif-tenun');
  const ui = getCommonUi(gameLang, 'casual');

  const isOnline = mode === 'online2p' && Boolean(mp.roomCode && mp.remoteState);
  const state = isOnline && mp.remoteState ? mp.remoteState : localState;
  const mySeat = isOnline ? mp.seat || 1 : 1;

  const resetLocal = useCallback(
    (nextMode: PlayMode) => {
      const nextSeed = seed + 3;
      setSeed(nextSeed);
      setFirstPick(null);
      setFlashPair(null);
      setLocalState(createWeavingMemoryState(makeLocalRoster(nextMode, gameLang, 'casual'), nextSeed));
    },
    [gameLang, seed]
  );

  useEffect(() => {
    if (mode !== 'online2p') {
      setLocalState((prev) => ({
        ...prev,
        players: prev.players.map((p, i) => ({
          ...p,
          name: makeLocalRoster(mode, gameLang, 'casual')[i]?.name || p.name,
        })),
      }));
    }
  }, [gameLang, mode]);

  useEffect(() => {
    if (!flashPair) return;
    const t = setTimeout(() => setFlashPair(null), 650);
    return () => clearTimeout(t);
  }, [flashPair]);

  useEffect(() => {
    if (mode !== 'bot' || localState.winnerSeat !== null || localState.turnSeat !== 2) return;
    const t = setTimeout(() => {
      const [a, b] = chooseWeavingBotPair(localState);
      const next = applyWeavingPairPick(localState, 2, a, b);
      if (next) {
        soundEngine.playPickup();
        setFlashPair([a, b]);
        setLocalState(next);
      }
    }, 520);
    return () => clearTimeout(t);
  }, [mode, localState]);

  const myScore = state.players.find((p) => p.seat === mySeat)?.score ?? 0;
  useSubmitFinalScore(state.winnerSeat, myScore, ui.pts, onScoreSubmit);

  const handleCardTap = (idx: number) => {
    if (state.winnerSeat !== null || state.cards[idx].matchedBy !== null) return;
    const activeSeat = isOnline ? mySeat : mode === 'bot' ? 1 : state.turnSeat;
    if (state.turnSeat !== activeSeat) return;

    if (firstPick === null) {
      soundEngine.playClick();
      setFirstPick(idx);
      return;
    }
    if (firstPick === idx) return;

    const a = firstPick;
    setFirstPick(null);
    setFlashPair([a, idx]);

    if (isOnline) {
      soundEngine.playPickup();
      mp.sendMove({ idxA: a, idxB: idx });
      return;
    }
    const next = applyWeavingPairPick(localState, activeSeat, a, idx);
    if (next) {
      if (next.lastEvent.code === 'motif_match') soundEngine.playSuccess();
      else soundEngine.playClick();
      setLocalState(next);
    }
  };

  const turnPlayer = state.players.find((p) => p.seat === state.turnSeat);
  const statusText =
    state.winnerSeat !== null
      ? state.winnerSeat === 'draw'
        ? ui.drawBanner
        : ui.winnerBanner(state.players.find((p) => p.seat === state.winnerSeat)?.name || '')
      : isOnline && state.turnSeat !== mySeat
      ? ui.waitTurn
      : ui.turnOf(turnPlayer?.name || '');

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={gameLang}
        mode={mode}
        onSelectMode={(next) => {
          setMode(next);
          if (next !== 'online2p') resetLocal(next);
        }}
        roomCode={mp.roomCode}
        seat={mp.seat}
        maxPlayers={4}
        players={mp.players}
        connecting={mp.connecting}
        error={mp.error}
        onCreateRoom={(name) => mp.createRoom(name)}
        onJoinRoom={(code, name) => mp.joinRoom(code, name)}
        onRematch={() => mp.requestRematch()}
        onLeaveRoom={mp.leaveRoom}
      />

      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
        <Wave2Header
          gameKey="pasangan-motif-tenun"
          gameLang={gameLang}
          roundText={`${state.cards.filter((c) => c.matchedBy !== null).length / 2}/8`}
          statusText={statusText}
          canReset={!isOnline}
          onReset={() => resetLocal(mode)}
        />

        <PlayerScoreStrip
          players={state.players}
          activeSeat={state.winnerSeat === null ? state.turnSeat : null}
          gameLang={gameLang}
          ptsLabel={ui.pts}
        />

        <div className="grid grid-cols-4 gap-2 max-w-md mx-auto">
          {state.cards.map((card, idx) => {
            const revealed =
              card.matchedBy !== null ||
              firstPick === idx ||
              (flashPair !== null && (flashPair[0] === idx || flashPair[1] === idx));
            const motif = WEAVING_MOTIFS[card.motifIdx];
            return (
              <button
                key={idx}
                type="button"
                disabled={card.matchedBy !== null || state.winnerSeat !== null}
                onClick={() => handleCardTap(idx)}
                aria-label={revealed ? motif.name[gameLang] : `Card ${idx + 1}`}
                className={`min-h-[68px] p-1.5 rounded-xl border flex flex-col items-center justify-center gap-0.5 text-center transition-all cursor-pointer disabled:cursor-default ${
                  card.matchedBy !== null
                    ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-950/35 text-emerald-900 dark:text-emerald-200'
                    : revealed
                    ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-100'
                    : 'border-slate-200 dark:border-[#2A3040] bg-slate-100 dark:bg-[#181C26] text-slate-400 hover:border-amber-500'
                }`}
              >
                <span className="text-xl leading-none">{revealed ? motif.symbol : '❖'}</span>
                <span className="text-[10px] font-semibold leading-tight line-clamp-1">
                  {revealed ? motif.name[gameLang] : '?'}
                </span>
              </button>
            );
          })}
        </div>

        <Wave2WinnerBanner
          winnerSeat={state.winnerSeat}
          players={state.players}
          gameLang={gameLang}
          register="casual"
          showRestart={!isOnline}
          onRestart={() => resetLocal(mode)}
        />
      </div>
    </div>
  );
}

// =============================================================================
// 16. PETA BINTANG PELAUT (Memori & Fokus)
// =============================================================================
const STAR_UI: Record<'memorize' | 'recall' | 'flash', FiveLangText> = {
  memorize: { id: 'Hafalkan rasi bintang...', en: 'Memorize the star chart...', jv: 'Apalna rasi lintang...', su: 'Apalkeun rasi béntang...', ar: 'احفظ مواقع النجوم...' },
  recall: { id: 'Ketuk ulang posisi bintang!', en: 'Tap the star positions!', jv: 'Tutul manèh papan lintang!', su: 'Toél deui posisi béntang!', ar: 'انقر على مواقع النجوم!' },
  flash: { id: 'Intip Ulang', en: 'Replay Flash', jv: 'Deleng Manèh', su: 'Tingali Deui', ar: 'إعادة العرض' },
};

export function JejakBintangPelautGame({ gameLang, onScoreSubmit }: Wave2GameProps) {
  const [mode, setMode] = useState<PlayMode>('bot');
  const [showingFlash, setShowingFlash] = useState(true);
  const [picked, setPicked] = useState<number[]>([]);
  const [localState, setLocalState] = useState<StarMemoryState>(() =>
    createStarMemoryState(makeLocalRoster('bot', gameLang, 'refined'))
  );
  const mp = useMultiplayerRoom<StarMemoryState>('jejak-bintang-pelaut');
  const ui = getCommonUi(gameLang, 'refined');

  const isOnline = mode === 'online2p' && Boolean(mp.roomCode && mp.remoteState);
  const state = isOnline && mp.remoteState ? mp.remoteState : localState;
  const mySeat = isOnline ? mp.seat || 1 : 1;
  const pattern = CONSTELLATION_PATTERNS[state.round] || CONSTELLATION_PATTERNS[0];

  useEffect(() => {
    setShowingFlash(true);
    setPicked([]);
    const t = setTimeout(() => setShowingFlash(false), 2200);
    return () => clearTimeout(t);
  }, [state.round]);

  const resetLocal = useCallback(
    (nextMode: PlayMode) => {
      setPicked([]);
      setShowingFlash(true);
      setLocalState(createStarMemoryState(makeLocalRoster(nextMode, gameLang, 'refined')));
    },
    [gameLang]
  );

  useEffect(() => {
    if (mode !== 'online2p') {
      setLocalState((prev) => ({
        ...prev,
        players: prev.players.map((p, i) => ({
          ...p,
          name: makeLocalRoster(mode, gameLang, 'refined')[i]?.name || p.name,
        })),
      }));
    }
  }, [gameLang, mode]);

  const activeSeat = isOnline
    ? mySeat
    : state.players.find((p) => !state.submittedSeats.includes(p.seat))?.seat ?? 1;

  const myScore = state.players.find((p) => p.seat === mySeat)?.score ?? 0;
  useSubmitFinalScore(state.winnerSeat, myScore, ui.pts, onScoreSubmit);

  const toggleCell = (idx: number) => {
    if (showingFlash || state.winnerSeat !== null) return;
    soundEngine.playClick();
    setPicked((prev) => (prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]));
  };

  const handleSubmit = () => {
    if (showingFlash || picked.length === 0 || state.winnerSeat !== null) return;
    if (isOnline) {
      if (state.submittedSeats.includes(mySeat)) return;
      soundEngine.playPickup();
      mp.sendMove({ cells: picked });
      setPicked([]);
      return;
    }
    let next = applyStarMemorySubmit(localState, activeSeat, picked);
    if (!next) return;
    soundEngine.playSuccess();
    setPicked([]);
    if (mode === 'bot' && next.winnerSeat === null && !next.submittedSeats.includes(2)) {
      const botCells = next.round % 2 === 0 ? pattern : pattern.slice(0, pattern.length - 1);
      const afterBot = applyStarMemorySubmit(next, 2, botCells);
      if (afterBot) next = afterBot;
    }
    setLocalState(next);
  };

  const activePlayer = state.players.find((p) => p.seat === activeSeat);
  const statusText =
    state.winnerSeat !== null
      ? state.winnerSeat === 'draw'
        ? ui.drawBanner
        : ui.winnerBanner(state.players.find((p) => p.seat === state.winnerSeat)?.name || '')
      : showingFlash
      ? STAR_UI.memorize[gameLang]
      : `${ui.turnOf(activePlayer?.name || '')} · ${STAR_UI.recall[gameLang]}`;

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={gameLang}
        mode={mode}
        onSelectMode={(next) => {
          setMode(next);
          if (next !== 'online2p') resetLocal(next);
        }}
        roomCode={mp.roomCode}
        seat={mp.seat}
        maxPlayers={4}
        players={mp.players}
        connecting={mp.connecting}
        error={mp.error}
        onCreateRoom={(name) => mp.createRoom(name)}
        onJoinRoom={(code, name) => mp.joinRoom(code, name)}
        onRematch={() => mp.requestRematch()}
        onLeaveRoom={mp.leaveRoom}
      />

      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
        <Wave2Header
          gameKey="jejak-bintang-pelaut"
          gameLang={gameLang}
          roundText={ui.round(state.round + 1, state.totalRounds)}
          statusText={statusText}
          canReset={!isOnline}
          onReset={() => resetLocal(mode)}
        />

        <PlayerScoreStrip
          players={state.players}
          activeSeat={state.winnerSeat === null ? activeSeat : null}
          gameLang={gameLang}
          ptsLabel={ui.pts}
        />

        <div className="grid grid-cols-4 gap-2 max-w-sm mx-auto p-3 rounded-2xl bg-slate-900 dark:bg-[#0C1018]">
          {Array.from({ length: 16 }, (_, idx) => {
            const litFlash = showingFlash && pattern.includes(idx);
            const selected = !showingFlash && picked.includes(idx);
            return (
              <button
                key={idx}
                type="button"
                disabled={showingFlash || state.winnerSeat !== null}
                onClick={() => toggleCell(idx)}
                aria-label={`Star ${idx + 1}`}
                className={`aspect-square min-h-[58px] rounded-xl border flex items-center justify-center text-xl transition-all cursor-pointer disabled:cursor-default ${
                  litFlash
                    ? 'border-amber-400 bg-amber-500/35 text-amber-200'
                    : selected
                    ? 'border-teal-400 bg-teal-500/35 text-teal-200'
                    : 'border-slate-700 bg-slate-800/80 text-slate-500 hover:border-amber-400'
                }`}
              >
                {litFlash || selected ? <Star className="w-5 h-5 fill-current" /> : '·'}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={showingFlash || picked.length > 0 || state.winnerSeat !== null}
            onClick={() => {
              setShowingFlash(true);
              setTimeout(() => setShowingFlash(false), 1600);
            }}
            className="min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-[#2A3040] bg-slate-50 dark:bg-[#181C26] text-xs font-semibold cursor-pointer disabled:opacity-45"
          >
            <Eye className="w-4 h-4 inline-block mr-1 align-middle" />
            {STAR_UI.flash[gameLang]}
          </button>
          <button
            type="button"
            disabled={showingFlash || picked.length === 0 || state.winnerSeat !== null}
            onClick={handleSubmit}
            className="flex-1 min-h-[44px] rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-45 text-white text-xs font-bold cursor-pointer"
          >
            {ui.confirm} ({picked.length}/{pattern.length})
          </button>
        </div>

        <Wave2WinnerBanner
          winnerSeat={state.winnerSeat}
          players={state.players}
          gameLang={gameLang}
          register="refined"
          showRestart={!isOnline}
          onRestart={() => resetLocal(mode)}
        />
      </div>
    </div>
  );
}

// =============================================================================
// 17. KEBUN KURMA & CENGKEH (Simulasi & Manajemen)
// =============================================================================
const WEATHER_LABELS: Record<'monsoon' | 'sunny' | 'dry', FiveLangText> = {
  monsoon: { id: 'Musim Hujan (+4 Air)', en: 'Monsoon (+4 Water)', jv: 'Rendheng (+4 Toya)', su: 'Usum Hujan (+4 Cai)', ar: 'موسم الأمطار (+4 ماء)' },
  sunny: { id: 'Cerah Panen (×1.25)', en: 'Sunny Harvest (×1.25)', jv: 'Padhang Panèn (×1.25)', su: 'Cerah Panén (×1.25)', ar: 'مشمس للحصاد (×1.25)' },
  dry: { id: 'Kemarau (Hemat Air)', en: 'Dry Season (Save Water)', jv: 'Ketiga (Irit Toya)', su: 'Halodo (Hémat Cai)', ar: 'موسم جاف (وفّر الماء)' },
};

const ORCHARD_BTNS: Array<{ id: OrchardAction; emoji: string; label: FiveLangText }> = [
  { id: 'irrigate', emoji: '💧', label: { id: 'Irigasi (+Air)', en: 'Irrigate (+Water)', jv: 'Irigasi (+Toya)', su: 'Irigasi (+Cai)', ar: 'الري (+ماء)' } },
  { id: 'plant_date', emoji: '🌴', label: { id: 'Tanam Kurma (-1 Air)', en: 'Plant Dates (-1 Water)', jv: 'Tandur Kurma (-1)', su: 'Melak Kurma (-1)', ar: 'غرس النخيل (-1)' } },
  { id: 'plant_clove', emoji: '🌿', label: { id: 'Tanam Cengkeh (-2 Air)', en: 'Plant Cloves (-2 Water)', jv: 'Tandur Cengkèh (-2)', su: 'Melak Cengkéh (-2)', ar: 'غرس القرنفل (-2)' } },
  { id: 'harvest', emoji: '🧺', label: { id: 'Panen Raya (+Dinar)', en: 'Grand Harvest (+Gold)', jv: 'Panèn Raya (+Dinar)', su: 'Panén Raya (+Dinar)', ar: 'موسم الحصاد (+ذهب)' } },
];

export function KebunKurmaCengkehGame({ gameLang, onScoreSubmit }: Wave2GameProps) {
  const [mode, setMode] = useState<PlayMode>('bot');
  const [localState, setLocalState] = useState<OrchardState>(() =>
    createOrchardState(makeLocalRoster('bot', gameLang, 'refined'))
  );
  const mp = useMultiplayerRoom<OrchardState>('kebun-kurma-cengkeh');
  const ui = getCommonUi(gameLang, 'refined');

  const isOnline = mode === 'online2p' && Boolean(mp.roomCode && mp.remoteState);
  const state = isOnline && mp.remoteState ? mp.remoteState : localState;
  const mySeat = isOnline ? mp.seat || 1 : 1;

  const resetLocal = useCallback(
    (nextMode: PlayMode) => {
      setLocalState(createOrchardState(makeLocalRoster(nextMode, gameLang, 'refined')));
    },
    [gameLang]
  );

  useEffect(() => {
    if (mode !== 'online2p') {
      setLocalState((prev) => ({
        ...prev,
        players: prev.players.map((p, i) => ({
          ...p,
          name: makeLocalRoster(mode, gameLang, 'refined')[i]?.name || p.name,
        })),
      }));
    }
  }, [gameLang, mode]);

  const activeSeat = isOnline
    ? mySeat
    : state.players.find((p) => !state.actedSeats.includes(p.seat))?.seat ?? 1;

  const myPlayer = state.players.find((p) => p.seat === mySeat);
  useSubmitFinalScore(state.winnerSeat, myPlayer ? computeOrchardScore(myPlayer) : 0, ui.pts, onScoreSubmit);

  const handleAction = (action: OrchardAction) => {
    if (state.winnerSeat !== null) return;
    if (isOnline) {
      if (state.actedSeats.includes(mySeat)) return;
      soundEngine.playPickup();
      mp.sendMove({ action });
      return;
    }
    let next = applyOrchardAction(localState, activeSeat, action);
    if (!next) return;
    soundEngine.playPickup();
    if (mode === 'bot' && next.winnerSeat === null && !next.actedSeats.includes(2)) {
      const botAct = chooseOrchardBotAction(next, 2);
      const afterBot = applyOrchardAction(next, 2, botAct);
      if (afterBot) next = afterBot;
    }
    setLocalState(next);
  };

  const activePlayer = state.players.find((p) => p.seat === activeSeat);
  const statusText =
    state.winnerSeat !== null
      ? state.winnerSeat === 'draw'
        ? ui.drawBanner
        : ui.winnerBanner(state.players.find((p) => p.seat === state.winnerSeat)?.name || '')
      : isOnline && state.actedSeats.includes(mySeat)
      ? ui.waitTurn
      : ui.turnOf(activePlayer?.name || '');

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={gameLang}
        mode={mode}
        onSelectMode={(next) => {
          setMode(next);
          if (next !== 'online2p') resetLocal(next);
        }}
        roomCode={mp.roomCode}
        seat={mp.seat}
        maxPlayers={6}
        players={mp.players}
        connecting={mp.connecting}
        error={mp.error}
        onCreateRoom={(name) => mp.createRoom(name)}
        onJoinRoom={(code, name) => mp.joinRoom(code, name)}
        onRematch={() => mp.requestRematch()}
        onLeaveRoom={mp.leaveRoom}
      />

      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
        <Wave2Header
          gameKey="kebun-kurma-cengkeh"
          gameLang={gameLang}
          roundText={ui.round(state.season, state.maxSeasons)}
          statusText={statusText}
          canReset={!isOnline}
          onReset={() => resetLocal(mode)}
        />

        <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 text-xs font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
          {state.weather === 'monsoon' ? <Droplets className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          <span>{WEATHER_LABELS[state.weather][gameLang]}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {state.players.map((p) => (
            <div
              key={p.seat}
              className={`p-3 rounded-xl border ${
                activeSeat === p.seat && state.winnerSeat === null
                  ? SEAT_CARD_ACTIVE[p.seat] || SEAT_CARD_ACTIVE[1]
                  : 'border-slate-200 dark:border-[#232732] bg-slate-50/70 dark:bg-[#181C26]'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-bold">
                <span>{p.name}</span>
                <span className="tabular-nums">{computeOrchardScore(p)} {ui.pts}</span>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-2 text-[11px] font-medium tabular-nums opacity-90">
                <span>💧 {p.water}</span>
                <span>🌴 {p.dates}</span>
                <span>🌿 {p.cloves}</span>
                <span>🪙 {p.gold}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2">
          {ORCHARD_BTNS.map((b) => (
            <button
              key={b.id}
              type="button"
              disabled={state.winnerSeat !== null || (isOnline && state.actedSeats.includes(mySeat))}
              onClick={() => handleAction(b.id)}
              className="min-h-[50px] p-3 rounded-xl border border-slate-200 dark:border-[#2A3040] bg-slate-50 dark:bg-[#181C26] hover:border-emerald-500 text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer disabled:opacity-45"
            >
              {b.emoji} {b.label[gameLang]}
            </button>
          ))}
        </div>

        <Wave2WinnerBanner
          winnerSeat={state.winnerSeat}
          players={state.players}
          gameLang={gameLang}
          register="refined"
          showRestart={!isOnline}
          onRestart={() => resetLocal(mode)}
        />
      </div>
    </div>
  );
}

// =============================================================================
// 18. SANGGAR BATIK & KERAMIK (Simulasi & Manajemen)
// =============================================================================
const DEMAND_LABELS: Record<'batik' | 'ceramic' | 'both', FiveLangText> = {
  batik: { id: 'Tren Istana: Batik (+Bonus)', en: 'Royal Demand: Batik (+Bonus)', jv: 'Panyuwun Kraton: Bathik', su: 'Paménta Karaton: Batik', ar: 'طلب البلاط: الباتيك (+مكافأة)' },
  ceramic: { id: 'Tren Istana: Keramik (+Bonus)', en: 'Royal Demand: Ceramic (+Bonus)', jv: 'Panyuwun Kraton: Keramik', su: 'Paménta Karaton: Keramik', ar: 'طلب البلاط: الخزف (+مكافأة)' },
  both: { id: 'Pameran Akbar (+20 Prestise)', en: 'Grand Showcase (+20 Prestige)', jv: 'Pameran Agung (+20)', su: 'Paméran Agung (+20)', ar: 'معرض ملكي كبير (+20)' },
};

const ATELIER_BTNS: Array<{ id: AtelierAction; emoji: string; label: FiveLangText }> = [
  { id: 'gather_materials', emoji: '🧺', label: { id: 'Kumpul Bahan (+3)', en: 'Gather Materials (+3)', jv: 'Kumpul Bahan (+3)', su: 'Kumpul Bahan (+3)', ar: 'جمع الخامات (+3)' } },
  { id: 'craft_batik', emoji: '🎨', label: { id: 'Batik Tulis (-1)', en: 'Craft Batik (-1)', jv: 'Mbathik (-1)', su: 'Ngabatik (-1)', ar: 'رسم الباتيك (-1)' } },
  { id: 'craft_ceramic', emoji: '🏺', label: { id: 'Keramik Zellige (-2)', en: 'Craft Ceramic (-2)', jv: 'Keramik (-2)', su: 'Keramik (-2)', ar: 'صنع الخزف (-2)' } },
  { id: 'royal_showcase', emoji: '👑', label: { id: 'Pameran Istana', en: 'Royal Showcase', jv: 'Pameran Kraton', su: 'Paméran Karaton', ar: 'العرض الملكي' } },
];

export function BengkelBatikKeramikGame({ gameLang, onScoreSubmit }: Wave2GameProps) {
  const [mode, setMode] = useState<PlayMode>('bot');
  const [localState, setLocalState] = useState<AtelierState>(() =>
    createAtelierState(makeLocalRoster('bot', gameLang, 'refined'))
  );
  const mp = useMultiplayerRoom<AtelierState>('bengkel-batik-keramik');
  const ui = getCommonUi(gameLang, 'refined');

  const isOnline = mode === 'online2p' && Boolean(mp.roomCode && mp.remoteState);
  const state = isOnline && mp.remoteState ? mp.remoteState : localState;
  const mySeat = isOnline ? mp.seat || 1 : 1;

  const resetLocal = useCallback(
    (nextMode: PlayMode) => {
      setLocalState(createAtelierState(makeLocalRoster(nextMode, gameLang, 'refined')));
    },
    [gameLang]
  );

  useEffect(() => {
    if (mode !== 'online2p') {
      setLocalState((prev) => ({
        ...prev,
        players: prev.players.map((p, i) => ({
          ...p,
          name: makeLocalRoster(mode, gameLang, 'refined')[i]?.name || p.name,
        })),
      }));
    }
  }, [gameLang, mode]);

  const activeSeat = isOnline
    ? mySeat
    : state.players.find((p) => !state.actedSeats.includes(p.seat))?.seat ?? 1;

  const myPlayer = state.players.find((p) => p.seat === mySeat);
  useSubmitFinalScore(state.winnerSeat, myPlayer ? computeAtelierScore(myPlayer) : 0, ui.pts, onScoreSubmit);

  const handleAction = (action: AtelierAction) => {
    if (state.winnerSeat !== null) return;
    if (isOnline) {
      if (state.actedSeats.includes(mySeat)) return;
      soundEngine.playPickup();
      mp.sendMove({ action });
      return;
    }
    let next = applyAtelierAction(localState, activeSeat, action);
    if (!next) return;
    soundEngine.playPickup();
    if (mode === 'bot' && next.winnerSeat === null && !next.actedSeats.includes(2)) {
      const botAct = chooseAtelierBotAction(next, 2);
      const afterBot = applyAtelierAction(next, 2, botAct);
      if (afterBot) next = afterBot;
    }
    setLocalState(next);
  };

  const activePlayer = state.players.find((p) => p.seat === activeSeat);
  const statusText =
    state.winnerSeat !== null
      ? state.winnerSeat === 'draw'
        ? ui.drawBanner
        : ui.winnerBanner(state.players.find((p) => p.seat === state.winnerSeat)?.name || '')
      : isOnline && state.actedSeats.includes(mySeat)
      ? ui.waitTurn
      : ui.turnOf(activePlayer?.name || '');

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={gameLang}
        mode={mode}
        onSelectMode={(next) => {
          setMode(next);
          if (next !== 'online2p') resetLocal(next);
        }}
        roomCode={mp.roomCode}
        seat={mp.seat}
        maxPlayers={6}
        players={mp.players}
        connecting={mp.connecting}
        error={mp.error}
        onCreateRoom={(name) => mp.createRoom(name)}
        onJoinRoom={(code, name) => mp.joinRoom(code, name)}
        onRematch={() => mp.requestRematch()}
        onLeaveRoom={mp.leaveRoom}
      />

      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
        <Wave2Header
          gameKey="bengkel-batik-keramik"
          gameLang={gameLang}
          roundText={ui.round(state.round, state.maxRounds)}
          statusText={statusText}
          canReset={!isOnline}
          onReset={() => resetLocal(mode)}
        />

        <div className="px-3.5 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-xs font-bold text-amber-900 dark:text-amber-200 flex items-center gap-2">
          <Palette className="w-4 h-4" />
          <span>{DEMAND_LABELS[state.demand][gameLang]}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {state.players.map((p) => (
            <div
              key={p.seat}
              className={`p-3 rounded-xl border ${
                activeSeat === p.seat && state.winnerSeat === null
                  ? SEAT_CARD_ACTIVE[p.seat] || SEAT_CARD_ACTIVE[1]
                  : 'border-slate-200 dark:border-[#232732] bg-slate-50/70 dark:bg-[#181C26]'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-bold">
                <span>{p.name}</span>
                <span className="tabular-nums">{computeAtelierScore(p)} {ui.pts}</span>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-2 text-[11px] font-medium tabular-nums opacity-90">
                <span>🧺 {p.materials}</span>
                <span>🎨 {p.batikWorks}</span>
                <span>🏺 {p.ceramicWorks}</span>
                <span>👑 {p.prestige}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2">
          {ATELIER_BTNS.map((b) => (
            <button
              key={b.id}
              type="button"
              disabled={state.winnerSeat !== null || (isOnline && state.actedSeats.includes(mySeat))}
              onClick={() => handleAction(b.id)}
              className="min-h-[50px] p-3 rounded-xl border border-slate-200 dark:border-[#2A3040] bg-slate-50 dark:bg-[#181C26] hover:border-amber-500 text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer disabled:opacity-45"
            >
              {b.emoji} {b.label[gameLang]}
            </button>
          ))}
        </div>

        <Wave2WinnerBanner
          winnerSeat={state.winnerSeat}
          players={state.players}
          gameLang={gameLang}
          register="refined"
          showRestart={!isOnline}
          onRestart={() => resetLocal(mode)}
        />
      </div>
    </div>
  );
}

// =============================================================================
// 19 & 20. SHARED 5-LANGUAGE NARRATIVE CHRONICLE (Musafir & Penjaga Pustaka)
// =============================================================================
const TRAVELER_METERS: [FiveLangText, FiveLangText, FiveLangText, FiveLangText] = [
  { id: 'Perbekalan', en: 'Supplies', jv: 'Sangu', su: 'Bekel', ar: 'المؤن' },
  { id: 'Diplomasi', en: 'Diplomacy', jv: 'Diplomasi', su: 'Diplomasi', ar: 'الدبلوماسية' },
  { id: 'Pengetahuan', en: 'Knowledge', jv: 'Kawruh', su: 'Élmu', ar: 'المعرفة' },
  { id: 'Persahabatan', en: 'Goodwill', jv: 'Paseduluran', su: 'Sosobatan', ar: 'المودة' },
];

const LIBRARY_METERS: [FiveLangText, FiveLangText, FiveLangText, FiveLangText] = [
  { id: 'Ilmu', en: 'Wisdom', jv: 'Kawruh', su: 'Élmu', ar: 'العلم' },
  { id: 'Arsip', en: 'Archive', jv: 'Arsip', su: 'Arsip', ar: 'الأرشيف' },
  { id: 'Literasi', en: 'Literacy', jv: 'Literasi', su: 'Literasi', ar: 'القراءة' },
  { id: 'Inovasi', en: 'Innovation', jv: 'Inovasi', su: 'Inovasi', ar: 'الابتكار' },
];

function Wave2NarrativeArena({
  gameKey,
  storyKind,
  gameLang,
  onScoreSubmit,
}: Wave2GameProps & {
  gameKey: 'musafir-seribu-kota' | 'sidang-penjaga-pustaka';
  storyKind: 'traveler' | 'library';
}) {
  const [mode, setMode] = useState<PlayMode>('bot');
  const [localState, setLocalState] = useState<Wave2NarrativeState>(() =>
    createWave2NarrativeState(makeLocalRoster('bot', gameLang, 'refined'), storyKind)
  );
  const mp = useMultiplayerRoom<Wave2NarrativeState>(gameKey);
  const ui = getCommonUi(gameLang, 'refined');

  const isOnline = mode === 'online2p' && Boolean(mp.roomCode && mp.remoteState);
  const state = isOnline && mp.remoteState ? mp.remoteState : localState;
  const mySeat = isOnline ? mp.seat || 1 : 1;
  const chapters = storyKind === 'traveler' ? TRAVELER_CHAPTERS : LIBRARY_CHAPTERS;
  const meterLabels = storyKind === 'traveler' ? TRAVELER_METERS : LIBRARY_METERS;
  const ch = chapters[state.chapterIdx] || chapters[0];
  const arenaCopy = ARENA_CHROME_I18N[gameLang] || ARENA_CHROME_I18N.id;

  const speakCurrentChapter = useCallback(() => {
    const text = `${ch.title[gameLang]}. ${ch.story[gameLang]}`;
    soundEngine.speakStoryChapter(text, { lang: gameLang, priority: 'high', cooldownMs: 400 });
  }, [ch, gameLang]);

  useEffect(() => {
    if (state.winnerSeat !== null) return;
    const timer = setTimeout(() => {
      speakCurrentChapter();
    }, 320);
    return () => clearTimeout(timer);
  }, [state.chapterIdx, state.winnerSeat, gameLang, speakCurrentChapter]);

  const resetLocal = useCallback(
    (nextMode: PlayMode) => {
      setLocalState(createWave2NarrativeState(makeLocalRoster(nextMode, gameLang, 'refined'), storyKind));
    },
    [gameLang, storyKind]
  );

  useEffect(() => {
    if (mode !== 'online2p') {
      setLocalState((prev) => ({
        ...prev,
        players: prev.players.map((p, i) => ({
          ...p,
          name: makeLocalRoster(mode, gameLang, 'refined')[i]?.name || p.name,
        })),
      }));
    }
  }, [gameLang, mode]);

  const activeSeat = isOnline
    ? mySeat
    : state.players.find((p) => state.votes[p.seat] === undefined)?.seat ?? 1;

  const myHonor = state.players.find((p) => p.seat === mySeat)?.honor ?? 0;
  useSubmitFinalScore(state.winnerSeat, myHonor, ui.pts, onScoreSubmit);

  const handleVote = (choiceIdx: number) => {
    if (state.winnerSeat !== null) return;
    if (isOnline) {
      if (state.votes[mySeat] !== undefined) return;
      soundEngine.playPickup();
      mp.sendMove({ choiceIdx });
      return;
    }
    let next = applyWave2NarrativeVote(localState, activeSeat, choiceIdx);
    if (!next) return;
    soundEngine.playPickup();
    if (mode === 'bot' && next.winnerSeat === null && next.votes[2] === undefined) {
      const botVote = (next.chapterIdx + 1) % 3;
      const afterBot = applyWave2NarrativeVote(next, 2, botVote);
      if (afterBot) next = afterBot;
    }
    setLocalState(next);
  };

  const activePlayer = state.players.find((p) => p.seat === activeSeat);
  const statusText =
    state.winnerSeat !== null
      ? state.winnerSeat === 'draw'
        ? ui.drawBanner
        : ui.winnerBanner(state.players.find((p) => p.seat === state.winnerSeat)?.name || '')
      : isOnline && state.votes[mySeat] !== undefined
      ? ui.waitTurn
      : ui.turnOf(activePlayer?.name || '');

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={gameLang}
        mode={mode}
        onSelectMode={(next) => {
          setMode(next);
          if (next !== 'online2p') resetLocal(next);
        }}
        roomCode={mp.roomCode}
        seat={mp.seat}
        maxPlayers={8}
        players={mp.players}
        connecting={mp.connecting}
        error={mp.error}
        onCreateRoom={(name) => mp.createRoom(name)}
        onJoinRoom={(code, name) => mp.joinRoom(code, name)}
        onRematch={() => mp.requestRematch()}
        onLeaveRoom={mp.leaveRoom}
      />

      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
        <Wave2Header
          gameKey={gameKey}
          gameLang={gameLang}
          roundText={ui.round(state.chapterIdx + 1, state.totalChapters)}
          statusText={statusText}
          canReset={!isOnline}
          onReset={() => resetLocal(mode)}
        />

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {state.meters.map((val, idx) => (
            <div
              key={idx}
              className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#181C26] border border-slate-200/80 dark:border-[#232732]"
            >
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                <span>{meterLabels[idx][gameLang]}</span>
                <span className="tabular-nums">{val}%</span>
              </div>
              <div className="mt-1.5 h-1.5 rounded-full bg-slate-200 dark:bg-[#232732] overflow-hidden">
                <div className="h-full bg-amber-600 dark:bg-amber-400" style={{ width: `${val}%` }} />
              </div>
            </div>
          ))}
        </div>

        <PlayerScoreStrip
          players={state.players.map((p) => ({ seat: p.seat, name: p.name, score: p.honor }))}
          activeSeat={state.winnerSeat === null ? activeSeat : null}
          gameLang={gameLang}
          ptsLabel={ui.pts}
        />

        {state.winnerSeat === null && (
          <div className="space-y-3">
            <div className="p-4 rounded-xl bg-amber-50/75 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/60 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-300">
                  <BookOpen className="w-4 h-4 shrink-0" />
                  <span>{ch.title[gameLang]}</span>
                </div>
                <button
                  type="button"
                  data-testid="listen-story-chapter-btn"
                  onClick={() => {
                    soundEngine.unlock();
                    speakCurrentChapter();
                  }}
                  className="min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-amber-300 dark:border-amber-700/70 bg-white dark:bg-[#13161C] text-amber-800 dark:text-amber-300 hover:border-amber-500 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Volume2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{arenaCopy.listenChapter}</span>
                </button>
              </div>
              <p className="text-sm text-slate-800 dark:text-slate-100 leading-relaxed">
                {ch.story[gameLang]}
              </p>
            </div>

            <div className="space-y-2">
              {ch.choices.map((c, idx) => (
                <button
                  key={idx}
                  type="button"
                  disabled={isOnline && state.votes[mySeat] !== undefined}
                  onClick={() => handleVote(idx)}
                  className="w-full min-h-[50px] p-3.5 rounded-xl border border-slate-200 dark:border-[#2A3040] bg-slate-50 dark:bg-[#181C26] hover:border-amber-500 hover:bg-amber-50/60 dark:hover:bg-amber-950/25 text-start text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 flex items-center justify-between gap-2 cursor-pointer disabled:opacity-45"
                >
                  <span>{c.label[gameLang]}</span>
                  <CheckCircle2 className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                </button>
              ))}
            </div>
          </div>
        )}

        <Wave2WinnerBanner
          winnerSeat={state.winnerSeat}
          players={state.players}
          gameLang={gameLang}
          register="refined"
          showRestart={!isOnline}
          onRestart={() => resetLocal(mode)}
        />
      </div>
    </div>
  );
}

export function MusafirSeribuKotaGame(props: Wave2GameProps) {
  return <Wave2NarrativeArena {...props} gameKey="musafir-seribu-kota" storyKind="traveler" />;
}

export function SidangPenjagaPustakaGame(props: Wave2GameProps) {
  return <Wave2NarrativeArena {...props} gameKey="sidang-penjaga-pustaka" storyKind="library" />;
}

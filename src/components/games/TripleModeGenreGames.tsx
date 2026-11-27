import { useEffect, useRef, useState } from 'react';
import {
  Anchor,
  Compass,
  Crown,
  Flame,
  KeyRound,
  RotateCcw,
  Send,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Zap,
} from 'lucide-react';
import { useMultiplayerRoom } from '../../hooks/useMultiplayerRoom';
import type { Language } from '../../types/games';
import {
  GEO_NUSANTARA_BANK,
  ROYAL_COUNCIL_AGENDAS,
  applyArtilleryAction,
  applyElementalCardPlay,
  applyGeoNusantaraAnswer,
  applyLagoonCast,
  applyMastermindGuess,
  applyMemoryPairPick,
  applyNeonDomeClaim,
  applyRoyalCouncilVote,
  applySpiceTradeAction,
  applyTerritoryMove,
  applyWordChainSubmit,
  chooseArtilleryBotAction,
  chooseElementalBotCard,
  chooseLagoonBotZone,
  chooseMastermindBotGuess,
  chooseMemoryBotPair,
  chooseNeonDomeBotCell,
  chooseRoyalCouncilBotVote,
  chooseSpiceBotTrade,
  chooseTerritoryBotMove,
  chooseWordChainBotWord,
  createArtilleryDuelState,
  createElementalCardWarState,
  createGeoNusantaraState,
  createLagoonFishingState,
  createMastermindDuelState,
  createMemoryDuelState,
  createNeonDomeState,
  createRoyalCouncilState,
  createSpiceExchangeState,
  createTerritoryConquestState,
  createWordChainState,
  getWordChainSuggestions,
  type ArtilleryCommand,
  type ArtilleryDuelState,
  type ElementalCardWarState,
  type GeoNusantaraState,
  type LagoonFishingState,
  type LagoonZoneId,
  type MastermindDuelState,
  type MemoryDuelState,
  type NeonDomeState,
  type RoyalCouncilState,
  type SpiceExchangeState,
  type SpiceTradeCmd,
  type TerritoryConquestState,
  type WordChainState,
} from '../../utils/multiplayerEngine';
import { MultiplayerRoomBar, type PlayMode } from './MultiplayerRoomBar';

interface TripleGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

const SEAT_BADGE_COLORS: Record<number, string> = {
  1: 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/35 text-blue-700 dark:text-blue-300',
  2: 'border-rose-500 bg-rose-50/70 dark:bg-rose-950/35 text-rose-700 dark:text-rose-300',
  3: 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/35 text-emerald-700 dark:text-emerald-300',
  4: 'border-amber-500 bg-amber-50/70 dark:bg-amber-950/35 text-amber-800 dark:text-amber-300',
};

// ============================================================================
// 1. REBUTAN KUBAH NEON (Arcade & Reflex · Triple Mode 2–4P)
// ============================================================================
export function RebutanKubahNeonGame({ lang, onScoreSubmit }: TripleGameProps) {
  const [mode, setMode] = useState<PlayMode>('bot');
  const [localState, setLocalState] = useState<NeonDomeState>(() =>
    createNeonDomeState(
      [
        { seat: 1, name: lang === 'id' ? 'Anda (P1)' : 'You (P1)' },
        { seat: 2, name: 'Bot Volt' },
      ],
      Date.now()
    )
  );
  const reportedRef = useRef(false);
  const mp = useMultiplayerRoom<NeonDomeState>('rebutan-kubah-neon');

  const isOnline = mode === 'online2p';
  const active = isOnline && mp.remoteState ? mp.remoteState : localState;
  const mySeat = isOnline ? mp.seat || 1 : 1;

  const resetLocal = (targetMode: PlayMode = mode) => {
    reportedRef.current = false;
    const roster =
      targetMode === 'bot'
        ? [
            { seat: 1, name: lang === 'id' ? 'Anda (P1)' : 'You (P1)' },
            { seat: 2, name: 'Bot Volt' },
          ]
        : [
            { seat: 1, name: 'Pemain 1' },
            { seat: 2, name: 'Pemain 2' },
          ];
    setLocalState(createNeonDomeState(roster, Date.now()));
  };

  useEffect(() => {
    if (mode !== 'bot' || active.winnerSeat !== null || active.turnSeat === 1) return;
    const timer = setTimeout(() => {
      setLocalState((prev) => {
        if (prev.winnerSeat !== null || prev.turnSeat === 1) return prev;
        const idx = chooseNeonDomeBotCell(prev);
        return applyNeonDomeClaim(prev, prev.turnSeat, idx) || prev;
      });
    }, 450);
    return () => clearTimeout(timer);
  }, [mode, active.winnerSeat, active.turnSeat]);

  useEffect(() => {
    if (active.winnerSeat !== null && !reportedRef.current) {
      reportedRef.current = true;
      const myPts = active.scores[mySeat] || 0;
      if (myPts > 0) {
        onScoreSubmit(myPts, active.winnerSeat === mySeat ? 'Juara Kubah Neon' : 'Kubah Neon');
      }
    }
  }, [active.winnerSeat, active.scores, mySeat, onScoreSubmit]);

  const handleCellClick = (idx: number) => {
    if (active.winnerSeat !== null) return;
    if (isOnline) {
      if (!mp.remoteState || mp.players.length < 2 || active.turnSeat !== mySeat) return;
      mp.sendMove({ cellIdx: idx });
      return;
    }
    if (mode === 'bot' && active.turnSeat !== 1) return;
    const next = applyNeonDomeClaim(localState, localState.turnSeat, idx);
    if (next) setLocalState(next);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={lang}
        mode={mode}
        onSelectMode={(m) => {
          setMode(m);
          resetLocal(m);
        }}
        roomCode={mp.roomCode}
        seat={mp.seat}
        maxPlayers={mp.maxPlayers}
        players={mp.players}
        connecting={mp.connecting}
        error={mp.error}
        onCreateRoom={(name) => mp.createRoom(name)}
        onJoinRoom={(code, name) => mp.joinRoom(code, name)}
        onRematch={() => {
          reportedRef.current = false;
          mp.requestRematch();
        }}
        onLeaveRoom={mp.leaveRoom}
      />

      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-mono text-slate-600 dark:text-slate-300">
            <Zap className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span>{active.lastAction}</span>
          </div>
          {!isOnline && (
            <button
              type="button"
              onClick={() => resetLocal(mode)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-[#2A3040] text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{lang === 'id' ? 'Ulang' : 'Reset'}</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {active.turnOrder.map((s) => (
            <div
              key={s}
              className={`p-2.5 rounded-xl border text-xs ${
                active.turnSeat === s
                  ? SEAT_BADGE_COLORS[s] || SEAT_BADGE_COLORS[1]
                  : 'border-slate-200 dark:border-[#232732]'
              }`}
            >
              <div className="font-bold truncate">
                P{s} · {active.names[s]}
              </div>
              <div className="mt-1 font-mono text-sm font-bold">{active.scores[s] || 0} pts</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-5 gap-2">
          {active.cells.map((cell) => {
            const claimed = cell.claimedBy !== null;
            return (
              <button
                key={cell.idx}
                type="button"
                disabled={claimed || active.winnerSeat !== null}
                onClick={() => handleCellClick(cell.idx)}
                className={`min-h-[60px] p-2 rounded-xl border font-mono text-xs font-bold flex flex-col items-center justify-center transition-all cursor-pointer disabled:cursor-default ${
                  claimed
                    ? cell.claimedBy === 1
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-rose-600 text-white border-rose-600'
                    : cell.points >= 40
                    ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300 hover:border-blue-500'
                    : cell.points < 0
                    ? 'bg-rose-50/70 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 hover:border-blue-500'
                    : 'bg-slate-50 dark:bg-[#171B24] border-slate-200 dark:border-[#2A3040] text-slate-800 dark:text-slate-100 hover:border-blue-500'
                }`}
              >
                <span>{claimed ? `P${cell.claimedBy}` : cell.points > 0 ? `+${cell.points}` : cell.points}</span>
                <span className="text-[10px] font-sans font-normal opacity-80 truncate max-w-full">
                  {cell.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 2. DUEL MERIAM BENTENG (Action & Shooter · Triple Mode 2–4P)
// ============================================================================
export function DuelMeriamArtileriGame({ lang, onScoreSubmit }: TripleGameProps) {
  const [mode, setMode] = useState<PlayMode>('bot');
  const [localState, setLocalState] = useState<ArtilleryDuelState>(() =>
    createArtilleryDuelState([
      { seat: 1, name: lang === 'id' ? 'Benteng Anda (P1)' : 'Your Fort (P1)' },
      { seat: 2, name: 'Benteng Bot Iron' },
    ])
  );
  const reportedRef = useRef(false);
  const mp = useMultiplayerRoom<ArtilleryDuelState>('duel-meriam-artileri');

  const isOnline = mode === 'online2p';
  const active = isOnline && mp.remoteState ? mp.remoteState : localState;
  const mySeat = isOnline ? mp.seat || 1 : 1;

  const resetLocal = (targetMode: PlayMode = mode) => {
    reportedRef.current = false;
    setLocalState(
      createArtilleryDuelState(
        targetMode === 'bot'
          ? [
              { seat: 1, name: lang === 'id' ? 'Benteng Anda (P1)' : 'Your Fort (P1)' },
              { seat: 2, name: 'Benteng Bot Iron' },
            ]
          : [
              { seat: 1, name: 'Benteng P1' },
              { seat: 2, name: 'Benteng P2' },
            ]
      )
    );
  };

  useEffect(() => {
    if (mode !== 'bot' || active.winnerSeat !== null || active.turnSeat === 1) return;
    const timer = setTimeout(() => {
      setLocalState((prev) => {
        if (prev.winnerSeat !== null || prev.turnSeat === 1) return prev;
        const cmd = chooseArtilleryBotAction(prev, prev.turnSeat);
        return applyArtilleryAction(prev, prev.turnSeat, cmd) || prev;
      });
    }, 550);
    return () => clearTimeout(timer);
  }, [mode, active.winnerSeat, active.turnSeat]);

  useEffect(() => {
    if (active.winnerSeat !== null && !reportedRef.current) {
      reportedRef.current = true;
      const myFort = active.forts[mySeat];
      const pts = active.winnerSeat === mySeat ? 350 + (myFort?.hp || 0) * 3 : 120;
      onScoreSubmit(pts, active.winnerSeat === mySeat ? 'Kemenangan Artileri' : 'Partisipasi Artileri');
    }
  }, [active.winnerSeat, active.forts, mySeat, onScoreSubmit]);

  const handleFire = (command: ArtilleryCommand) => {
    if (active.winnerSeat !== null) return;
    if (isOnline) {
      if (!mp.remoteState || mp.players.length < 2 || active.turnSeat !== mySeat) return;
      mp.sendMove({ command });
      return;
    }
    if (mode === 'bot' && active.turnSeat !== 1) return;
    const next = applyArtilleryAction(localState, localState.turnSeat, command);
    if (next) setLocalState(next);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={lang}
        mode={mode}
        onSelectMode={(m) => {
          setMode(m);
          resetLocal(m);
        }}
        roomCode={mp.roomCode}
        seat={mp.seat}
        maxPlayers={mp.maxPlayers}
        players={mp.players}
        connecting={mp.connecting}
        error={mp.error}
        onCreateRoom={(name) => mp.createRoom(name)}
        onJoinRoom={(code, name) => mp.joinRoom(code, name)}
        onRematch={() => {
          reportedRef.current = false;
          mp.requestRematch();
        }}
        onLeaveRoom={mp.leaveRoom}
      />

      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-mono text-slate-600 dark:text-slate-300">
            Ronde {active.round} · Angin: {active.wind > 0 ? `+${active.wind} Timur` : `${active.wind} Barat`} ·{' '}
            {active.lastLog}
          </div>
          {!isOnline && (
            <button
              type="button"
              onClick={() => resetLocal(mode)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-[#2A3040] text-xs font-semibold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Ulang</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {active.turnOrder.map((s) => {
            const fort = active.forts[s];
            if (!fort) return null;
            return (
              <div
                key={s}
                className={`p-3.5 rounded-xl border ${
                  active.turnSeat === s
                    ? SEAT_BADGE_COLORS[s] || SEAT_BADGE_COLORS[1]
                    : 'border-slate-200 dark:border-[#232732]'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span>
                    P{s} · {fort.name} {fort.shield ? '🛡️' : ''}
                  </span>
                  <span className="font-mono">{fort.hp}/100 HP</span>
                </div>
                <div className="mt-2 h-2.5 rounded-full bg-slate-200 dark:bg-[#232834] overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 transition-all"
                    style={{ width: `${fort.hp}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => handleFire('cannon_low')}
            className="min-h-[48px] p-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-between cursor-pointer"
          >
            <span>Meriam Datar 30° (Stabil Terhadap Angin)</span>
            <Swords className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleFire('cannon_high')}
            className="min-h-[48px] p-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center justify-between cursor-pointer"
          >
            <span>Mortir Lengkung 65° (Bonus Angin Searah)</span>
            <Flame className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleFire('precision_laser')}
            className="min-h-[48px] p-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold flex items-center justify-between cursor-pointer"
          >
            <span>Laser Presisi (25 DMG Pasti Kena)</span>
            <Zap className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleFire('fort_repair')}
            className="min-h-[48px] p-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-between cursor-pointer"
          >
            <span>Perisai Kubah & Reparasi (+20 HP)</span>
            <Shield className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 3. PENAKLUK TERITORI 6x6 (Strategy & Board · Triple Mode 2–4P)
// ============================================================================
export function HeksagonPenaklukGame({ lang, onScoreSubmit }: TripleGameProps) {
  const [mode, setMode] = useState<PlayMode>('bot');
  const [localState, setLocalState] = useState<TerritoryConquestState>(() =>
    createTerritoryConquestState([
      { seat: 1, name: lang === 'id' ? 'Anda (P1)' : 'You (P1)' },
      { seat: 2, name: 'Bot Strategos' },
    ])
  );
  const reportedRef = useRef(false);
  const mp = useMultiplayerRoom<TerritoryConquestState>('heksagon-penakluk');

  const isOnline = mode === 'online2p';
  const active = isOnline && mp.remoteState ? mp.remoteState : localState;
  const mySeat = isOnline ? mp.seat || 1 : 1;

  const resetLocal = (targetMode: PlayMode = mode) => {
    reportedRef.current = false;
    setLocalState(
      createTerritoryConquestState(
        targetMode === 'bot'
          ? [
              { seat: 1, name: lang === 'id' ? 'Anda (P1)' : 'You (P1)' },
              { seat: 2, name: 'Bot Strategos' },
            ]
          : [
              { seat: 1, name: 'Komandan 1' },
              { seat: 2, name: 'Komandan 2' },
            ]
      )
    );
  };

  useEffect(() => {
    if (mode !== 'bot' || active.winnerSeat !== null || active.turnSeat === 1) return;
    const timer = setTimeout(() => {
      setLocalState((prev) => {
        if (prev.winnerSeat !== null || prev.turnSeat === 1) return prev;
        const idx = chooseTerritoryBotMove(prev, prev.turnSeat);
        return applyTerritoryMove(prev, prev.turnSeat, idx) || prev;
      });
    }, 450);
    return () => clearTimeout(timer);
  }, [mode, active.winnerSeat, active.turnSeat]);

  useEffect(() => {
    if (active.winnerSeat !== null && !reportedRef.current) {
      reportedRef.current = true;
      const myCells = active.grid.filter((x) => x === mySeat).length;
      onScoreSubmit(myCells * 25, `${myCells} Wilayah Teritori`);
    }
  }, [active.winnerSeat, active.grid, mySeat, onScoreSubmit]);

  const handleTileClick = (idx: number) => {
    if (active.winnerSeat !== null) return;
    if (isOnline) {
      if (!mp.remoteState || mp.players.length < 2 || active.turnSeat !== mySeat) return;
      mp.sendMove({ cellIdx: idx });
      return;
    }
    if (mode === 'bot' && active.turnSeat !== 1) return;
    const next = applyTerritoryMove(localState, localState.turnSeat, idx);
    if (next) setLocalState(next);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={lang}
        mode={mode}
        onSelectMode={(m) => {
          setMode(m);
          resetLocal(m);
        }}
        roomCode={mp.roomCode}
        seat={mp.seat}
        maxPlayers={mp.maxPlayers}
        players={mp.players}
        connecting={mp.connecting}
        error={mp.error}
        onCreateRoom={(name) => mp.createRoom(name)}
        onJoinRoom={(code, name) => mp.joinRoom(code, name)}
        onRematch={() => {
          reportedRef.current = false;
          mp.requestRematch();
        }}
        onLeaveRoom={mp.leaveRoom}
      />

      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
          <span>{active.lastLog}</span>
          {!isOnline && (
            <button
              type="button"
              onClick={() => resetLocal(mode)}
              className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-[#2A3040] font-sans font-semibold cursor-pointer"
            >
              Ulang
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {active.turnOrder.map((s) => {
            const count = active.grid.filter((x) => x === s).length;
            return (
              <div
                key={s}
                className={`p-2.5 rounded-xl border text-xs ${
                  active.turnSeat === s
                    ? SEAT_BADGE_COLORS[s] || SEAT_BADGE_COLORS[1]
                    : 'border-slate-200 dark:border-[#232732]'
                }`}
              >
                <div className="font-bold truncate">
                  P{s} · {active.names[s]}
                </div>
                <div className="font-mono text-sm font-bold">{count} petak</div>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-6 gap-1.5 max-w-md mx-auto">
          {active.grid.map((owner, idx) => (
            <button
              key={idx}
              type="button"
              disabled={owner !== 0 || active.winnerSeat !== null}
              onClick={() => handleTileClick(idx)}
              className={`aspect-square rounded-xl border font-mono text-xs font-bold flex items-center justify-center transition-all cursor-pointer disabled:cursor-default ${
                owner === 1
                  ? 'bg-blue-600 text-white border-blue-600'
                  : owner === 2
                  ? 'bg-rose-600 text-white border-rose-600'
                  : owner === 3
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : owner === 4
                  ? 'bg-amber-500 text-white border-amber-500'
                  : 'bg-slate-50 dark:bg-[#171B24] border-slate-200 dark:border-[#2A3040] hover:border-blue-500'
              }`}
            >
              {owner > 0 ? `P${owner}` : '+'}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 4. PERANG DEK ELEMEN (Card & Casino · Triple Mode 2–4P)
// ============================================================================
export function PerangKartuTinggiGame({ lang, onScoreSubmit }: TripleGameProps) {
  const [mode, setMode] = useState<PlayMode>('bot');
  const [localState, setLocalState] = useState<ElementalCardWarState>(() =>
    createElementalCardWarState([
      { seat: 1, name: lang === 'id' ? 'Anda (P1)' : 'You (P1)' },
      { seat: 2, name: 'Bot Garuda' },
    ])
  );
  const reportedRef = useRef(false);
  const mp = useMultiplayerRoom<ElementalCardWarState>('perang-kartu-tinggi');

  const isOnline = mode === 'online2p';
  const active = isOnline && mp.remoteState ? mp.remoteState : localState;
  const mySeat = isOnline ? mp.seat || 1 : mode === 'local2p' ? localState.turnSeat : 1;

  const resetLocal = (targetMode: PlayMode = mode) => {
    reportedRef.current = false;
    setLocalState(
      createElementalCardWarState(
        targetMode === 'bot'
          ? [
              { seat: 1, name: lang === 'id' ? 'Anda (P1)' : 'You (P1)' },
              { seat: 2, name: 'Bot Garuda' },
            ]
          : [
              { seat: 1, name: 'Pemain 1' },
              { seat: 2, name: 'Pemain 2' },
            ]
      )
    );
  };

  useEffect(() => {
    if (mode !== 'bot' || active.winnerSeat !== null || active.turnSeat === 1) return;
    const timer = setTimeout(() => {
      setLocalState((prev) => {
        if (prev.winnerSeat !== null || prev.turnSeat === 1) return prev;
        const idx = chooseElementalBotCard(prev, prev.turnSeat);
        return applyElementalCardPlay(prev, prev.turnSeat, idx) || prev;
      });
    }, 450);
    return () => clearTimeout(timer);
  }, [mode, active.winnerSeat, active.turnSeat]);

  useEffect(() => {
    if (active.winnerSeat !== null && !reportedRef.current) {
      reportedRef.current = true;
      const myPts = active.scores[isOnline ? mp.seat || 1 : 1] || 0;
      if (myPts > 0) onScoreSubmit(myPts, 'Poin Dek Elemen');
    }
  }, [active.winnerSeat, active.scores, isOnline, mp.seat, onScoreSubmit]);

  const handlePlayCard = (cardIdx: number) => {
    if (active.winnerSeat !== null) return;
    if (isOnline) {
      if (!mp.remoteState || mp.players.length < 2 || active.turnSeat !== (mp.seat || 1)) return;
      mp.sendMove({ cardIdx });
      return;
    }
    if (mode === 'bot' && active.turnSeat !== 1) return;
    const next = applyElementalCardPlay(localState, localState.turnSeat, cardIdx);
    if (next) setLocalState(next);
  };

  const myHand = active.hands[mySeat] || [];

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={lang}
        mode={mode}
        onSelectMode={(m) => {
          setMode(m);
          resetLocal(m);
        }}
        roomCode={mp.roomCode}
        seat={mp.seat}
        maxPlayers={mp.maxPlayers}
        players={mp.players}
        connecting={mp.connecting}
        error={mp.error}
        onCreateRoom={(name) => mp.createRoom(name)}
        onJoinRoom={(code, name) => mp.joinRoom(code, name)}
        onRematch={() => {
          reportedRef.current = false;
          mp.requestRematch();
        }}
        onLeaveRoom={mp.leaveRoom}
      />

      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
          <span>
            Ronde {active.round}/{active.maxRounds} · {active.lastSummary}
          </span>
          {!isOnline && (
            <button
              type="button"
              onClick={() => resetLocal(mode)}
              className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-[#2A3040] font-sans font-semibold cursor-pointer"
            >
              Dek Baru
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {active.turnOrder.map((s) => (
            <div
              key={s}
              className={`p-2.5 rounded-xl border text-xs ${
                active.turnSeat === s
                  ? SEAT_BADGE_COLORS[s] || SEAT_BADGE_COLORS[1]
                  : 'border-slate-200 dark:border-[#232732]'
              }`}
            >
              <div className="font-bold truncate">
                P{s} · {active.names[s]}
              </div>
              <div className="font-mono text-sm font-bold">{active.scores[s] || 0} pts</div>
            </div>
          ))}
        </div>

        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Kartu di Tangan ({active.names[mySeat]}): Api &gt; Alam &gt; Air &gt; Api (+3 Power)
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {myHand.map((card, idx) => (
              <button
                key={card.id}
                type="button"
                disabled={active.winnerSeat !== null}
                onClick={() => handlePlayCard(idx)}
                className="p-3 rounded-xl border border-slate-200 dark:border-[#2A3040] bg-slate-50 dark:bg-[#171B24] hover:border-blue-500 text-left space-y-1 cursor-pointer"
              >
                <div className="font-mono text-[11px] uppercase text-blue-600 dark:text-blue-400">
                  {card.element}
                </div>
                <div className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  {card.titleId}
                </div>
                <div className="font-mono text-base font-bold text-emerald-600 dark:text-emerald-400">
                  PWR {card.power}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 5. EKSPEDISI PETA NUSANTARA (Education & Quiz · Triple Mode 2–6P)
// ============================================================================
export function DuelGeografiNusantaraGame({ lang, onScoreSubmit }: TripleGameProps) {
  const [mode, setMode] = useState<PlayMode>('bot');
  const [localSeat, setLocalSeat] = useState(1);
  const [localState, setLocalState] = useState<GeoNusantaraState>(() =>
    createGeoNusantaraState([
      { seat: 1, name: lang === 'id' ? 'Anda (P1)' : 'You (P1)' },
      { seat: 2, name: 'Bot Kartografer' },
    ])
  );
  const reportedRef = useRef(false);
  const mp = useMultiplayerRoom<GeoNusantaraState>('duel-geografi-nusantara');

  const isOnline = mode === 'online2p';
  const active = isOnline && mp.remoteState ? mp.remoteState : localState;
  const mySeat = isOnline ? mp.seat || 1 : mode === 'local2p' ? localSeat : 1;

  const resetLocal = (targetMode: PlayMode = mode) => {
    reportedRef.current = false;
    setLocalSeat(1);
    setLocalState(
      createGeoNusantaraState(
        targetMode === 'bot'
          ? [
              { seat: 1, name: lang === 'id' ? 'Anda (P1)' : 'You (P1)' },
              { seat: 2, name: 'Bot Kartografer' },
            ]
          : [
              { seat: 1, name: 'Penjelajah 1' },
              { seat: 2, name: 'Penjelajah 2' },
            ]
      )
    );
  };

  const handleAnswer = (choiceIdx: number) => {
    if (isOnline) {
      if (!mp.remoteState || mp.players.length < 2) return;
      mp.sendMove({ choiceIdx });
      return;
    }
    let next = applyGeoNusantaraAnswer(localState, mySeat, choiceIdx);
    if (!next) return;
    if (mode === 'bot' && next.explorers[2] && !next.explorers[2].finished) {
      const botQ = GEO_NUSANTARA_BANK[next.questionIndices[next.explorers[2].qIdx]];
      const botPick = (next.explorers[2].qIdx + 1) % 3 === 0 ? (botQ.answerIdx + 1) % 4 : botQ.answerIdx;
      next = applyGeoNusantaraAnswer(next, 2, botPick) || next;
    } else if (mode === 'local2p') {
      setLocalSeat(mySeat === 1 ? 2 : 1);
    }
    setLocalState(next);
  };

  const me = active.explorers[mySeat] || Object.values(active.explorers)[0];
  const currentQ =
    me && !me.finished ? GEO_NUSANTARA_BANK[active.questionIndices[me.qIdx]] : null;

  useEffect(() => {
    if (me?.finished && !reportedRef.current) {
      reportedRef.current = true;
      if (me.score > 0) onScoreSubmit(me.score, 'Ekspedisi Nusantara');
    }
  }, [me?.finished, me?.score, onScoreSubmit]);

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={lang}
        mode={mode}
        onSelectMode={(m) => {
          setMode(m);
          resetLocal(m);
        }}
        roomCode={mp.roomCode}
        seat={mp.seat}
        maxPlayers={mp.maxPlayers}
        players={mp.players}
        connecting={mp.connecting}
        error={mp.error}
        onCreateRoom={(name) => mp.createRoom(name)}
        onJoinRoom={(code, name) => mp.joinRoom(code, name)}
        onRematch={() => {
          reportedRef.current = false;
          mp.requestRematch();
        }}
        onLeaveRoom={mp.leaveRoom}
      />

      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {Object.values(active.explorers).map((ex) => (
            <div
              key={ex.seat}
              className={`p-2.5 rounded-xl border text-xs ${
                ex.seat === mySeat
                  ? SEAT_BADGE_COLORS[1]
                  : 'border-slate-200 dark:border-[#232732]'
              }`}
            >
              <div className="font-bold truncate">
                P{ex.seat} · {ex.name}
              </div>
              <div className="font-mono text-sm font-bold">
                {ex.score} pts · {ex.finished ? 'Selesai' : `Pos ${ex.qIdx + 1}/6`}
              </div>
            </div>
          ))}
        </div>

        {currentQ ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-mono text-blue-600 dark:text-blue-400">
              <Compass className="w-4 h-4" />
              <span>Wilayah: {currentQ.region}</span>
            </div>
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {lang === 'id' ? currentQ.qId : currentQ.qEn}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {currentQ.options.map((opt, idx) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleAnswer(idx)}
                  className="min-h-[48px] p-3 rounded-xl border border-slate-200 dark:border-[#2A3040] bg-slate-50 dark:bg-[#171B24] hover:border-blue-500 text-left text-sm font-semibold cursor-pointer"
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 text-center space-y-2">
            <Trophy className="w-6 h-6 text-emerald-600 mx-auto" />
            <div className="font-display text-base font-bold">
              Ekspedisi Selesai! Skor Anda: {me?.score || 0} pts
            </div>
            {!isOnline && (
              <button
                type="button"
                onClick={() => resetLocal(mode)}
                className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold cursor-pointer"
              >
                Mulai Ekspedisi Baru
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 6. PANCING LAGUNA TROPIS (Casual & Relax · Triple Mode 2–6P)
// ============================================================================
export function PancingLagunaSantaiGame({ lang, onScoreSubmit }: TripleGameProps) {
  const [mode, setMode] = useState<PlayMode>('bot');
  const [localState, setLocalState] = useState<LagoonFishingState>(() =>
    createLagoonFishingState([
      { seat: 1, name: lang === 'id' ? 'Anda (P1)' : 'You (P1)' },
      { seat: 2, name: 'Bot Nelayan' },
    ])
  );
  const reportedRef = useRef(false);
  const mp = useMultiplayerRoom<LagoonFishingState>('pancing-laguna-santai');

  const isOnline = mode === 'online2p';
  const active = isOnline && mp.remoteState ? mp.remoteState : localState;
  const mySeat = isOnline ? mp.seat || 1 : 1;

  const resetLocal = (targetMode: PlayMode = mode) => {
    reportedRef.current = false;
    setLocalState(
      createLagoonFishingState(
        targetMode === 'bot'
          ? [
              { seat: 1, name: lang === 'id' ? 'Anda (P1)' : 'You (P1)' },
              { seat: 2, name: 'Bot Nelayan' },
            ]
          : [
              { seat: 1, name: 'Pemancing 1' },
              { seat: 2, name: 'Pemancing 2' },
            ]
      )
    );
  };

  useEffect(() => {
    if (mode !== 'bot' || active.winnerSeat !== null || active.turnSeat === 1) return;
    const timer = setTimeout(() => {
      setLocalState((prev) => {
        if (prev.winnerSeat !== null || prev.turnSeat === 1) return prev;
        const z = chooseLagoonBotZone(prev);
        return applyLagoonCast(prev, prev.turnSeat, z) || prev;
      });
    }, 450);
    return () => clearTimeout(timer);
  }, [mode, active.winnerSeat, active.turnSeat]);

  useEffect(() => {
    if (active.winnerSeat !== null && !reportedRef.current) {
      reportedRef.current = true;
      const myPts = active.scores[mySeat] || 0;
      if (myPts > 0) onScoreSubmit(myPts, 'Poin Pancing Laguna');
    }
  }, [active.winnerSeat, active.scores, mySeat, onScoreSubmit]);

  const handleCast = (zoneId: LagoonZoneId) => {
    if (active.winnerSeat !== null) return;
    if (isOnline) {
      if (!mp.remoteState || mp.players.length < 2 || active.turnSeat !== mySeat) return;
      mp.sendMove({ zoneId });
      return;
    }
    if (mode === 'bot' && active.turnSeat !== 1) return;
    const next = applyLagoonCast(localState, localState.turnSeat, zoneId);
    if (next) setLocalState(next);
  };

  const zones: { id: LagoonZoneId; title: string; sub: string }[] = [
    { id: 'karang', title: 'Karang Dangkal', sub: 'Stabil · Kerapu Macan (40–50 pts)' },
    { id: 'arus', title: 'Arus Selat Hangat', sub: 'Tuna Sirip Kuning (55–75 pts)' },
    { id: 'palung', title: 'Palung Samudra Biru', sub: 'Marlin Raksasa (95 pts) atau Cumi (20 pts)' },
    { id: 'mutiara', title: 'Gua Kerang Mutiara', sub: 'Bonus Saat Air Pasang (60–85 pts)' },
  ];

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={lang}
        mode={mode}
        onSelectMode={(m) => {
          setMode(m);
          resetLocal(m);
        }}
        roomCode={mp.roomCode}
        seat={mp.seat}
        maxPlayers={mp.maxPlayers}
        players={mp.players}
        connecting={mp.connecting}
        error={mp.error}
        onCreateRoom={(name) => mp.createRoom(name)}
        onJoinRoom={(code, name) => mp.joinRoom(code, name)}
        onRematch={() => {
          reportedRef.current = false;
          mp.requestRematch();
        }}
        onLeaveRoom={mp.leaveRoom}
      />

      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
          <span>
            Ronde {active.round}/{active.maxRounds} · Kondisi Laut: {active.tide.toUpperCase()} ·{' '}
            {active.lastLog}
          </span>
          {!isOnline && (
            <button
              type="button"
              onClick={() => resetLocal(mode)}
              className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-[#2A3040] font-sans font-semibold cursor-pointer"
            >
              Ulang
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {active.turnOrder.map((s) => (
            <div
              key={s}
              className={`p-2.5 rounded-xl border text-xs ${
                active.turnSeat === s
                  ? SEAT_BADGE_COLORS[s] || SEAT_BADGE_COLORS[1]
                  : 'border-slate-200 dark:border-[#232732]'
              }`}
            >
              <div className="font-bold truncate">
                P{s} · {active.names[s]}
              </div>
              <div className="font-mono text-sm font-bold">{active.scores[s] || 0} pts</div>
              <div className="text-[11px] opacity-80 truncate">{active.lastCatch[s]}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {zones.map((z) => (
            <button
              key={z.id}
              type="button"
              disabled={active.winnerSeat !== null}
              onClick={() => handleCast(z.id)}
              className="p-3.5 rounded-xl border border-slate-200 dark:border-[#2A3040] bg-slate-50 dark:bg-[#171B24] hover:border-blue-500 text-left flex items-center justify-between cursor-pointer"
            >
              <div>
                <div className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  {z.title}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">{z.sub}</div>
              </div>
              <Anchor className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 7. PEMECAH SANDI LOGIKA (Logic & Puzzle · Triple Mode 2–4P)
// ============================================================================
export function KodeRahasiaMasterGame({ lang, onScoreSubmit }: TripleGameProps) {
  const [mode, setMode] = useState<PlayMode>('bot');
  const [draft, setDraft] = useState<number[]>([1, 2, 3, 4]);
  const [localState, setLocalState] = useState<MastermindDuelState>(() =>
    createMastermindDuelState([
      { seat: 1, name: lang === 'id' ? 'Anda (P1)' : 'You (P1)' },
      { seat: 2, name: 'Bot Enigma' },
    ])
  );
  const reportedRef = useRef(false);
  const mp = useMultiplayerRoom<MastermindDuelState>('kode-rahasia-master');

  const isOnline = mode === 'online2p';
  const active = isOnline && mp.remoteState ? mp.remoteState : localState;
  const mySeat = isOnline ? mp.seat || 1 : 1;

  const resetLocal = (targetMode: PlayMode = mode) => {
    reportedRef.current = false;
    setLocalState(
      createMastermindDuelState(
        targetMode === 'bot'
          ? [
              { seat: 1, name: lang === 'id' ? 'Anda (P1)' : 'You (P1)' },
              { seat: 2, name: 'Bot Enigma' },
            ]
          : [
              { seat: 1, name: 'Dekoder 1' },
              { seat: 2, name: 'Dekoder 2' },
            ]
      )
    );
  };

  useEffect(() => {
    if (mode !== 'bot' || active.winnerSeat !== null || active.turnSeat === 1) return;
    const timer = setTimeout(() => {
      setLocalState((prev) => {
        if (prev.winnerSeat !== null || prev.turnSeat === 1) return prev;
        const guess = chooseMastermindBotGuess(prev);
        return applyMastermindGuess(prev, prev.turnSeat, guess) || prev;
      });
    }, 500);
    return () => clearTimeout(timer);
  }, [mode, active.winnerSeat, active.turnSeat]);

  useEffect(() => {
    if (active.winnerSeat !== null && !reportedRef.current) {
      reportedRef.current = true;
      const myPts = active.scores[mySeat] || 0;
      if (myPts > 0) onScoreSubmit(myPts, 'Sandi Logika');
    }
  }, [active.winnerSeat, active.scores, mySeat, onScoreSubmit]);

  const handleSubmitGuess = () => {
    if (active.winnerSeat !== null) return;
    if (isOnline) {
      if (!mp.remoteState || mp.players.length < 2 || active.turnSeat !== mySeat) return;
      mp.sendMove({ digits: draft });
      return;
    }
    if (mode === 'bot' && active.turnSeat !== 1) return;
    const next = applyMastermindGuess(localState, localState.turnSeat, draft);
    if (next) setLocalState(next);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={lang}
        mode={mode}
        onSelectMode={(m) => {
          setMode(m);
          resetLocal(m);
        }}
        roomCode={mp.roomCode}
        seat={mp.seat}
        maxPlayers={mp.maxPlayers}
        players={mp.players}
        connecting={mp.connecting}
        error={mp.error}
        onCreateRoom={(name) => mp.createRoom(name)}
        onJoinRoom={(code, name) => mp.joinRoom(code, name)}
        onRematch={() => {
          reportedRef.current = false;
          mp.requestRematch();
        }}
        onLeaveRoom={mp.leaveRoom}
      />

      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
          <span>
            Giliran: {active.names[active.turnSeat]} · Tebak 4 angka sandi (1–6)
          </span>
          {!isOnline && (
            <button
              type="button"
              onClick={() => resetLocal(mode)}
              className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-[#2A3040] font-sans font-semibold cursor-pointer"
            >
              Sandi Baru
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {draft.map((val, slotIdx) => (
            <button
              key={slotIdx}
              type="button"
              onClick={() =>
                setDraft((prev) => prev.map((d, i) => (i === slotIdx ? (d % 6) + 1 : d)))
              }
              className="w-12 h-12 rounded-xl border border-blue-500 bg-blue-50 dark:bg-blue-950/40 font-mono text-lg font-bold text-blue-700 dark:text-blue-300 cursor-pointer"
            >
              {val}
            </button>
          ))}
          <button
            type="button"
            onClick={handleSubmitGuess}
            className="min-h-[48px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <KeyRound className="w-4 h-4" />
            <span>Uji Kombinasi Sandi</span>
          </button>
        </div>

        <div className="space-y-1.5">
          {active.attempts.map((att, idx) => (
            <div
              key={idx}
              className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#171B24] border border-slate-200 dark:border-[#232732] flex items-center justify-between text-xs font-mono"
            >
              <span>
                #{idx + 1} · {att.playerName}: [{att.digits.join(' - ')}]
              </span>
              <span>
                <strong className="text-emerald-600 dark:text-emerald-400">
                  {att.exact} Tepat
                </strong>{' '}
                · <strong className="text-amber-600 dark:text-amber-400">{att.partial} Geser</strong>
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 8. SAMBUNG KATA KILAT (Word & Language · Triple Mode 2–6P)
// ============================================================================
export function RantaiKataDuelGame({ lang, onScoreSubmit }: TripleGameProps) {
  const [mode, setMode] = useState<PlayMode>('bot');
  const [inputWord, setInputWord] = useState('');
  const [localState, setLocalState] = useState<WordChainState>(() =>
    createWordChainState([
      { seat: 1, name: lang === 'id' ? 'Anda (P1)' : 'You (P1)' },
      { seat: 2, name: 'Bot Leksikon' },
    ])
  );
  const reportedRef = useRef(false);
  const mp = useMultiplayerRoom<WordChainState>('rantai-kata-duel');

  const isOnline = mode === 'online2p';
  const active = isOnline && mp.remoteState ? mp.remoteState : localState;
  const mySeat = isOnline ? mp.seat || 1 : 1;

  const resetLocal = (targetMode: PlayMode = mode) => {
    reportedRef.current = false;
    setInputWord('');
    setLocalState(
      createWordChainState(
        targetMode === 'bot'
          ? [
              { seat: 1, name: lang === 'id' ? 'Anda (P1)' : 'You (P1)' },
              { seat: 2, name: 'Bot Leksikon' },
            ]
          : [
              { seat: 1, name: 'Pemain 1' },
              { seat: 2, name: 'Pemain 2' },
            ]
      )
    );
  };

  useEffect(() => {
    if (mode !== 'bot' || active.winnerSeat !== null || active.turnSeat === 1) return;
    const timer = setTimeout(() => {
      setLocalState((prev) => {
        if (prev.winnerSeat !== null || prev.turnSeat === 1) return prev;
        const w = chooseWordChainBotWord(prev);
        return applyWordChainSubmit(prev, prev.turnSeat, w) || prev;
      });
    }, 500);
    return () => clearTimeout(timer);
  }, [mode, active.winnerSeat, active.turnSeat]);

  useEffect(() => {
    if (active.winnerSeat !== null && !reportedRef.current) {
      reportedRef.current = true;
      const myPts = active.scores[mySeat] || 0;
      if (myPts > 0) onScoreSubmit(myPts, 'Rantai Kata');
    }
  }, [active.winnerSeat, active.scores, mySeat, onScoreSubmit]);

  const submitWord = (word: string) => {
    if (active.winnerSeat !== null) return;
    if (isOnline) {
      if (!mp.remoteState || mp.players.length < 2 || active.turnSeat !== mySeat) return;
      mp.sendMove({ word });
      setInputWord('');
      return;
    }
    if (mode === 'bot' && active.turnSeat !== 1) return;
    const next = applyWordChainSubmit(localState, localState.turnSeat, word);
    if (next) {
      setLocalState(next);
      setInputWord('');
    }
  };

  const suggestions = getWordChainSuggestions(active.requiredLetter, [
    active.currentWord,
    ...active.history.map((h) => h.word),
  ]);

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={lang}
        mode={mode}
        onSelectMode={(m) => {
          setMode(m);
          resetLocal(m);
        }}
        roomCode={mp.roomCode}
        seat={mp.seat}
        maxPlayers={mp.maxPlayers}
        players={mp.players}
        connecting={mp.connecting}
        error={mp.error}
        onCreateRoom={(name) => mp.createRoom(name)}
        onJoinRoom={(code, name) => mp.joinRoom(code, name)}
        onRematch={() => {
          reportedRef.current = false;
          mp.requestRematch();
        }}
        onLeaveRoom={mp.leaveRoom}
      />

      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#171B24] border border-slate-200 dark:border-[#232732] flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs text-slate-500">Kata Saat Ini:</div>
            <div className="font-mono text-2xl font-bold text-slate-900 dark:text-white">
              {active.currentWord}
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-slate-500">Wajib Diawali Huruf:</div>
            <div className="font-mono text-2xl font-bold text-blue-600 dark:text-blue-400">
              {active.requiredLetter}-
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {suggestions.map((sug) => (
            <button
              key={sug}
              type="button"
              onClick={() => submitWord(sug)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#181C26] hover:border-blue-500 font-mono text-xs font-bold cursor-pointer"
            >
              + {sug}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitWord(inputWord);
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={inputWord}
            onChange={(e) => setInputWord(e.target.value)}
            placeholder={`Ketik kata berawalan huruf "${active.requiredLetter}"...`}
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#171B24] border border-slate-200 dark:border-[#2A3040] text-sm"
          />
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Sambung</span>
          </button>
        </form>
      </div>
    </div>
  );
}

// ============================================================================
// 9. DUEL MEMORI PASANGAN (Memory & Focus · Triple Mode 2–4P)
// ============================================================================
export function DuelMemoriPasanganGame({ lang, onScoreSubmit }: TripleGameProps) {
  const [mode, setMode] = useState<PlayMode>('bot');
  const [firstPick, setFirstPick] = useState<number | null>(null);
  const [localState, setLocalState] = useState<MemoryDuelState>(() =>
    createMemoryDuelState([
      { seat: 1, name: lang === 'id' ? 'Anda (P1)' : 'You (P1)' },
      { seat: 2, name: 'Bot Memori' },
    ])
  );
  const reportedRef = useRef(false);
  const mp = useMultiplayerRoom<MemoryDuelState>('duel-memori-pasangan');

  const isOnline = mode === 'online2p';
  const active = isOnline && mp.remoteState ? mp.remoteState : localState;
  const mySeat = isOnline ? mp.seat || 1 : 1;

  const resetLocal = (targetMode: PlayMode = mode) => {
    reportedRef.current = false;
    setFirstPick(null);
    setLocalState(
      createMemoryDuelState(
        targetMode === 'bot'
          ? [
              { seat: 1, name: lang === 'id' ? 'Anda (P1)' : 'You (P1)' },
              { seat: 2, name: 'Bot Memori' },
            ]
          : [
              { seat: 1, name: 'Pemain 1' },
              { seat: 2, name: 'Pemain 2' },
            ]
      )
    );
  };

  useEffect(() => {
    if (mode !== 'bot' || active.winnerSeat !== null || active.turnSeat === 1) return;
    const timer = setTimeout(() => {
      setLocalState((prev) => {
        if (prev.winnerSeat !== null || prev.turnSeat === 1) return prev;
        const [a, b] = chooseMemoryBotPair(prev);
        return applyMemoryPairPick(prev, prev.turnSeat, a, b) || prev;
      });
    }, 550);
    return () => clearTimeout(timer);
  }, [mode, active.winnerSeat, active.turnSeat, active.cards]);

  useEffect(() => {
    if (active.winnerSeat !== null && !reportedRef.current) {
      reportedRef.current = true;
      const myPts = active.scores[mySeat] || 0;
      if (myPts > 0) onScoreSubmit(myPts, 'Pasangan Memori');
    }
  }, [active.winnerSeat, active.scores, mySeat, onScoreSubmit]);

  const handleCardClick = (idx: number) => {
    if (active.winnerSeat !== null) return;
    if (active.cards[idx]?.matchedBy !== null) return;
    if (isOnline && (!mp.remoteState || mp.players.length < 2 || active.turnSeat !== mySeat)) return;
    if (!isOnline && mode === 'bot' && active.turnSeat !== 1) return;

    if (firstPick === null) {
      setFirstPick(idx);
      return;
    }
    if (firstPick === idx) return;

    const a = firstPick;
    setFirstPick(null);
    if (isOnline) {
      mp.sendMove({ idxA: a, idxB: idx });
    } else {
      const next = applyMemoryPairPick(localState, localState.turnSeat, a, idx);
      if (next) setLocalState(next);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={lang}
        mode={mode}
        onSelectMode={(m) => {
          setMode(m);
          resetLocal(m);
        }}
        roomCode={mp.roomCode}
        seat={mp.seat}
        maxPlayers={mp.maxPlayers}
        players={mp.players}
        connecting={mp.connecting}
        error={mp.error}
        onCreateRoom={(name) => mp.createRoom(name)}
        onJoinRoom={(code, name) => mp.joinRoom(code, name)}
        onRematch={() => {
          reportedRef.current = false;
          mp.requestRematch();
        }}
        onLeaveRoom={mp.leaveRoom}
      />

      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
          <span>{active.lastLog}</span>
          {!isOnline && (
            <button
              type="button"
              onClick={() => resetLocal(mode)}
              className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-[#2A3040] font-sans font-semibold cursor-pointer"
            >
              Acak Kartu
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {active.turnOrder.map((s) => (
            <div
              key={s}
              className={`p-2.5 rounded-xl border text-xs ${
                active.turnSeat === s
                  ? SEAT_BADGE_COLORS[s] || SEAT_BADGE_COLORS[1]
                  : 'border-slate-200 dark:border-[#232732]'
              }`}
            >
              <div className="font-bold truncate">
                P{s} · {active.names[s]}
              </div>
              <div className="font-mono text-sm font-bold">{active.scores[s] || 0} pts</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-4 gap-2 max-w-md mx-auto">
          {active.cards.map((card) => {
            const revealed =
              card.matchedBy !== null ||
              firstPick === card.idx ||
              (active.lastPeek && active.lastPeek.includes(card.idx));
            return (
              <button
                key={card.idx}
                type="button"
                disabled={card.matchedBy !== null}
                onClick={() => handleCardClick(card.idx)}
                className={`aspect-square rounded-xl border flex flex-col items-center justify-center transition-all cursor-pointer ${
                  card.matchedBy !== null
                    ? 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-400 text-emerald-800 dark:text-emerald-200'
                    : firstPick === card.idx
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-slate-50 dark:bg-[#171B24] border-slate-200 dark:border-[#2A3040] hover:border-blue-500'
                }`}
              >
                <span className="text-xl">{revealed ? card.symbol : '❓'}</span>
                <span className="text-[10px] font-mono mt-1">
                  {revealed ? card.label : `#${card.idx + 1}`}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 10. BURSA NIAGA REMPAH (Simulation & Tycoon · Triple Mode 2–6P)
// ============================================================================
export function BursaRempahNiagaGame({ lang, onScoreSubmit }: TripleGameProps) {
  const [mode, setMode] = useState<PlayMode>('bot');
  const [localState, setLocalState] = useState<SpiceExchangeState>(() =>
    createSpiceExchangeState([
      { seat: 1, name: lang === 'id' ? 'Saudagar Anda (P1)' : 'Your Merchant (P1)' },
      { seat: 2, name: 'Bot Syahbandar' },
    ])
  );
  const reportedRef = useRef(false);
  const mp = useMultiplayerRoom<SpiceExchangeState>('bursa-rempah-niaga');

  const isOnline = mode === 'online2p';
  const active = isOnline && mp.remoteState ? mp.remoteState : localState;
  const mySeat = isOnline ? mp.seat || 1 : 1;

  const resetLocal = (targetMode: PlayMode = mode) => {
    reportedRef.current = false;
    setLocalState(
      createSpiceExchangeState(
        targetMode === 'bot'
          ? [
              { seat: 1, name: lang === 'id' ? 'Saudagar Anda (P1)' : 'Your Merchant (P1)' },
              { seat: 2, name: 'Bot Syahbandar' },
            ]
          : [
              { seat: 1, name: 'Saudagar 1' },
              { seat: 2, name: 'Saudagar 2' },
            ]
      )
    );
  };

  useEffect(() => {
    if (mode !== 'bot' || active.winnerSeat !== null || active.turnSeat === 1) return;
    const timer = setTimeout(() => {
      setLocalState((prev) => {
        if (prev.winnerSeat !== null || prev.turnSeat === 1) return prev;
        const cmd = chooseSpiceBotTrade(prev, prev.turnSeat);
        return applySpiceTradeAction(prev, prev.turnSeat, cmd) || prev;
      });
    }, 450);
    return () => clearTimeout(timer);
  }, [mode, active.winnerSeat, active.turnSeat]);

  useEffect(() => {
    if (active.winnerSeat !== null && !reportedRef.current) {
      reportedRef.current = true;
      const nw = active.merchants[mySeat]?.netWorth || 0;
      if (nw > 0) onScoreSubmit(nw, 'Kekayaan Niaga Rempah');
    }
  }, [active.winnerSeat, active.merchants, mySeat, onScoreSubmit]);

  const handleTrade = (cmd: SpiceTradeCmd) => {
    if (active.winnerSeat !== null) return;
    if (isOnline) {
      if (!mp.remoteState || mp.players.length < 2 || active.turnSeat !== mySeat) return;
      mp.sendMove({ cmd });
      return;
    }
    if (mode === 'bot' && active.turnSeat !== 1) return;
    const next = applySpiceTradeAction(localState, localState.turnSeat, cmd);
    if (next) setLocalState(next);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={lang}
        mode={mode}
        onSelectMode={(m) => {
          setMode(m);
          resetLocal(m);
        }}
        roomCode={mp.roomCode}
        seat={mp.seat}
        maxPlayers={mp.maxPlayers}
        players={mp.players}
        connecting={mp.connecting}
        error={mp.error}
        onCreateRoom={(name) => mp.createRoom(name)}
        onJoinRoom={(code, name) => mp.joinRoom(code, name)}
        onRematch={() => {
          reportedRef.current = false;
          mp.requestRematch();
        }}
        onLeaveRoom={mp.leaveRoom}
      />

      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
          <span>
            Musim {active.season}/{active.maxSeasons} · {active.newsId}
          </span>
          {!isOnline && (
            <button
              type="button"
              onClick={() => resetLocal(mode)}
              className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-[#2A3040] font-sans font-semibold cursor-pointer"
            >
              Reset Bursa
            </button>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="p-2.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-900/50 text-xs">
            <div className="font-semibold">Cengkeh Maluku</div>
            <div className="font-mono text-base font-bold">{active.prices.cengkeh} Emas</div>
          </div>
          <div className="p-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-900/50 text-xs">
            <div className="font-semibold">Pala Banda</div>
            <div className="font-mono text-base font-bold">{active.prices.pala} Emas</div>
          </div>
          <div className="p-2.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/25 border border-blue-200 dark:border-blue-900/50 text-xs">
            <div className="font-semibold">Lada Hitam</div>
            <div className="font-mono text-base font-bold">{active.prices.lada} Emas</div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {active.turnOrder.map((s) => {
            const m = active.merchants[s];
            if (!m) return null;
            return (
              <div
                key={s}
                className={`p-3 rounded-xl border text-xs ${
                  active.turnSeat === s
                    ? SEAT_BADGE_COLORS[s] || SEAT_BADGE_COLORS[1]
                    : 'border-slate-200 dark:border-[#232732]'
                }`}
              >
                <div className="flex items-center justify-between font-bold">
                  <span>
                    P{s} · {m.name}
                  </span>
                  <span className="font-mono">{m.netWorth} Kekayaan</span>
                </div>
                <div className="mt-1 font-mono text-[11px] opacity-85">
                  Kas: {m.gold} · Cengkeh: {m.cargo.cengkeh} · Pala: {m.cargo.pala} · Lada: {m.cargo.lada}
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => handleTrade('buy_cengkeh')}
            className="p-3 rounded-xl border border-slate-200 dark:border-[#2A3040] hover:border-blue-500 text-xs font-bold cursor-pointer"
          >
            Borong Cengkeh ({active.prices.cengkeh} Emas)
          </button>
          <button
            type="button"
            onClick={() => handleTrade('buy_pala')}
            className="p-3 rounded-xl border border-slate-200 dark:border-[#2A3040] hover:border-blue-500 text-xs font-bold cursor-pointer"
          >
            Borong Pala ({active.prices.pala} Emas)
          </button>
          <button
            type="button"
            onClick={() => handleTrade('buy_lada')}
            className="p-3 rounded-xl border border-slate-200 dark:border-[#2A3040] hover:border-blue-500 text-xs font-bold cursor-pointer"
          >
            Borong Lada ({active.prices.lada} Emas)
          </button>
          <button
            type="button"
            onClick={() => handleTrade('sell_all')}
            className="sm:col-span-2 p-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
          >
            Jual Seluruh Kargo di Harga Pasar Saat Ini (+40 Bonus Ekspor)
          </button>
          <button
            type="button"
            onClick={() => handleTrade('dividend')}
            className="p-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
          >
            Kawal Kapal (+120 Emas)
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 11. SIDANG DEWAN KERAJAAN (Narrative & Interactive · Triple Mode 2–8P)
// ============================================================================
export function SidangDewanKerajaanGame({ lang, onScoreSubmit }: TripleGameProps) {
  const [mode, setMode] = useState<PlayMode>('bot');
  const [localState, setLocalState] = useState<RoyalCouncilState>(() =>
    createRoyalCouncilState([
      { seat: 1, name: lang === 'id' ? 'Anda (Penasihat 1)' : 'You (Councilor 1)' },
      { seat: 2, name: 'Mahapatih Bot' },
    ])
  );
  const reportedRef = useRef(false);
  const mp = useMultiplayerRoom<RoyalCouncilState>('sidang-dewan-kerajaan');

  const isOnline = mode === 'online2p';
  const active = isOnline && mp.remoteState ? mp.remoteState : localState;
  const mySeat = isOnline ? mp.seat || 1 : 1;

  const resetLocal = (targetMode: PlayMode = mode) => {
    reportedRef.current = false;
    setLocalState(
      createRoyalCouncilState(
        targetMode === 'bot'
          ? [
              { seat: 1, name: lang === 'id' ? 'Anda (Penasihat 1)' : 'You (Councilor 1)' },
              { seat: 2, name: 'Mahapatih Bot' },
            ]
          : [
              { seat: 1, name: 'Penasihat 1' },
              { seat: 2, name: 'Penasihat 2' },
            ]
      )
    );
  };

  useEffect(() => {
    if (mode !== 'bot' || active.winnerSeat !== null || active.turnSeat === 1) return;
    const timer = setTimeout(() => {
      setLocalState((prev) => {
        if (prev.winnerSeat !== null || prev.turnSeat === 1) return prev;
        const pick = chooseRoyalCouncilBotVote(prev);
        return applyRoyalCouncilVote(prev, prev.turnSeat, pick) || prev;
      });
    }, 500);
    return () => clearTimeout(timer);
  }, [mode, active.winnerSeat, active.turnSeat]);

  useEffect(() => {
    if (active.winnerSeat !== null && !reportedRef.current) {
      reportedRef.current = true;
      const myPres = active.prestige[mySeat] || 0;
      if (myPres > 0) onScoreSubmit(myPres, 'Wibawa Dewan Kerajaan');
    }
  }, [active.winnerSeat, active.prestige, mySeat, onScoreSubmit]);

  const handleVote = (choiceIdx: number) => {
    if (active.winnerSeat !== null) return;
    if (isOnline) {
      if (!mp.remoteState || mp.players.length < 2 || active.turnSeat !== mySeat) return;
      mp.sendMove({ choiceIdx });
      return;
    }
    if (mode === 'bot' && active.turnSeat !== 1) return;
    const next = applyRoyalCouncilVote(localState, localState.turnSeat, choiceIdx);
    if (next) setLocalState(next);
  };

  const agenda = ROYAL_COUNCIL_AGENDAS[active.chapterIdx] || ROYAL_COUNCIL_AGENDAS[0];

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={lang}
        mode={mode}
        onSelectMode={(m) => {
          setMode(m);
          resetLocal(m);
        }}
        roomCode={mp.roomCode}
        seat={mp.seat}
        maxPlayers={mp.maxPlayers}
        players={mp.players}
        connecting={mp.connecting}
        error={mp.error}
        onCreateRoom={(name) => mp.createRoom(name)}
        onJoinRoom={(code, name) => mp.joinRoom(code, name)}
        onRematch={() => {
          reportedRef.current = false;
          mp.requestRematch();
        }}
        onLeaveRoom={mp.leaveRoom}
      />

      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
          <span className="inline-flex items-center gap-1.5">
            <Crown className="w-4 h-4 text-amber-500" />
            <span>
              Kemakmuran Kerajaan: {active.prosperity}/100 · {active.lastResolution}
            </span>
          </span>
          {!isOnline && (
            <button
              type="button"
              onClick={() => resetLocal(mode)}
              className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-[#2A3040] font-sans font-semibold cursor-pointer"
            >
              Sidang Baru
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {active.turnOrder.map((s) => (
            <div
              key={s}
              className={`p-2.5 rounded-xl border text-xs ${
                active.turnSeat === s
                  ? SEAT_BADGE_COLORS[s] || SEAT_BADGE_COLORS[1]
                  : 'border-slate-200 dark:border-[#232732]'
              }`}
            >
              <div className="font-bold truncate">
                P{s} · {active.names[s]}
              </div>
              <div className="font-mono text-sm font-bold">{active.prestige[s] || 0} Wibawa</div>
            </div>
          ))}
        </div>

        <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#171B24] border border-slate-200 dark:border-[#232732] space-y-2">
          <div className="font-display text-base font-bold text-slate-900 dark:text-white">
            {agenda.titleId}
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">{agenda.descId}</p>
        </div>

        <div className="space-y-2">
          {agenda.choices.map((ch, idx) => (
            <button
              key={ch.labelId}
              type="button"
              disabled={active.winnerSeat !== null}
              onClick={() => handleVote(idx)}
              className="w-full p-3.5 rounded-xl border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#181C26] hover:border-blue-500 text-left flex flex-wrap items-center justify-between gap-2 cursor-pointer"
            >
              <div>
                <div className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  {ch.labelId}
                </div>
                <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  {ch.effectDesc}
                </div>
              </div>
              <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

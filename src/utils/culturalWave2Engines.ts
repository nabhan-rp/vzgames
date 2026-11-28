import {
  ANAGRAM_WORD_BANK,
  HERB_SPICE_QUIZ_BANK,
  LIBRARY_CHAPTERS,
  PROVERB_QUIZ_BANK,
  TEA_RECIPES,
  TRAVELER_CHAPTERS,
  WEAVING_MOTIFS,
} from '../data/culturalGamesWave2I18n';
import type { CulturalEventMeta } from './culturalTripleEngines';

export interface CulturalRosterMember {
  seat: number;
  name: string;
}

function computeHighestSeat(scores: Record<number, number>, seats: number[]): number | 'draw' {
  let bestSeat = seats[0] ?? 1;
  let bestScore = -Infinity;
  let tied = false;
  for (const s of seats) {
    const val = scores[s] ?? 0;
    if (val > bestScore) {
      bestScore = val;
      bestSeat = s;
      tied = false;
    } else if (val === bestScore) {
      tied = true;
    }
  }
  return tied ? 'draw' : bestSeat;
}

function nextActiveSeat(roster: CulturalRosterMember[], currentSeat: number): number {
  const idx = roster.findIndex((p) => p.seat === currentSeat);
  if (idx === -1) return roster[0]?.seat ?? 1;
  return roster[(idx + 1) % roster.length].seat;
}

// =============================================================================
// 1. LAYANG ANGIN SENJA (Arcade & Refleks — 4x4 Sky Kite Ribbon Dash)
// =============================================================================
export type KiteCellKind = 'thermal' | 'golden_ribbon' | 'squall' | 'gust';

export interface KiteCell {
  kind: KiteCellKind;
  points: number;
  claimedBy: number | null;
}

export interface KiteDashState {
  cells: KiteCell[];
  players: Array<{ seat: number; name: string; score: number }>;
  turnSeat: number;
  windShift: number;
  claimedCount: number;
  maxClaims: number;
  winnerSeat: number | 'draw' | null;
  lastEvent: CulturalEventMeta;
}

export function createKiteDashState(roster: CulturalRosterMember[], seed = 17): KiteDashState {
  const cells: KiteCell[] = Array.from({ length: 16 }, (_, i) => {
    const h = (i * 11 + seed * 7) % 16;
    if (h === 2 || h === 11) return { kind: 'golden_ribbon', points: 60, claimedBy: null };
    if (h === 5 || h === 13) return { kind: 'squall', points: -20, claimedBy: null };
    if (h === 7 || h === 14) return { kind: 'gust', points: 45, claimedBy: null };
    return { kind: 'thermal', points: 35, claimedBy: null };
  });
  return {
    cells,
    players: roster.map((p) => ({ seat: p.seat, name: p.name, score: 0 })),
    turnSeat: roster[0]?.seat ?? 1,
    windShift: 1,
    claimedCount: 0,
    maxClaims: 12,
    winnerSeat: null,
    lastEvent: { code: 'ready' },
  };
}

export function applyKiteDashClaim(
  state: KiteDashState,
  seat: number,
  cellIdx: number
): KiteDashState | null {
  if (state.winnerSeat !== null || state.turnSeat !== seat) return null;
  if (cellIdx < 0 || cellIdx >= state.cells.length) return null;
  const target = state.cells[cellIdx];
  if (target.claimedBy !== null) return null;

  const cells = state.cells.map((c, idx) =>
    idx === cellIdx ? { ...c, claimedBy: seat } : c
  );
  const bonus = target.kind === 'gust' ? 10 : 0;
  const delta = target.points + bonus;
  const players = state.players.map((p) =>
    p.seat === seat ? { ...p, score: Math.max(0, p.score + delta) } : p
  );
  const claimedCount = state.claimedCount + 1;
  const windShift = target.kind === 'gust' ? (state.windShift === 1 ? -1 : 1) : state.windShift;
  const finished = claimedCount >= state.maxClaims;
  const scoreMap: Record<number, number> = {};
  players.forEach((p) => (scoreMap[p.seat] = p.score));
  const winnerSeat = finished ? computeHighestSeat(scoreMap, players.map((p) => p.seat)) : null;

  return {
    cells,
    players,
    turnSeat: nextActiveSeat(players, seat),
    windShift,
    claimedCount,
    maxClaims: state.maxClaims,
    winnerSeat,
    lastEvent: { code: `kite_${target.kind}`, actorSeat: seat, value: delta },
  };
}

export function chooseKiteDashBotCell(state: KiteDashState): number {
  let bestIdx = -1;
  let bestVal = -999;
  state.cells.forEach((c, idx) => {
    if (c.claimedBy === null && c.points > bestVal) {
      bestVal = c.points;
      bestIdx = idx;
    }
  });
  return bestIdx >= 0 ? bestIdx : 0;
}

// =============================================================================
// 2. PANAH SURYA OASIS (Action & Aksi — Archery Draw vs Desert Wind)
// =============================================================================
export type BowPower = 'low' | 'mid' | 'high';

export interface SunbowOasisState {
  round: number;
  maxRounds: number;
  targetZone: number; // 0, 1, 2
  windDrift: -1 | 0 | 1;
  players: Array<{ seat: number; name: string; score: number; lastHit: number | null }>;
  submittedSeats: number[];
  winnerSeat: number | 'draw' | null;
  lastEvent: CulturalEventMeta;
}

export function createSunbowOasisState(roster: CulturalRosterMember[]): SunbowOasisState {
  return {
    round: 1,
    maxRounds: 6,
    targetZone: 1,
    windDrift: 1,
    players: roster.map((p) => ({ seat: p.seat, name: p.name, score: 0, lastHit: null })),
    submittedSeats: [],
    winnerSeat: null,
    lastEvent: { code: 'ready' },
  };
}

export function applySunbowShot(
  state: SunbowOasisState,
  seat: number,
  power: BowPower
): SunbowOasisState | null {
  if (state.winnerSeat !== null) return null;
  if (state.submittedSeats.includes(seat)) return null;
  const powerIdx = power === 'low' ? 0 : power === 'mid' ? 1 : 2;
  const landing = Math.max(0, Math.min(2, powerIdx + state.windDrift));
  const dist = Math.abs(landing - state.targetZone);
  const pts = dist === 0 ? 50 : dist === 1 ? 25 : 10;

  const players = state.players.map((p) =>
    p.seat === seat ? { ...p, score: p.score + pts, lastHit: pts } : p
  );
  const submittedSeats = [...state.submittedSeats, seat];
  const allDone = submittedSeats.length >= players.length;

  if (!allDone) {
    return {
      ...state,
      players,
      submittedSeats,
      lastEvent: { code: 'bow_shot', actorSeat: seat, value: pts },
    };
  }

  const finished = state.round >= state.maxRounds;
  const nextRound = finished ? state.round : state.round + 1;
  const drifts: Array<-1 | 0 | 1> = [1, -1, 0, 1, -1, 0];
  const zones = [1, 2, 0, 2, 1, 0];
  const scoreMap: Record<number, number> = {};
  players.forEach((p) => (scoreMap[p.seat] = p.score));

  return {
    round: nextRound,
    maxRounds: state.maxRounds,
    targetZone: zones[(nextRound - 1) % zones.length],
    windDrift: drifts[(nextRound - 1) % drifts.length],
    players,
    submittedSeats: [],
    winnerSeat: finished ? computeHighestSeat(scoreMap, players.map((p) => p.seat)) : null,
    lastEvent: { code: 'bow_round_end', actorSeat: seat, value: pts },
  };
}

export function chooseSunbowBotPower(state: SunbowOasisState): BowPower {
  const ideal = Math.max(0, Math.min(2, state.targetZone - state.windDrift));
  return ideal === 0 ? 'low' : ideal === 1 ? 'mid' : 'high';
}

// =============================================================================
// 3. PINISI PELINTAS BADAI (Action & Aksi — Naval Cannon & Sail Action Duel)
// =============================================================================
export type PinisiAction = 'broadside' | 'grappling' | 'storm_sail' | 'repair_hull';

export interface PinisiArmadaState {
  round: number;
  maxRounds: number;
  players: Array<{ seat: number; name: string; hp: number; shield: number; score: number }>;
  turnSeat: number;
  winnerSeat: number | 'draw' | null;
  lastEvent: CulturalEventMeta;
}

export function createPinisiArmadaState(roster: CulturalRosterMember[]): PinisiArmadaState {
  return {
    round: 1,
    maxRounds: 8,
    players: roster.map((p) => ({ seat: p.seat, name: p.name, hp: 100, shield: 0, score: 0 })),
    turnSeat: roster[0]?.seat ?? 1,
    winnerSeat: null,
    lastEvent: { code: 'ready' },
  };
}

export function applyPinisiAction(
  state: PinisiArmadaState,
  seat: number,
  action: PinisiAction
): PinisiArmadaState | null {
  if (state.winnerSeat !== null || state.turnSeat !== seat) return null;
  const actor = state.players.find((p) => p.seat === seat);
  if (!actor || actor.hp <= 0) return null;

  const aliveTargets = state.players.filter((p) => p.seat !== seat && p.hp > 0);
  const target = aliveTargets.sort((a, b) => b.hp - a.hp)[0];

  let dealt = 0;
  const players = state.players.map((p) => {
    if (p.seat === seat) {
      if (action === 'storm_sail') {
        return { ...p, shield: Math.min(35, p.shield + 20), score: p.score + 15 };
      }
      if (action === 'repair_hull') {
        return { ...p, hp: Math.min(100, p.hp + 18), score: p.score + 10 };
      }
      return { ...p, score: p.score + (action === 'broadside' ? 28 : 22) };
    }
    if (target && p.seat === target.seat && (action === 'broadside' || action === 'grappling')) {
      const raw = action === 'broadside' ? 26 : 20;
      const absorbed = Math.min(p.shield, raw);
      const dmg = raw - absorbed;
      dealt = dmg;
      return { ...p, shield: Math.max(0, p.shield - absorbed), hp: Math.max(0, p.hp - dmg) };
    }
    return p;
  });

  const survivors = players.filter((p) => p.hp > 0);
  const turnIdx = state.players.findIndex((p) => p.seat === seat);
  const wrapped = turnIdx === state.players.length - 1;
  const nextRound = wrapped ? state.round + 1 : state.round;
  let winnerSeat: number | 'draw' | null = null;
  if (survivors.length === 1) {
    winnerSeat = survivors[0].seat;
  } else if (nextRound > state.maxRounds) {
    const sm: Record<number, number> = {};
    players.forEach((p) => (sm[p.seat] = p.hp * 2 + p.score));
    winnerSeat = computeHighestSeat(sm, players.map((p) => p.seat));
  }

  let nextSeat = nextActiveSeat(players, seat);
  for (let i = 0; i < players.length; i++) {
    const candidate = players.find((p) => p.seat === nextSeat);
    if (candidate && candidate.hp > 0) break;
    nextSeat = nextActiveSeat(players, nextSeat);
  }

  return {
    round: Math.min(state.maxRounds, nextRound),
    maxRounds: state.maxRounds,
    players,
    turnSeat: nextSeat,
    winnerSeat,
    lastEvent: { code: `pinisi_${action}`, actorSeat: seat, value: dealt },
  };
}

export function choosePinisiBotAction(state: PinisiArmadaState, seat: number): PinisiAction {
  const me = state.players.find((p) => p.seat === seat);
  if (me && me.hp <= 42) return 'repair_hull';
  if (me && me.shield === 0 && state.round % 3 === 0) return 'storm_sail';
  return state.round % 2 === 0 ? 'broadside' : 'grappling';
}

// =============================================================================
// 4. PION KERATON & QASR (Strategi & Papan — 5x5 Palace Siege Board)
// =============================================================================
export type PalacePieceKind = 'sentry' | 'knight' | 'citadel';

export interface PalaceCell {
  owner: number | null;
  piece: PalacePieceKind | null;
}

export interface PalaceKeepState {
  board: PalaceCell[]; // 25 cells (5x5)
  players: Array<{ seat: number; name: string; score: number }>;
  turnSeat: number;
  movesPlayed: number;
  maxMoves: number;
  winnerSeat: number | 'draw' | null;
  lastEvent: CulturalEventMeta;
}

export function createPalaceKeepState(roster: CulturalRosterMember[]): PalaceKeepState {
  return {
    board: Array.from({ length: 25 }, () => ({ owner: null, piece: null })),
    players: roster.map((p) => ({ seat: p.seat, name: p.name, score: 0 })),
    turnSeat: roster[0]?.seat ?? 1,
    movesPlayed: 0,
    maxMoves: 16,
    winnerSeat: null,
    lastEvent: { code: 'ready' },
  };
}

function scorePalaceBoard(board: PalaceCell[], seat: number): number {
  let pts = 0;
  for (let i = 0; i < 25; i++) {
    const cell = board[i];
    if (cell.owner !== seat) continue;
    pts += cell.piece === 'citadel' ? 25 : cell.piece === 'knight' ? 18 : 15;
    if (cell.piece === 'citadel') {
      const r = Math.floor(i / 5);
      const c = i % 5;
      const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < 5 && nc >= 0 && nc < 5 && board[nr * 5 + nc].owner === seat) {
          pts += 8;
        }
      }
    }
  }
  return pts;
}

export function applyPalaceKeepMove(
  state: PalaceKeepState,
  seat: number,
  cellIdx: number,
  piece: PalacePieceKind
): PalaceKeepState | null {
  if (state.winnerSeat !== null || state.turnSeat !== seat) return null;
  if (cellIdx < 0 || cellIdx >= 25) return null;
  const target = state.board[cellIdx];
  if (target.owner !== null) return null;

  const board = state.board.map((c) => ({ ...c }));
  board[cellIdx] = { owner: seat, piece };

  // Knight converts 1 adjacent enemy Sentry/Knight
  if (piece === 'knight') {
    const r = Math.floor(cellIdx / 5);
    const c = cellIdx % 5;
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < 5 && nc >= 0 && nc < 5) {
        const adj = board[nr * 5 + nc];
        if (adj.owner !== null && adj.owner !== seat && adj.piece !== 'citadel') {
          board[nr * 5 + nc] = { owner: seat, piece: 'sentry' };
          break;
        }
      }
    }
  }

  const players = state.players.map((p) => ({
    ...p,
    score: scorePalaceBoard(board, p.seat),
  }));
  const movesPlayed = state.movesPlayed + 1;
  const finished = movesPlayed >= state.maxMoves || board.every((c) => c.owner !== null);
  const sm: Record<number, number> = {};
  players.forEach((p) => (sm[p.seat] = p.score));

  return {
    board,
    players,
    turnSeat: nextActiveSeat(players, seat),
    movesPlayed,
    maxMoves: state.maxMoves,
    winnerSeat: finished ? computeHighestSeat(sm, players.map((p) => p.seat)) : null,
    lastEvent: { code: `palace_${piece}`, actorSeat: seat, value: cellIdx },
  };
}

export function choosePalaceKeepBotMove(
  state: PalaceKeepState,
  seat: number
): { cellIdx: number; piece: PalacePieceKind } {
  const empty = state.board
    .map((c, idx) => ({ c, idx }))
    .filter((x) => x.c.owner === null);
  if (empty.length === 0) return { cellIdx: 0, piece: 'sentry' };

  let best = { cellIdx: empty[0].idx, piece: 'citadel' as PalacePieceKind, score: -1 };
  for (const e of empty) {
    for (const piece of ['knight', 'citadel', 'sentry'] as PalacePieceKind[]) {
      const next = applyPalaceKeepMove(state, seat, e.idx, piece);
      const sc = next?.players.find((p) => p.seat === seat)?.score ?? 0;
      if (sc > best.score) best = { cellIdx: e.idx, piece, score: sc };
    }
  }
  return { cellIdx: best.cellIdx, piece: best.piece };
}

// =============================================================================
// 5. LELANG KARTU SULTAN (Kartu & Dek — Blind Dinar Auction)
// =============================================================================
export interface SultanAuctionState {
  round: number;
  maxRounds: number;
  relicValues: number[];
  players: Array<{ seat: number; name: string; hand: number[]; score: number }>;
  pendingBids: Record<number, number>;
  winnerSeat: number | 'draw' | null;
  lastEvent: CulturalEventMeta;
}

export function createSultanAuctionState(roster: CulturalRosterMember[]): SultanAuctionState {
  return {
    round: 1,
    maxRounds: 6,
    relicValues: [25, 40, 30, 55, 35, 60],
    players: roster.map((p) => ({
      seat: p.seat,
      name: p.name,
      hand: [1, 2, 3, 4, 5, 6, 7, 8, 9],
      score: 0,
    })),
    pendingBids: {},
    winnerSeat: null,
    lastEvent: { code: 'ready' },
  };
}

export function applySultanBid(
  state: SultanAuctionState,
  seat: number,
  cardValue: number
): SultanAuctionState | null {
  if (state.winnerSeat !== null) return null;
  if (state.pendingBids[seat] !== undefined) return null;
  const actor = state.players.find((p) => p.seat === seat);
  if (!actor || !actor.hand.includes(cardValue)) return null;

  const pendingBids = { ...state.pendingBids, [seat]: cardValue };
  const playersAfterBid = state.players.map((p) =>
    p.seat === seat ? { ...p, hand: p.hand.filter((c) => c !== cardValue) } : p
  );

  if (Object.keys(pendingBids).length < state.players.length) {
    return {
      ...state,
      players: playersAfterBid,
      pendingBids,
      lastEvent: { code: 'auction_bid', actorSeat: seat, value: cardValue },
    };
  }

  const relic = state.relicValues[(state.round - 1) % state.relicValues.length];
  let topBid = -1;
  let topSeats: number[] = [];
  for (const [sStr, bid] of Object.entries(pendingBids)) {
    const s = Number(sStr);
    if (bid > topBid) {
      topBid = bid;
      topSeats = [s];
    } else if (bid === topBid) {
      topSeats.push(s);
    }
  }
  const rewardPerWinner = Math.round(relic / Math.max(1, topSeats.length));
  const updatedPlayers = playersAfterBid.map((p) =>
    topSeats.includes(p.seat) ? { ...p, score: p.score + rewardPerWinner } : p
  );

  const finished = state.round >= state.maxRounds;
  const sm: Record<number, number> = {};
  updatedPlayers.forEach((p) => (sm[p.seat] = p.score));

  return {
    round: finished ? state.round : state.round + 1,
    maxRounds: state.maxRounds,
    relicValues: state.relicValues,
    players: updatedPlayers,
    pendingBids: {},
    winnerSeat: finished ? computeHighestSeat(sm, updatedPlayers.map((p) => p.seat)) : null,
    lastEvent: { code: 'auction_won', actorSeat: topSeats[0], value: rewardPerWinner },
  };
}

export function chooseSultanBotCard(state: SultanAuctionState, seat: number): number {
  const me = state.players.find((p) => p.seat === seat);
  if (!me || me.hand.length === 0) return 1;
  const relic = state.relicValues[(state.round - 1) % state.relicValues.length];
  const sorted = [...me.hand].sort((a, b) => a - b);
  if (relic >= 50) return sorted[sorted.length - 1];
  if (relic <= 30) return sorted[Math.min(1, sorted.length - 1)];
  return sorted[Math.floor(sorted.length / 2)];
}

// =============================================================================
// 6. DOMINO BINTANG TIMUR (Kartu & Dek — Classic Matching-End Dominoes)
// =============================================================================
export interface DominoTile {
  a: number;
  b: number;
}

export interface DominoStarState {
  chain: DominoTile[];
  leftEnd: number | null;
  rightEnd: number | null;
  boneyard: DominoTile[];
  players: Array<{ seat: number; name: string; hand: DominoTile[]; score: number }>;
  turnSeat: number;
  consecutivePasses: number;
  winnerSeat: number | 'draw' | null;
  lastEvent: CulturalEventMeta;
}

export function createDominoStarState(roster: CulturalRosterMember[]): DominoStarState {
  const deck: DominoTile[] = [];
  for (let a = 0; a <= 5; a++) {
    for (let b = a; b <= 5; b++) {
      deck.push({ a, b });
    }
  }
  // Deterministic shuffle
  const shuffled = [...deck].sort((x, y) => ((x.a * 7 + x.b * 13) % 19) - ((y.a * 7 + y.b * 13) % 19));
  let cursor = 0;
  const players = roster.map((p) => {
    const hand = shuffled.slice(cursor, cursor + 5);
    cursor += 5;
    return { seat: p.seat, name: p.name, hand, score: 0 };
  });
  return {
    chain: [],
    leftEnd: null,
    rightEnd: null,
    boneyard: shuffled.slice(cursor),
    players,
    turnSeat: players[0]?.seat ?? 1,
    consecutivePasses: 0,
    winnerSeat: null,
    lastEvent: { code: 'ready' },
  };
}

export function canPlayDominoTile(
  state: DominoStarState,
  tile: DominoTile,
  side: 'left' | 'right'
): boolean {
  if (state.chain.length === 0) return true;
  const target = side === 'left' ? state.leftEnd : state.rightEnd;
  return tile.a === target || tile.b === target;
}

export function applyDominoMove(
  state: DominoStarState,
  seat: number,
  action: { kind: 'play'; tileIdx: number; side: 'left' | 'right' } | { kind: 'draw_pass' }
): DominoStarState | null {
  if (state.winnerSeat !== null || state.turnSeat !== seat) return null;
  const actor = state.players.find((p) => p.seat === seat);
  if (!actor) return null;

  if (action.kind === 'draw_pass') {
    const boneyard = [...state.boneyard];
    const drawn = boneyard.shift();
    const players = state.players.map((p) =>
      p.seat === seat && drawn ? { ...p, hand: [...p.hand, drawn] } : p
    );
    const consecutivePasses = drawn ? 0 : state.consecutivePasses + 1;
    let winnerSeat: number | 'draw' | null = null;
    if (consecutivePasses >= players.length) {
      const sm: Record<number, number> = {};
      players.forEach((p) => {
        const pipSum = p.hand.reduce((acc, t) => acc + t.a + t.b, 0);
        sm[p.seat] = 100 - pipSum + p.score;
      });
      winnerSeat = computeHighestSeat(sm, players.map((p) => p.seat));
    }
    return {
      ...state,
      boneyard,
      players,
      turnSeat: nextActiveSeat(players, seat),
      consecutivePasses,
      winnerSeat,
      lastEvent: { code: drawn ? 'domino_draw' : 'domino_pass', actorSeat: seat },
    };
  }

  const tile = actor.hand[action.tileIdx];
  if (!tile || !canPlayDominoTile(state, tile, action.side)) return null;

  const chain = [...state.chain];
  let leftEnd = state.leftEnd;
  let rightEnd = state.rightEnd;
  if (chain.length === 0) {
    chain.push(tile);
    leftEnd = tile.a;
    rightEnd = tile.b;
  } else if (action.side === 'left') {
    const oriented = tile.b === leftEnd ? tile : { a: tile.b, b: tile.a };
    chain.unshift(oriented);
    leftEnd = oriented.a;
  } else {
    const oriented = tile.a === rightEnd ? tile : { a: tile.b, b: tile.a };
    chain.push(oriented);
    rightEnd = oriented.b;
  }

  const pts = tile.a + tile.b + 10;
  const players = state.players.map((p) =>
    p.seat === seat
      ? { ...p, hand: p.hand.filter((_, i) => i !== action.tileIdx), score: p.score + pts }
      : p
  );
  const updatedActor = players.find((p) => p.seat === seat)!;
  const winnerSeat = updatedActor.hand.length === 0 ? seat : null;

  return {
    chain,
    leftEnd,
    rightEnd,
    boneyard: state.boneyard,
    players,
    turnSeat: nextActiveSeat(players, seat),
    consecutivePasses: 0,
    winnerSeat,
    lastEvent: { code: 'domino_play', actorSeat: seat, value: pts },
  };
}

export function chooseDominoBotMove(
  state: DominoStarState,
  seat: number
): { kind: 'play'; tileIdx: number; side: 'left' | 'right' } | { kind: 'draw_pass' } {
  const me = state.players.find((p) => p.seat === seat);
  if (!me) return { kind: 'draw_pass' };
  for (let i = 0; i < me.hand.length; i++) {
    if (canPlayDominoTile(state, me.hand[i], 'right')) {
      return { kind: 'play', tileIdx: i, side: 'right' };
    }
    if (canPlayDominoTile(state, me.hand[i], 'left')) {
      return { kind: 'play', tileIdx: i, side: 'left' };
    }
  }
  return { kind: 'draw_pass' };
}

// =============================================================================
// 7. ENSIKLOPEDIA REMPAH & HERBAL (Edukasi & Sains — 6-Round Quiz)
// 13. PERIBAHASA 5 BANGSA (Bahasa & Kata — 6-Round Cultural Proverb Quiz)
// =============================================================================
export interface Wave2QuizState {
  bankKind: 'herbs' | 'proverbs';
  questionIdx: number;
  totalQuestions: number;
  players: Array<{ seat: number; name: string; score: number; streak: number }>;
  answeredSeats: number[];
  winnerSeat: number | 'draw' | null;
  lastEvent: CulturalEventMeta;
}

export function createWave2QuizState(
  roster: CulturalRosterMember[],
  bankKind: 'herbs' | 'proverbs'
): Wave2QuizState {
  const bank = bankKind === 'herbs' ? HERB_SPICE_QUIZ_BANK : PROVERB_QUIZ_BANK;
  return {
    bankKind,
    questionIdx: 0,
    totalQuestions: bank.length,
    players: roster.map((p) => ({ seat: p.seat, name: p.name, score: 0, streak: 0 })),
    answeredSeats: [],
    winnerSeat: null,
    lastEvent: { code: 'ready' },
  };
}

export function applyWave2QuizAnswer(
  state: Wave2QuizState,
  seat: number,
  choiceIdx: number
): Wave2QuizState | null {
  if (state.winnerSeat !== null) return null;
  if (state.answeredSeats.includes(seat)) return null;
  const bank = state.bankKind === 'herbs' ? HERB_SPICE_QUIZ_BANK : PROVERB_QUIZ_BANK;
  const item = bank[state.questionIdx];
  if (!item) return null;

  const isCorrect = choiceIdx === item.correctIdx;
  const players = state.players.map((p) => {
    if (p.seat !== seat) return p;
    const nextStreak = isCorrect ? p.streak + 1 : 0;
    const gain = isCorrect ? 35 + nextStreak * 5 : 0;
    return { ...p, score: p.score + gain, streak: nextStreak };
  });
  const answeredSeats = [...state.answeredSeats, seat];
  const allDone = answeredSeats.length >= players.length;

  if (!allDone) {
    return {
      ...state,
      players,
      answeredSeats,
      lastEvent: { code: isCorrect ? 'quiz_right' : 'quiz_wrong', actorSeat: seat },
    };
  }

  const finished = state.questionIdx + 1 >= state.totalQuestions;
  const sm: Record<number, number> = {};
  players.forEach((p) => (sm[p.seat] = p.score));

  return {
    ...state,
    questionIdx: finished ? state.questionIdx : state.questionIdx + 1,
    players,
    answeredSeats: [],
    winnerSeat: finished ? computeHighestSeat(sm, players.map((p) => p.seat)) : null,
    lastEvent: { code: isCorrect ? 'quiz_right' : 'quiz_wrong', actorSeat: seat },
  };
}

// =============================================================================
// 8. HISAB & ARITMETIKA CEPAT (Edukasi & Sains — Al-Jabr Mental Math Duel)
// =============================================================================
export interface HisabQuestion {
  prompt: string;
  options: [number, number, number, number];
  answer: number;
}

export const HISAB_QUESTIONS: HisabQuestion[] = [
  { prompt: '14 + 27 = ?', options: [39, 41, 43, 38], answer: 41 },
  { prompt: '8 × 9 − 12 = ?', options: [58, 60, 64, 54], answer: 60 },
  { prompt: '3x + 6 = 27 → x = ?', options: [6, 7, 8, 9], answer: 7 },
  { prompt: '144 ÷ 12 + 19 = ?', options: [29, 31, 33, 27], answer: 31 },
  { prompt: '5² + 4² = ?', options: [39, 41, 45, 36], answer: 41 },
  { prompt: '2x − 5 = 19 → x = ?', options: [10, 11, 12, 14], answer: 12 },
];

export interface HisabSprintState {
  round: number;
  totalRounds: number;
  players: Array<{ seat: number; name: string; score: number; streak: number }>;
  answeredSeats: number[];
  winnerSeat: number | 'draw' | null;
  lastEvent: CulturalEventMeta;
}

export function createHisabSprintState(roster: CulturalRosterMember[]): HisabSprintState {
  return {
    round: 0,
    totalRounds: HISAB_QUESTIONS.length,
    players: roster.map((p) => ({ seat: p.seat, name: p.name, score: 0, streak: 0 })),
    answeredSeats: [],
    winnerSeat: null,
    lastEvent: { code: 'ready' },
  };
}

export function applyHisabAnswer(
  state: HisabSprintState,
  seat: number,
  pickedValue: number
): HisabSprintState | null {
  if (state.winnerSeat !== null || state.answeredSeats.includes(seat)) return null;
  const q = HISAB_QUESTIONS[state.round];
  if (!q) return null;
  const ok = pickedValue === q.answer;
  const players = state.players.map((p) => {
    if (p.seat !== seat) return p;
    const streak = ok ? p.streak + 1 : 0;
    return { ...p, score: p.score + (ok ? 30 + streak * 10 : 0), streak };
  });
  const answeredSeats = [...state.answeredSeats, seat];
  if (answeredSeats.length < players.length) {
    return {
      ...state,
      players,
      answeredSeats,
      lastEvent: { code: ok ? 'hisab_ok' : 'hisab_miss', actorSeat: seat },
    };
  }
  const finished = state.round + 1 >= state.totalRounds;
  const sm: Record<number, number> = {};
  players.forEach((p) => (sm[p.seat] = p.score));
  return {
    round: finished ? state.round : state.round + 1,
    totalRounds: state.totalRounds,
    players,
    answeredSeats: [],
    winnerSeat: finished ? computeHighestSeat(sm, players.map((p) => p.seat)) : null,
    lastEvent: { code: ok ? 'hisab_ok' : 'hisab_miss', actorSeat: seat },
  };
}

// =============================================================================
// 9. KEDAI TEH & QAHWA (Kasual & Santai — Spiced Beverage Brewing)
// =============================================================================
export interface TeaBrewState {
  orderIdx: number;
  totalOrders: number;
  players: Array<{ seat: number; name: string; score: number }>;
  servedSeats: number[];
  winnerSeat: number | 'draw' | null;
  lastEvent: CulturalEventMeta;
}

export function createTeaBrewState(roster: CulturalRosterMember[]): TeaBrewState {
  return {
    orderIdx: 0,
    totalOrders: TEA_RECIPES.length,
    players: roster.map((p) => ({ seat: p.seat, name: p.name, score: 0 })),
    servedSeats: [],
    winnerSeat: null,
    lastEvent: { code: 'ready' },
  };
}

export function applyTeaBrewSubmit(
  state: TeaBrewState,
  seat: number,
  pickedIngredients: string[]
): TeaBrewState | null {
  if (state.winnerSeat !== null || state.servedSeats.includes(seat)) return null;
  const recipe = TEA_RECIPES[state.orderIdx];
  if (!recipe || pickedIngredients.length !== 3) return null;

  const pickedSet = new Set(pickedIngredients);
  const matches = recipe.ingredients.filter((ing) => pickedSet.has(ing)).length;
  const pts = matches === 3 ? recipe.points : matches * 12;

  const players = state.players.map((p) =>
    p.seat === seat ? { ...p, score: p.score + pts } : p
  );
  const servedSeats = [...state.servedSeats, seat];
  if (servedSeats.length < players.length) {
    return {
      ...state,
      players,
      servedSeats,
      lastEvent: { code: matches === 3 ? 'tea_perfect' : 'tea_partial', actorSeat: seat, value: pts },
    };
  }
  const finished = state.orderIdx + 1 >= state.totalOrders;
  const sm: Record<number, number> = {};
  players.forEach((p) => (sm[p.seat] = p.score));
  return {
    orderIdx: finished ? state.orderIdx : state.orderIdx + 1,
    totalOrders: state.totalOrders,
    players,
    servedSeats: [],
    winnerSeat: finished ? computeHighestSeat(sm, players.map((p) => p.seat)) : null,
    lastEvent: { code: matches === 3 ? 'tea_perfect' : 'tea_partial', actorSeat: seat, value: pts },
  };
}

// =============================================================================
// 10. KOLAM KOI & TERATAI (Kasual & Santai — 4x4 Zen Pond Harmony)
// =============================================================================
export type PondItemKind = 'lotus' | 'koi' | 'lantern';

export interface PondCell {
  owner: number | null;
  item: PondItemKind | null;
}

export interface KoiPondState {
  cells: PondCell[]; // 16 cells (4x4)
  players: Array<{ seat: number; name: string; score: number }>;
  turnSeat: number;
  placedCount: number;
  winnerSeat: number | 'draw' | null;
  lastEvent: CulturalEventMeta;
}

export function createKoiPondState(roster: CulturalRosterMember[]): KoiPondState {
  return {
    cells: Array.from({ length: 16 }, () => ({ owner: null, item: null })),
    players: roster.map((p) => ({ seat: p.seat, name: p.name, score: 0 })),
    turnSeat: roster[0]?.seat ?? 1,
    placedCount: 0,
    winnerSeat: null,
    lastEvent: { code: 'ready' },
  };
}

export function applyKoiPondPlace(
  state: KoiPondState,
  seat: number,
  cellIdx: number,
  item: PondItemKind
): KoiPondState | null {
  if (state.winnerSeat !== null || state.turnSeat !== seat) return null;
  if (cellIdx < 0 || cellIdx >= 16 || state.cells[cellIdx].item !== null) return null;

  const cells = state.cells.map((c, i) => (i === cellIdx ? { owner: seat, item } : c));
  const r = Math.floor(cellIdx / 4);
  const c = cellIdx % 4;
  let pts = 15;
  const isCorner = (r === 0 || r === 3) && (c === 0 || c === 3);
  if (item === 'lantern' && isCorner) pts += 20;

  for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    const nr = r + dr;
    const nc = c + dc;
    if (nr >= 0 && nr < 4 && nc >= 0 && nc < 4) {
      const adj = cells[nr * 4 + nc];
      if (item === 'koi' && adj.item === 'lotus') pts += 15;
      if (item === 'lotus' && adj.item === 'koi') pts += 15;
      if (item === 'lantern' && adj.item === 'lotus') pts += 10;
    }
  }

  const players = state.players.map((p) =>
    p.seat === seat ? { ...p, score: p.score + pts } : p
  );
  const placedCount = state.placedCount + 1;
  const finished = placedCount >= 16;
  const sm: Record<number, number> = {};
  players.forEach((p) => (sm[p.seat] = p.score));

  return {
    cells,
    players,
    turnSeat: nextActiveSeat(players, seat),
    placedCount,
    winnerSeat: finished ? computeHighestSeat(sm, players.map((p) => p.seat)) : null,
    lastEvent: { code: `pond_${item}`, actorSeat: seat, value: pts },
  };
}

export function chooseKoiPondBotMove(
  state: KoiPondState,
  seat: number
): { cellIdx: number; item: PondItemKind } {
  let best = { cellIdx: 0, item: 'lotus' as PondItemKind, gain: -1 };
  for (let i = 0; i < 16; i++) {
    if (state.cells[i].item !== null) continue;
    for (const item of ['lantern', 'koi', 'lotus'] as PondItemKind[]) {
      const sim = applyKoiPondPlace(state, seat, i, item);
      const gain =
        (sim?.players.find((p) => p.seat === seat)?.score ?? 0) -
        (state.players.find((p) => p.seat === seat)?.score ?? 0);
      if (gain > best.gain) best = { cellIdx: i, item, gain };
    }
  }
  return { cellIdx: best.cellIdx, item: best.item };
}

// =============================================================================
// 11. SANDI ASTROLAB KUNO (Logika & Teka-Teki — 3-Ring Celestial Dial Lock)
// =============================================================================
export interface AstrolabeAttempt {
  seat: number;
  rings: [number, number, number];
  alignedCount: number;
  sumDelta: number;
}

export interface AstrolabeLockState {
  target: [number, number, number];
  attempts: AstrolabeAttempt[];
  players: Array<{ seat: number; name: string; score: number }>;
  turnSeat: number;
  winnerSeat: number | 'draw' | null;
  lastEvent: CulturalEventMeta;
}

export function createAstrolabeLockState(
  roster: CulturalRosterMember[],
  seed = 11
): AstrolabeLockState {
  const target: [number, number, number] = [
    (seed * 3 + 1) % 6,
    (seed * 5 + 2) % 6,
    (seed * 7 + 4) % 6,
  ];
  return {
    target,
    attempts: [],
    players: roster.map((p) => ({ seat: p.seat, name: p.name, score: 0 })),
    turnSeat: roster[0]?.seat ?? 1,
    winnerSeat: null,
    lastEvent: { code: 'ready' },
  };
}

export function applyAstrolabeGuess(
  state: AstrolabeLockState,
  seat: number,
  rings: [number, number, number]
): AstrolabeLockState | null {
  if (state.winnerSeat !== null || state.turnSeat !== seat) return null;
  const alignedCount = rings.filter((v, i) => v === state.target[i]).length;
  const targetSum = state.target[0] + state.target[1] + state.target[2];
  const guessSum = rings[0] + rings[1] + rings[2];
  const sumDelta = guessSum - targetSum;
  const gain = alignedCount === 3 ? 100 : alignedCount * 15;

  const players = state.players.map((p) =>
    p.seat === seat ? { ...p, score: p.score + gain } : p
  );
  const attempts = [...state.attempts, { seat, rings, alignedCount, sumDelta }];
  const solved = alignedCount === 3;
  const outOfTries = attempts.length >= 12;
  const sm: Record<number, number> = {};
  players.forEach((p) => (sm[p.seat] = p.score));

  return {
    target: state.target,
    attempts,
    players,
    turnSeat: nextActiveSeat(players, seat),
    winnerSeat: solved ? seat : outOfTries ? computeHighestSeat(sm, players.map((p) => p.seat)) : null,
    lastEvent: { code: solved ? 'astro_solved' : 'astro_check', actorSeat: seat, value: alignedCount },
  };
}

export function chooseAstrolabeBotGuess(state: AstrolabeLockState): [number, number, number] {
  const n = state.attempts.length;
  if (n >= 5) return [...state.target] as [number, number, number];
  return [
    (state.target[0] + (n % 2)) % 6,
    (state.target[1] + ((n + 1) % 3)) % 6,
    state.target[2],
  ];
}

// =============================================================================
// 12. CERMIN CAHAYA MENARA (Logika & Teka-Teki — 4x4 Laser Mirror Grid)
// =============================================================================
export type MirrorTile = 'none' | 'slash' | 'backslash';

export interface MirrorGridState {
  mirrors: MirrorTile[]; // 16 cells (4x4)
  sourceRow: number; // beam enters from left edge moving right
  targetRow: number; // gem at right edge exit of targetRow
  prismCell: number; // bonus prism inside grid
  players: Array<{ seat: number; name: string; score: number }>;
  turnSeat: number;
  moves: number;
  maxMoves: number;
  beamCells: number[];
  hitTarget: boolean;
  hitPrism: boolean;
  winnerSeat: number | 'draw' | null;
  lastEvent: CulturalEventMeta;
}

export function traceMirrorBeam(
  mirrors: MirrorTile[],
  sourceRow: number,
  targetRow: number,
  prismCell: number
): { beamCells: number[]; hitTarget: boolean; hitPrism: boolean } {
  let r = sourceRow;
  let c = 0;
  let dr = 0;
  let dc = 1; // moving right
  const visited = new Set<string>();
  const beamCells: number[] = [];
  let hitPrism = false;

  for (let step = 0; step < 32; step++) {
    if (r < 0 || r >= 4 || c < 0 || c >= 4) {
      const hitTarget = r === targetRow && c === 4 && dc === 1;
      return { beamCells, hitTarget, hitPrism };
    }
    const stateKey = `${r},${c},${dr},${dc}`;
    if (visited.has(stateKey)) break;
    visited.add(stateKey);
    const idx = r * 4 + c;
    beamCells.push(idx);
    if (idx === prismCell) hitPrism = true;

    const tile = mirrors[idx];
    if (tile === 'slash') {
      // '/' reflects (dr, dc) -> (-dc, -dr)
      const nextDr = -dc;
      const nextDc = -dr;
      dr = nextDr;
      dc = nextDc;
    } else if (tile === 'backslash') {
      // '\' reflects (dr, dc) -> (dc, dr)
      const nextDr = dc;
      const nextDc = dr;
      dr = nextDr;
      dc = nextDc;
    }
    r += dr;
    c += dc;
  }
  return { beamCells, hitTarget: false, hitPrism };
}

export function createMirrorGridState(roster: CulturalRosterMember[]): MirrorGridState {
  const mirrors: MirrorTile[] = Array.from({ length: 16 }, () => 'none');
  const sourceRow = 0;
  const targetRow = 3;
  const prismCell = 9; // row 2, col 1
  const trace = traceMirrorBeam(mirrors, sourceRow, targetRow, prismCell);
  return {
    mirrors,
    sourceRow,
    targetRow,
    prismCell,
    players: roster.map((p) => ({ seat: p.seat, name: p.name, score: 0 })),
    turnSeat: roster[0]?.seat ?? 1,
    moves: 0,
    maxMoves: 16,
    beamCells: trace.beamCells,
    hitTarget: trace.hitTarget,
    hitPrism: trace.hitPrism,
    winnerSeat: null,
    lastEvent: { code: 'ready' },
  };
}

export function applyMirrorToggle(
  state: MirrorGridState,
  seat: number,
  cellIdx: number
): MirrorGridState | null {
  if (state.winnerSeat !== null || state.turnSeat !== seat) return null;
  if (cellIdx < 0 || cellIdx >= 16 || cellIdx === state.prismCell) return null;

  const cycle: Record<MirrorTile, MirrorTile> = {
    none: 'backslash',
    backslash: 'slash',
    slash: 'none',
  };
  const mirrors = state.mirrors.map((m, i) => (i === cellIdx ? cycle[m] : m));
  const trace = traceMirrorBeam(mirrors, state.sourceRow, state.targetRow, state.prismCell);
  const gain = trace.hitTarget ? (trace.hitPrism ? 120 : 90) : trace.hitPrism ? 20 : 5;
  const players = state.players.map((p) =>
    p.seat === seat ? { ...p, score: p.score + gain } : p
  );
  const moves = state.moves + 1;
  const sm: Record<number, number> = {};
  players.forEach((p) => (sm[p.seat] = p.score));

  return {
    ...state,
    mirrors,
    players,
    turnSeat: nextActiveSeat(players, seat),
    moves,
    beamCells: trace.beamCells,
    hitTarget: trace.hitTarget,
    hitPrism: trace.hitPrism,
    winnerSeat: trace.hitTarget
      ? seat
      : moves >= state.maxMoves
      ? computeHighestSeat(sm, players.map((p) => p.seat))
      : null,
    lastEvent: { code: trace.hitTarget ? 'mirror_solved' : 'mirror_turn', actorSeat: seat, value: gain },
  };
}

export function chooseMirrorBotCell(state: MirrorGridState): number {
  // Ideal quick path: (0,1)='\' -> down through prism (2,1) to (3,1)='\' -> right to targetRow 3!
  if (state.mirrors[1] !== 'backslash') return 1;
  if (state.mirrors[13] !== 'backslash') return 13;
  return 2;
}

// =============================================================================
// 14. SUSUN KATA REMPAH (Bahasa & Kata — 5-Language Anagram Scramble Duel)
// =============================================================================
export interface AnagramDuelState {
  round: number;
  totalRounds: number;
  wordIndices: number[];
  players: Array<{ seat: number; name: string; score: number }>;
  solvedSeats: number[];
  winnerSeat: number | 'draw' | null;
  lastEvent: CulturalEventMeta;
}

export function createAnagramDuelState(roster: CulturalRosterMember[]): AnagramDuelState {
  return {
    round: 0,
    totalRounds: 6,
    wordIndices: [0, 1, 2, 3, 4, 5],
    players: roster.map((p) => ({ seat: p.seat, name: p.name, score: 0 })),
    solvedSeats: [],
    winnerSeat: null,
    lastEvent: { code: 'ready' },
  };
}

export function scrambleWordDeterministic(word: string, seed: number): string[] {
  const chars = Array.from(word);
  if (chars.length <= 1) return chars;
  const out = [...chars];
  for (let i = out.length - 1; i > 0; i--) {
    const j = (i * 5 + seed * 3) % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  if (out.join('') === word) {
    [out[0], out[out.length - 1]] = [out[out.length - 1], out[0]];
  }
  return out;
}

export function applyAnagramSubmit(
  state: AnagramDuelState,
  seat: number,
  isCorrect: boolean
): AnagramDuelState | null {
  if (state.winnerSeat !== null || state.solvedSeats.includes(seat)) return null;
  const gain = isCorrect ? 40 : 0;
  const players = state.players.map((p) =>
    p.seat === seat ? { ...p, score: p.score + gain } : p
  );
  const solvedSeats = [...state.solvedSeats, seat];
  if (solvedSeats.length < players.length) {
    return {
      ...state,
      players,
      solvedSeats,
      lastEvent: { code: isCorrect ? 'anagram_ok' : 'anagram_skip', actorSeat: seat, value: gain },
    };
  }
  const finished = state.round + 1 >= state.totalRounds;
  const sm: Record<number, number> = {};
  players.forEach((p) => (sm[p.seat] = p.score));
  return {
    ...state,
    round: finished ? state.round : state.round + 1,
    players,
    solvedSeats: [],
    winnerSeat: finished ? computeHighestSeat(sm, players.map((p) => p.seat)) : null,
    lastEvent: { code: isCorrect ? 'anagram_ok' : 'anagram_skip', actorSeat: seat, value: gain },
  };
}

export function isValidAnagramAnswer(wordIndex: number, candidate: string): boolean {
  const entry = ANAGRAM_WORD_BANK[wordIndex % ANAGRAM_WORD_BANK.length];
  const norm = candidate.trim().toUpperCase();
  return Object.values(entry.word).some((w) => w.toUpperCase() === norm);
}

// =============================================================================
// 15. PASANGAN MOTIF TENUN (Memori & Fokus — 4x4 Cultural Textile Memory)
// =============================================================================
export interface MotifCard {
  motifIdx: number;
  matchedBy: number | null;
}

export interface WeavingMemoryState {
  cards: MotifCard[]; // 16 cards (8 pairs)
  players: Array<{ seat: number; name: string; score: number }>;
  turnSeat: number;
  revealedPair: [number, number] | null;
  winnerSeat: number | 'draw' | null;
  lastEvent: CulturalEventMeta;
}

export function createWeavingMemoryState(roster: CulturalRosterMember[], seed = 5): WeavingMemoryState {
  const raw: number[] = [];
  for (let m = 0; m < WEAVING_MOTIFS.length; m++) {
    raw.push(m, m);
  }
  const shuffled = [...raw];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = (i * 7 + seed * 13) % (i + 1);
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return {
    cards: shuffled.map((motifIdx) => ({ motifIdx, matchedBy: null })),
    players: roster.map((p) => ({ seat: p.seat, name: p.name, score: 0 })),
    turnSeat: roster[0]?.seat ?? 1,
    revealedPair: null,
    winnerSeat: null,
    lastEvent: { code: 'ready' },
  };
}

export function applyWeavingPairPick(
  state: WeavingMemoryState,
  seat: number,
  idxA: number,
  idxB: number
): WeavingMemoryState | null {
  if (state.winnerSeat !== null || state.turnSeat !== seat) return null;
  if (idxA === idxB || idxA < 0 || idxB < 0 || idxA >= 16 || idxB >= 16) return null;
  if (state.cards[idxA].matchedBy !== null || state.cards[idxB].matchedBy !== null) return null;

  const isMatch = state.cards[idxA].motifIdx === state.cards[idxB].motifIdx;
  const cards = state.cards.map((c, i) =>
    isMatch && (i === idxA || i === idxB) ? { ...c, matchedBy: seat } : c
  );
  const players = state.players.map((p) =>
    p.seat === seat ? { ...p, score: p.score + (isMatch ? 30 : 0) } : p
  );
  const finished = cards.every((c) => c.matchedBy !== null);
  const sm: Record<number, number> = {};
  players.forEach((p) => (sm[p.seat] = p.score));

  return {
    cards,
    players,
    turnSeat: isMatch && !finished ? seat : nextActiveSeat(players, seat),
    revealedPair: [idxA, idxB],
    winnerSeat: finished ? computeHighestSeat(sm, players.map((p) => p.seat)) : null,
    lastEvent: { code: isMatch ? 'motif_match' : 'motif_miss', actorSeat: seat, value: isMatch ? 30 : 0 },
  };
}

export function chooseWeavingBotPair(state: WeavingMemoryState): [number, number] {
  const open = state.cards
    .map((c, i) => ({ c, i }))
    .filter((x) => x.c.matchedBy === null);
  if (open.length < 2) return [0, 1];
  // 50% smart pair recall, else pick two open cards
  const first = open[0];
  const partner = open.find((x) => x.i !== first.i && x.c.motifIdx === first.c.motifIdx);
  if (partner && open.length % 2 === 0) return [first.i, partner.i];
  return [open[0].i, open[1].i];
}

// =============================================================================
// 16. PETA BINTANG PELAUT (Memori & Fokus — 4x4 Constellation Flash Memory)
// =============================================================================
export const CONSTELLATION_PATTERNS: number[][] = [
  [1, 5, 10, 14],
  [0, 5, 6, 11],
  [2, 4, 9, 13, 15],
  [1, 3, 6, 8, 14],
  [0, 2, 7, 9, 12, 15],
];

export interface StarMemoryState {
  round: number;
  totalRounds: number;
  players: Array<{ seat: number; name: string; score: number }>;
  submittedSeats: number[];
  winnerSeat: number | 'draw' | null;
  lastEvent: CulturalEventMeta;
}

export function createStarMemoryState(roster: CulturalRosterMember[]): StarMemoryState {
  return {
    round: 0,
    totalRounds: CONSTELLATION_PATTERNS.length,
    players: roster.map((p) => ({ seat: p.seat, name: p.name, score: 0 })),
    submittedSeats: [],
    winnerSeat: null,
    lastEvent: { code: 'ready' },
  };
}

export function applyStarMemorySubmit(
  state: StarMemoryState,
  seat: number,
  pickedCells: number[]
): StarMemoryState | null {
  if (state.winnerSeat !== null || state.submittedSeats.includes(seat)) return null;
  const pattern = CONSTELLATION_PATTERNS[state.round];
  if (!pattern) return null;

  const targetSet = new Set(pattern);
  const pickedSet = new Set(pickedCells);
  let hits = 0;
  let misses = 0;
  pickedSet.forEach((c) => {
    if (targetSet.has(c)) hits += 1;
    else misses += 1;
  });
  const perfect = hits === pattern.length && misses === 0;
  const pts = perfect ? 55 : Math.max(0, hits * 10 - misses * 5);

  const players = state.players.map((p) =>
    p.seat === seat ? { ...p, score: p.score + pts } : p
  );
  const submittedSeats = [...state.submittedSeats, seat];
  if (submittedSeats.length < players.length) {
    return {
      ...state,
      players,
      submittedSeats,
      lastEvent: { code: perfect ? 'star_perfect' : 'star_partial', actorSeat: seat, value: pts },
    };
  }
  const finished = state.round + 1 >= state.totalRounds;
  const sm: Record<number, number> = {};
  players.forEach((p) => (sm[p.seat] = p.score));
  return {
    round: finished ? state.round : state.round + 1,
    totalRounds: state.totalRounds,
    players,
    submittedSeats: [],
    winnerSeat: finished ? computeHighestSeat(sm, players.map((p) => p.seat)) : null,
    lastEvent: { code: perfect ? 'star_perfect' : 'star_partial', actorSeat: seat, value: pts },
  };
}

// =============================================================================
// 17. KEBUN KURMA & CENGKEH (Simulasi & Manajemen — 6-Season Orchard)
// =============================================================================
export type OrchardAction = 'irrigate' | 'plant_date' | 'plant_clove' | 'harvest';

export interface OrchardPlayer {
  seat: number;
  name: string;
  water: number;
  dates: number;
  cloves: number;
  gold: number;
}

export interface OrchardState {
  season: number;
  maxSeasons: number;
  weather: 'monsoon' | 'sunny' | 'dry';
  players: OrchardPlayer[];
  actedSeats: number[];
  winnerSeat: number | 'draw' | null;
  lastEvent: CulturalEventMeta;
}

export function createOrchardState(roster: CulturalRosterMember[]): OrchardState {
  return {
    season: 1,
    maxSeasons: 6,
    weather: 'sunny',
    players: roster.map((p) => ({
      seat: p.seat,
      name: p.name,
      water: 3,
      dates: 1,
      cloves: 1,
      gold: 40,
    })),
    actedSeats: [],
    winnerSeat: null,
    lastEvent: { code: 'ready' },
  };
}

export function computeOrchardScore(p: OrchardPlayer): number {
  return p.gold + p.dates * 22 + p.cloves * 28 + p.water * 6;
}

export function applyOrchardAction(
  state: OrchardState,
  seat: number,
  action: OrchardAction
): OrchardState | null {
  if (state.winnerSeat !== null || state.actedSeats.includes(seat)) return null;
  const players = state.players.map((p) => {
    if (p.seat !== seat) return p;
    if (action === 'irrigate') {
      const gain = state.weather === 'monsoon' ? 4 : 3;
      return { ...p, water: p.water + gain, gold: p.gold + 8 };
    }
    if (action === 'plant_date' && p.water >= 1) {
      return { ...p, water: p.water - 1, dates: p.dates + 2 };
    }
    if (action === 'plant_clove' && p.water >= 2) {
      return { ...p, water: p.water - 2, cloves: p.cloves + 2 };
    }
    // Harvest (also fallback if low water)
    const mult = state.weather === 'sunny' ? 1.25 : state.weather === 'monsoon' ? 1.1 : 0.9;
    const revenue = Math.round((p.dates * 16 + p.cloves * 22) * mult);
    return { ...p, gold: p.gold + revenue };
  });

  const actedSeats = [...state.actedSeats, seat];
  if (actedSeats.length < players.length) {
    return {
      ...state,
      players,
      actedSeats,
      lastEvent: { code: `orchard_${action}`, actorSeat: seat },
    };
  }

  const finished = state.season >= state.maxSeasons;
  const nextSeason = finished ? state.season : state.season + 1;
  const weathers: Array<'monsoon' | 'sunny' | 'dry'> = ['sunny', 'monsoon', 'dry', 'sunny', 'monsoon', 'sunny'];
  const sm: Record<number, number> = {};
  players.forEach((p) => (sm[p.seat] = computeOrchardScore(p)));

  return {
    season: nextSeason,
    maxSeasons: state.maxSeasons,
    weather: weathers[(nextSeason - 1) % weathers.length],
    players,
    actedSeats: [],
    winnerSeat: finished ? computeHighestSeat(sm, players.map((p) => p.seat)) : null,
    lastEvent: { code: `orchard_${action}`, actorSeat: seat },
  };
}

export function chooseOrchardBotAction(state: OrchardState, seat: number): OrchardAction {
  const me = state.players.find((p) => p.seat === seat);
  if (!me) return 'harvest';
  if (state.season >= 5) return 'harvest';
  if (me.water < 2) return 'irrigate';
  return state.season % 2 === 0 ? 'plant_clove' : 'plant_date';
}

// =============================================================================
// 18. SANGGAR BATIK & KERAMIK (Simulasi & Manajemen — 6-Round Craft Atelier)
// =============================================================================
export type AtelierAction = 'gather_materials' | 'craft_batik' | 'craft_ceramic' | 'royal_showcase';

export interface AtelierPlayer {
  seat: number;
  name: string;
  materials: number;
  batikWorks: number;
  ceramicWorks: number;
  prestige: number;
}

export interface AtelierState {
  round: number;
  maxRounds: number;
  demand: 'batik' | 'ceramic' | 'both';
  players: AtelierPlayer[];
  actedSeats: number[];
  winnerSeat: number | 'draw' | null;
  lastEvent: CulturalEventMeta;
}

export function createAtelierState(roster: CulturalRosterMember[]): AtelierState {
  return {
    round: 1,
    maxRounds: 6,
    demand: 'batik',
    players: roster.map((p) => ({
      seat: p.seat,
      name: p.name,
      materials: 3,
      batikWorks: 1,
      ceramicWorks: 1,
      prestige: 30,
    })),
    actedSeats: [],
    winnerSeat: null,
    lastEvent: { code: 'ready' },
  };
}

export function computeAtelierScore(p: AtelierPlayer): number {
  return p.prestige + p.batikWorks * 24 + p.ceramicWorks * 26 + p.materials * 6;
}

export function applyAtelierAction(
  state: AtelierState,
  seat: number,
  action: AtelierAction
): AtelierState | null {
  if (state.winnerSeat !== null || state.actedSeats.includes(seat)) return null;
  const players = state.players.map((p) => {
    if (p.seat !== seat) return p;
    if (action === 'gather_materials') {
      return { ...p, materials: p.materials + 3, prestige: p.prestige + 6 };
    }
    if (action === 'craft_batik' && p.materials >= 1) {
      const bonus = state.demand === 'batik' ? 16 : 6;
      return { ...p, materials: p.materials - 1, batikWorks: p.batikWorks + 2, prestige: p.prestige + bonus };
    }
    if (action === 'craft_ceramic' && p.materials >= 2) {
      const bonus = state.demand === 'ceramic' ? 22 : 10;
      return { ...p, materials: p.materials - 2, ceramicWorks: p.ceramicWorks + 2, prestige: p.prestige + bonus };
    }
    // Royal showcase converts inventory prestige bonus
    const gain = p.batikWorks * 15 + p.ceramicWorks * 18 + (state.demand === 'both' ? 20 : 0);
    return { ...p, prestige: p.prestige + gain };
  });

  const actedSeats = [...state.actedSeats, seat];
  if (actedSeats.length < players.length) {
    return {
      ...state,
      players,
      actedSeats,
      lastEvent: { code: `atelier_${action}`, actorSeat: seat },
    };
  }
  const finished = state.round >= state.maxRounds;
  const nextRound = finished ? state.round : state.round + 1;
  const demands: Array<'batik' | 'ceramic' | 'both'> = ['batik', 'ceramic', 'both', 'batik', 'ceramic', 'both'];
  const sm: Record<number, number> = {};
  players.forEach((p) => (sm[p.seat] = computeAtelierScore(p)));

  return {
    round: nextRound,
    maxRounds: state.maxRounds,
    demand: demands[(nextRound - 1) % demands.length],
    players,
    actedSeats: [],
    winnerSeat: finished ? computeHighestSeat(sm, players.map((p) => p.seat)) : null,
    lastEvent: { code: `atelier_${action}`, actorSeat: seat },
  };
}

export function chooseAtelierBotAction(state: AtelierState, seat: number): AtelierAction {
  const me = state.players.find((p) => p.seat === seat);
  if (!me) return 'royal_showcase';
  if (state.round >= 5 || state.demand === 'both') return 'royal_showcase';
  if (me.materials < 2) return 'gather_materials';
  return state.demand === 'ceramic' ? 'craft_ceramic' : 'craft_batik';
}

// =============================================================================
// 19. MUSAFIR SERIBU KOTA (Narasi & Interaktif — 4-Chapter Caravan Chronicle)
// 20. PENJAGA PUSTAKA AGUNG (Narasi & Interaktif — 4-Chapter Grand Library)
// =============================================================================
export interface Wave2NarrativeState {
  storyKind: 'traveler' | 'library';
  chapterIdx: number;
  totalChapters: number;
  meters: [number, number, number, number];
  players: Array<{ seat: number; name: string; honor: number }>;
  votes: Record<number, number>;
  winnerSeat: number | 'draw' | null;
  lastEvent: CulturalEventMeta;
}

export function createWave2NarrativeState(
  roster: CulturalRosterMember[],
  storyKind: 'traveler' | 'library'
): Wave2NarrativeState {
  const chapters = storyKind === 'traveler' ? TRAVELER_CHAPTERS : LIBRARY_CHAPTERS;
  return {
    storyKind,
    chapterIdx: 0,
    totalChapters: chapters.length,
    meters: [50, 50, 50, 50],
    players: roster.map((p) => ({ seat: p.seat, name: p.name, honor: 0 })),
    votes: {},
    winnerSeat: null,
    lastEvent: { code: 'ready' },
  };
}

export function applyWave2NarrativeVote(
  state: Wave2NarrativeState,
  seat: number,
  choiceIdx: number
): Wave2NarrativeState | null {
  if (state.winnerSeat !== null || state.votes[seat] !== undefined) return null;
  if (choiceIdx < 0 || choiceIdx > 2) return null;
  const chapters = state.storyKind === 'traveler' ? TRAVELER_CHAPTERS : LIBRARY_CHAPTERS;
  const ch = chapters[state.chapterIdx];
  if (!ch) return null;

  const votes = { ...state.votes, [seat]: choiceIdx };
  if (Object.keys(votes).length < state.players.length) {
    return {
      ...state,
      votes,
      lastEvent: { code: 'story_vote', actorSeat: seat, value: choiceIdx },
    };
  }

  // Pick majority choice (tie goes to first seat's vote)
  const tally = [0, 0, 0];
  Object.values(votes).forEach((v) => {
    tally[v] = (tally[v] || 0) + 1;
  });
  let winningChoice = votes[state.players[0].seat] ?? 0;
  for (let i = 0; i < 3; i++) {
    if (tally[i] > tally[winningChoice]) winningChoice = i;
  }

  const decree = ch.choices[winningChoice];
  const meters: [number, number, number, number] = [
    Math.max(0, Math.min(100, state.meters[0] + decree.deltas[0])),
    Math.max(0, Math.min(100, state.meters[1] + decree.deltas[1])),
    Math.max(0, Math.min(100, state.meters[2] + decree.deltas[2])),
    Math.max(0, Math.min(100, state.meters[3] + decree.deltas[3])),
  ];
  const players = state.players.map((p) => {
    const c = ch.choices[votes[p.seat] ?? 0];
    const alignBonus = votes[p.seat] === winningChoice ? 12 : 0;
    return { ...p, honor: p.honor + c.honor + alignBonus };
  });

  const finished = state.chapterIdx + 1 >= state.totalChapters;
  const sm: Record<number, number> = {};
  players.forEach((p) => (sm[p.seat] = p.honor));

  return {
    ...state,
    chapterIdx: finished ? state.chapterIdx : state.chapterIdx + 1,
    meters,
    players,
    votes: {},
    winnerSeat: finished ? computeHighestSeat(sm, players.map((p) => p.seat)) : null,
    lastEvent: { code: 'story_resolved', actorSeat: seat, value: winningChoice },
  };
}

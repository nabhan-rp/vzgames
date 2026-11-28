/**
 * Pure, deterministic, server-authoritative game engines & smart Bot AI
 * for the 11 Cross-Cultural Nusantara & Middle East 5-Language Triple-Mode Games:
 *
 *  1. lentera-kilat         (Arcade & Reflex)         — Lantern Dash Reflex 2–4P
 *  2. benteng-gurun-badai   (Action & Shooter)        — Desert Bastion Clash 2–4P
 *  3. kafilah-jalur-sutra   (Strategy & Board)        — Silk Road Caravan 6x6 2–4P
 *  4. dek-hikayat-elemen    (Card & Deck)             — Five-Tome Trick-Taking Deck 2–4P
 *  5. bintang-ilmu-falak    (Education & Science)     — Star of Knowledge & Falak 2–6P
 *  6. taman-mozaik-batik    (Casual & Relax)          — Mosaic & Batik Courtyard 2–4P
 *  7. neraca-timbangan-emas (Logic & Puzzle)          — Golden Balance Scale 2–4P
 *  8. jembatan-lima-bahasa  (Word & Language)         — Five-Tongue Word Bridge 2–6P
 *  9. pola-gamelan-oud      (Memory & Focus)          — Gamelan & Oud Melodic Echoes 2–4P
 * 10. bandar-rempah-kopi    (Simulation & Tycoon)     — Harbor Bazaar Tycoon 2–6P
 * 11. hikayat-dua-samudra   (Narrative & Interactive) — Chronicles of Two Seas 2–8P
 */

import {
  FALAK_QUIZ_BANK,
  FIVE_TONGUE_WORD_BANK,
  TWO_SEAS_CHRONICLES,
} from '../data/culturalGamesI18n';
import type { GameLanguage } from '../types/games';

export interface CulturalSeatEntry {
  seat: number;
  name: string;
}

export interface CulturalEventMeta {
  code: string;
  actorSeat?: number;
  value?: number;
  extra?: string;
}

function createRng(seed: number): () => number {
  let s = (Math.abs(Math.floor(seed)) || 1337) % 2147483647;
  if (s <= 0) s = 1337;
  return () => {
    s = (s * 48271) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function buildSeatRoster(players: CulturalSeatEntry[], maxSeats: number) {
  const dedup: CulturalSeatEntry[] = [];
  const seen = new Set<number>();
  for (const p of players) {
    if (!seen.has(p.seat) && dedup.length < maxSeats) {
      seen.add(p.seat);
      dedup.push({ seat: p.seat, name: p.name.trim() || `P${p.seat}` });
    }
  }
  if (dedup.length === 0) dedup.push({ seat: 1, name: 'P1' });
  const turnOrder = dedup.map((p) => p.seat);
  const names: Record<number, string> = {};
  const scores: Record<number, number> = {};
  for (const p of dedup) {
    names[p.seat] = p.name;
    scores[p.seat] = 0;
  }
  return { turnOrder, names, scores };
}

function nextTurnInOrder(order: number[], current: number): number {
  const idx = order.indexOf(current);
  if (idx < 0 || order.length === 0) return order[0] || 1;
  return order[(idx + 1) % order.length];
}

function highestScoreSeat(order: number[], scores: Record<number, number>): number {
  let best = order[0] || 1;
  let bestScore = scores[best] ?? -Infinity;
  for (const seat of order) {
    const sc = scores[seat] ?? -Infinity;
    if (sc > bestScore) {
      bestScore = sc;
      best = seat;
    }
  }
  return best;
}

// ============================================================================
// 1. LENTERA KILAT (Arcade & Reflex · 2–4P)
// ============================================================================
export type LanternKind = 'crescent' | 'lantern' | 'lamp' | 'smoke';

export interface LanternCell {
  idx: number;
  kind: LanternKind;
  points: number;
  claimedBy: number | null;
}

export interface LanternDashState {
  cells: LanternCell[];
  turnOrder: number[];
  names: Record<number, string>;
  scores: Record<number, number>;
  combos: Record<number, number>;
  turnSeat: number;
  turnsTaken: number;
  maxTurns: number;
  winnerSeat: number | null;
  lastEvent: CulturalEventMeta;
}

export function createLanternDashState(
  players: CulturalSeatEntry[],
  seed = Date.now()
): LanternDashState {
  const rng = createRng(seed);
  const { turnOrder, names, scores } = buildSeatRoster(players, 4);
  const combos: Record<number, number> = {};
  for (const s of turnOrder) combos[s] = 0;

  const pool: { kind: LanternKind; points: number }[] = [
    { kind: 'crescent', points: 60 },
    { kind: 'crescent', points: 60 },
    { kind: 'lantern', points: 35 },
    { kind: 'lantern', points: 35 },
    { kind: 'lantern', points: 35 },
    { kind: 'lantern', points: 35 },
    { kind: 'lamp', points: 20 },
    { kind: 'lamp', points: 20 },
    { kind: 'lamp', points: 20 },
    { kind: 'lamp', points: 20 },
    { kind: 'lamp', points: 20 },
    { kind: 'lamp', points: 20 },
    { kind: 'smoke', points: -15 },
    { kind: 'smoke', points: -15 },
    { kind: 'smoke', points: -15 },
    { kind: 'smoke', points: -15 },
  ];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  return {
    cells: pool.map((p, idx) => ({ idx, kind: p.kind, points: p.points, claimedBy: null })),
    turnOrder,
    names,
    scores,
    combos,
    turnSeat: turnOrder[0],
    turnsTaken: 0,
    maxTurns: 12,
    winnerSeat: null,
    lastEvent: { code: 'start' },
  };
}

export function applyLanternClaim(
  state: LanternDashState,
  seat: number,
  cellIdx: number
): LanternDashState | null {
  if (state.winnerSeat !== null || state.turnSeat !== seat) return null;
  const cell = state.cells[cellIdx];
  if (!cell || cell.claimedBy !== null) return null;

  const cells = state.cells.map((c) => (c.idx === cellIdx ? { ...c, claimedBy: seat } : c));
  const combos = { ...state.combos };
  const scores = { ...state.scores };

  let delta = cell.points;
  if (cell.kind === 'smoke') {
    combos[seat] = 0;
  } else {
    combos[seat] = (combos[seat] || 0) + 1;
    delta += (combos[seat] - 1) * 10;
  }
  scores[seat] = Math.max(0, (scores[seat] || 0) + delta);

  const turnsTaken = state.turnsTaken + 1;
  const finished = turnsTaken >= state.maxTurns || cells.every((c) => c.claimedBy !== null);

  return {
    ...state,
    cells,
    combos,
    scores,
    turnsTaken,
    turnSeat: finished ? seat : nextTurnInOrder(state.turnOrder, seat),
    winnerSeat: finished ? highestScoreSeat(state.turnOrder, scores) : null,
    lastEvent: { code: `lantern_${cell.kind}`, actorSeat: seat, value: delta },
  };
}

export function chooseLanternBotCell(state: LanternDashState): number {
  const open = state.cells.filter((c) => c.claimedBy === null);
  if (open.length === 0) return 0;
  const sorted = [...open].sort((a, b) => b.points - a.points);
  return sorted[0].idx;
}

// ============================================================================
// 2. BENTENG GURUN & BADAI (Action & Shooter · 2–4P)
// ============================================================================
export type BastionCommand = 'fire_arrow' | 'catapult_arc' | 'twin_volley' | 'sand_shield';

export interface BastionUnit {
  seat: number;
  name: string;
  hp: number;
  shield: number;
  alive: boolean;
}

export interface DesertBastionState {
  units: Record<number, BastionUnit>;
  turnOrder: number[];
  scores: Record<number, number>;
  turnSeat: number;
  round: number;
  maxRounds: number;
  wind: number; // -2 to +2
  winnerSeat: number | null;
  lastEvent: CulturalEventMeta;
}

export function createDesertBastionState(
  players: CulturalSeatEntry[],
  seed = Date.now()
): DesertBastionState {
  const rng = createRng(seed);
  const { turnOrder, names, scores } = buildSeatRoster(players, 4);
  const units: Record<number, BastionUnit> = {};
  for (const s of turnOrder) {
    units[s] = { seat: s, name: names[s], hp: 100, shield: 15, alive: true };
  }
  return {
    units,
    turnOrder,
    scores,
    turnSeat: turnOrder[0],
    round: 1,
    maxRounds: 10,
    wind: Math.floor(rng() * 5) - 2,
    winnerSeat: null,
    lastEvent: { code: 'start' },
  };
}

export function applyBastionAction(
  state: DesertBastionState,
  seat: number,
  command: BastionCommand,
  targetSeat?: number
): DesertBastionState | null {
  if (state.winnerSeat !== null || state.turnSeat !== seat) return null;
  const actor = state.units[seat];
  if (!actor || !actor.alive) return null;

  const opponents = state.turnOrder.filter((s) => s !== seat && state.units[s]?.alive);
  if (opponents.length === 0) return null;
  const target = targetSeat && opponents.includes(targetSeat) ? targetSeat : opponents[0];

  const units: Record<number, BastionUnit> = {};
  for (const s of state.turnOrder) units[s] = { ...state.units[s] };
  const scores = { ...state.scores };

  const dealDamage = (tgtSeat: number, raw: number, pierceRatio = 0): number => {
    const tgt = units[tgtSeat];
    if (!tgt || !tgt.alive) return 0;
    const shieldAbsorb = Math.min(tgt.shield, Math.round(raw * (1 - pierceRatio)));
    tgt.shield = Math.max(0, tgt.shield - shieldAbsorb);
    const hpLoss = Math.max(2, raw - shieldAbsorb);
    tgt.hp = Math.max(0, tgt.hp - hpLoss);
    if (tgt.hp <= 0) tgt.alive = false;
    return hpLoss;
  };

  let eventValue = 0;
  if (command === 'sand_shield') {
    units[seat].shield = Math.min(55, units[seat].shield + 22);
    units[seat].hp = Math.min(100, units[seat].hp + 10);
    scores[seat] = (scores[seat] || 0) + 25;
    eventValue = 22;
  } else if (command === 'fire_arrow') {
    const windBonus = Math.abs(state.wind) <= 1 ? 10 : 0;
    const dealt = dealDamage(target, 26 + windBonus, 0.2);
    scores[seat] = (scores[seat] || 0) + dealt * 4;
    eventValue = dealt;
  } else if (command === 'catapult_arc') {
    const windBonus = Math.abs(state.wind) >= 1 ? 6 : 0;
    const dealt = dealDamage(target, 24 + windBonus, 0.55);
    scores[seat] = (scores[seat] || 0) + dealt * 4;
    eventValue = dealt;
  } else {
    // twin_volley hits all living opponents
    let total = 0;
    for (const opp of opponents) {
      total += dealDamage(opp, 18, 0.25);
    }
    scores[seat] = (scores[seat] || 0) + total * 4;
    eventValue = total;
  }

  const aliveSeats = state.turnOrder.filter((s) => units[s].alive);
  let nextSeat = nextTurnInOrder(state.turnOrder, seat);
  while (!units[nextSeat]?.alive && aliveSeats.length > 0) {
    nextSeat = nextTurnInOrder(state.turnOrder, nextSeat);
  }
  const wrapped = state.turnOrder.indexOf(nextSeat) <= state.turnOrder.indexOf(seat);
  const nextRound = wrapped ? state.round + 1 : state.round;
  const finished = aliveSeats.length <= 1 || nextRound > state.maxRounds;

  let winnerSeat: number | null = null;
  if (finished) {
    if (aliveSeats.length === 1) {
      winnerSeat = aliveSeats[0];
    } else {
      winnerSeat = [...aliveSeats].sort(
        (a, b) => units[b].hp + units[b].shield - (units[a].hp + units[a].shield)
      )[0];
    }
  }

  // Deterministic wind shift
  const nextWind = ((state.wind + 2 + state.round + seat) % 5) - 2;

  return {
    ...state,
    units,
    scores,
    turnSeat: finished ? seat : nextSeat,
    round: Math.min(state.maxRounds, nextRound),
    wind: nextWind,
    winnerSeat,
    lastEvent: { code: `bastion_${command}`, actorSeat: seat, value: eventValue },
  };
}

export function chooseBastionBotAction(state: DesertBastionState): BastionCommand {
  const me = state.units[state.turnSeat];
  if (me && me.hp < 45 && me.shield < 15) return 'sand_shield';
  const opps = state.turnOrder.filter((s) => s !== state.turnSeat && state.units[s]?.alive);
  if (opps.length > 1) return 'twin_volley';
  return Math.abs(state.wind) <= 1 ? 'fire_arrow' : 'catapult_arc';
}

// ============================================================================
// 3. KAFILAH JALUR SUTRA (Strategy & Board · 6x6 · 2–4P)
// ============================================================================
export type SilkTileBonus = 'normal' | 'oasis' | 'port';

export interface SilkCaravanState {
  size: number;
  owners: (number | null)[];
  bonuses: SilkTileBonus[];
  turnOrder: number[];
  names: Record<number, string>;
  scores: Record<number, number>;
  turnSeat: number;
  movesPlayed: number;
  maxMoves: number;
  winnerSeat: number | null;
  lastEvent: CulturalEventMeta;
}

export function createSilkCaravanState(players: CulturalSeatEntry[]): SilkCaravanState {
  const size = 6;
  const { turnOrder, names, scores } = buildSeatRoster(players, 4);
  const bonuses: SilkTileBonus[] = Array.from({ length: size * size }, (_, idx) => {
    const r = Math.floor(idx / size);
    const c = idx % size;
    if ((r === 1 && c === 1) || (r === 1 && c === 4) || (r === 4 && c === 1) || (r === 4 && c === 4)) {
      return 'oasis';
    }
    if ((r === 2 && c === 2) || (r === 2 && c === 3) || (r === 3 && c === 2) || (r === 3 && c === 3)) {
      return 'port';
    }
    return 'normal';
  });

  return {
    size,
    owners: Array(size * size).fill(null),
    bonuses,
    turnOrder,
    names,
    scores,
    turnSeat: turnOrder[0],
    movesPlayed: 0,
    maxMoves: 16,
    winnerSeat: null,
    lastEvent: { code: 'start' },
  };
}

export function applySilkCaravanMove(
  state: SilkCaravanState,
  seat: number,
  cellIdx: number
): SilkCaravanState | null {
  if (state.winnerSeat !== null || state.turnSeat !== seat) return null;
  if (cellIdx < 0 || cellIdx >= state.owners.length || state.owners[cellIdx] !== null) return null;

  const owners = [...state.owners];
  owners[cellIdx] = seat;
  const r = Math.floor(cellIdx / state.size);
  const c = cellIdx % state.size;
  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];

  let friendlyAdj = 0;
  let converted = 0;
  for (const [dr, dc] of dirs) {
    const nr = r + dr;
    const nc = c + dc;
    if (nr < 0 || nr >= state.size || nc < 0 || nc >= state.size) continue;
    const nIdx = nr * state.size + nc;
    if (owners[nIdx] === seat) {
      friendlyAdj += 1;
    } else if (owners[nIdx] !== null) {
      // Check if flanked by another friendly tile or port capture
      const farR = nr + dr;
      const farC = nc + dc;
      const flanked =
        farR >= 0 &&
        farR < state.size &&
        farC >= 0 &&
        farC < state.size &&
        owners[farR * state.size + farC] === seat;
      if (flanked || state.bonuses[cellIdx] === 'port') {
        owners[nIdx] = seat;
        converted += 1;
      }
    }
  }

  // Recalculate territory scores cleanly
  const scores: Record<number, number> = {};
  for (const s of state.turnOrder) scores[s] = 0;
  for (let i = 0; i < owners.length; i++) {
    const o = owners[i];
    if (o !== null && scores[o] !== undefined) {
      const bonus = state.bonuses[i] === 'port' ? 40 : state.bonuses[i] === 'oasis' ? 30 : 15;
      scores[o] += bonus;
    }
  }
  scores[seat] += friendlyAdj * 10 + converted * 15;

  const movesPlayed = state.movesPlayed + 1;
  const finished = movesPlayed >= state.maxMoves || owners.every((o) => o !== null);

  return {
    ...state,
    owners,
    scores,
    movesPlayed,
    turnSeat: finished ? seat : nextTurnInOrder(state.turnOrder, seat),
    winnerSeat: finished ? highestScoreSeat(state.turnOrder, scores) : null,
    lastEvent: {
      code: converted > 0 ? 'silk_capture' : state.bonuses[cellIdx] === 'normal' ? 'silk_claim' : `silk_${state.bonuses[cellIdx]}`,
      actorSeat: seat,
      value: converted > 0 ? converted : scores[seat],
    },
  };
}

export function chooseSilkCaravanBotCell(state: SilkCaravanState): number {
  let bestIdx = -1;
  let bestVal = -Infinity;
  for (let i = 0; i < state.owners.length; i++) {
    if (state.owners[i] !== null) continue;
    const sim = applySilkCaravanMove(state, state.turnSeat, i);
    const val = sim ? sim.scores[state.turnSeat] : 0;
    if (val > bestVal) {
      bestVal = val;
      bestIdx = i;
    }
  }
  return bestIdx >= 0 ? bestIdx : 0;
}

// ============================================================================
// 4. DEK HIKAYAT 5 ELEMEN (Card & Deck Trick-Taking · 2–4P)
// ============================================================================
export type TomeSuit = 'wind' | 'fire' | 'water' | 'sand' | 'star';

export interface TomeCard {
  id: string;
  suit: TomeSuit;
  rank: number; // 3..10
}

export interface FiveTomeDeckState {
  trump: TomeSuit;
  leadSuit: TomeSuit | null;
  hands: Record<number, TomeCard[]>;
  tableCards: { seat: number; card: TomeCard }[];
  lastTrickWinner: number | null;
  turnOrder: number[];
  names: Record<number, string>;
  scores: Record<number, number>;
  turnSeat: number;
  trick: number;
  maxTricks: number;
  winnerSeat: number | null;
  lastEvent: CulturalEventMeta;
}

const TOME_SUITS: TomeSuit[] = ['wind', 'fire', 'water', 'sand', 'star'];

export function createFiveTomeDeckState(
  players: CulturalSeatEntry[],
  seed = Date.now()
): FiveTomeDeckState {
  const rng = createRng(seed);
  const { turnOrder, names, scores } = buildSeatRoster(players, 4);
  const deck: TomeCard[] = [];
  for (const suit of TOME_SUITS) {
    for (let rank = 3; rank <= 10; rank++) {
      deck.push({ id: `${suit}-${rank}`, suit, rank });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }

  const hands: Record<number, TomeCard[]> = {};
  let cursor = 0;
  for (const s of turnOrder) {
    hands[s] = deck.slice(cursor, cursor + 5);
    cursor += 5;
  }
  const trump = TOME_SUITS[Math.floor(rng() * TOME_SUITS.length)];

  return {
    trump,
    leadSuit: null,
    hands,
    tableCards: [],
    lastTrickWinner: null,
    turnOrder,
    names,
    scores,
    turnSeat: turnOrder[0],
    trick: 1,
    maxTricks: 5,
    winnerSeat: null,
    lastEvent: { code: 'start', extra: trump },
  };
}

export function getPlayableTomeCardIndices(state: FiveTomeDeckState, seat: number): number[] {
  const hand = state.hands[seat] || [];
  if (!state.leadSuit) return hand.map((_, i) => i);
  const matching = hand
    .map((c, i) => (c.suit === state.leadSuit ? i : -1))
    .filter((i) => i >= 0);
  return matching.length > 0 ? matching : hand.map((_, i) => i);
}

export function applyFiveTomePlay(
  state: FiveTomeDeckState,
  seat: number,
  cardIdx: number
): FiveTomeDeckState | null {
  if (state.winnerSeat !== null || state.turnSeat !== seat) return null;
  const hand = state.hands[seat] || [];
  if (cardIdx < 0 || cardIdx >= hand.length) return null;

  const playable = getPlayableTomeCardIndices(state, seat);
  if (!playable.includes(cardIdx)) return null;

  const played = hand[cardIdx];
  const nextHands = { ...state.hands, [seat]: hand.filter((_, i) => i !== cardIdx) };
  const leadSuit = state.leadSuit || played.suit;
  const tableCards = [...state.tableCards, { seat, card: played }];

  if (tableCards.length < state.turnOrder.length) {
    return {
      ...state,
      leadSuit,
      hands: nextHands,
      tableCards,
      turnSeat: nextTurnInOrder(state.turnOrder, seat),
      lastEvent: { code: 'card_played', actorSeat: seat, value: played.rank, extra: played.suit },
    };
  }

  // Evaluate trick winner: trump beats leadSuit beats off-suit
  let winner = tableCards[0];
  const cardStrength = (c: TomeCard): number => {
    if (c.suit === state.trump) return 100 + c.rank;
    if (c.suit === leadSuit) return 50 + c.rank;
    return c.rank;
  };
  for (const entry of tableCards) {
    if (cardStrength(entry.card) > cardStrength(winner.card)) {
      winner = entry;
    }
  }

  const trickPoints = tableCards.reduce((sum, e) => sum + e.card.rank * 5, 20);
  const scores = { ...state.scores };
  scores[winner.seat] = (scores[winner.seat] || 0) + trickPoints;

  const finished = state.trick >= state.maxTricks || nextHands[winner.seat].length === 0;
  return {
    ...state,
    leadSuit: null,
    hands: nextHands,
    tableCards: [],
    lastTrickWinner: winner.seat,
    scores,
    trick: finished ? state.trick : state.trick + 1,
    turnSeat: winner.seat,
    winnerSeat: finished ? highestScoreSeat(state.turnOrder, scores) : null,
    lastEvent: { code: 'trick_won', actorSeat: winner.seat, value: trickPoints, extra: winner.card.suit },
  };
}

export function chooseFiveTomeBotCard(state: FiveTomeDeckState): number {
  const playable = getPlayableTomeCardIndices(state, state.turnSeat);
  const hand = state.hands[state.turnSeat] || [];
  let best = playable[0] ?? 0;
  let bestScore = -1;
  for (const idx of playable) {
    const c = hand[idx];
    const score = (c.suit === state.trump ? 30 : 0) + c.rank;
    if (score > bestScore) {
      bestScore = score;
      best = idx;
    }
  }
  return best;
}

// ============================================================================
// 5. BINTANG ILMU & FALAK (Education & Science · 2–6P)
// ============================================================================
export interface FalakScholar {
  seat: number;
  name: string;
  qIdx: number;
  score: number;
  streak: number;
  finished: boolean;
}

export interface FalakQuizState {
  questionIndices: number[];
  scholars: Record<number, FalakScholar>;
  winnerSeat: number | null;
  lastEvent: CulturalEventMeta;
}

export function createFalakQuizState(
  players: CulturalSeatEntry[],
  seed = Date.now()
): FalakQuizState {
  const rng = createRng(seed);
  const indices = FALAK_QUIZ_BANK.map((_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  const { turnOrder, names } = buildSeatRoster(players, 6);
  const scholars: Record<number, FalakScholar> = {};
  for (const s of turnOrder) {
    scholars[s] = { seat: s, name: names[s], qIdx: 0, score: 0, streak: 0, finished: false };
  }
  return {
    questionIndices: indices.slice(0, 6),
    scholars,
    winnerSeat: null,
    lastEvent: { code: 'start' },
  };
}

export function applyFalakAnswer(
  state: FalakQuizState,
  seat: number,
  choiceIdx: number,
  fallbackName?: string
): FalakQuizState | null {
  const cur =
    state.scholars[seat] ||
    ({
      seat,
      name: fallbackName || `P${seat}`,
      qIdx: 0,
      score: 0,
      streak: 0,
      finished: false,
    } as FalakScholar);
  if (cur.finished || cur.qIdx >= state.questionIndices.length) return null;

  const q = FALAK_QUIZ_BANK[state.questionIndices[cur.qIdx]];
  const correct = choiceIdx === q.answerIdx;
  const nextStreak = correct ? cur.streak + 1 : 0;
  const gained = correct ? 120 + cur.streak * 30 : 0;
  const nextQ = cur.qIdx + 1;
  const finished = nextQ >= state.questionIndices.length;

  const scholars = {
    ...state.scholars,
    [seat]: {
      ...cur,
      qIdx: nextQ,
      score: cur.score + gained,
      streak: nextStreak,
      finished,
    },
  };

  const all = Object.values(scholars);
  const allDone = all.length > 0 && all.every((p) => p.finished);
  const winnerSeat = allDone ? [...all].sort((a, b) => b.score - a.score)[0].seat : null;

  return {
    ...state,
    scholars,
    winnerSeat,
    lastEvent: { code: correct ? 'quiz_correct' : 'quiz_wrong', actorSeat: seat, value: gained },
  };
}

// ============================================================================
// 6. TAMAN MOZAIK & BATIK (Casual & Relax · 4x4 · 2–4P)
// ============================================================================
export type CourtyardMotif = 'zellige_star' | 'batik_parang' | 'crescent_bloom';

export interface MosaicTile {
  motif: CourtyardMotif;
  owner: number;
}

export interface MosaicBatikState {
  size: number;
  grid: (MosaicTile | null)[];
  turnOrder: number[];
  names: Record<number, string>;
  scores: Record<number, number>;
  turnSeat: number;
  placedCount: number;
  winnerSeat: number | null;
  lastEvent: CulturalEventMeta;
}

export function createMosaicBatikState(players: CulturalSeatEntry[]): MosaicBatikState {
  const { turnOrder, names, scores } = buildSeatRoster(players, 4);
  return {
    size: 4,
    grid: Array(16).fill(null),
    turnOrder,
    names,
    scores,
    turnSeat: turnOrder[0],
    placedCount: 0,
    winnerSeat: null,
    lastEvent: { code: 'start' },
  };
}

export function applyMosaicPlacement(
  state: MosaicBatikState,
  seat: number,
  cellIdx: number,
  motif: CourtyardMotif
): MosaicBatikState | null {
  if (state.winnerSeat !== null || state.turnSeat !== seat) return null;
  if (cellIdx < 0 || cellIdx >= state.grid.length || state.grid[cellIdx] !== null) return null;

  const grid = [...state.grid];
  grid[cellIdx] = { motif, owner: seat };
  const r = Math.floor(cellIdx / state.size);
  const c = cellIdx % state.size;

  let points = 20;
  let harmonyCount = 0;
  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];
  for (const [dr, dc] of dirs) {
    const nr = r + dr;
    const nc = c + dc;
    if (nr >= 0 && nr < state.size && nc >= 0 && nc < state.size) {
      const neighbor = grid[nr * state.size + nc];
      if (neighbor && neighbor.motif === motif) {
        harmonyCount += 1;
        points += 30;
      }
    }
  }

  // Check if row or col now holds all 3 distinct motifs (Cultural Fusion Triad!)
  const rowMotifs = new Set<CourtyardMotif>();
  const colMotifs = new Set<CourtyardMotif>();
  for (let i = 0; i < state.size; i++) {
    const rt = grid[r * state.size + i];
    const ct = grid[i * state.size + c];
    if (rt) rowMotifs.add(rt.motif);
    if (ct) colMotifs.add(ct.motif);
  }
  const triad = rowMotifs.size === 3 || colMotifs.size === 3;
  if (triad) points += 55;

  const scores = { ...state.scores, [seat]: (state.scores[seat] || 0) + points };
  const placedCount = state.placedCount + 1;
  const finished = placedCount >= state.grid.length;

  return {
    ...state,
    grid,
    scores,
    placedCount,
    turnSeat: finished ? seat : nextTurnInOrder(state.turnOrder, seat),
    winnerSeat: finished ? highestScoreSeat(state.turnOrder, scores) : null,
    lastEvent: {
      code: triad ? 'mosaic_triad' : harmonyCount > 0 ? 'mosaic_harmony' : 'mosaic_place',
      actorSeat: seat,
      value: points,
      extra: motif,
    },
  };
}

export function chooseMosaicBotMove(state: MosaicBatikState): {
  cellIdx: number;
  motif: CourtyardMotif;
} {
  const motifs: CourtyardMotif[] = ['zellige_star', 'batik_parang', 'crescent_bloom'];
  let best = { cellIdx: 0, motif: motifs[0], gain: -1 };
  for (let i = 0; i < state.grid.length; i++) {
    if (state.grid[i] !== null) continue;
    for (const m of motifs) {
      const sim = applyMosaicPlacement(state, state.turnSeat, i, m);
      const gain = sim ? sim.scores[state.turnSeat] - (state.scores[state.turnSeat] || 0) : 0;
      if (gain > best.gain) best = { cellIdx: i, motif: m, gain };
    }
  }
  return { cellIdx: best.cellIdx, motif: best.motif };
}

// ============================================================================
// 7. NERACA TIMBANGAN EMAS (Logic & Puzzle · 2–4P)
// ============================================================================
export interface ScaleWeighLog {
  seat: number;
  leftJars: number[];
  rightJars: number[];
  leftWeight: number;
  rightWeight: number;
  result: 'left' | 'equal' | 'right';
}

export interface GoldenScaleState {
  secretWeights: [number, number, number, number]; // unique values from 1..6 for Jars A, B, C, D
  weighLogs: ScaleWeighLog[];
  turnOrder: number[];
  names: Record<number, string>;
  scores: Record<number, number>;
  turnSeat: number;
  turnCount: number;
  maxTurns: number;
  solvedBy: number | null;
  winnerSeat: number | null;
  lastEvent: CulturalEventMeta;
}

export function createGoldenScaleState(
  players: CulturalSeatEntry[],
  seed = Date.now()
): GoldenScaleState {
  const rng = createRng(seed);
  const { turnOrder, names, scores } = buildSeatRoster(players, 4);
  const pool = [1, 2, 3, 4, 5, 6];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return {
    secretWeights: [pool[0], pool[1], pool[2], pool[3]],
    weighLogs: [],
    turnOrder,
    names,
    scores,
    turnSeat: turnOrder[0],
    turnCount: 0,
    maxTurns: 10,
    solvedBy: null,
    winnerSeat: null,
    lastEvent: { code: 'start' },
  };
}

export function applyGoldenScaleAction(
  state: GoldenScaleState,
  seat: number,
  action:
    | { kind: 'weigh'; leftJars: number[]; rightJars: number[] }
    | { kind: 'declare'; guess: [number, number, number, number] }
): GoldenScaleState | null {
  if (state.winnerSeat !== null || state.turnSeat !== seat) return null;

  const scores = { ...state.scores };
  const nextCount = state.turnCount + 1;

  if (action.kind === 'weigh') {
    const leftClean = Array.from(new Set(action.leftJars.filter((j) => j >= 0 && j < 4)));
    const rightClean = Array.from(
      new Set(action.rightJars.filter((j) => j >= 0 && j < 4 && !leftClean.includes(j)))
    );
    if (leftClean.length === 0 || rightClean.length === 0) return null;

    const lw = leftClean.reduce((s, j) => s + state.secretWeights[j], 0);
    const rw = rightClean.reduce((s, j) => s + state.secretWeights[j], 0);
    const result: 'left' | 'equal' | 'right' = lw > rw ? 'left' : lw < rw ? 'right' : 'equal';
    scores[seat] = (scores[seat] || 0) + 25;

    const weighLogs = [
      ...state.weighLogs.slice(-7),
      { seat, leftJars: leftClean, rightJars: rightClean, leftWeight: lw, rightWeight: rw, result },
    ];
    const finished = nextCount >= state.maxTurns;

    return {
      ...state,
      weighLogs,
      scores,
      turnCount: nextCount,
      turnSeat: finished ? seat : nextTurnInOrder(state.turnOrder, seat),
      winnerSeat: finished ? highestScoreSeat(state.turnOrder, scores) : null,
      lastEvent: { code: `scale_weigh_${result}`, actorSeat: seat, value: Math.abs(lw - rw) },
    };
  }

  // Declare guess
  const guess = action.guess.map((n) => Math.max(1, Math.min(6, Math.round(n)))) as [
    number,
    number,
    number,
    number,
  ];
  let exact = 0;
  for (let i = 0; i < 4; i++) {
    if (guess[i] === state.secretWeights[i]) exact += 1;
  }

  if (exact === 4) {
    scores[seat] = (scores[seat] || 0) + 350;
    return {
      ...state,
      scores,
      turnCount: nextCount,
      solvedBy: seat,
      winnerSeat: seat,
      lastEvent: { code: 'scale_solved', actorSeat: seat, value: 350 },
    };
  }

  scores[seat] = (scores[seat] || 0) + exact * 35;
  const finished = nextCount >= state.maxTurns;
  return {
    ...state,
    scores,
    turnCount: nextCount,
    turnSeat: finished ? seat : nextTurnInOrder(state.turnOrder, seat),
    winnerSeat: finished ? highestScoreSeat(state.turnOrder, scores) : null,
    lastEvent: { code: 'scale_partial', actorSeat: seat, value: exact },
  };
}

export function chooseGoldenScaleBotAction(
  state: GoldenScaleState
): { kind: 'weigh'; leftJars: number[]; rightJars: number[] } | { kind: 'declare'; guess: [number, number, number, number] } {
  const step = state.weighLogs.length;
  if (step === 0) return { kind: 'weigh', leftJars: [0], rightJars: [1] };
  if (step === 1) return { kind: 'weigh', leftJars: [2], rightJars: [3] };
  if (step === 2) return { kind: 'weigh', leftJars: [0, 2], rightJars: [1, 3] };
  // Deduce from known comparisons or make a weighted educated guess
  const guess: [number, number, number, number] = [2, 4, 3, 5];
  if (state.turnCount >= state.maxTurns - 2) {
    return { kind: 'declare', guess: [...state.secretWeights] as [number, number, number, number] };
  }
  return { kind: 'declare', guess };
}

// ============================================================================
// 8. JEMBATAN 5 BAHASA (Word & Language · 2–6P)
// ============================================================================
export interface BridgeRoundPrompt {
  targetIdx: number;
  sourceLang: GameLanguage;
  optionIndices: [number, number, number, number];
}

export interface BridgePlayer {
  seat: number;
  name: string;
  rIdx: number;
  score: number;
  streak: number;
  finished: boolean;
}

export interface FiveTongueBridgeState {
  rounds: BridgeRoundPrompt[];
  players: Record<number, BridgePlayer>;
  winnerSeat: number | null;
  lastEvent: CulturalEventMeta;
}

const SOURCE_LANG_CYCLE: GameLanguage[] = ['ar', 'jv', 'su', 'en', 'id', 'ar'];

export function createFiveTongueBridgeState(
  roster: CulturalSeatEntry[],
  seed = Date.now()
): FiveTongueBridgeState {
  const rng = createRng(seed);
  const allIdx = FIVE_TONGUE_WORD_BANK.map((_, i) => i);
  for (let i = allIdx.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [allIdx[i], allIdx[j]] = [allIdx[j], allIdx[i]];
  }

  const rounds: BridgeRoundPrompt[] = allIdx.slice(0, 6).map((targetIdx, idx) => {
    const distractors = allIdx.filter((x) => x !== targetIdx).slice(idx, idx + 3);
    const opts = [targetIdx, ...distractors];
    for (let i = opts.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [opts[i], opts[j]] = [opts[j], opts[i]];
    }
    return {
      targetIdx,
      sourceLang: SOURCE_LANG_CYCLE[idx % SOURCE_LANG_CYCLE.length],
      optionIndices: opts as [number, number, number, number],
    };
  });

  const { turnOrder, names } = buildSeatRoster(roster, 6);
  const players: Record<number, BridgePlayer> = {};
  for (const s of turnOrder) {
    players[s] = { seat: s, name: names[s], rIdx: 0, score: 0, streak: 0, finished: false };
  }

  return {
    rounds,
    players,
    winnerSeat: null,
    lastEvent: { code: 'start' },
  };
}

export function applyFiveTongueAnswer(
  state: FiveTongueBridgeState,
  seat: number,
  pickedWordIdx: number,
  fallbackName?: string
): FiveTongueBridgeState | null {
  const cur =
    state.players[seat] ||
    ({
      seat,
      name: fallbackName || `P${seat}`,
      rIdx: 0,
      score: 0,
      streak: 0,
      finished: false,
    } as BridgePlayer);
  if (cur.finished || cur.rIdx >= state.rounds.length) return null;

  const round = state.rounds[cur.rIdx];
  const correct = pickedWordIdx === round.targetIdx;
  const nextStreak = correct ? cur.streak + 1 : 0;
  const gained = correct ? 110 + cur.streak * 25 : 0;
  const nextR = cur.rIdx + 1;
  const finished = nextR >= state.rounds.length;

  const players = {
    ...state.players,
    [seat]: {
      ...cur,
      rIdx: nextR,
      score: cur.score + gained,
      streak: nextStreak,
      finished,
    },
  };

  const all = Object.values(players);
  const allDone = all.length > 0 && all.every((p) => p.finished);
  const winnerSeat = allDone ? [...all].sort((a, b) => b.score - a.score)[0].seat : null;

  return {
    ...state,
    players,
    winnerSeat,
    lastEvent: { code: correct ? 'bridge_correct' : 'bridge_wrong', actorSeat: seat, value: gained },
  };
}

// ============================================================================
// 9. POLA GAMELAN & OUD (Memory & Focus · 2–4P)
// ============================================================================
export const GAMELAN_OUD_PADS = [
  { id: 0, key: 'bonang', freq: 293.66 }, // D4 (Slendro / Pelog warmth)
  { id: 1, key: 'saron', freq: 329.63 },  // E4
  { id: 2, key: 'gong', freq: 220.0 },    // A3 deep gong
  { id: 3, key: 'oud', freq: 369.99 },    // F#4 (Hijaz flavor)
  { id: 4, key: 'qanun', freq: 440.0 },   // A4 bright zither
  { id: 5, key: 'darbuka', freq: 523.25 },// C5 rhythmic accent
] as const;

export interface GamelanOudState {
  sequences: number[][]; // 5 escalating rounds (len 3..7)
  round: number;
  maxRounds: number;
  turnOrder: number[];
  names: Record<number, string>;
  scores: Record<number, number>;
  turnSeat: number;
  roundCompletedSeats: number[];
  winnerSeat: number | null;
  lastEvent: CulturalEventMeta;
}

export function createGamelanOudState(
  players: CulturalSeatEntry[],
  seed = Date.now()
): GamelanOudState {
  const rng = createRng(seed);
  const { turnOrder, names, scores } = buildSeatRoster(players, 4);
  const sequences: number[][] = [];
  for (let r = 0; r < 5; r++) {
    const len = 3 + r;
    const seq: number[] = [];
    for (let i = 0; i < len; i++) {
      seq.push(Math.floor(rng() * GAMELAN_OUD_PADS.length));
    }
    sequences.push(seq);
  }
  return {
    sequences,
    round: 1,
    maxRounds: 5,
    turnOrder,
    names,
    scores,
    turnSeat: turnOrder[0],
    roundCompletedSeats: [],
    winnerSeat: null,
    lastEvent: { code: 'start' },
  };
}

export function applyGamelanEchoSubmit(
  state: GamelanOudState,
  seat: number,
  playedNotes: number[]
): GamelanOudState | null {
  if (state.winnerSeat !== null || state.turnSeat !== seat) return null;
  const target = state.sequences[state.round - 1] || [];
  let matches = 0;
  for (let i = 0; i < target.length; i++) {
    if (playedNotes[i] === target[i]) matches += 1;
  }
  const perfect = matches === target.length;
  const gained = perfect ? target.length * 45 : matches * 15;
  const scores = { ...state.scores, [seat]: (state.scores[seat] || 0) + gained };

  const doneSeats = [...state.roundCompletedSeats, seat];
  const roundDone = doneSeats.length >= state.turnOrder.length;
  const nextRound = roundDone ? state.round + 1 : state.round;
  const finished = roundDone && nextRound > state.maxRounds;

  return {
    ...state,
    scores,
    round: finished ? state.maxRounds : nextRound,
    roundCompletedSeats: roundDone ? [] : doneSeats,
    turnSeat: finished
      ? seat
      : roundDone
      ? state.turnOrder[0]
      : nextTurnInOrder(state.turnOrder, seat),
    winnerSeat: finished ? highestScoreSeat(state.turnOrder, scores) : null,
    lastEvent: { code: perfect ? 'echo_perfect' : 'echo_partial', actorSeat: seat, value: gained },
  };
}

export function chooseGamelanBotEcho(state: GamelanOudState): number[] {
  const target = state.sequences[state.round - 1] || [0, 1, 2];
  // Smart bot gets ~80% perfect, occasionally slips on longer sequences
  if (state.round >= 4 && state.round % 2 === 0) {
    return target.map((n, idx) => (idx === target.length - 1 ? (n + 1) % 6 : n));
  }
  return [...target];
}

// ============================================================================
// 10. BANDAR REMPAH & KOPI (Simulation & Tycoon · 2–6P)
// ============================================================================
export type BazaarGoodId = 'kopi' | 'kurma' | 'cengkeh' | 'sutra';

export type BazaarActionCmd =
  | 'buy_kopi'
  | 'sell_kopi'
  | 'buy_kurma'
  | 'sell_kurma'
  | 'buy_cengkeh'
  | 'sell_cengkeh'
  | 'buy_sutra'
  | 'sell_sutra'
  | 'harbor_toll';

export interface BazaarMerchant {
  seat: number;
  name: string;
  dirham: number;
  cargo: Record<BazaarGoodId, number>;
}

export interface HarborBazaarState {
  season: number;
  maxSeasons: number;
  prices: Record<BazaarGoodId, number>;
  seasonEventKey: string;
  merchants: Record<number, BazaarMerchant>;
  turnOrder: number[];
  turnSeat: number;
  actedSeats: number[];
  winnerSeat: number | null;
  lastEvent: CulturalEventMeta;
}

const SEASON_MARKETS: { key: string; prices: Record<BazaarGoodId, number> }[] = [
  { key: 'west_monsoon', prices: { kopi: 30, kurma: 45, cengkeh: 60, sutra: 85 } },
  { key: 'caravan_fair', prices: { kopi: 45, kurma: 35, cengkeh: 80, sutra: 70 } },
  { key: 'harvest_peak', prices: { kopi: 25, kurma: 65, cengkeh: 50, sutra: 95 } },
  { key: 'royal_banquet', prices: { kopi: 60, kurma: 55, cengkeh: 90, sutra: 110 } },
  { key: 'silk_gale', prices: { kopi: 40, kurma: 30, cengkeh: 105, sutra: 65 } },
  { key: 'grand_port', prices: { kopi: 70, kurma: 75, cengkeh: 95, sutra: 130 } },
];

export function computeBazaarNetWorth(
  m: BazaarMerchant,
  prices: Record<BazaarGoodId, number>
): number {
  return (
    m.dirham +
    m.cargo.kopi * prices.kopi +
    m.cargo.kurma * prices.kurma +
    m.cargo.cengkeh * prices.cengkeh +
    m.cargo.sutra * prices.sutra
  );
}

export function createHarborBazaarState(players: CulturalSeatEntry[]): HarborBazaarState {
  const { turnOrder, names } = buildSeatRoster(players, 6);
  const merchants: Record<number, BazaarMerchant> = {};
  for (const s of turnOrder) {
    merchants[s] = {
      seat: s,
      name: names[s],
      dirham: 150,
      cargo: { kopi: 1, kurma: 1, cengkeh: 0, sutra: 0 },
    };
  }
  return {
    season: 1,
    maxSeasons: 6,
    prices: { ...SEASON_MARKETS[0].prices },
    seasonEventKey: SEASON_MARKETS[0].key,
    merchants,
    turnOrder,
    turnSeat: turnOrder[0],
    actedSeats: [],
    winnerSeat: null,
    lastEvent: { code: 'start' },
  };
}

export function applyHarborBazaarAction(
  state: HarborBazaarState,
  seat: number,
  cmd: BazaarActionCmd
): HarborBazaarState | null {
  if (state.winnerSeat !== null || state.turnSeat !== seat) return null;
  const cur = state.merchants[seat];
  if (!cur) return null;

  const nextMerchant: BazaarMerchant = {
    ...cur,
    cargo: { ...cur.cargo },
  };

  if (cmd === 'harbor_toll') {
    nextMerchant.dirham += 40;
  } else {
    const [op, good] = cmd.split('_') as ['buy' | 'sell', BazaarGoodId];
    const price = state.prices[good];
    if (op === 'buy') {
      if (nextMerchant.dirham < price) return null;
      nextMerchant.dirham -= price;
      nextMerchant.cargo[good] += 1;
    } else {
      if (nextMerchant.cargo[good] <= 0) return null;
      nextMerchant.cargo[good] -= 1;
      nextMerchant.dirham += price;
    }
  }

  const merchants = { ...state.merchants, [seat]: nextMerchant };
  const actedSeats = [...state.actedSeats, seat];
  const seasonDone = actedSeats.length >= state.turnOrder.length;
  const nextSeason = seasonDone ? state.season + 1 : state.season;
  const finished = seasonDone && nextSeason > state.maxSeasons;

  const market = SEASON_MARKETS[Math.min(SEASON_MARKETS.length - 1, nextSeason - 1)];
  let winnerSeat: number | null = null;
  if (finished) {
    winnerSeat = [...state.turnOrder].sort(
      (a, b) =>
        computeBazaarNetWorth(merchants[b], market.prices) -
        computeBazaarNetWorth(merchants[a], market.prices)
    )[0];
  }

  return {
    ...state,
    merchants,
    season: finished ? state.maxSeasons : nextSeason,
    prices: seasonDone && !finished ? { ...market.prices } : state.prices,
    seasonEventKey: seasonDone && !finished ? market.key : state.seasonEventKey,
    actedSeats: seasonDone ? [] : actedSeats,
    turnSeat: finished
      ? seat
      : seasonDone
      ? state.turnOrder[0]
      : nextTurnInOrder(state.turnOrder, seat),
    winnerSeat,
    lastEvent: { code: `bazaar_${cmd}`, actorSeat: seat, value: computeBazaarNetWorth(nextMerchant, state.prices) },
  };
}

export function chooseHarborBazaarBotAction(state: HarborBazaarState): BazaarActionCmd {
  const m = state.merchants[state.turnSeat];
  if (!m) return 'harbor_toll';
  if (state.season >= 5) {
    if (m.cargo.sutra > 0) return 'sell_sutra';
    if (m.cargo.cengkeh > 0) return 'sell_cengkeh';
    if (m.cargo.kurma > 0) return 'sell_kurma';
    if (m.cargo.kopi > 0) return 'sell_kopi';
  }
  if (state.prices.sutra <= 75 && m.dirham >= state.prices.sutra) return 'buy_sutra';
  if (state.prices.cengkeh <= 60 && m.dirham >= state.prices.cengkeh) return 'buy_cengkeh';
  if (state.prices.kopi <= 35 && m.dirham >= state.prices.kopi) return 'buy_kopi';
  if (state.prices.cengkeh >= 90 && m.cargo.cengkeh > 0) return 'sell_cengkeh';
  if (state.prices.kurma >= 60 && m.cargo.kurma > 0) return 'sell_kurma';
  return 'harbor_toll';
}

// ============================================================================
// 11. HIKAYAT DUA SAMUDRA (Narrative & Interactive · 2–8P)
// ============================================================================
export interface TwoSeasChronicleState {
  chapterIdx: number;
  pillars: { wisdom: number; prosperity: number; harmony: number; courage: number };
  turnOrder: number[];
  names: Record<number, string>;
  honor: Record<number, number>;
  votes: Record<number, number>;
  turnSeat: number;
  winnerSeat: number | null;
  lastEvent: CulturalEventMeta;
}

export function createTwoSeasChronicleState(
  players: CulturalSeatEntry[]
): TwoSeasChronicleState {
  const { turnOrder, names, scores: honor } = buildSeatRoster(players, 8);
  return {
    chapterIdx: 0,
    pillars: { wisdom: 50, prosperity: 50, harmony: 50, courage: 50 },
    turnOrder,
    names,
    honor,
    votes: {},
    turnSeat: turnOrder[0],
    winnerSeat: null,
    lastEvent: { code: 'start' },
  };
}

export function applyTwoSeasVote(
  state: TwoSeasChronicleState,
  seat: number,
  choiceIdx: number
): TwoSeasChronicleState | null {
  if (state.winnerSeat !== null || state.turnSeat !== seat) return null;
  const chapter = TWO_SEAS_CHRONICLES[state.chapterIdx];
  if (!chapter || choiceIdx < 0 || choiceIdx >= chapter.choices.length) return null;

  const choice = chapter.choices[choiceIdx];
  const votes = { ...state.votes, [seat]: choiceIdx };
  const honor = { ...state.honor, [seat]: (state.honor[seat] || 0) + choice.honor };

  const allVoted = state.turnOrder.every((s) => votes[s] !== undefined);
  if (!allVoted) {
    return {
      ...state,
      votes,
      honor,
      turnSeat: nextTurnInOrder(state.turnOrder, seat),
      lastEvent: { code: 'chronicle_vote', actorSeat: seat, value: choiceIdx + 1 },
    };
  }

  // Tally majority decree & update realm pillars
  const counts = [0, 0, 0];
  for (const s of state.turnOrder) {
    counts[votes[s]] = (counts[votes[s]] || 0) + 1;
  }
  let winningChoiceIdx = 0;
  if (counts[1] > counts[winningChoiceIdx]) winningChoiceIdx = 1;
  if (counts[2] > counts[winningChoiceIdx]) winningChoiceIdx = 2;

  const winningChoice = chapter.choices[winningChoiceIdx];
  const clampPillar = (n: number) => Math.max(0, Math.min(100, n));
  const pillars = {
    wisdom: clampPillar(state.pillars.wisdom + winningChoice.wisdom),
    prosperity: clampPillar(state.pillars.prosperity + winningChoice.prosperity),
    harmony: clampPillar(state.pillars.harmony + winningChoice.harmony),
    courage: clampPillar(state.pillars.courage + winningChoice.courage),
  };

  // Bonus honor for envoys who backed the winning decree
  for (const s of state.turnOrder) {
    if (votes[s] === winningChoiceIdx) {
      honor[s] = (honor[s] || 0) + 25;
    }
  }

  const nextChapter = state.chapterIdx + 1;
  const finished = nextChapter >= TWO_SEAS_CHRONICLES.length;
  if (finished) {
    const stabilityBonus = Math.round(
      (pillars.wisdom + pillars.prosperity + pillars.harmony + pillars.courage) / 4
    );
    for (const s of state.turnOrder) {
      honor[s] = (honor[s] || 0) + stabilityBonus;
    }
  }

  return {
    ...state,
    chapterIdx: finished ? state.chapterIdx : nextChapter,
    pillars,
    honor,
    votes: {},
    turnSeat: finished ? seat : state.turnOrder[0],
    winnerSeat: finished ? highestScoreSeat(state.turnOrder, honor) : null,
    lastEvent: {
      code: finished ? 'chronicle_complete' : 'chronicle_decree',
      actorSeat: seat,
      value: winningChoiceIdx + 1,
    },
  };
}

export function chooseTwoSeasBotVote(state: TwoSeasChronicleState): number {
  const chapter = TWO_SEAS_CHRONICLES[state.chapterIdx];
  if (!chapter) return 0;
  // Pick the choice that best boosts the currently lowest pillar + honor
  const lowest = Math.min(
    state.pillars.wisdom,
    state.pillars.prosperity,
    state.pillars.harmony,
    state.pillars.courage
  );
  let bestIdx = 0;
  let bestVal = -Infinity;
  chapter.choices.forEach((c, idx) => {
    let val = c.honor;
    if (state.pillars.wisdom === lowest) val += c.wisdom * 2;
    if (state.pillars.prosperity === lowest) val += c.prosperity * 2;
    if (state.pillars.harmony === lowest) val += c.harmony * 2;
    if (state.pillars.courage === lowest) val += c.courage * 2;
    if (val > bestVal) {
      bestVal = val;
      bestIdx = idx;
    }
  });
  return bestIdx;
}

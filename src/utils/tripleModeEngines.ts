/**
 * Deterministic, server-authoritative engines for the 11 Triple-Mode games
 * (1 per category across all 11 VZ Games categories).
 * Every engine supports:
 *   1. Solo vs Bot AI (offline)
 *   2. Multiplayer Local (Pass & Play on 1 device, 2–4P)
 *   3. Multiplayer Online (Cloudflare Durable Objects & WebSocket rooms, 2–8P)
 */

export interface SeatIdentity {
  seat: number;
  name: string;
}

function nextActiveSeat(seats: number[], current: number): number {
  if (seats.length === 0) return 1;
  const idx = seats.indexOf(current);
  return seats[(idx + 1) % seats.length];
}

// ============================================================================
// 1. ARCADE & REFLEX: REBUTAN KUBAH NEON (2–4P, 5x5 Energy Dome Grid)
// ============================================================================
export interface NeonDomeCell {
  idx: number;
  points: number;
  label: string;
  claimedBy: number | null;
}

export interface NeonDomeState {
  cells: NeonDomeCell[];
  scores: Record<number, number>;
  names: Record<number, string>;
  turnOrder: number[];
  turnSeat: number;
  claimedCount: number;
  maxClaims: number;
  lastAction: string;
  winnerSeat: number | null;
}

export function createNeonDomeState(
  players: SeatIdentity[] = [
    { seat: 1, name: 'Pemain 1' },
    { seat: 2, name: 'Pemain 2' },
  ],
  seed = Date.now()
): NeonDomeState {
  const poolValues = [
    50, 50, 40, 40, 35, 35, 30, 30, 30, 25, 25, 25, 25, 20, 20, 20, 20, 15, 15, 15, 15, 10, 10, -15, -15,
  ];
  let s = (Math.abs(seed) >>> 0) || 98765;
  const shuffled = [...poolValues];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  const cells: NeonDomeCell[] = shuffled.map((pts, idx) => ({
    idx,
    points: pts,
    label: pts >= 40 ? 'Inti Emas' : pts >= 25 ? 'Kubah Turbo' : pts > 0 ? 'Node Neon' : 'Arus Korslet',
    claimedBy: null,
  }));

  const scores: Record<number, number> = {};
  const names: Record<number, string> = {};
  const turnOrder: number[] = [];
  for (const p of players) {
    scores[p.seat] = 0;
    names[p.seat] = p.name;
    turnOrder.push(p.seat);
  }

  return {
    cells,
    scores,
    names,
    turnOrder,
    turnSeat: turnOrder[0] || 1,
    claimedCount: 0,
    maxClaims: 16,
    lastAction: 'Pilih kubah energi berpoin tertinggi sebelum direbut lawan!',
    winnerSeat: null,
  };
}

export function applyNeonDomeClaim(
  state: NeonDomeState,
  seat: number,
  cellIdx: number
): NeonDomeState | null {
  if (state.winnerSeat !== null || state.turnSeat !== seat) return null;
  const cell = state.cells[cellIdx];
  if (!cell || cell.claimedBy !== null) return null;

  const cells = state.cells.map((c, i) => (i === cellIdx ? { ...c, claimedBy: seat } : c));
  const nextScore = Math.max(0, (state.scores[seat] || 0) + cell.points);
  const scores = { ...state.scores, [seat]: nextScore };
  const claimedCount = state.claimedCount + 1;

  let winnerSeat: number | null = null;
  if (nextScore >= 200 || claimedCount >= state.maxClaims) {
    const sorted = [...state.turnOrder].sort((a, b) => (scores[b] || 0) - (scores[a] || 0));
    winnerSeat = sorted[0] || seat;
  }

  const actorName = state.names[seat] || `P${seat}`;
  const sign = cell.points >= 0 ? `+${cell.points}` : `${cell.points}`;
  return {
    ...state,
    cells,
    scores,
    claimedCount,
    turnSeat: winnerSeat ? winnerSeat : nextActiveSeat(state.turnOrder, seat),
    lastAction: `${actorName} merebut ${cell.label} (${sign} poin)`,
    winnerSeat,
  };
}

export function chooseNeonDomeBotCell(state: NeonDomeState): number {
  const available = state.cells.filter((c) => c.claimedBy === null);
  if (available.length === 0) return 0;
  available.sort((a, b) => b.points - a.points);
  return available[0].idx;
}

// ============================================================================
// 2. ACTION & SHOOTER: DUEL MERIAM BENTENG (2–4P Artillery Duel)
// ============================================================================
export type ArtilleryCommand = 'cannon_low' | 'cannon_high' | 'precision_laser' | 'fort_repair';

export interface FortressUnit {
  seat: number;
  name: string;
  hp: number;
  maxHp: number;
  shield: boolean;
  alive: boolean;
}

export interface ArtilleryDuelState {
  forts: Record<number, FortressUnit>;
  turnOrder: number[];
  turnSeat: number;
  wind: number; // -3 to +3
  round: number;
  lastLog: string;
  winnerSeat: number | null;
}

export function createArtilleryDuelState(
  players: SeatIdentity[] = [
    { seat: 1, name: 'Benteng 1' },
    { seat: 2, name: 'Benteng 2' },
  ],
  seed = Date.now()
): ArtilleryDuelState {
  const forts: Record<number, FortressUnit> = {};
  const turnOrder: number[] = [];
  for (const p of players) {
    forts[p.seat] = {
      seat: p.seat,
      name: p.name,
      hp: 100,
      maxHp: 100,
      shield: false,
      alive: true,
    };
    turnOrder.push(p.seat);
  }
  const wind = ((Math.abs(seed) % 7) - 3) || 1;
  return {
    forts,
    turnOrder,
    turnSeat: turnOrder[0] || 1,
    wind,
    round: 1,
    lastLog: 'Perhatikan arah angin dan pilih amunisi meriam!',
    winnerSeat: null,
  };
}

export function applyArtilleryAction(
  state: ArtilleryDuelState,
  seat: number,
  command: ArtilleryCommand,
  targetSeat?: number
): ArtilleryDuelState | null {
  if (state.winnerSeat !== null || state.turnSeat !== seat) return null;
  const actor = state.forts[seat];
  if (!actor || !actor.alive) return null;

  const forts: Record<number, FortressUnit> = {};
  for (const [k, v] of Object.entries(state.forts)) {
    forts[Number(k)] = { ...v };
  }

  const enemies = state.turnOrder
    .filter((s) => s !== seat && forts[s]?.alive)
    .map((s) => forts[s]);
  if (enemies.length === 0) return null;

  const target =
    (targetSeat && forts[targetSeat]?.alive && targetSeat !== seat ? forts[targetSeat] : null) ||
    enemies.sort((a, b) => a.hp - b.hp)[0];

  let lastLog = '';
  if (command === 'fort_repair') {
    forts[seat].hp = Math.min(100, forts[seat].hp + 20);
    forts[seat].shield = true;
    lastLog = `${actor.name} mengaktifkan Perisai Kubah & reparasi (+20 HP)`;
  } else {
    let rawDmg = 24;
    if (command === 'cannon_low') {
      rawDmg = 28 - Math.abs(state.wind) * 2;
    } else if (command === 'cannon_high') {
      // High mortar benefits from positive/aligned wind
      rawDmg = state.wind >= 0 ? 36 + state.wind * 2 : 24;
    } else if (command === 'precision_laser') {
      rawDmg = 25;
    }
    const finalDmg = target.shield ? Math.round(rawDmg * 0.45) : rawDmg;
    target.shield = false;
    target.hp = Math.max(0, target.hp - finalDmg);
    if (target.hp === 0) target.alive = false;
    lastLog = `${actor.name} menembak ${target.name} (-${finalDmg} HP)`;
  }

  const aliveList = state.turnOrder.filter((s) => forts[s]?.alive);
  const winnerSeat = aliveList.length === 1 ? aliveList[0] : null;
  const nextSeat = winnerSeat ? winnerSeat : nextActiveSeat(aliveList, seat);
  const nextWind = ((state.round * 3 + seat * 5) % 7) - 3;

  return {
    ...state,
    forts,
    turnSeat: nextSeat,
    wind: nextWind,
    round: state.round + 1,
    lastLog,
    winnerSeat,
  };
}

export function chooseArtilleryBotAction(
  state: ArtilleryDuelState,
  botSeat: number
): ArtilleryCommand {
  const bot = state.forts[botSeat];
  if (bot && bot.hp <= 35 && !bot.shield) return 'fort_repair';
  if (state.wind >= 1) return 'cannon_high';
  if (Math.abs(state.wind) >= 2) return 'precision_laser';
  return 'cannon_low';
}

// ============================================================================
// 3. STRATEGY & BOARD: PENAKLUK TERITORI 6x6 (2–4P Territory Conquest)
// ============================================================================
export interface TerritoryConquestState {
  size: number;
  grid: number[]; // 0 = empty, 1..4 = owner seat
  names: Record<number, string>;
  turnOrder: number[];
  turnSeat: number;
  movesCount: number;
  maxMoves: number;
  lastMoveIdx: number | null;
  lastLog: string;
  winnerSeat: number | null;
}

export function createTerritoryConquestState(
  players: SeatIdentity[] = [
    { seat: 1, name: 'Komandan 1' },
    { seat: 2, name: 'Komandan 2' },
  ]
): TerritoryConquestState {
  const size = 6;
  const grid = Array(size * size).fill(0);
  const corners = [0, size * size - 1, size - 1, size * (size - 1)];
  const names: Record<number, string> = {};
  const turnOrder: number[] = [];

  players.slice(0, 4).forEach((p, idx) => {
    grid[corners[idx]] = p.seat;
    names[p.seat] = p.name;
    turnOrder.push(p.seat);
  });

  return {
    size,
    grid,
    names,
    turnOrder,
    turnSeat: turnOrder[0] || 1,
    movesCount: 0,
    maxMoves: 28,
    lastMoveIdx: null,
    lastLog: 'Tempatkan menara di petak kosong untuk mengonversi petak lawan di sebelahnya!',
    winnerSeat: null,
  };
}

export function applyTerritoryMove(
  state: TerritoryConquestState,
  seat: number,
  cellIdx: number
): TerritoryConquestState | null {
  if (state.winnerSeat !== null || state.turnSeat !== seat) return null;
  if (cellIdx < 0 || cellIdx >= state.grid.length || state.grid[cellIdx] !== 0) return null;

  const grid = [...state.grid];
  grid[cellIdx] = seat;
  const r = Math.floor(cellIdx / state.size);
  const c = cellIdx % state.size;
  let converted = 0;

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
      const nIdx = nr * state.size + nc;
      if (grid[nIdx] !== 0 && grid[nIdx] !== seat) {
        grid[nIdx] = seat;
        converted += 1;
      }
    }
  }

  const movesCount = state.movesCount + 1;
  const hasEmpty = grid.some((x) => x === 0);
  let winnerSeat: number | null = null;
  if (!hasEmpty || movesCount >= state.maxMoves) {
    const counts: Record<number, number> = {};
    for (const s of state.turnOrder) counts[s] = 0;
    for (const owner of grid) {
      if (owner > 0) counts[owner] = (counts[owner] || 0) + 1;
    }
    const sorted = [...state.turnOrder].sort((a, b) => (counts[b] || 0) - (counts[a] || 0));
    winnerSeat = sorted[0] || seat;
  }

  const actor = state.names[seat] || `P${seat}`;
  return {
    ...state,
    grid,
    movesCount,
    turnSeat: winnerSeat ? winnerSeat : nextActiveSeat(state.turnOrder, seat),
    lastMoveIdx: cellIdx,
    lastLog:
      converted > 0
        ? `${actor} menguasai petak (${r + 1},${c + 1}) & mengonversi ${converted} wilayah lawan!`
        : `${actor} memperluas wilayah ke (${r + 1},${c + 1})`,
    winnerSeat,
  };
}

export function chooseTerritoryBotMove(state: TerritoryConquestState, botSeat: number): number {
  let bestIdx = -1;
  let bestScore = -1;
  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];

  for (let idx = 0; idx < state.grid.length; idx += 1) {
    if (state.grid[idx] !== 0) continue;
    const r = Math.floor(idx / state.size);
    const c = idx % state.size;
    let score = 1;
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < state.size && nc >= 0 && nc < state.size) {
        const owner = state.grid[nr * state.size + nc];
        if (owner !== 0 && owner !== botSeat) score += 10;
        if (owner === botSeat) score += 2;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestIdx = idx;
    }
  }
  return bestIdx >= 0 ? bestIdx : 0;
}

// ============================================================================
// 4. CARD & CASINO: PERANG DEK ELEMEN (2–4P Elemental High-Card Clash)
// ============================================================================
export type CardElement = 'api' | 'air' | 'alam';

export interface ElementalCard {
  id: string;
  element: CardElement;
  power: number;
  titleId: string;
}

export interface ElementalCardWarState {
  round: number;
  maxRounds: number;
  hands: Record<number, ElementalCard[]>;
  tablePlays: Record<number, ElementalCard | null>;
  scores: Record<number, number>;
  names: Record<number, string>;
  turnOrder: number[];
  turnSeat: number;
  lastSummary: string;
  winnerSeat: number | null;
}

const ELEMENT_TITLES: Record<CardElement, string[]> = {
  api: ['Naga Bara', 'Keris Surya', 'Garuda Api', 'Meriam Kawah', 'Panah Lava'],
  air: ['Tombak Samudra', 'Penyu Karang', 'Arus Selat', 'Badai Pasifik', 'Ombak Biru'],
  alam: ['Beringin Purba', 'Perisai Rimba', 'Akar Zamrud', 'Elang Lembah', 'Bambu Sakti'],
};

export function createElementalCardWarState(
  players: SeatIdentity[] = [
    { seat: 1, name: 'Pemain 1' },
    { seat: 2, name: 'Pemain 2' },
  ],
  seed = Date.now()
): ElementalCardWarState {
  const elements: CardElement[] = ['api', 'air', 'alam'];
  const hands: Record<number, ElementalCard[]> = {};
  const tablePlays: Record<number, ElementalCard | null> = {};
  const scores: Record<number, number> = {};
  const names: Record<number, string> = {};
  const turnOrder: number[] = [];

  let s = (Math.abs(seed) >>> 0) || 54321;
  for (const p of players) {
    const cards: ElementalCard[] = [];
    for (let i = 0; i < 5; i += 1) {
      s = (s * 1664525 + 1013904223) >>> 0;
      const el = elements[(s + i) % 3];
      const power = 6 + ((s >> 4) % 9); // 6..14
      const titles = ELEMENT_TITLES[el];
      cards.push({
        id: `c-${p.seat}-${i}`,
        element: el,
        power,
        titleId: titles[i % titles.length],
      });
    }
    hands[p.seat] = cards;
    tablePlays[p.seat] = null;
    scores[p.seat] = 0;
    names[p.seat] = p.name;
    turnOrder.push(p.seat);
  }

  return {
    round: 1,
    maxRounds: 5,
    hands,
    tablePlays,
    scores,
    names,
    turnOrder,
    turnSeat: turnOrder[0] || 1,
    lastSummary: 'Pilih 1 kartu elemen dari tangan Anda untuk memenangkan ronde!',
    winnerSeat: null,
  };
}

function beatsElement(a: CardElement, b: CardElement): boolean {
  return (
    (a === 'api' && b === 'alam') ||
    (a === 'alam' && b === 'air') ||
    (a === 'air' && b === 'api')
  );
}

export function applyElementalCardPlay(
  state: ElementalCardWarState,
  seat: number,
  cardIdx: number
): ElementalCardWarState | null {
  if (state.winnerSeat !== null || state.turnSeat !== seat) return null;
  const hand = state.hands[seat] || [];
  const picked = hand[cardIdx];
  if (!picked || state.tablePlays[seat] !== null) return null;

  const hands = {
    ...state.hands,
    [seat]: hand.filter((_, idx) => idx !== cardIdx),
  };
  const tablePlays: Record<number, ElementalCard | null> = {
    ...state.tablePlays,
    [seat]: picked,
  };

  const allPlayed = state.turnOrder.every((s) => tablePlays[s] !== null);
  if (!allPlayed) {
    return {
      ...state,
      hands,
      tablePlays,
      turnSeat: nextActiveSeat(state.turnOrder, seat),
      lastSummary: `${state.names[seat]} menurunkan kartu ke meja...`,
    };
  }

  // Evaluate round winner with elemental counter bonus (+3 if counters another card on table)
  let bestSeat = state.turnOrder[0];
  let bestEff = -1;
  for (const s of state.turnOrder) {
    const c = tablePlays[s]!;
    let bonus = 0;
    for (const otherS of state.turnOrder) {
      if (otherS !== s && tablePlays[otherS] && beatsElement(c.element, tablePlays[otherS]!.element)) {
        bonus += 3;
      }
    }
    const eff = c.power + bonus;
    if (eff > bestEff) {
      bestEff = eff;
      bestSeat = s;
    }
  }

  const pot = 100 + bestEff * 5;
  const scores = {
    ...state.scores,
    [bestSeat]: (state.scores[bestSeat] || 0) + pot,
  };

  const isFinal = state.round >= state.maxRounds;
  let winnerSeat: number | null = null;
  if (isFinal) {
    const sorted = [...state.turnOrder].sort((a, b) => (scores[b] || 0) - (scores[a] || 0));
    winnerSeat = sorted[0] || bestSeat;
  }

  const clearedTable: Record<number, ElementalCard | null> = {};
  for (const s of state.turnOrder) clearedTable[s] = null;

  return {
    ...state,
    round: isFinal ? state.round : state.round + 1,
    hands,
    tablePlays: clearedTable,
    scores,
    turnSeat: state.turnOrder[0] || 1,
    lastSummary: `Ronde ${state.round} dimenangkan oleh ${state.names[bestSeat]} (+${pot} poin)!`,
    winnerSeat,
  };
}

export function chooseElementalBotCard(state: ElementalCardWarState, botSeat: number): number {
  const hand = state.hands[botSeat] || [];
  if (hand.length === 0) return 0;
  let bestIdx = 0;
  let bestPower = -1;
  hand.forEach((c, idx) => {
    if (c.power > bestPower) {
      bestPower = c.power;
      bestIdx = idx;
    }
  });
  return bestIdx;
}

// ============================================================================
// 5. EDUCATION & QUIZ: EKSPEDISI PETA NUSANTARA (2–6P Archipelago Quiz)
// ============================================================================
export interface GeoNusantaraItem {
  region: string;
  qId: string;
  qEn: string;
  options: string[];
  answerIdx: number;
}

export const GEO_NUSANTARA_BANK: GeoNusantaraItem[] = [
  {
    region: 'Sumatera Barat',
    qId: 'Jam Gadang yang bersejarah dan Ngarai Sianok terletak di kota...',
    qEn: 'The historic Jam Gadang clock tower and Sianok Canyon are located in...',
    options: ['Bukittinggi', 'Palembang', 'Medan', 'Banda Aceh'],
    answerIdx: 0,
  },
  {
    region: 'Sulawesi Selatan',
    qId: 'Kapal layar kayu tradisional kebanggaan pelaut Bugis-Makassar yang diakui UNESCO adalah...',
    qEn: 'The UNESCO-recognized traditional wooden sailing vessel of Bugis-Makassar seafarers is...',
    options: ['Pinisi', 'Jukung', 'Kora-Kora', 'Lancang Kuning'],
    answerIdx: 0,
  },
  {
    region: 'Kalimantan Timur',
    qId: 'Sungai besar yang membelah kota Samarinda dan menjadi jalur utama Kalimantan Timur adalah...',
    qEn: 'The major river flowing through Samarinda in East Kalimantan is the...',
    options: ['Sungai Kapuas', 'Sungai Mahakam', 'Sungai Barito', 'Sungai Musi'],
    answerIdx: 1,
  },
  {
    region: 'Papua Barat Daya',
    qId: 'Kepulauan karst dengan keanekaragaman terumbu karang tertinggi di dunia adalah...',
    qEn: 'The karst archipelago with the highest coral reef biodiversity on Earth is...',
    options: ['Raja Ampat', 'Wakatobi', 'Bunaken', 'Derawan'],
    answerIdx: 0,
  },
  {
    region: 'Jawa Timur',
    qId: 'Gunung berapi aktif yang terkenal dengan kawah pasir Tengger dan matahari terbitnya adalah...',
    qEn: 'The famous active volcano situated within the Tengger sand sea caldera is...',
    options: ['Gunung Merapi', 'Gunung Bromo', 'Gunung Rinjani', 'Gunung Kerinci'],
    answerIdx: 1,
  },
  {
    region: 'Nusa Tenggara Barat',
    qId: 'Danau Segara Anak berada di kaldera puncak gunung...',
    qEn: 'Segara Anak crater lake sits atop which Indonesian volcano?',
    options: ['Gunung Tambora', 'Gunung Rinjani', 'Gunung Agung', 'Gunung Kelimutu'],
    answerIdx: 1,
  },
  {
    region: 'Maluku',
    qId: 'Kepulauan bersejarah penghasil pala terbaik dunia yang dulu dijuluki Spice Islands adalah...',
    qEn: 'The historic nutmeg-producing archipelago once known globally as the Spice Islands is...',
    options: ['Banda Neira', 'Nias', 'Mentawai', 'Natuna'],
    answerIdx: 0,
  },
  {
    region: 'Sumatera Utara',
    qId: 'Pulau vulkanik yang berada tepat di tengah-tengah Danau Toba adalah...',
    qEn: 'The large volcanic island located in the center of Lake Toba is...',
    options: ['Pulau Samosir', 'Pulau Weh', 'Pulau Kemaro', 'Pulau Belitung'],
    answerIdx: 0,
  },
];

export interface GeoExplorerProgress {
  seat: number;
  name: string;
  qIdx: number;
  score: number;
  streak: number;
  finished: boolean;
}

export interface GeoNusantaraState {
  seed: number;
  questionIndices: number[];
  explorers: Record<number, GeoExplorerProgress>;
  winnerSeat: number | null;
}

export function createGeoNusantaraState(
  players: SeatIdentity[] = [{ seat: 1, name: 'Penjelajah 1' }],
  seed = Date.now()
): GeoNusantaraState {
  const indices = Array.from({ length: GEO_NUSANTARA_BANK.length }, (_, i) => i);
  let s = (Math.abs(seed) >>> 0) || 13579;
  for (let i = indices.length - 1; i > 0; i -= 1) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  const questionIndices = indices.slice(0, 6);
  const explorers: Record<number, GeoExplorerProgress> = {};
  for (const p of players) {
    explorers[p.seat] = {
      seat: p.seat,
      name: p.name,
      qIdx: 0,
      score: 0,
      streak: 0,
      finished: false,
    };
  }
  return {
    seed,
    questionIndices,
    explorers,
    winnerSeat: null,
  };
}

export function applyGeoNusantaraAnswer(
  state: GeoNusantaraState,
  seat: number,
  choiceIdx: number,
  playerName?: string
): GeoNusantaraState | null {
  const cur = state.explorers[seat] || {
    seat,
    name: playerName || `P${seat}`,
    qIdx: 0,
    score: 0,
    streak: 0,
    finished: false,
  };
  if (cur.finished || cur.qIdx >= state.questionIndices.length) return null;

  const item = GEO_NUSANTARA_BANK[state.questionIndices[cur.qIdx]];
  const correct = choiceIdx === item.answerIdx;
  const nextStreak = correct ? cur.streak + 1 : 0;
  const points = correct ? 160 + nextStreak * 30 : 0;
  const nextQIdx = cur.qIdx + 1;
  const finished = nextQIdx >= state.questionIndices.length;

  const explorers: Record<number, GeoExplorerProgress> = {
    ...state.explorers,
    [seat]: {
      ...cur,
      qIdx: nextQIdx,
      score: cur.score + points,
      streak: nextStreak,
      finished,
    },
  };

  let winnerSeat = state.winnerSeat;
  const all = Object.values(explorers);
  if (all.length > 0 && all.every((e) => e.finished)) {
    const sorted = [...all].sort((a, b) => b.score - a.score);
    winnerSeat = sorted[0].seat;
  }

  return {
    ...state,
    explorers,
    winnerSeat,
  };
}

// ============================================================================
// 6. CASUAL & RELAX: PANCING LAGUNA TROPIS (2–6P Tropical Fishing Derby)
// ============================================================================
export type LagoonZoneId = 'karang' | 'arus' | 'palung' | 'mutiara';

export interface LagoonFishingState {
  round: number;
  maxRounds: number;
  tide: 'tenang' | 'pasang' | 'arus_hangat';
  scores: Record<number, number>;
  names: Record<number, string>;
  lastCatch: Record<number, string>;
  turnOrder: number[];
  turnSeat: number;
  lastLog: string;
  winnerSeat: number | null;
}

export function createLagoonFishingState(
  players: SeatIdentity[] = [
    { seat: 1, name: 'Pemancing 1' },
    { seat: 2, name: 'Pemancing 2' },
  ]
): LagoonFishingState {
  const scores: Record<number, number> = {};
  const names: Record<number, string> = {};
  const lastCatch: Record<number, string> = {};
  const turnOrder: number[] = [];

  for (const p of players) {
    scores[p.seat] = 0;
    names[p.seat] = p.name;
    lastCatch[p.seat] = '—';
    turnOrder.push(p.seat);
  }

  return {
    round: 1,
    maxRounds: 5,
    tide: 'pasang',
    scores,
    names,
    lastCatch,
    turnOrder,
    turnSeat: turnOrder[0] || 1,
    lastLog: 'Lempar kail ke zona laguna pilihan Anda!',
    winnerSeat: null,
  };
}

export function applyLagoonCast(
  state: LagoonFishingState,
  seat: number,
  zoneId: LagoonZoneId
): LagoonFishingState | null {
  if (state.winnerSeat !== null || state.turnSeat !== seat) return null;

  let pts = 35;
  let catchName = 'Kakap Merah Karang';
  const hash = (state.round * 17 + seat * 13) % 10;

  if (zoneId === 'karang') {
    pts = 40 + (hash % 3) * 5;
    catchName = 'Kerapu Macan (+' + pts + ')';
  } else if (zoneId === 'arus') {
    pts = state.tide === 'arus_hangat' ? 75 : 55;
    catchName = 'Tuna Sirip Kuning (+' + pts + ')';
  } else if (zoneId === 'palung') {
    if (hash >= 3) {
      pts = 95;
      catchName = 'Marlin Biru Samudra (+' + pts + ')';
    } else {
      pts = 20;
      catchName = 'Cumi Laut Dalam (+' + pts + ')';
    }
  } else if (zoneId === 'mutiara') {
    pts = state.tide === 'pasang' ? 85 : 60;
    catchName = 'Kerang Mutiara Emas (+' + pts + ')';
  }

  const scores = {
    ...state.scores,
    [seat]: (state.scores[seat] || 0) + pts,
  };
  const lastCatch = {
    ...state.lastCatch,
    [seat]: catchName,
  };

  const isLastSeatInRound = state.turnOrder.indexOf(seat) === state.turnOrder.length - 1;
  const nextRound = isLastSeatInRound ? state.round + 1 : state.round;
  const isFinished = isLastSeatInRound && state.round >= state.maxRounds;

  let winnerSeat: number | null = null;
  if (isFinished) {
    const sorted = [...state.turnOrder].sort((a, b) => (scores[b] || 0) - (scores[a] || 0));
    winnerSeat = sorted[0] || seat;
  }

  const tides: LagoonFishingState['tide'][] = ['pasang', 'arus_hangat', 'tenang'];
  const actor = state.names[seat] || `P${seat}`;

  return {
    ...state,
    round: isFinished ? state.round : nextRound,
    tide: tides[nextRound % tides.length],
    scores,
    lastCatch,
    turnSeat: winnerSeat ? winnerSeat : nextActiveSeat(state.turnOrder, seat),
    lastLog: `${actor} menarik ${catchName}!`,
    winnerSeat,
  };
}

export function chooseLagoonBotZone(state: LagoonFishingState): LagoonZoneId {
  if (state.tide === 'pasang') return 'mutiara';
  if (state.tide === 'arus_hangat') return 'arus';
  return 'palung';
}

// ============================================================================
// 7. LOGIC & PUZZLE: PEMECAH SANDI LOGIKA (2–4P Mastermind Codebreaker Duel)
// ============================================================================
export interface MastermindAttempt {
  seat: number;
  playerName: string;
  digits: number[];
  exact: number;
  partial: number;
}

export interface MastermindDuelState {
  secret: number[]; // 4 digits each 1..6
  attempts: MastermindAttempt[];
  scores: Record<number, number>;
  names: Record<number, string>;
  turnOrder: number[];
  turnSeat: number;
  maxAttempts: number;
  winnerSeat: number | null;
}

export function createMastermindDuelState(
  players: SeatIdentity[] = [
    { seat: 1, name: 'Dekoder 1' },
    { seat: 2, name: 'Dekoder 2' },
  ],
  seed = Date.now()
): MastermindDuelState {
  const pool = [1, 2, 3, 4, 5, 6];
  let s = (Math.abs(seed) >>> 0) || 24680;
  for (let i = pool.length - 1; i > 0; i -= 1) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const secret = pool.slice(0, 4);

  const scores: Record<number, number> = {};
  const names: Record<number, string> = {};
  const turnOrder: number[] = [];
  for (const p of players) {
    scores[p.seat] = 0;
    names[p.seat] = p.name;
    turnOrder.push(p.seat);
  }

  return {
    secret,
    attempts: [],
    scores,
    names,
    turnOrder,
    turnSeat: turnOrder[0] || 1,
    maxAttempts: 10,
    winnerSeat: null,
  };
}

export function evaluateMastermindGuess(
  secret: number[],
  guess: number[]
): { exact: number; partial: number } {
  let exact = 0;
  const secretRem: number[] = [];
  const guessRem: number[] = [];

  for (let i = 0; i < 4; i += 1) {
    if (secret[i] === guess[i]) {
      exact += 1;
    } else {
      secretRem.push(secret[i]);
      guessRem.push(guess[i]);
    }
  }

  let partial = 0;
  for (const g of guessRem) {
    const idx = secretRem.indexOf(g);
    if (idx !== -1) {
      partial += 1;
      secretRem.splice(idx, 1);
    }
  }

  return { exact, partial };
}

export function applyMastermindGuess(
  state: MastermindDuelState,
  seat: number,
  rawDigits: number[]
): MastermindDuelState | null {
  if (state.winnerSeat !== null || state.turnSeat !== seat) return null;
  if (!Array.isArray(rawDigits) || rawDigits.length !== 4) return null;
  const digits = rawDigits.map((d) => Math.max(1, Math.min(6, Math.round(Number(d) || 1))));

  const { exact, partial } = evaluateMastermindGuess(state.secret, digits);
  const gained = exact === 4 ? 250 : exact * 35 + partial * 15;
  const scores = {
    ...state.scores,
    [seat]: (state.scores[seat] || 0) + gained,
  };

  const attempts: MastermindAttempt[] = [
    ...state.attempts,
    {
      seat,
      playerName: state.names[seat] || `P${seat}`,
      digits,
      exact,
      partial,
    },
  ];

  let winnerSeat: number | null = null;
  if (exact === 4) {
    winnerSeat = seat;
  } else if (attempts.length >= state.maxAttempts) {
    const sorted = [...state.turnOrder].sort((a, b) => (scores[b] || 0) - (scores[a] || 0));
    winnerSeat = sorted[0] || seat;
  }

  return {
    ...state,
    attempts,
    scores,
    turnSeat: winnerSeat ? winnerSeat : nextActiveSeat(state.turnOrder, seat),
    winnerSeat,
  };
}

export function chooseMastermindBotGuess(state: MastermindDuelState): number[] {
  const n = state.attempts.length;
  const presets = [
    [1, 2, 3, 4],
    [3, 4, 5, 6],
    [2, 5, 1, 6],
    [4, 1, 6, 2],
    state.secret,
  ];
  return presets[Math.min(n, presets.length - 1)];
}

// ============================================================================
// 8. WORD & LANGUAGE: SAMBUNG KATA KILAT (2–6P Word Chain Relay)
// ============================================================================
export const WORD_CHAIN_DICTIONARY: Record<string, string[]> = {
  A: ['ANGKASA', 'AMANAH', 'ARMADA', 'SAMUDRA'],
  B: ['BAHTERA', 'BENTENG', 'BUDAYA', 'BINTANG'],
  C: ['CAKRAWALA', 'CAHAYA', 'CEMARA'],
  D: ['DERMAGA', 'DINAMIKA', 'DIRGANTARA'],
  E: ['EKSPEDISI', 'ELANG', 'ENERGI'],
  G: ['GARUDA', 'GELOMBANG', 'GEMILANG'],
  H: ['HARMONI', 'HARAPAN', 'HUTAN'],
  I: ['INDONESIA', 'INOVASI', 'ISTANA'],
  K: ['KERAJAAN', 'KHATULISTIWA', 'KOMODO', 'KARANG'],
  L: ['LENTERA', 'LAGUNA', 'LEGENDA'],
  M: ['MAHARDIKA', 'MARITIM', 'MUTIARA'],
  N: ['NUSANTARA', 'NAKHODA', 'NIRWANA'],
  P: ['PELABUHAN', 'PELANGI', 'PUSAKA'],
  R: ['REMPAH', 'RAJAWALI', 'RIMBA'],
  S: ['SAMUDRA', 'CAKRAWALA', 'SATRIA', 'SURYA'],
  T: ['TERATAI', 'CAHAYA', 'TAMeng'],
  U: ['CAKRAWALA', 'UDARA', 'UTARA'],
};

export interface WordChainState {
  currentWord: string;
  requiredLetter: string;
  history: { seat: number; name: string; word: string; points: number }[];
  scores: Record<number, number>;
  names: Record<number, string>;
  turnOrder: number[];
  turnSeat: number;
  maxLinks: number;
  winnerSeat: number | null;
}

export function createWordChainState(
  players: SeatIdentity[] = [
    { seat: 1, name: 'Pemain 1' },
    { seat: 2, name: 'Pemain 2' },
  ],
  seed = Date.now()
): WordChainState {
  const starters = ['NUSANTARA', 'GARUDA', 'SAMUDRA', 'PELANGI', 'MARITIM', 'LENTERA'];
  const startWord = starters[Math.abs(seed) % starters.length];
  const req = startWord[startWord.length - 1];

  const scores: Record<number, number> = {};
  const names: Record<number, string> = {};
  const turnOrder: number[] = [];
  for (const p of players) {
    scores[p.seat] = 0;
    names[p.seat] = p.name;
    turnOrder.push(p.seat);
  }

  return {
    currentWord: startWord,
    requiredLetter: req,
    history: [],
    scores,
    names,
    turnOrder,
    turnSeat: turnOrder[0] || 1,
    maxLinks: 10,
    winnerSeat: null,
  };
}

export function getWordChainSuggestions(requiredLetter: string, usedWords: string[]): string[] {
  const req = requiredLetter.toUpperCase();
  const usedSet = new Set(usedWords.map((w) => w.toUpperCase()));
  const allValid = (WORD_CHAIN_DICTIONARY[req] || ['ANGKASA', 'AMANAH', 'ARMADA']).filter(
    (w) => w[0] === req && !usedSet.has(w)
  );
  const fallbacks = [`${req}RENA`, `${req}LAM`, `${req}BADI`, `${req}KBAR`].filter(
    (w) => !usedSet.has(w)
  );
  return [...allValid, ...fallbacks].slice(0, 3);
}

export function applyWordChainSubmit(
  state: WordChainState,
  seat: number,
  rawWord: string
): WordChainState | null {
  if (state.winnerSeat !== null || state.turnSeat !== seat) return null;
  const word = rawWord
    .trim()
    .toUpperCase()
    .replace(/[^A-Z]/g, '');
  if (word.length < 3) return null;
  if (word[0] !== state.requiredLetter) return null;
  if (state.history.some((h) => h.word === word) || word === state.currentWord) return null;

  const points = word.length * 15;
  const scores = {
    ...state.scores,
    [seat]: (state.scores[seat] || 0) + points,
  };
  const history = [
    ...state.history,
    {
      seat,
      name: state.names[seat] || `P${seat}`,
      word,
      points,
    },
  ];

  const nextReq = word[word.length - 1];
  let winnerSeat: number | null = null;
  if (scores[seat] >= 250 || history.length >= state.maxLinks) {
    const sorted = [...state.turnOrder].sort((a, b) => (scores[b] || 0) - (scores[a] || 0));
    winnerSeat = sorted[0] || seat;
  }

  return {
    ...state,
    currentWord: word,
    requiredLetter: nextReq,
    history,
    scores,
    turnSeat: winnerSeat ? winnerSeat : nextActiveSeat(state.turnOrder, seat),
    winnerSeat,
  };
}

export function chooseWordChainBotWord(state: WordChainState): string {
  const used = [state.currentWord, ...state.history.map((h) => h.word)];
  const suggestions = getWordChainSuggestions(state.requiredLetter, used);
  return suggestions[0] || `${state.requiredLetter}RENA`;
}

// ============================================================================
// 9. MEMORY & FOCUS: DUEL MEMORI PASANGAN (2–4P Competitive Memory Pairs)
// ============================================================================
export interface MemoryDuelCard {
  idx: number;
  symbol: string;
  label: string;
  matchedBy: number | null;
}

export interface MemoryDuelState {
  cards: MemoryDuelCard[];
  scores: Record<number, number>;
  names: Record<number, string>;
  turnOrder: number[];
  turnSeat: number;
  lastPeek: [number, number] | null;
  lastMatched: boolean;
  lastLog: string;
  winnerSeat: number | null;
}

const MEMORY_ARTIFACTS: { symbol: string; label: string }[] = [
  { symbol: '🗡️', label: 'Keris' },
  { symbol: '🎭', label: 'Topeng' },
  { symbol: '⛵', label: 'Pinisi' },
  { symbol: '🦎', label: 'Komodo' },
  { symbol: '🌺', label: 'Anggrek' },
  { symbol: '🥁', label: 'Kendang' },
  { symbol: '🦅', label: 'Garuda' },
  { symbol: '🏛️', label: 'Candi' },
];

export function createMemoryDuelState(
  players: SeatIdentity[] = [
    { seat: 1, name: 'Pemain 1' },
    { seat: 2, name: 'Pemain 2' },
  ],
  seed = Date.now()
): MemoryDuelState {
  const pairs = [...MEMORY_ARTIFACTS, ...MEMORY_ARTIFACTS];
  let s = (Math.abs(seed) >>> 0) || 77777;
  for (let i = pairs.length - 1; i > 0; i -= 1) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
  }

  const cards: MemoryDuelCard[] = pairs.map((item, idx) => ({
    idx,
    symbol: item.symbol,
    label: item.label,
    matchedBy: null,
  }));

  const scores: Record<number, number> = {};
  const names: Record<number, string> = {};
  const turnOrder: number[] = [];
  for (const p of players) {
    scores[p.seat] = 0;
    names[p.seat] = p.name;
    turnOrder.push(p.seat);
  }

  return {
    cards,
    scores,
    names,
    turnOrder,
    turnSeat: turnOrder[0] || 1,
    lastPeek: null,
    lastMatched: false,
    lastLog: 'Buka 2 kartu per giliran! Pasangan yang cocok memberi +100 poin & giliran ekstra.',
    winnerSeat: null,
  };
}

export function applyMemoryPairPick(
  state: MemoryDuelState,
  seat: number,
  idxA: number,
  idxB: number
): MemoryDuelState | null {
  if (state.winnerSeat !== null || state.turnSeat !== seat) return null;
  if (idxA === idxB) return null;
  const cardA = state.cards[idxA];
  const cardB = state.cards[idxB];
  if (!cardA || !cardB || cardA.matchedBy !== null || cardB.matchedBy !== null) return null;

  const isMatch = cardA.symbol === cardB.symbol;
  const cards = state.cards.map((c, i) =>
    isMatch && (i === idxA || i === idxB) ? { ...c, matchedBy: seat } : c
  );
  const scores = isMatch
    ? { ...state.scores, [seat]: (state.scores[seat] || 0) + 100 }
    : state.scores;

  const allMatched = cards.every((c) => c.matchedBy !== null);
  let winnerSeat: number | null = null;
  if (allMatched) {
    const sorted = [...state.turnOrder].sort((a, b) => (scores[b] || 0) - (scores[a] || 0));
    winnerSeat = sorted[0] || seat;
  }

  const actor = state.names[seat] || `P${seat}`;
  return {
    ...state,
    cards,
    scores,
    // Matching grants a bonus turn!
    turnSeat: winnerSeat ? winnerSeat : isMatch ? seat : nextActiveSeat(state.turnOrder, seat),
    lastPeek: [idxA, idxB],
    lastMatched: isMatch,
    lastLog: isMatch
      ? `${actor} menemukan pasangan ${cardA.label} (+100 poin & Giliran Ekstra!)`
      : `${actor} membuka ${cardA.label} & ${cardB.label} (Belum cocok)`,
    winnerSeat,
  };
}

export function chooseMemoryBotPair(state: MemoryDuelState): [number, number] {
  const hidden = state.cards.filter((c) => c.matchedBy === null);
  if (hidden.length < 2) return [0, 1];
  // 45% chance bot remembers a matching pair if available
  for (let i = 0; i < hidden.length; i += 1) {
    for (let j = i + 1; j < hidden.length; j += 1) {
      if (hidden[i].symbol === hidden[j].symbol && (state.cards.length + i) % 2 === 0) {
        return [hidden[i].idx, hidden[j].idx];
      }
    }
  }
  return [hidden[0].idx, hidden[1].idx];
}

// ============================================================================
// 10. SIMULATION & TYCOON: BURSA NIAGA REMPAH (2–6P Spice Market Tycoon)
// ============================================================================
export type SpiceKey = 'cengkeh' | 'pala' | 'lada';
export type SpiceTradeCmd = 'buy_cengkeh' | 'buy_pala' | 'buy_lada' | 'sell_all' | 'dividend';

export interface SpiceMerchantState {
  seat: number;
  name: string;
  gold: number;
  cargo: Record<SpiceKey, number>;
  netWorth: number;
}

export interface SpiceExchangeState {
  season: number;
  maxSeasons: number;
  prices: Record<SpiceKey, number>;
  newsId: string;
  merchants: Record<number, SpiceMerchantState>;
  turnOrder: number[];
  turnSeat: number;
  lastLog: string;
  winnerSeat: number | null;
}

const SPICE_SEASON_NEWS: { prices: Record<SpiceKey, number>; news: string }[] = [
  {
    prices: { cengkeh: 60, pala: 45, lada: 30 },
    news: 'Armada niaga baru berlabuh di Ternate — harga Cengkeh stabil.',
  },
  {
    prices: { cengkeh: 95, pala: 50, lada: 25 },
    news: 'Permintaan Cengkeh Maluku melonjak tinggi di pasar Eropa!',
  },
  {
    prices: { cengkeh: 55, pala: 85, lada: 40 },
    news: 'Panen Pala Banda menjadi incaran utama saudagar pelabuhan!',
  },
  {
    prices: { cengkeh: 70, pala: 60, lada: 75 },
    news: 'Jalur Selat Malaka ramai — harga Lada Hitam naik tajam!',
  },
  {
    prices: { cengkeh: 110, pala: 95, lada: 65 },
    news: 'Festival Pelabuhan Agung! Seluruh komoditas rempah dihargai premium.',
  },
  {
    prices: { cengkeh: 120, pala: 105, lada: 80 },
    news: 'Musim Penutupan Buku Niaga — nilai seluruh stok kargo dihitung penuh!',
  },
];

function computeNetWorth(
  gold: number,
  cargo: Record<SpiceKey, number>,
  prices: Record<SpiceKey, number>
): number {
  return (
    gold +
    cargo.cengkeh * prices.cengkeh +
    cargo.pala * prices.pala +
    cargo.lada * prices.lada
  );
}

export function createSpiceExchangeState(
  players: SeatIdentity[] = [
    { seat: 1, name: 'Saudagar 1' },
    { seat: 2, name: 'Saudagar 2' },
  ]
): SpiceExchangeState {
  const s0 = SPICE_SEASON_NEWS[0];
  const merchants: Record<number, SpiceMerchantState> = {};
  const turnOrder: number[] = [];

  for (const p of players) {
    const cargo = { cengkeh: 1, pala: 1, lada: 2 };
    merchants[p.seat] = {
      seat: p.seat,
      name: p.name,
      gold: 250,
      cargo,
      netWorth: computeNetWorth(250, cargo, s0.prices),
    };
    turnOrder.push(p.seat);
  }

  return {
    season: 1,
    maxSeasons: 5,
    prices: s0.prices,
    newsId: s0.news,
    merchants,
    turnOrder,
    turnSeat: turnOrder[0] || 1,
    lastLog: s0.news,
    winnerSeat: null,
  };
}

export function applySpiceTradeAction(
  state: SpiceExchangeState,
  seat: number,
  cmd: SpiceTradeCmd
): SpiceExchangeState | null {
  if (state.winnerSeat !== null || state.turnSeat !== seat) return null;
  const m = state.merchants[seat];
  if (!m) return null;

  let gold = m.gold;
  const cargo = { ...m.cargo };
  let actionText = '';

  if (cmd === 'buy_cengkeh' || cmd === 'buy_pala' || cmd === 'buy_lada') {
    const key: SpiceKey =
      cmd === 'buy_cengkeh' ? 'cengkeh' : cmd === 'buy_pala' ? 'pala' : 'lada';
    const unitPrice = state.prices[key];
    const qty = gold >= unitPrice * 3 ? 3 : gold >= unitPrice * 2 ? 2 : gold >= unitPrice ? 1 : 0;
    if (qty > 0) {
      gold -= unitPrice * qty;
      cargo[key] += qty;
      actionText = `${m.name} membeli ${qty} peti ${key.toUpperCase()}`;
    } else {
      gold += 90;
      actionText = `${m.name} mengambil komisi pelabuhan (+90 Emas)`;
    }
  } else if (cmd === 'sell_all') {
    const revenue =
      cargo.cengkeh * state.prices.cengkeh +
      cargo.pala * state.prices.pala +
      cargo.lada * state.prices.lada;
    gold += revenue + 40;
    cargo.cengkeh = 0;
    cargo.pala = 0;
    cargo.lada = 0;
    actionText = `${m.name} menjual seluruh kargo rempah (+${revenue + 40} Emas)`;
  } else {
    gold += 120;
    actionText = `${m.name} mengawal ekspedisi kapal dagang (+120 Emas)`;
  }

  const isLastInSeason = state.turnOrder.indexOf(seat) === state.turnOrder.length - 1;
  const nextSeason = isLastInSeason ? state.season + 1 : state.season;
  const isFinished = isLastInSeason && state.season >= state.maxSeasons;
  const nextMarket = SPICE_SEASON_NEWS[Math.min(nextSeason - 1, SPICE_SEASON_NEWS.length - 1)];

  const merchants: Record<number, SpiceMerchantState> = {};
  for (const s of state.turnOrder) {
    const item = s === seat ? { ...m, gold, cargo } : state.merchants[s];
    merchants[s] = {
      ...item,
      netWorth: computeNetWorth(item.gold, item.cargo, nextMarket.prices),
    };
  }

  let winnerSeat: number | null = null;
  if (isFinished) {
    const sorted = [...state.turnOrder].sort(
      (a, b) => (merchants[b]?.netWorth || 0) - (merchants[a]?.netWorth || 0)
    );
    winnerSeat = sorted[0] || seat;
  }

  return {
    ...state,
    season: isFinished ? state.season : nextSeason,
    prices: nextMarket.prices,
    newsId: nextMarket.news,
    merchants,
    turnSeat: winnerSeat ? winnerSeat : nextActiveSeat(state.turnOrder, seat),
    lastLog: actionText,
    winnerSeat,
  };
}

export function chooseSpiceBotTrade(
  state: SpiceExchangeState,
  botSeat: number
): SpiceTradeCmd {
  const m = state.merchants[botSeat];
  if (!m) return 'dividend';
  const totalCargo = m.cargo.cengkeh + m.cargo.pala + m.cargo.lada;
  if (state.season >= state.maxSeasons || totalCargo >= 5) return 'sell_all';
  if (state.prices.lada <= 40 && m.gold >= state.prices.lada) return 'buy_lada';
  if (state.prices.pala <= 60 && m.gold >= state.prices.pala) return 'buy_pala';
  return 'buy_cengkeh';
}

// ============================================================================
// 11. NARRATIVE & INTERACTIVE: SIDANG DEWAN KERAJAAN (2–8P Royal Council)
// ============================================================================
export interface RoyalAgendaItem {
  chapter: number;
  titleId: string;
  descId: string;
  choices: {
    labelId: string;
    effectDesc: string;
    prosperityDelta: number;
    prestigeGain: number;
  }[];
}

export const ROYAL_COUNCIL_AGENDAS: RoyalAgendaItem[] = [
  {
    chapter: 1,
    titleId: 'Babak 1: Lumbung Pangan & Musim Kemarau',
    descId: 'Kemarau panjang mengancam panen desa pesisir. Bagaimana titah anggota Dewan?',
    choices: [
      {
        labelId: 'Buka Lumbung Raya & Subsidi Irigasi',
        effectDesc: '+10 Kemakmuran Kerajaan · +50 Wibawa Dewan',
        prosperityDelta: 10,
        prestigeGain: 50,
      },
      {
        labelId: 'Impor Gandum dari Saudagar Selat',
        effectDesc: '+4 Kemakmuran Kerajaan · +65 Wibawa Dewan',
        prosperityDelta: 4,
        prestigeGain: 65,
      },
      {
        labelId: 'Tarik Pajak Darurat bangsawan',
        effectDesc: '-6 Kemakmuran Kerajaan · +85 Wibawa Pribadi',
        prosperityDelta: -6,
        prestigeGain: 85,
      },
    ],
  },
  {
    chapter: 2,
    titleId: 'Babak 2: Armada Bajak Laut di Selat Timur',
    descId: 'Kapal niaga meminta perlindungan ekstra saat melintasi jalur rempah.',
    choices: [
      {
        labelId: 'Kerahkan Armada Kapal Cepat',
        effectDesc: '+12 Kemakmuran Kerajaan · +55 Wibawa Dewan',
        prosperityDelta: 12,
        prestigeGain: 55,
      },
      {
        labelId: 'Bangun Menara Suar & Benteng Karang',
        effectDesc: '+6 Kemakmuran Kerajaan · +70 Wibawa Dewan',
        prosperityDelta: 6,
        prestigeGain: 70,
      },
      {
        labelId: 'Sewa Kapal Pengawal Swasta',
        effectDesc: '-5 Kemakmuran Kerajaan · +80 Wibawa Pribadi',
        prosperityDelta: -5,
        prestigeGain: 80,
      },
    ],
  },
  {
    chapter: 3,
    titleId: 'Babak 3: Akademi Ilmu & Navigasi Bintang',
    descId: 'Para cendekiawan mengajukan pembangunan balai observasi maritim.',
    choices: [
      {
        labelId: 'Danai Penuh Balai Navigasi & Perpustakaan',
        effectDesc: '+10 Kemakmuran Kerajaan · +60 Wibawa Dewan',
        prosperityDelta: 10,
        prestigeGain: 60,
      },
      {
        labelId: 'Kemitraan bersama Serikat Nakhoda',
        effectDesc: '+5 Kemakmuran Kerajaan · +70 Wibawa Dewan',
        prosperityDelta: 5,
        prestigeGain: 70,
      },
      {
        labelId: 'Fokuskan Kas untuk Istana Dewan',
        effectDesc: '-8 Kemakmuran Kerajaan · +90 Wibawa Pribadi',
        prosperityDelta: -8,
        prestigeGain: 90,
      },
    ],
  },
  {
    chapter: 4,
    titleId: 'Babak 4: Perjanjian Damai Tiga Pulau',
    descId: 'Utusan kerajaan tetangga menawarkan pakta perdagangan bebas bea.',
    choices: [
      {
        labelId: 'Tandatangani Pakta Kemakmuran Bersama',
        effectDesc: '+12 Kemakmuran Kerajaan · +65 Wibawa Dewan',
        prosperityDelta: 12,
        prestigeGain: 65,
      },
      {
        labelId: 'Tetapkan Kuota Pelabuhan Terbatas',
        effectDesc: '+4 Kemakmuran Kerajaan · +75 Wibawa Dewan',
        prosperityDelta: 4,
        prestigeGain: 75,
      },
      {
        labelId: 'Monopoli Dermaga Utama',
        effectDesc: '-6 Kemakmuran Kerajaan · +95 Wibawa Pribadi',
        prosperityDelta: -6,
        prestigeGain: 95,
      },
    ],
  },
];

export interface RoyalCouncilState {
  chapterIdx: number;
  prosperity: number;
  prestige: Record<number, number>;
  names: Record<number, string>;
  turnOrder: number[];
  turnSeat: number;
  lastResolution: string;
  winnerSeat: number | null;
}

export function createRoyalCouncilState(
  players: SeatIdentity[] = [
    { seat: 1, name: 'Penasihat 1' },
    { seat: 2, name: 'Penasihat 2' },
  ]
): RoyalCouncilState {
  const prestige: Record<number, number> = {};
  const names: Record<number, string> = {};
  const turnOrder: number[] = [];

  for (const p of players) {
    prestige[p.seat] = 100;
    names[p.seat] = p.name;
    turnOrder.push(p.seat);
  }

  return {
    chapterIdx: 0,
    prosperity: 75,
    prestige,
    names,
    turnOrder,
    turnSeat: turnOrder[0] || 1,
    lastResolution: 'Sidang Dewan Kerajaan dibuka. Pilih kebijakan terbaik!',
    winnerSeat: null,
  };
}

export function applyRoyalCouncilVote(
  state: RoyalCouncilState,
  seat: number,
  choiceIdx: number
): RoyalCouncilState | null {
  if (state.winnerSeat !== null || state.turnSeat !== seat) return null;
  const agenda = ROYAL_COUNCIL_AGENDAS[state.chapterIdx];
  if (!agenda) return null;
  const choice = agenda.choices[choiceIdx];
  if (!choice) return null;

  const nextProsperity = Math.max(10, Math.min(100, state.prosperity + choice.prosperityDelta));
  // If prosperity is healthy (>=75), public-minded policies receive a +25 harmony bonus!
  const harmonyBonus = nextProsperity >= 75 && choice.prosperityDelta > 0 ? 25 : 0;
  const gained = choice.prestigeGain + harmonyBonus;

  const prestige = {
    ...state.prestige,
    [seat]: (state.prestige[seat] || 100) + gained,
  };

  const isLastInChapter = state.turnOrder.indexOf(seat) === state.turnOrder.length - 1;
  const isFinished = isLastInChapter && state.chapterIdx >= ROYAL_COUNCIL_AGENDAS.length - 1;
  const nextChapterIdx = isLastInChapter && !isFinished ? state.chapterIdx + 1 : state.chapterIdx;

  let winnerSeat: number | null = null;
  if (isFinished) {
    const sorted = [...state.turnOrder].sort(
      (a, b) => (prestige[b] || 0) - (prestige[a] || 0)
    );
    winnerSeat = sorted[0] || seat;
  }

  const actor = state.names[seat] || `P${seat}`;
  return {
    ...state,
    chapterIdx: nextChapterIdx,
    prosperity: nextProsperity,
    prestige,
    turnSeat: winnerSeat ? winnerSeat : nextActiveSeat(state.turnOrder, seat),
    lastResolution: `${actor} memilih "${choice.labelId}" (+${gained} Wibawa)`,
    winnerSeat,
  };
}

export function chooseRoyalCouncilBotVote(state: RoyalCouncilState): number {
  return state.prosperity < 70 ? 0 : 1;
}

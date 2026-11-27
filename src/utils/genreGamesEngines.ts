/**
 * Pure, deterministic engines for the expanded multi-genre built-in mini-games:
 * - Suit Nusantara Arena (Casual / Simple)
 * - Tebak Bendera & Ibu Kota (Education / Simple)
 * - Gelembung Warna Pop / SameGame (Casual / Simple)
 * - Kartu 21 Santai / Blackjack (Card / Simple)
 * - Kartu Warna / Uno Klasik (Card / Medium)
 * - Lab Unsur & Sains (Education / Medium)
 * - Lampu Logika / Lights Out 5x5 (Logic / Medium)
 * - Kedai Kopi Nusantara Tycoon (Simulation / Complex)
 * - Gomoku 11x11 Five-in-a-Row (Strategy / Complex)
 * - Perang Armada Laut / Battleship 8x8 (Strategy / Complex)
 */

// ============================================================================
// 1. SUIT NUSANTARA ARENA (Adaptive Pattern-Reading RPS + Shield)
// ============================================================================
export type SuitMove = 'rock' | 'paper' | 'scissors' | 'shield';

export function resolveSuitRound(
  player: SuitMove,
  bot: Exclude<SuitMove, 'shield'>
): 'win' | 'lose' | 'draw' {
  if (player === 'shield') return 'draw';
  if (player === bot) return 'draw';
  if (
    (player === 'rock' && bot === 'scissors') ||
    (player === 'paper' && bot === 'rock') ||
    (player === 'scissors' && bot === 'paper')
  ) {
    return 'win';
  }
  return 'lose';
}

export function chooseAdaptiveSuitBotMove(
  playerHistory: SuitMove[],
  seed = 1
): Exclude<SuitMove, 'shield'> {
  const choices: Exclude<SuitMove, 'shield'>[] = ['rock', 'paper', 'scissors'];
  const validHistory = playerHistory.filter(
    (m): m is Exclude<SuitMove, 'shield'> => m !== 'shield'
  );
  if (validHistory.length >= 2) {
    const counts = { rock: 0, paper: 0, scissors: 0 };
    for (const m of validHistory.slice(-4)) counts[m] += 1;
    const predicted = (Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ||
      'rock') as Exclude<SuitMove, 'shield'>;
    // Counter the player's most frequent recent move 65% of the time
    if (seed % 3 !== 0) {
      if (predicted === 'rock') return 'paper';
      if (predicted === 'paper') return 'scissors';
      return 'rock';
    }
  }
  return choices[Math.abs(seed) % 3];
}

// ============================================================================
// 2. TEBAK BENDERA & IBU KOTA (World & ASEAN Geography Trainer)
// ============================================================================
export interface FlagQuestion {
  code: string;
  flag: string;
  countryId: string;
  countryEn: string;
  capital: string;
  regionId: string;
  regionEn: string;
  factId: string;
  factEn: string;
}

export const FLAG_QUESTIONS: FlagQuestion[] = [
  { code: 'ID', flag: '🇮🇩', countryId: 'Indonesia', countryEn: 'Indonesia', capital: 'Jakarta / Nusantara', regionId: 'Asia Tenggara', regionEn: 'Southeast Asia', factId: 'Negara kepulauan terbesar di dunia dengan >17.000 pulau.', factEn: 'World’s largest archipelago with over 17,000 islands.' },
  { code: 'JP', flag: '🇯🇵', countryId: 'Jepang', countryEn: 'Japan', capital: 'Tokyo', regionId: 'Asia Timur', regionEn: 'East Asia', factId: 'Dijuluki Negeri Matahari Terbit dengan kereta cepat Shinkansen.', factEn: 'Known as the Land of the Rising Sun, home of the Shinkansen.' },
  { code: 'SG', flag: '🇸🇬', countryId: 'Singapura', countryEn: 'Singapore', capital: 'Singapura', regionId: 'Asia Tenggara', regionEn: 'Southeast Asia', factId: 'Negara kota maritim yang terkenal dengan ikon Merlion.', factEn: 'Maritime city-state famous for its Merlion landmark.' },
  { code: 'MY', flag: '🇲🇾', countryId: 'Malaysia', countryEn: 'Malaysia', capital: 'Kuala Lumpur', regionId: 'Asia Tenggara', regionEn: 'Southeast Asia', factId: 'Memiliki Menara Kembar Petronas di pusat ibu kota.', factEn: 'Home to the iconic Petronas Twin Towers.' },
  { code: 'TH', flag: '🇹🇭', countryId: 'Thailand', countryEn: 'Thailand', capital: 'Bangkok', regionId: 'Asia Tenggara', regionEn: 'Southeast Asia', factId: 'Dikenal dengan kuil emas dan kuliner khas Tom Yum.', factEn: 'Renowned for golden temples and Tom Yum cuisine.' },
  { code: 'VN', flag: '🇻🇳', countryId: 'Vietnam', countryEn: 'Vietnam', capital: 'Hanoi', regionId: 'Asia Tenggara', regionEn: 'Southeast Asia', factId: 'Memiliki Teluk Ha Long dengan ribuan pulau batu kapur.', factEn: 'Home to Ha Long Bay and thousands of limestone islands.' },
  { code: 'KR', flag: '🇰🇷', countryId: 'Korea Selatan', countryEn: 'South Korea', capital: 'Seoul', regionId: 'Asia Timur', regionEn: 'East Asia', factId: 'Menggunakan aksara Hangul yang dirancang pada abad ke-15.', factEn: 'Uses the Hangul alphabet created in the 15th century.' },
  { code: 'AU', flag: '🇦🇺', countryId: 'Australia', countryEn: 'Australia', capital: 'Canberra', regionId: 'Oseania', regionEn: 'Oceania', factId: 'Benua sekaligus negara yang menjadi habitat kanguru & koala.', factEn: 'Both a country and continent, home to kangaroos and koalas.' },
  { code: 'FR', flag: '🇫🇷', countryId: 'Prancis', countryEn: 'France', capital: 'Paris', regionId: 'Eropa Barat', regionEn: 'Western Europe', factId: 'Terkenal dengan Menara Eiffel dan Museum Louvre.', factEn: 'Famous for the Eiffel Tower and the Louvre Museum.' },
  { code: 'DE', flag: '🇩🇪', countryId: 'Jerman', countryEn: 'Germany', capital: 'Berlin', regionId: 'Eropa Tengah', regionEn: 'Central Europe', factId: 'Pusat teknik rekayasa dan memiliki lebih dari 20.000 kastil.', factEn: 'Engineering hub with over 20,000 historic castles.' },
  { code: 'IT', flag: '🇮🇹', countryId: 'Italia', countryEn: 'Italy', capital: 'Roma', regionId: 'Eropa Selatan', regionEn: 'Southern Europe', factId: 'Memiliki situs warisan dunia UNESCO terbanyak di dunia.', factEn: 'Holds more UNESCO World Heritage Sites than any other nation.' },
  { code: 'BR', flag: '🇧🇷', countryId: 'Brasil', countryEn: 'Brazil', capital: 'Brasília', regionId: 'Amerika Selatan', regionEn: 'South America', factId: 'Rumah bagi sebagian besar Hutan Hujan Amazon.', factEn: 'Home to the largest share of the Amazon Rainforest.' },
  { code: 'EG', flag: '🇪🇬', countryId: 'Mesir', countryEn: 'Egypt', capital: 'Kairo', regionId: 'Afrika Utara', regionEn: 'North Africa', factId: 'Terkenal dengan Piramida Giza dan Sungai Nil.', factEn: 'Famous for the Pyramids of Giza and the Nile River.' },
  { code: 'CA', flag: '🇨🇦', countryId: 'Kanada', countryEn: 'Canada', capital: 'Ottawa', regionId: 'Amerika Utara', regionEn: 'North America', factId: 'Bendera daun mapel dan garis pantai terpanjang di dunia.', factEn: 'Maple leaf flag and the longest coastline on Earth.' },
  { code: 'GB', flag: '🇬🇧', countryId: 'Britania Raya', countryEn: 'United Kingdom', capital: 'London', regionId: 'Eropa Barat', regionEn: 'Western Europe', factId: 'Garis bujur utama (Prime Meridian) melintasi Greenwich.', factEn: 'The Prime Meridian passes right through Greenwich.' },
  { code: 'NL', flag: '🇳🇱', countryId: 'Belanda', countryEn: 'Netherlands', capital: 'Amsterdam', regionId: 'Eropa Barat', regionEn: 'Western Europe', factId: 'Ikonik dengan kincir angin, kanal, dan ladang tulip.', factEn: 'Iconic for windmills, canals, and tulip fields.' },
];

// ============================================================================
// 3. GELEMBUNG WARNA POP (8x8 SameGame Cluster Pop + Gravity)
// ============================================================================
export const BUBBLE_ROWS = 8;
export const BUBBLE_COLS = 8;
export type BubbleColor = 0 | 1 | 2 | 3 | 4; // 0 = empty, 1..4 colors

export function createBubbleGrid(seed = 2026): BubbleColor[][] {
  let s = seed >>> 0;
  return Array.from({ length: BUBBLE_ROWS }, () =>
    Array.from({ length: BUBBLE_COLS }, () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return ((s % 4) + 1) as BubbleColor;
    })
  );
}

export function findBubbleCluster(
  grid: BubbleColor[][],
  startR: number,
  startC: number
): [number, number][] {
  const target = grid[startR]?.[startC];
  if (!target) return [];
  const visited = new Set<string>();
  const stack: [number, number][] = [[startR, startC]];
  const cluster: [number, number][] = [];

  while (stack.length > 0) {
    const [r, c] = stack.pop()!;
    const key = `${r},${c}`;
    if (visited.has(key)) continue;
    visited.add(key);
    if (grid[r]?.[c] !== target) continue;
    cluster.push([r, c]);

    const dirs: [number, number][] = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ];
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (
        nr >= 0 &&
        nr < BUBBLE_ROWS &&
        nc >= 0 &&
        nc < BUBBLE_COLS &&
        !visited.has(`${nr},${nc}`) &&
        grid[nr][nc] === target
      ) {
        stack.push([nr, nc]);
      }
    }
  }
  return cluster;
}

export function popBubbleCluster(
  grid: BubbleColor[][],
  r: number,
  c: number
): { grid: BubbleColor[][]; poppedCount: number; points: number } | null {
  const cluster = findBubbleCluster(grid, r, c);
  if (cluster.length < 2) return null;

  const next = grid.map((row) => [...row]);
  for (const [cr, cc] of cluster) {
    next[cr][cc] = 0;
  }

  // Gravity: drop non-zero bubbles downward per column
  const columns: BubbleColor[][] = [];
  for (let col = 0; col < BUBBLE_COLS; col += 1) {
    const nonZero: BubbleColor[] = [];
    for (let row = BUBBLE_ROWS - 1; row >= 0; row -= 1) {
      if (next[row][col] !== 0) nonZero.push(next[row][col]);
    }
    if (nonZero.length > 0) {
      columns.push(nonZero);
    }
  }

  // Collapse empty columns leftward
  const finalGrid: BubbleColor[][] = Array.from({ length: BUBBLE_ROWS }, () =>
    Array<BubbleColor>(BUBBLE_COLS).fill(0)
  );
  for (let col = 0; col < columns.length; col += 1) {
    const stack = columns[col];
    for (let idx = 0; idx < stack.length; idx += 1) {
      finalGrid[BUBBLE_ROWS - 1 - idx][col] = stack[idx];
    }
  }

  const poppedCount = cluster.length;
  const points = poppedCount * (poppedCount - 1) * 5;
  return { grid: finalGrid, poppedCount, points };
}

export function hasAnyBubbleMoves(grid: BubbleColor[][]): boolean {
  for (let r = 0; r < BUBBLE_ROWS; r += 1) {
    for (let c = 0; c < BUBBLE_COLS; c += 1) {
      const val = grid[r][c];
      if (!val) continue;
      if (r + 1 < BUBBLE_ROWS && grid[r + 1][c] === val) return true;
      if (c + 1 < BUBBLE_COLS && grid[r][c + 1] === val) return true;
    }
  }
  return false;
}

// ============================================================================
// 4. KARTU 21 SANTAI (BLACKJACK 52-CARD ENGINE)
// ============================================================================
export interface PlayingCard {
  id: string;
  suit: '♠' | '♥' | '♦' | '♣';
  rank: string;
  value: number;
  red: boolean;
}

export function createShuffledBlackjackDeck(seed = Date.now()): PlayingCard[] {
  const suits: { s: PlayingCard['suit']; red: boolean }[] = [
    { s: '♠', red: false },
    { s: '♥', red: true },
    { s: '♦', red: true },
    { s: '♣', red: false },
  ];
  const ranks: { r: string; v: number }[] = [
    { r: 'A', v: 11 },
    { r: '2', v: 2 },
    { r: '3', v: 3 },
    { r: '4', v: 4 },
    { r: '5', v: 5 },
    { r: '6', v: 6 },
    { r: '7', v: 7 },
    { r: '8', v: 8 },
    { r: '9', v: 9 },
    { r: '10', v: 10 },
    { r: 'J', v: 10 },
    { r: 'Q', v: 10 },
    { r: 'K', v: 10 },
  ];
  const deck: PlayingCard[] = [];
  for (const suit of suits) {
    for (const rank of ranks) {
      deck.push({
        id: `${rank.r}${suit.s}`,
        suit: suit.s,
        rank: rank.r,
        value: rank.v,
        red: suit.red,
      });
    }
  }
  let s = seed >>> 0;
  for (let i = deck.length - 1; i > 0; i -= 1) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function evaluateBlackjackHand(cards: PlayingCard[]): {
  total: number;
  isSoft: boolean;
  isBust: boolean;
  isBlackjack: boolean;
} {
  let total = 0;
  let aces = 0;
  for (const card of cards) {
    total += card.value;
    if (card.rank === 'A') aces += 1;
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }
  return {
    total,
    isSoft: aces > 0,
    isBust: total > 21,
    isBlackjack: cards.length === 2 && total === 21,
  };
}

// ============================================================================
// 5. KARTU WARNA (UNO KLASIK ENGINE)
// ============================================================================
export type UnoColor = 'red' | 'blue' | 'green' | 'yellow' | 'wild';
export type UnoValue = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | 'skip' | 'reverse' | '+2' | 'wild' | '+4';

export interface UnoCard {
  id: string;
  color: UnoColor;
  value: UnoValue;
}

export function createUnoDeck(seed = Date.now()): UnoCard[] {
  const colors: Exclude<UnoColor, 'wild'>[] = ['red', 'blue', 'green', 'yellow'];
  const values: Exclude<UnoValue, 'wild' | '+4'>[] = [
    '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'skip', 'reverse', '+2',
  ];
  const deck: UnoCard[] = [];
  let uid = 0;
  for (const c of colors) {
    for (const v of values) {
      deck.push({ id: `u-${uid++}`, color: c, value: v });
      if (v !== '0') deck.push({ id: `u-${uid++}`, color: c, value: v });
    }
  }
  for (let i = 0; i < 4; i += 1) {
    deck.push({ id: `u-${uid++}`, color: 'wild', value: 'wild' });
    deck.push({ id: `u-${uid++}`, color: 'wild', value: '+4' });
  }
  let s = seed >>> 0;
  for (let i = deck.length - 1; i > 0; i -= 1) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function canPlayUnoCard(
  card: UnoCard,
  topCard: UnoCard,
  activeColor: Exclude<UnoColor, 'wild'>
): boolean {
  if (card.color === 'wild') return true;
  if (card.color === activeColor) return true;
  if (card.value === topCard.value) return true;
  return false;
}

export function chooseUnoBotCard(
  hand: UnoCard[],
  topCard: UnoCard,
  activeColor: Exclude<UnoColor, 'wild'>
): { card: UnoCard; chosenColor: Exclude<UnoColor, 'wild'> } | null {
  const playable = hand.filter((c) => canPlayUnoCard(c, topCard, activeColor));
  if (playable.length === 0) return null;

  // Prefer action cards or regular non-wild cards before burning wilds
  const preferred =
    playable.find((c) => c.value === '+2' || c.value === 'skip' || c.value === 'reverse') ||
    playable.find((c) => c.color !== 'wild') ||
    playable[0];

  const colorCount: Record<Exclude<UnoColor, 'wild'>, number> = {
    red: 0,
    blue: 0,
    green: 0,
    yellow: 0,
  };
  for (const c of hand) {
    if (c.color !== 'wild') colorCount[c.color] += 1;
  }
  const bestColor = (Object.entries(colorCount).sort((a, b) => b[1] - a[1])[0]?.[0] ||
    'blue') as Exclude<UnoColor, 'wild'>;

  return {
    card: preferred,
    chosenColor: preferred.color === 'wild' ? bestColor : preferred.color,
  };
}

// ============================================================================
// 6. LAB UNSUR & SAINS (Chemistry & Science Education Bank)
// ============================================================================
export interface ScienceQuestion {
  id: string;
  mode: 'element' | 'compound';
  badge: string;
  promptId: string;
  promptEn: string;
  answerId: string;
  answerEn: string;
  optionsId: string[];
  optionsEn: string[];
  noteId: string;
  noteEn: string;
}

export const SCIENCE_QUESTIONS: ScienceQuestion[] = [
  { id: 'h', mode: 'element', badge: 'H · 1', promptId: 'Unsur paling ringan di alam semesta dengan simbol H adalah...', promptEn: 'The lightest element in the universe with symbol H is...', answerId: 'Hidrogen', answerEn: 'Hydrogen', optionsId: ['Hidrogen', 'Helium', 'Hafnium', 'Holmium'], optionsEn: ['Hydrogen', 'Helium', 'Hafnium', 'Holmium'], noteId: 'Hidrogen adalah bahan bakar utama reaksi fusi matahari.', noteEn: 'Hydrogen fuels nuclear fusion inside the Sun.' },
  { id: 'o', mode: 'element', badge: 'O · 8', promptId: 'Gas vital pernapasan dengan nomor atom 8 adalah...', promptEn: 'Essential breathing gas with atomic number 8 is...', answerId: 'Oksigen', answerEn: 'Oxygen', optionsId: ['Oksigen', 'Ozon', 'Osmium', 'Oganeson'], optionsEn: ['Oxygen', 'Ozone', 'Osmium', 'Oganesson'], noteId: 'Sekitar 21% atmosfer Bumi terdiri dari gas Oksigen (O₂).', noteEn: 'Roughly 21% of Earth’s atmosphere is Oxygen gas (O₂).' },
  { id: 'fe', mode: 'element', badge: 'Fe · 26', promptId: 'Logam kuat penyusun baja dengan simbol kimia Fe adalah...', promptEn: 'Strong steel-forming metal with symbol Fe is...', answerId: 'Besi', answerEn: 'Iron', optionsId: ['Besi', 'Fluorin', 'Fermium', 'Fosfor'], optionsEn: ['Iron', 'Fluorine', 'Fermium', 'Phosphorus'], noteId: 'Simbol Fe berasal dari bahasa Latin "Ferrum".', noteEn: 'The symbol Fe comes from the Latin word "Ferrum".' },
  { id: 'au', mode: 'element', badge: 'Au · 79', promptId: 'Logam mulia berwarna kuning berkilau dengan simbol Au adalah...', promptEn: 'Precious yellow metal with chemical symbol Au is...', answerId: 'Emas', answerEn: 'Gold', optionsId: ['Emas', 'Perak', 'Aluminium', 'Argon'], optionsEn: ['Gold', 'Silver', 'Aluminum', 'Argon'], noteId: 'Au berasal dari kata Latin "Aurum" yang berarti fajar bersinar.', noteEn: 'Au comes from Latin "Aurum", meaning shining dawn.' },
  { id: 'na', mode: 'element', badge: 'Na · 11', promptId: 'Logam alkali pembentuk garam dapur dengan simbol Na adalah...', promptEn: 'Alkali metal in table salt with chemical symbol Na is...', answerId: 'Natrium', answerEn: 'Sodium', optionsId: ['Natrium', 'Nitrogen', 'Neon', 'Nikel'], optionsEn: ['Sodium', 'Nitrogen', 'Neon', 'Nickel'], noteId: 'Natrium bereaksi cepat dengan air dan membentuk NaCl bersama klorin.', noteEn: 'Sodium combines with chlorine to form everyday table salt.' },
  { id: 'c', mode: 'element', badge: 'C · 6', promptId: 'Unsur dasar pembentuk intan, grafit, dan seluruh makhluk hidup (C) adalah...', promptEn: 'Backbone element of diamonds, graphite, and organic life (C) is...', answerId: 'Karbon', answerEn: 'Carbon', optionsId: ['Karbon', 'Kalsium', 'Klorin', 'Kobalt'], optionsEn: ['Carbon', 'Calcium', 'Chlorine', 'Cobalt'], noteId: 'Karbon mampu membentuk 4 ikatan kovalen stabil.', noteEn: 'Carbon forms 4 stable covalent bonds for complex molecules.' },
  { id: 'h2o', mode: 'compound', badge: 'H₂O', promptId: 'Rumus kimia H₂O melambangkan senyawa...', promptEn: 'The chemical formula H₂O represents...', answerId: 'Air Murni', answerEn: 'Pure Water', optionsId: ['Air Murni', 'Hidrogen Peroksida', 'Asam Sulfat', 'Amonia'], optionsEn: ['Pure Water', 'Hydrogen Peroxide', 'Sulfuric Acid', 'Ammonia'], noteId: 'Terdiri dari 2 atom Hidrogen dan 1 atom Oksigen.', noteEn: 'Composed of 2 Hydrogen atoms bonded to 1 Oxygen atom.' },
  { id: 'co2', mode: 'compound', badge: 'CO₂', promptId: 'Gas CO₂ yang diserap tumbuhan saat fotosintesis adalah...', promptEn: 'CO₂ gas absorbed by plants during photosynthesis is...', answerId: 'Karbon Dioksida', answerEn: 'Carbon Dioxide', optionsId: ['Karbon Dioksida', 'Karbon Monoksida', 'Metana', 'Nitrogen Oksida'], optionsEn: ['Carbon Dioxide', 'Carbon Monoxide', 'Methane', 'Nitrogen Oxide'], noteId: 'Tumbuhan mengubah CO₂ dan air menjadi glukosa & oksigen.', noteEn: 'Plants convert CO₂ and water into glucose and oxygen.' },
  { id: 'nacl', mode: 'compound', badge: 'NaCl', promptId: 'Senyawa ionik NaCl yang lazim ada di dapur adalah...', promptEn: 'Ionic compound NaCl found in every kitchen is...', answerId: 'Garam Dapur', answerEn: 'Table Salt', optionsId: ['Garam Dapur', 'Soda Kue', 'Gula Pasir', 'Cuka'], optionsEn: ['Table Salt', 'Baking Soda', 'Table Sugar', 'Vinegar'], noteId: 'Nama ilmiahnya Natrium Klorida.', noteEn: 'Its scientific name is Sodium Chloride.' },
  { id: 'o3', mode: 'compound', badge: 'O₃', promptId: 'Lapisan gas O₃ di stratosfer yang menahan sinar UV adalah...', promptEn: 'Stratospheric gas layer O₃ that shields Earth from UV rays is...', answerId: 'Ozon', answerEn: 'Ozone', optionsId: ['Ozon', 'Oksigen Cair', 'Argon', 'Neon'], optionsEn: ['Ozone', 'Liquid Oxygen', 'Argon', 'Neon'], noteId: 'Tersusun atas tiga atom oksigen yang melindungi kehidupan di Bumi.', noteEn: 'Built from three oxygen atoms protecting life from UV radiation.' },
  { id: 'nh3', mode: 'compound', badge: 'NH₃', promptId: 'Senyawa NH₃ bahan baku penting pupuk pertanian adalah...', promptEn: 'Compound NH₃ widely used to produce agricultural fertilizer is...', answerId: 'Amonia', answerEn: 'Ammonia', optionsId: ['Amonia', 'Asam Nitrat', 'Metana', 'Etanol'], optionsEn: ['Ammonia', 'Nitric Acid', 'Methane', 'Ethanol'], noteId: 'Disintesis dari gas nitrogen dan hidrogen melalui proses Haber-Bosch.', noteEn: 'Synthesized from nitrogen and hydrogen via the Haber-Bosch process.' },
  { id: 'ch4', mode: 'compound', badge: 'CH₄', promptId: 'Gas alam paling sederhana dengan rumus CH₄ adalah...', promptEn: 'The simplest hydrocarbon natural gas with formula CH₄ is...', answerId: 'Metana', answerEn: 'Methane', optionsId: ['Metana', 'Etana', 'Propana', 'Butana'], optionsEn: ['Methane', 'Ethane', 'Propane', 'Butane'], noteId: 'Terdiri dari 1 atom karbon dan 4 atom hidrogen.', noteEn: 'Consists of 1 carbon atom and 4 hydrogen atoms.' },
];

// ============================================================================
// 7. LAMPU LOGIKA (LIGHTS OUT 5x5 — GUARANTEED SOLVABLE LEVELS)
// ============================================================================
export const LIGHTS_SIZE = 5;

export function toggleLightsCross(grid: boolean[][], r: number, c: number): boolean[][] {
  const next = grid.map((row) => [...row]);
  const coords: [number, number][] = [
    [r, c],
    [r - 1, c],
    [r + 1, c],
    [r, c - 1],
    [r, c + 1],
  ];
  for (const [nr, nc] of coords) {
    if (nr >= 0 && nr < LIGHTS_SIZE && nc >= 0 && nc < LIGHTS_SIZE) {
      next[nr][nc] = !next[nr][nc];
    }
  }
  return next;
}

export function isLightsOutSolved(grid: boolean[][]): boolean {
  return grid.every((row) => row.every((cell) => !cell));
}

export const LIGHTS_OUT_SOLUTIONS: [number, number][][] = [
  [[2, 2]],
  [[1, 1], [3, 3]],
  [[0, 2], [2, 2], [4, 2]],
  [[1, 2], [2, 1], [2, 3], [3, 2]],
  [[0, 0], [0, 4], [4, 0], [4, 4]],
  [[0, 1], [2, 2], [3, 4], [4, 1]],
  [[0, 2], [1, 1], [1, 3], [3, 1], [3, 3]],
  [[0, 0], [1, 2], [2, 4], [3, 1], [4, 3]],
];

export function createLightsOutLevel(levelIndex: number): {
  grid: boolean[][];
  solutionClicks: [number, number][];
} {
  const solutionClicks =
    LIGHTS_OUT_SOLUTIONS[levelIndex % LIGHTS_OUT_SOLUTIONS.length];
  let grid: boolean[][] = Array.from({ length: LIGHTS_SIZE }, () =>
    Array<boolean>(LIGHTS_SIZE).fill(false)
  );
  for (const [r, c] of solutionClicks) {
    grid = toggleLightsCross(grid, r, c);
  }
  return { grid, solutionClicks };
}

// ============================================================================
// 8. KEDAI KOPI NUSANTARA TYCOON (14-Day Economy & Supply Chain Sim)
// ============================================================================
export type WeatherKind = 'sunny' | 'cloudy' | 'rainy' | 'festival';

export interface CoffeeTycoonState {
  day: number;
  maxDays: number;
  cash: number;
  beans: number; // 1 bean unit per cup
  milk: number; // 1 milk unit per cup
  sugar: number; // 1 gula aren unit per cup
  pricePerCup: number;
  reputation: number; // 0..100
  machineLevel: number; // 1..3 (increases max cups/day)
  promoLevel: number; // 0..2 (boosts demand)
  weather: WeatherKind;
  totalRevenue: number;
  totalCupsSold: number;
  history: {
    day: number;
    weather: WeatherKind;
    cupsSold: number;
    revenue: number;
    profit: number;
  }[];
  finished: boolean;
}

export function createCoffeeTycoonState(): CoffeeTycoonState {
  return {
    day: 1,
    maxDays: 14,
    cash: 250000, // Rp 250.000 modal awal
    beans: 20,
    milk: 20,
    sugar: 20,
    pricePerCup: 18000,
    reputation: 55,
    machineLevel: 1,
    promoLevel: 0,
    weather: 'sunny',
    totalRevenue: 0,
    totalCupsSold: 0,
    history: [],
    finished: false,
  };
}

export function nextWeatherForDay(day: number): WeatherKind {
  const cycle: WeatherKind[] = ['sunny', 'cloudy', 'rainy', 'sunny', 'festival', 'cloudy', 'rainy'];
  return cycle[day % cycle.length];
}

export function simulateCoffeeDay(state: CoffeeTycoonState): CoffeeTycoonState {
  if (state.finished) return state;

  const weatherMult: Record<WeatherKind, number> = {
    sunny: 1.05,
    cloudy: 1.15,
    rainy: 0.85,
    festival: 1.45,
  };

  // Price elasticity around Rp 18.000 sweet spot
  const priceFactor = Math.max(0.25, 1.45 - (state.pricePerCup - 12000) / 22000);
  const baseDemand = 14 + state.reputation * 0.24 + state.promoLevel * 7;
  const rawDemand = Math.round(baseDemand * weatherMult[state.weather] * priceFactor);

  const maxCapacity = 18 + state.machineLevel * 12;
  const stockLimit = Math.min(state.beans, state.milk, state.sugar);
  const cupsSold = Math.max(0, Math.min(rawDemand, maxCapacity, stockLimit));

  const revenue = cupsSold * state.pricePerCup;
  const dailyRent = 45000;
  const profit = revenue - dailyRent;

  // Reputation shifts based on stockout & fair pricing
  let repDelta = 0;
  if (cupsSold < rawDemand && stockLimit < rawDemand) repDelta -= 4;
  else if (cupsSold >= 12) repDelta += 4;
  if (state.pricePerCup > 28000) repDelta -= 3;
  else if (state.pricePerCup <= 18000 && cupsSold > 0) repDelta += 2;

  const nextReputation = Math.max(10, Math.min(100, state.reputation + repDelta));
  const nextCash = state.cash + profit;
  const nextDay = state.day + 1;
  const finished = state.day >= state.maxDays || nextCash < -100000;

  return {
    ...state,
    day: finished ? state.day : nextDay,
    cash: nextCash,
    beans: state.beans - cupsSold,
    milk: state.milk - cupsSold,
    sugar: state.sugar - cupsSold,
    reputation: nextReputation,
    weather: nextWeatherForDay(nextDay),
    totalRevenue: state.totalRevenue + revenue,
    totalCupsSold: state.totalCupsSold + cupsSold,
    history: [
      { day: state.day, weather: state.weather, cupsSold, revenue, profit },
      ...state.history,
    ].slice(0, 14),
    finished,
  };
}

// ============================================================================
// 9. GOMOKU 11x11 (FIVE-IN-A-ROW + THREAT-EVALUATING AI)
// ============================================================================
export const GOMOKU_SIZE = 11;
export type GomokuCell = 0 | 1 | 2; // 1 player (black), 2 bot (white)

export function createGomokuBoard(): GomokuCell[][] {
  return Array.from({ length: GOMOKU_SIZE }, () =>
    Array<GomokuCell>(GOMOKU_SIZE).fill(0)
  );
}

export function checkGomokuWinner(
  board: GomokuCell[][]
): { winner: 1 | 2 | 'draw' | null; line: [number, number][] } {
  const dirs: [number, number][] = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];
  let hasEmpty = false;
  for (let r = 0; r < GOMOKU_SIZE; r += 1) {
    for (let c = 0; c < GOMOKU_SIZE; c += 1) {
      const p = board[r][c];
      if (p === 0) {
        hasEmpty = true;
        continue;
      }
      for (const [dr, dc] of dirs) {
        const line: [number, number][] = [[r, c]];
        for (let k = 1; k < 5; k += 1) {
          const nr = r + dr * k;
          const nc = c + dc * k;
          if (
            nr >= 0 &&
            nr < GOMOKU_SIZE &&
            nc >= 0 &&
            nc < GOMOKU_SIZE &&
            board[nr][nc] === p
          ) {
            line.push([nr, nc]);
          } else {
            break;
          }
        }
        if (line.length === 5) return { winner: p, line };
      }
    }
  }
  return { winner: hasEmpty ? null : 'draw', line: [] };
}

function scoreGomokuPoint(board: GomokuCell[][], r: number, c: number, side: 1 | 2): number {
  const dirs: [number, number][] = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];
  let total = 0;
  for (const [dr, dc] of dirs) {
    let count = 1;
    let openEnds = 0;

    for (const sign of [-1, 1]) {
      let step = 1;
      while (step < 5) {
        const nr = r + dr * step * sign;
        const nc = c + dc * step * sign;
        if (nr < 0 || nr >= GOMOKU_SIZE || nc < 0 || nc >= GOMOKU_SIZE) break;
        if (board[nr][nc] === side) {
          count += 1;
          step += 1;
        } else {
          if (board[nr][nc] === 0) openEnds += 1;
          break;
        }
      }
    }

    if (count >= 5) total += 100000;
    else if (count === 4 && openEnds === 2) total += 12000;
    else if (count === 4 && openEnds === 1) total += 2500;
    else if (count === 3 && openEnds === 2) total += 1400;
    else if (count === 3 && openEnds === 1) total += 240;
    else if (count === 2 && openEnds === 2) total += 120;
    else if (count === 2 && openEnds === 1) total += 25;
  }
  return total;
}

export function chooseGomokuBotMove(board: GomokuCell[][]): [number, number] | null {
  let bestScore = -1;
  let bestMove: [number, number] | null = null;
  const center = Math.floor(GOMOKU_SIZE / 2);

  for (let r = 0; r < GOMOKU_SIZE; r += 1) {
    for (let c = 0; c < GOMOKU_SIZE; c += 1) {
      if (board[r][c] !== 0) continue;
      const attack = scoreGomokuPoint(board, r, c, 2);
      const defend = scoreGomokuPoint(board, r, c, 1);
      const centerBonus = Math.max(0, 10 - (Math.abs(r - center) + Math.abs(c - center)));
      const score = attack * 1.1 + defend * 1.05 + centerBonus;
      if (score > bestScore) {
        bestScore = score;
        bestMove = [r, c];
      }
    }
  }
  return bestMove;
}

// ============================================================================
// 10. PERANG ARMADA LAUT (BATTLESHIP 8x8 + HUNT-TARGET AI)
// ============================================================================
export const FLEET_SIZE = 8;
export const SHIP_SPECS = [
  { id: 'carrier', nameId: 'Kapal Induk', nameEn: 'Carrier', length: 4 },
  { id: 'destroyer', nameId: 'Perusak', nameEn: 'Destroyer', length: 3 },
  { id: 'submarine', nameId: 'Kapal Selam', nameEn: 'Submarine', length: 3 },
  { id: 'frigate', nameId: 'Fregat', nameEn: 'Frigate', length: 2 },
  { id: 'patrol', nameId: 'Patroli', nameEn: 'Patrol', length: 2 },
] as const;

export interface FleetBoard {
  ships: (string | null)[][]; // ship id or null
  shots: ('none' | 'miss' | 'hit')[][];
}

export function createRandomFleetBoard(seed = Date.now()): FleetBoard {
  const ships: (string | null)[][] = Array.from({ length: FLEET_SIZE }, () =>
    Array<string | null>(FLEET_SIZE).fill(null)
  );
  const shots: ('none' | 'miss' | 'hit')[][] = Array.from({ length: FLEET_SIZE }, () =>
    Array<'none' | 'miss' | 'hit'>(FLEET_SIZE).fill('none')
  );

  let s = seed >>> 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s;
  };

  for (const spec of SHIP_SPECS) {
    let placed = false;
    for (let attempt = 0; attempt < 200 && !placed; attempt += 1) {
      const horiz = rand() % 2 === 0;
      const r = rand() % (horiz ? FLEET_SIZE : FLEET_SIZE - spec.length + 1);
      const c = rand() % (horiz ? FLEET_SIZE - spec.length + 1 : FLEET_SIZE);

      let clear = true;
      for (let k = 0; k < spec.length; k += 1) {
        const nr = horiz ? r : r + k;
        const nc = horiz ? c + k : c;
        if (ships[nr][nc] !== null) {
          clear = false;
          break;
        }
      }
      if (clear) {
        for (let k = 0; k < spec.length; k += 1) {
          const nr = horiz ? r : r + k;
          const nc = horiz ? c + k : c;
          ships[nr][nc] = spec.id;
        }
        placed = true;
      }
    }
  }
  return { ships, shots };
}

export function fireFleetShot(
  board: FleetBoard,
  r: number,
  c: number
): { board: FleetBoard; result: 'hit' | 'miss' | 'invalid'; sunkShipId: string | null } {
  if (
    r < 0 ||
    r >= FLEET_SIZE ||
    c < 0 ||
    c >= FLEET_SIZE ||
    board.shots[r][c] !== 'none'
  ) {
    return { board, result: 'invalid', sunkShipId: null };
  }

  const nextShots = board.shots.map((row) => [...row]);
  const shipId = board.ships[r][c];
  nextShots[r][c] = shipId ? 'hit' : 'miss';

  let sunkShipId: string | null = null;
  if (shipId) {
    let remaining = 0;
    for (let rr = 0; rr < FLEET_SIZE; rr += 1) {
      for (let cc = 0; cc < FLEET_SIZE; cc += 1) {
        if (board.ships[rr][cc] === shipId && nextShots[rr][cc] !== 'hit') {
          remaining += 1;
        }
      }
    }
    if (remaining === 0) sunkShipId = shipId;
  }

  return {
    board: { ships: board.ships, shots: nextShots },
    result: shipId ? 'hit' : 'miss',
    sunkShipId,
  };
}

export function isFleetDefeated(board: FleetBoard): boolean {
  for (let r = 0; r < FLEET_SIZE; r += 1) {
    for (let c = 0; c < FLEET_SIZE; c += 1) {
      if (board.ships[r][c] !== null && board.shots[r][c] !== 'hit') {
        return false;
      }
    }
  }
  return true;
}

export function chooseBattleshipBotTarget(board: FleetBoard, seed = Date.now()): [number, number] | null {
  // Target mode: seek orthogonally adjacent unshot cells around existing unsunk hits
  const hitNeighbors: [number, number][] = [];
  const dirs: [number, number][] = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];
  for (let r = 0; r < FLEET_SIZE; r += 1) {
    for (let c = 0; c < FLEET_SIZE; c += 1) {
      if (board.shots[r][c] === 'hit') {
        for (const [dr, dc] of dirs) {
          const nr = r + dr;
          const nc = c + dc;
          if (
            nr >= 0 &&
            nr < FLEET_SIZE &&
            nc >= 0 &&
            nc < FLEET_SIZE &&
            board.shots[nr][nc] === 'none'
          ) {
            hitNeighbors.push([nr, nc]);
          }
        }
      }
    }
  }
  if (hitNeighbors.length > 0) {
    return hitNeighbors[Math.abs(seed) % hitNeighbors.length];
  }

  // Hunt mode: prefer checkerboard parity cells first for optimal ship coverage
  const checkerboard: [number, number][] = [];
  const fallback: [number, number][] = [];
  for (let r = 0; r < FLEET_SIZE; r += 1) {
    for (let c = 0; c < FLEET_SIZE; c += 1) {
      if (board.shots[r][c] === 'none') {
        if ((r + c) % 2 === 0) checkerboard.push([r, c]);
        else fallback.push([r, c]);
      }
    }
  }
  const pool = checkerboard.length > 0 ? checkerboard : fallback;
  if (pool.length === 0) return null;
  return pool[Math.abs(seed) % pool.length];
}

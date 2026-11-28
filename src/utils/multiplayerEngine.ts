/**
 * Pure, server-authoritative multiplayer room engine & deterministic game rules
 * shared between the WebSocket server (server.ts) and client-side games:
 * 1. Silang Bulat Duel (Tic-Tac-Toe 3x3 & 5x5) — Online 2P / Local 2P / vs Bot
 * 2. Titik & Kotak Taktis (Dots & Boxes 4x4 boxes) — Online 2P / Local 2P / vs Bot
 * 3. Tenis Neon 2P (Pong Duel) — Online 2P / Local 2P / vs Bot
 * 4. Adu Hitung Cepat 2P (Math Duel Sprint) — Online 2P / Local 2P / vs Bot
 * 5. Ular Tangga Nusantara (1-100 Board) — Online 2P / Local 2P / vs Bot
 * 6. Ludo Mini Nusantara (28-tile Race) — Online 2P / Local 2P / vs Bot
 * 7. Penjinak Labirin Bom (Bomber Maze Helpers) — Solo Complex Action
 */

import {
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
} from './tripleModeEngines';
import {
  applyBastionAction,
  applyFalakAnswer,
  applyFiveTomePlay,
  applyFiveTongueAnswer,
  applyGamelanEchoSubmit,
  applyGoldenScaleAction,
  applyHarborBazaarAction,
  applyLanternClaim,
  applyMosaicPlacement,
  applySilkCaravanMove,
  applyTwoSeasVote,
  createDesertBastionState,
  createFalakQuizState,
  createFiveTomeDeckState,
  createFiveTongueBridgeState,
  createGamelanOudState,
  createGoldenScaleState,
  createHarborBazaarState,
  createLanternDashState,
  createMosaicBatikState,
  createSilkCaravanState,
  createTwoSeasChronicleState,
  type BastionCommand,
  type BazaarActionCmd,
  type CourtyardMotif,
  type DesertBastionState,
  type FalakQuizState,
  type FiveTomeDeckState,
  type FiveTongueBridgeState,
  type GamelanOudState,
  type GoldenScaleState,
  type HarborBazaarState,
  type LanternDashState,
  type MosaicBatikState,
  type SilkCaravanState,
  type TwoSeasChronicleState,
} from './culturalTripleEngines';
import {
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
} from './culturalWave2Engines';

export * from './tripleModeEngines';
export * from './culturalTripleEngines';
export * from './culturalWave2Engines';

export type MultiplayerGameType =
  | 'tic-tac-toe-duel'
  | 'dots-and-boxes'
  | 'duel-pong-neon'
  | 'math-duel-arena'
  | 'ular-tangga-nusantara'
  | 'ludo-mini-nusantara'
  | 'undercover-kata-rahasia'
  | 'kuis-pesta-pertempuran'
  | 'balap-ketik-cepat'
  | 'tank-taktis-pvp'
  | 'rebutan-kubah-neon'
  | 'duel-meriam-artileri'
  | 'heksagon-penakluk'
  | 'perang-kartu-tinggi'
  | 'duel-geografi-nusantara'
  | 'pancing-laguna-santai'
  | 'kode-rahasia-master'
  | 'rantai-kata-duel'
  | 'duel-memori-pasangan'
  | 'bursa-rempah-niaga'
  | 'sidang-dewan-kerajaan'
  | 'lentera-kilat'
  | 'benteng-gurun-badai'
  | 'kafilah-jalur-sutra'
  | 'dek-hikayat-elemen'
  | 'bintang-ilmu-falak'
  | 'taman-mozaik-batik'
  | 'neraca-timbangan-emas'
  | 'jembatan-lima-bahasa'
  | 'pola-gamelan-oud'
  | 'bandar-rempah-kopi'
  | 'hikayat-dua-samudra'
  | 'layang-angin-senja'
  | 'panah-surya-oasis'
  | 'kapal-pinisi-badai'
  | 'catur-benteng-keraton'
  | 'kartu-sultan-pasar'
  | 'domino-bintang-lima'
  | 'jelajah-herbal-rempah'
  | 'hitung-hisab-kilat'
  | 'racik-teh-rempah'
  | 'kolam-koi-teratai'
  | 'gerbang-sandi-astrolab'
  | 'labirin-cahaya-cermin'
  | 'peribahasa-lima-basa'
  | 'susun-aksara-pasar'
  | 'pasangan-motif-tenun'
  | 'jejak-bintang-pelaut'
  | 'kebun-kurma-cengkeh'
  | 'bengkel-batik-keramik'
  | 'musafir-seribu-kota'
  | 'sidang-penjaga-pustaka'
  | 'community-custom';

export type PlayerSeat = 1 | 2;
export type RoomSeat = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export type RoomAuthMode = 'sso' | 'access_code';

export const MULTIPLAYER_GAME_CONFIG: Record<
  MultiplayerGameType,
  { minPlayers: number; maxPlayers: number; labelId: string; labelEn: string }
> = {
  'tic-tac-toe-duel': { minPlayers: 2, maxPlayers: 2, labelId: '2 Pemain PvP', labelEn: '2P PvP' },
  'dots-and-boxes': { minPlayers: 2, maxPlayers: 2, labelId: '2 Pemain PvP', labelEn: '2P PvP' },
  'duel-pong-neon': { minPlayers: 2, maxPlayers: 2, labelId: '2 Pemain PvP', labelEn: '2P PvP' },
  'math-duel-arena': { minPlayers: 2, maxPlayers: 2, labelId: '2 Pemain PvP', labelEn: '2P PvP' },
  'ular-tangga-nusantara': { minPlayers: 2, maxPlayers: 2, labelId: '2 Pemain PvP', labelEn: '2P PvP' },
  'ludo-mini-nusantara': { minPlayers: 2, maxPlayers: 2, labelId: '2 Pemain PvP', labelEn: '2P PvP' },
  'undercover-kata-rahasia': {
    minPlayers: 2,
    maxPlayers: 8,
    labelId: '3–8 Pemain Party',
    labelEn: '3–8P Party',
  },
  'kuis-pesta-pertempuran': {
    minPlayers: 2,
    maxPlayers: 8,
    labelId: '2–8 Pemain Party',
    labelEn: '2–8P Party',
  },
  'balap-ketik-cepat': {
    minPlayers: 2,
    maxPlayers: 6,
    labelId: '2–6 Pemain Arena',
    labelEn: '2–6P Arena',
  },
  'tank-taktis-pvp': {
    minPlayers: 2,
    maxPlayers: 4,
    labelId: '2–4 Pemain PvP',
    labelEn: '2–4P PvP',
  },
  'rebutan-kubah-neon': {
    minPlayers: 2,
    maxPlayers: 4,
    labelId: '2–4 Pemain Arena',
    labelEn: '2–4P Arena',
  },
  'duel-meriam-artileri': {
    minPlayers: 2,
    maxPlayers: 4,
    labelId: '2–4 Pemain PvP',
    labelEn: '2–4P PvP',
  },
  'heksagon-penakluk': {
    minPlayers: 2,
    maxPlayers: 4,
    labelId: '2–4 Pemain Taktis',
    labelEn: '2–4P Tactical',
  },
  'perang-kartu-tinggi': {
    minPlayers: 2,
    maxPlayers: 4,
    labelId: '2–4 Pemain Dek',
    labelEn: '2–4P Cards',
  },
  'duel-geografi-nusantara': {
    minPlayers: 2,
    maxPlayers: 6,
    labelId: '2–6 Pemain Kuis',
    labelEn: '2–6P Quiz',
  },
  'pancing-laguna-santai': {
    minPlayers: 2,
    maxPlayers: 6,
    labelId: '2–6 Pemain Santai',
    labelEn: '2–6P Derby',
  },
  'kode-rahasia-master': {
    minPlayers: 2,
    maxPlayers: 4,
    labelId: '2–4 Pemain Logika',
    labelEn: '2–4P Logic',
  },
  'rantai-kata-duel': {
    minPlayers: 2,
    maxPlayers: 6,
    labelId: '2–6 Pemain Kata',
    labelEn: '2–6P Word Chain',
  },
  'duel-memori-pasangan': {
    minPlayers: 2,
    maxPlayers: 4,
    labelId: '2–4 Pemain Memori',
    labelEn: '2–4P Memory',
  },
  'bursa-rempah-niaga': {
    minPlayers: 2,
    maxPlayers: 6,
    labelId: '2–6 Pemain Niaga',
    labelEn: '2–6P Tycoon',
  },
  'sidang-dewan-kerajaan': {
    minPlayers: 2,
    maxPlayers: 8,
    labelId: '2–8 Pemain Dewan',
    labelEn: '2–8P Council',
  },
  'lentera-kilat': {
    minPlayers: 2,
    maxPlayers: 4,
    labelId: '2–4 Pemain Lentera',
    labelEn: '2–4P Reflex',
  },
  'benteng-gurun-badai': {
    minPlayers: 2,
    maxPlayers: 4,
    labelId: '2–4 Pemain Benteng',
    labelEn: '2–4P Clash',
  },
  'kafilah-jalur-sutra': {
    minPlayers: 2,
    maxPlayers: 4,
    labelId: '2–4 Pemain Kafilah',
    labelEn: '2–4P Caravan',
  },
  'dek-hikayat-elemen': {
    minPlayers: 2,
    maxPlayers: 4,
    labelId: '2–4 Pemain Kartu',
    labelEn: '2–4P Tricks',
  },
  'bintang-ilmu-falak': {
    minPlayers: 2,
    maxPlayers: 6,
    labelId: '2–6 Pemain Falak',
    labelEn: '2–6P Falak',
  },
  'taman-mozaik-batik': {
    minPlayers: 2,
    maxPlayers: 4,
    labelId: '2–4 Pemain Mozaik',
    labelEn: '2–4P Mosaic',
  },
  'neraca-timbangan-emas': {
    minPlayers: 2,
    maxPlayers: 4,
    labelId: '2–4 Pemain Neraca',
    labelEn: '2–4P Logic',
  },
  'jembatan-lima-bahasa': {
    minPlayers: 2,
    maxPlayers: 6,
    labelId: '2–6 Pemain 5 Bahasa',
    labelEn: '2–6P 5-Lang',
  },
  'pola-gamelan-oud': {
    minPlayers: 2,
    maxPlayers: 4,
    labelId: '2–4 Pemain Melodi',
    labelEn: '2–4P Melody',
  },
  'bandar-rempah-kopi': {
    minPlayers: 2,
    maxPlayers: 6,
    labelId: '2–6 Pemain Bandar',
    labelEn: '2–6P Bazaar',
  },
  'hikayat-dua-samudra': {
    minPlayers: 2,
    maxPlayers: 8,
    labelId: '2–8 Pemain Utusan',
    labelEn: '2–8P Chronicle',
  },
  'layang-angin-senja': {
    minPlayers: 2,
    maxPlayers: 4,
    labelId: '2–4 Pemain Layang',
    labelEn: '2–4P Kite Dash',
  },
  'panah-surya-oasis': {
    minPlayers: 2,
    maxPlayers: 4,
    labelId: '2–4 Pemain Panah',
    labelEn: '2–4P Archery',
  },
  'kapal-pinisi-badai': {
    minPlayers: 2,
    maxPlayers: 4,
    labelId: '2–4 Pemain Pinisi',
    labelEn: '2–4P Armada',
  },
  'catur-benteng-keraton': {
    minPlayers: 2,
    maxPlayers: 4,
    labelId: '2–4 Pemain Keraton',
    labelEn: '2–4P Palace',
  },
  'kartu-sultan-pasar': {
    minPlayers: 2,
    maxPlayers: 4,
    labelId: '2–4 Pemain Lelang',
    labelEn: '2–4P Auction',
  },
  'domino-bintang-lima': {
    minPlayers: 2,
    maxPlayers: 4,
    labelId: '2–4 Pemain Domino',
    labelEn: '2–4P Dominoes',
  },
  'jelajah-herbal-rempah': {
    minPlayers: 2,
    maxPlayers: 6,
    labelId: '2–6 Pemain Rempah',
    labelEn: '2–6P Botanical',
  },
  'hitung-hisab-kilat': {
    minPlayers: 2,
    maxPlayers: 6,
    labelId: '2–6 Pemain Hisab',
    labelEn: '2–6P Al-Jabr',
  },
  'racik-teh-rempah': {
    minPlayers: 2,
    maxPlayers: 4,
    labelId: '2–4 Pemain Kedai',
    labelEn: '2–4P Tea House',
  },
  'kolam-koi-teratai': {
    minPlayers: 2,
    maxPlayers: 4,
    labelId: '2–4 Pemain Kolam',
    labelEn: '2–4P Zen Pond',
  },
  'gerbang-sandi-astrolab': {
    minPlayers: 2,
    maxPlayers: 4,
    labelId: '2–4 Pemain Astrolab',
    labelEn: '2–4P Astrolabe',
  },
  'labirin-cahaya-cermin': {
    minPlayers: 2,
    maxPlayers: 4,
    labelId: '2–4 Pemain Cermin',
    labelEn: '2–4P Mirrors',
  },
  'peribahasa-lima-basa': {
    minPlayers: 2,
    maxPlayers: 6,
    labelId: '2–6 Pemain Peribahasa',
    labelEn: '2–6P Proverbs',
  },
  'susun-aksara-pasar': {
    minPlayers: 2,
    maxPlayers: 6,
    labelId: '2–6 Pemain Anagram',
    labelEn: '2–6P Anagrams',
  },
  'pasangan-motif-tenun': {
    minPlayers: 2,
    maxPlayers: 4,
    labelId: '2–4 Pemain Tenun',
    labelEn: '2–4P Motifs',
  },
  'jejak-bintang-pelaut': {
    minPlayers: 2,
    maxPlayers: 4,
    labelId: '2–4 Pemain Bintang',
    labelEn: '2–4P Stars',
  },
  'kebun-kurma-cengkeh': {
    minPlayers: 2,
    maxPlayers: 6,
    labelId: '2–6 Pemain Kebun',
    labelEn: '2–6P Orchard',
  },
  'bengkel-batik-keramik': {
    minPlayers: 2,
    maxPlayers: 6,
    labelId: '2–6 Pemain Sanggar',
    labelEn: '2–6P Atelier',
  },
  'musafir-seribu-kota': {
    minPlayers: 2,
    maxPlayers: 8,
    labelId: '2–8 Pemain Musafir',
    labelEn: '2–8P Caravan',
  },
  'sidang-penjaga-pustaka': {
    minPlayers: 2,
    maxPlayers: 8,
    labelId: '2–8 Pemain Pustaka',
    labelEn: '2–8P Library',
  },
  'community-custom': {
    minPlayers: 2,
    maxPlayers: 8,
    labelId: '2–8 Pemain Komunitas',
    labelEn: '2–8P Community',
  },
};

export const ALLOWED_MULTIPLAYER_GAMES = new Set<MultiplayerGameType>(
  Object.keys(MULTIPLAYER_GAME_CONFIG) as MultiplayerGameType[]
);

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateRoomCode(rng: () => number = Math.random): string {
  let code = '';
  for (let i = 0; i < 6; i += 1) {
    code += ROOM_CODE_ALPHABET[Math.floor(rng() * ROOM_CODE_ALPHABET.length)];
  }
  return code;
}

export function normalizeRoomCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);
}

// ============================================================================
// 1. TIC-TAC-TOE DUEL (3x3 Classic & 5x5 Connect-4)
// ============================================================================
export interface TttState {
  size: 3 | 5;
  winLen: 3 | 4;
  board: (0 | 1 | 2)[];
  turn: PlayerSeat;
  winner: 1 | 2 | 'draw' | null;
  winLine: number[];
  moves: number;
}

export function createTttState(size: 3 | 5 = 3): TttState {
  return {
    size,
    winLen: size === 3 ? 3 : 4,
    board: Array<0 | 1 | 2>(size * size).fill(0),
    turn: 1,
    winner: null,
    winLine: [],
    moves: 0,
  };
}

export function evaluateTttWinner(
  board: (0 | 1 | 2)[],
  size: 3 | 5,
  winLen: 3 | 4
): { winner: 1 | 2 | 'draw' | null; winLine: number[] } {
  const dirs: [number, number][] = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const p = board[r * size + c];
      if (p === 0) continue;
      for (const [dr, dc] of dirs) {
        const line: number[] = [r * size + c];
        for (let k = 1; k < winLen; k += 1) {
          const nr = r + dr * k;
          const nc = c + dc * k;
          if (nr >= 0 && nr < size && nc >= 0 && nc < size && board[nr * size + nc] === p) {
            line.push(nr * size + nc);
          } else {
            break;
          }
        }
        if (line.length === winLen) {
          return { winner: p, winLine: line };
        }
      }
    }
  }
  const full = board.every((cell) => cell !== 0);
  return { winner: full ? 'draw' : null, winLine: [] };
}

export function applyTttMove(state: TttState, index: number, seat: PlayerSeat): TttState | null {
  if (state.winner !== null) return null;
  if (state.turn !== seat) return null;
  if (index < 0 || index >= state.board.length || state.board[index] !== 0) return null;

  const nextBoard = [...state.board];
  nextBoard[index] = seat;
  const check = evaluateTttWinner(nextBoard, state.size, state.winLen);
  return {
    ...state,
    board: nextBoard,
    turn: seat === 1 ? 2 : 1,
    winner: check.winner,
    winLine: check.winLine,
    moves: state.moves + 1,
  };
}

function minimaxTtt3(board: (0 | 1 | 2)[], isMax: boolean, depth: number): number {
  const res = evaluateTttWinner(board, 3, 3);
  if (res.winner === 2) return 10 - depth;
  if (res.winner === 1) return depth - 10;
  if (res.winner === 'draw') return 0;

  let best = isMax ? -Infinity : Infinity;
  for (let i = 0; i < 9; i += 1) {
    if (board[i] !== 0) continue;
    board[i] = isMax ? 2 : 1;
    const score = minimaxTtt3(board, !isMax, depth + 1);
    board[i] = 0;
    best = isMax ? Math.max(best, score) : Math.min(best, score);
  }
  return best;
}

export function chooseTttBotMove(state: TttState): number | null {
  if (state.winner !== null) return null;
  const empty: number[] = [];
  for (let i = 0; i < state.board.length; i += 1) {
    if (state.board[i] === 0) empty.push(i);
  }
  if (empty.length === 0) return null;

  if (state.size === 3) {
    let bestIdx = empty[0];
    let bestScore = -Infinity;
    const clone = [...state.board];
    for (const idx of empty) {
      clone[idx] = 2;
      const sc = minimaxTtt3(clone, false, 0);
      clone[idx] = 0;
      if (sc > bestScore) {
        bestScore = sc;
        bestIdx = idx;
      }
    }
    return bestIdx;
  }

  // 5x5 tactical heuristic: win immediately -> block immediate win -> center bias
  for (const idx of empty) {
    const test = [...state.board];
    test[idx] = 2;
    if (evaluateTttWinner(test, 5, 4).winner === 2) return idx;
  }
  for (const idx of empty) {
    const test = [...state.board];
    test[idx] = 1;
    if (evaluateTttWinner(test, 5, 4).winner === 1) return idx;
  }
  const center = 12;
  if (state.board[center] === 0) return center;
  empty.sort((a, b) => {
    const da = Math.abs(Math.floor(a / 5) - 2) + Math.abs((a % 5) - 2);
    const db = Math.abs(Math.floor(b / 5) - 2) + Math.abs((b % 5) - 2);
    return da - db;
  });
  return empty[0];
}

// ============================================================================
// 2. DOTS & BOXES (4x4 Boxes = 5x5 Dots)
// ============================================================================
export const DB_BOXES = 4; // 4x4 = 16 boxes

export interface DotsBoxesState {
  /** 5 rows x 4 cols of horizontal edges */
  hEdges: (0 | 1 | 2)[][];
  /** 4 rows x 5 cols of vertical edges */
  vEdges: (0 | 1 | 2)[][];
  /** 4 rows x 4 cols box owner */
  boxes: (0 | 1 | 2)[][];
  scores: { 1: number; 2: number };
  turn: PlayerSeat;
  winner: 1 | 2 | 'draw' | null;
  lastEdge: { kind: 'h' | 'v'; r: number; c: number } | null;
}

export function createDotsBoxesState(): DotsBoxesState {
  return {
    hEdges: Array.from({ length: DB_BOXES + 1 }, () => Array<0 | 1 | 2>(DB_BOXES).fill(0)),
    vEdges: Array.from({ length: DB_BOXES }, () => Array<0 | 1 | 2>(DB_BOXES + 1).fill(0)),
    boxes: Array.from({ length: DB_BOXES }, () => Array<0 | 1 | 2>(DB_BOXES).fill(0)),
    scores: { 1: 0, 2: 0 },
    turn: 1,
    winner: null,
    lastEdge: null,
  };
}

function countBoxSides(
  hEdges: (0 | 1 | 2)[][],
  vEdges: (0 | 1 | 2)[][],
  r: number,
  c: number
): number {
  let count = 0;
  if (hEdges[r][c] !== 0) count += 1;
  if (hEdges[r + 1][c] !== 0) count += 1;
  if (vEdges[r][c] !== 0) count += 1;
  if (vEdges[r][c + 1] !== 0) count += 1;
  return count;
}

export function applyDotsBoxesEdge(
  state: DotsBoxesState,
  kind: 'h' | 'v',
  r: number,
  c: number,
  seat: PlayerSeat
): DotsBoxesState | null {
  if (state.winner !== null || state.turn !== seat) return null;
  if (kind === 'h') {
    if (r < 0 || r > DB_BOXES || c < 0 || c >= DB_BOXES || state.hEdges[r][c] !== 0) return null;
  } else {
    if (r < 0 || r >= DB_BOXES || c < 0 || c > DB_BOXES || state.vEdges[r][c] !== 0) return null;
  }

  const hEdges = state.hEdges.map((row) => [...row]);
  const vEdges = state.vEdges.map((row) => [...row]);
  const boxes = state.boxes.map((row) => [...row]);
  const scores = { ...state.scores };

  if (kind === 'h') hEdges[r][c] = seat;
  else vEdges[r][c] = seat;

  let completed = 0;
  for (let br = 0; br < DB_BOXES; br += 1) {
    for (let bc = 0; bc < DB_BOXES; bc += 1) {
      if (boxes[br][bc] === 0 && countBoxSides(hEdges, vEdges, br, bc) === 4) {
        boxes[br][bc] = seat;
        scores[seat] += 1;
        completed += 1;
      }
    }
  }

  const totalOwned = scores[1] + scores[2];
  let winner: 1 | 2 | 'draw' | null = null;
  if (totalOwned >= DB_BOXES * DB_BOXES) {
    winner = scores[1] > scores[2] ? 1 : scores[2] > scores[1] ? 2 : 'draw';
  }

  return {
    hEdges,
    vEdges,
    boxes,
    scores,
    // Completing at least 1 box grants an extra turn
    turn: completed > 0 ? seat : seat === 1 ? 2 : 1,
    winner,
    lastEdge: { kind, r, c },
  };
}

export function chooseDotsBoxesBotMove(
  state: DotsBoxesState
): { kind: 'h' | 'v'; r: number; c: number } | null {
  if (state.winner !== null) return null;
  const moves: { kind: 'h' | 'v'; r: number; c: number }[] = [];
  for (let r = 0; r <= DB_BOXES; r += 1) {
    for (let c = 0; c < DB_BOXES; c += 1) {
      if (state.hEdges[r][c] === 0) moves.push({ kind: 'h', r, c });
    }
  }
  for (let r = 0; r < DB_BOXES; r += 1) {
    for (let c = 0; c <= DB_BOXES; c += 1) {
      if (state.vEdges[r][c] === 0) moves.push({ kind: 'v', r, c });
    }
  }
  if (moves.length === 0) return null;

  // Priority 1: Take any edge that completes a box immediately
  for (const m of moves) {
    const next = applyDotsBoxesEdge({ ...state, turn: 2 }, m.kind, m.r, m.c, 2);
    if (next && next.scores[2] > state.scores[2]) return m;
  }

  // Priority 2: Pick an edge that does NOT leave any box with 3 sides
  const safeMoves = moves.filter((m) => {
    const hCopy = state.hEdges.map((row) => [...row]);
    const vCopy = state.vEdges.map((row) => [...row]);
    if (m.kind === 'h') hCopy[m.r][m.c] = 2;
    else vCopy[m.r][m.c] = 2;
    for (let br = 0; br < DB_BOXES; br += 1) {
      for (let bc = 0; bc < DB_BOXES; bc += 1) {
        if (state.boxes[br][bc] === 0 && countBoxSides(hCopy, vCopy, br, bc) === 3) {
          return false;
        }
      }
    }
    return true;
  });

  if (safeMoves.length > 0) {
    return safeMoves[Math.floor(safeMoves.length / 2)];
  }
  return moves[0];
}

// ============================================================================
// 3. MATH DUEL ARENA (Shared Deterministic Equation Race to Target Score)
// ============================================================================
export interface MathDuelQuestion {
  prompt: string;
  answer: number;
  options: number[];
}

export interface MathDuelState {
  seed: number;
  target: number;
  scores: { 1: number; 2: number };
  questionIndex: { 1: number; 2: number };
  winner: 1 | 2 | null;
}

export function generateMathDuelQuestion(seed: number, index: number): MathDuelQuestion {
  let s = ((seed + index * 7919) * 1664525 + 1013904223) >>> 0;
  const nextRand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s;
  };

  const opIdx = nextRand() % 3; // +, -, *
  let a = 0;
  let b = 0;
  let answer = 0;
  let prompt = '';

  if (opIdx === 0) {
    a = 6 + (nextRand() % 28);
    b = 4 + (nextRand() % 24);
    answer = a + b;
    prompt = `${a} + ${b}`;
  } else if (opIdx === 1) {
    a = 15 + (nextRand() % 35);
    b = 3 + (nextRand() % (a - 2));
    answer = a - b;
    prompt = `${a} − ${b}`;
  } else {
    a = 2 + (nextRand() % 11);
    b = 2 + (nextRand() % 9);
    answer = a * b;
    prompt = `${a} × ${b}`;
  }

  const opts = new Set<number>([answer]);
  const offsets = [-6, -4, -3, -2, -1, 1, 2, 3, 4, 6, 8];
  let guard = 0;
  while (opts.size < 4 && guard < 40) {
    guard += 1;
    const cand = answer + offsets[nextRand() % offsets.length];
    if (cand >= 0) opts.add(cand);
  }
  const list = Array.from(opts);
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = nextRand() % (i + 1);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return { prompt, answer, options: list };
}

export function createMathDuelState(seed = Date.now(), target = 10): MathDuelState {
  return {
    seed: seed >>> 0,
    target,
    scores: { 1: 0, 2: 0 },
    questionIndex: { 1: 0, 2: 0 },
    winner: null,
  };
}

export function applyMathDuelAnswer(
  state: MathDuelState,
  seat: PlayerSeat,
  chosenValue: number
): { state: MathDuelState; correct: boolean } {
  if (state.winner !== null) return { state, correct: false };
  const q = generateMathDuelQuestion(state.seed, state.questionIndex[seat]);
  const correct = chosenValue === q.answer;
  const nextScores = { ...state.scores };
  const nextIndex = { ...state.questionIndex };
  nextIndex[seat] += 1;
  if (correct) nextScores[seat] += 1;
  else nextScores[seat] = Math.max(0, nextScores[seat] - 1);

  const winner: 1 | 2 | null = nextScores[seat] >= state.target ? seat : null;
  return {
    correct,
    state: {
      ...state,
      scores: nextScores,
      questionIndex: nextIndex,
      winner,
    },
  };
}

// ============================================================================
// 4. ULAR TANGGA NUSANTARA (1-100 Classic Board)
// ============================================================================
export const SNAKES_AND_LADDERS_MAP: Record<number, number> = {
  // Ladders (Tangga)
  4: 25,
  13: 46,
  33: 49,
  42: 63,
  50: 69,
  62: 81,
  74: 92,
  // Snakes (Ular)
  27: 5,
  40: 3,
  43: 18,
  54: 31,
  66: 45,
  76: 58,
  89: 53,
  97: 78,
};

export interface SnakesLaddersState {
  positions: { 1: number; 2: number };
  turn: PlayerSeat;
  lastDice: number | null;
  lastActor: PlayerSeat | null;
  lastEvent: 'normal' | 'ladder' | 'snake' | 'bonus6' | 'win' | null;
  winner: 1 | 2 | null;
  turnsPlayed: number;
}

export function createSnakesLaddersState(): SnakesLaddersState {
  return {
    positions: { 1: 1, 2: 1 },
    turn: 1,
    lastDice: null,
    lastActor: null,
    lastEvent: null,
    winner: null,
    turnsPlayed: 0,
  };
}

export function rollSnakesLaddersTurn(
  state: SnakesLaddersState,
  seat: PlayerSeat,
  forcedDice?: number
): SnakesLaddersState | null {
  if (state.winner !== null || state.turn !== seat) return null;
  const dice =
    typeof forcedDice === 'number' && forcedDice >= 1 && forcedDice <= 6
      ? forcedDice
      : Math.floor(Math.random() * 6) + 1;

  let nextPos = state.positions[seat] + dice;
  if (nextPos > 100) {
    // Bounce back from 100
    nextPos = 100 - (nextPos - 100);
  }

  let lastEvent: SnakesLaddersState['lastEvent'] = 'normal';
  const mapped = SNAKES_AND_LADDERS_MAP[nextPos];
  if (mapped !== undefined) {
    lastEvent = mapped > nextPos ? 'ladder' : 'snake';
    nextPos = mapped;
  }

  const positions = { ...state.positions, [seat]: nextPos };
  const winner: 1 | 2 | null = nextPos === 100 ? seat : null;
  if (winner) {
    lastEvent = 'win';
  } else if (dice === 6 && lastEvent === 'normal') {
    lastEvent = 'bonus6';
  }

  return {
    positions,
    turn: winner ? seat : dice === 6 ? seat : seat === 1 ? 2 : 1,
    lastDice: dice,
    lastActor: seat,
    lastEvent,
    winner,
    turnsPlayed: state.turnsPlayed + 1,
  };
}

// ============================================================================
// 5. LUDO MINI NUSANTARA (28-Tile Loop + 4-Tile Home Stretch, 2 Tokens/Player)
// ============================================================================
// Progress per token: -1 = base, 0..27 = main loop offset from player's start, 28..31 = finish stretch (31 = HOME!)
export const LUDO_TRACK_LEN = 28;
export const LUDO_FINISH_POS = 31;
export const LUDO_SAFE_GLOBAL_INDICES = new Set([0, 7, 14, 21]);

export interface LudoMiniState {
  tokens: { 1: [number, number]; 2: [number, number] };
  turn: PlayerSeat;
  dice: number | null;
  phase: 'roll' | 'choose';
  winner: 1 | 2 | null;
  lastNote: string;
}

export function createLudoMiniState(): LudoMiniState {
  return {
    tokens: { 1: [-1, -1], 2: [-1, -1] },
    turn: 1,
    dice: null,
    phase: 'roll',
    winner: null,
    lastNote: '',
  };
}

export function ludoGlobalTile(seat: PlayerSeat, progress: number): number | null {
  if (progress < 0 || progress >= LUDO_TRACK_LEN) return null;
  const offset = seat === 1 ? 0 : 14;
  return (offset + progress) % LUDO_TRACK_LEN;
}

export function getLudoLegalTokenIndices(
  state: LudoMiniState,
  seat: PlayerSeat,
  dice: number
): number[] {
  const list: number[] = [];
  const arr = state.tokens[seat];
  for (let i = 0; i < arr.length; i += 1) {
    const pos = arr[i];
    if (pos === -1) {
      if (dice === 6) list.push(i);
    } else if (pos < LUDO_FINISH_POS && pos + dice <= LUDO_FINISH_POS) {
      list.push(i);
    }
  }
  return list;
}

export function rollLudoDice(
  state: LudoMiniState,
  seat: PlayerSeat,
  forcedDice?: number
): LudoMiniState | null {
  if (state.winner !== null || state.turn !== seat || state.phase !== 'roll') return null;
  const dice =
    typeof forcedDice === 'number' && forcedDice >= 1 && forcedDice <= 6
      ? forcedDice
      : Math.floor(Math.random() * 6) + 1;
  const legal = getLudoLegalTokenIndices(state, seat, dice);
  if (legal.length === 0) {
    return {
      ...state,
      dice,
      phase: 'roll',
      turn: seat === 1 ? 2 : 1,
      lastNote: `P${seat} roll ${dice} (skip)`,
    };
  }
  return {
    ...state,
    dice,
    phase: 'choose',
    lastNote: `P${seat} roll ${dice}`,
  };
}

export function applyLudoTokenMove(
  state: LudoMiniState,
  seat: PlayerSeat,
  tokenIdx: number
): LudoMiniState | null {
  if (state.winner !== null || state.turn !== seat || state.phase !== 'choose' || !state.dice) {
    return null;
  }
  const legal = getLudoLegalTokenIndices(state, seat, state.dice);
  if (!legal.includes(tokenIdx)) return null;

  const nextTokens: { 1: [number, number]; 2: [number, number] } = {
    1: [...state.tokens[1]] as [number, number],
    2: [...state.tokens[2]] as [number, number],
  };

  const cur = nextTokens[seat][tokenIdx];
  const nextPos = cur === -1 ? 0 : cur + state.dice;
  nextTokens[seat][tokenIdx] = nextPos;

  // Capture opponent token if landing on non-safe shared track tile
  let captured = false;
  const myGlobal = ludoGlobalTile(seat, nextPos);
  const opp: PlayerSeat = seat === 1 ? 2 : 1;
  if (myGlobal !== null && !LUDO_SAFE_GLOBAL_INDICES.has(myGlobal)) {
    for (let j = 0; j < 2; j += 1) {
      const oppGlobal = ludoGlobalTile(opp, nextTokens[opp][j]);
      if (oppGlobal !== null && oppGlobal === myGlobal) {
        nextTokens[opp][j] = -1;
        captured = true;
      }
    }
  }

  const allHome = nextTokens[seat].every((p) => p === LUDO_FINISH_POS);
  const winner: 1 | 2 | null = allHome ? seat : null;
  const bonusTurn = state.dice === 6 || captured || nextPos === LUDO_FINISH_POS;

  return {
    tokens: nextTokens,
    turn: winner ? seat : bonusTurn ? seat : opp,
    dice: state.dice,
    phase: 'roll',
    winner,
    lastNote: captured ? `P${seat} capture!` : nextPos === LUDO_FINISH_POS ? `P${seat} home!` : '',
  };
}

// ============================================================================
// 6. PONG DUEL INITIAL SHARED ROOM STATE
// ============================================================================
export interface PongRoomState {
  scores: { 1: number; 2: number };
  winner: 1 | 2 | null;
  winTarget: number;
}

export function createPongRoomState(winTarget = 7): PongRoomState {
  return {
    scores: { 1: 0, 2: 0 },
    winner: null,
    winTarget,
  };
}

// ============================================================================
// 7. BOM TAKTIS ARENA (Grid & 4-Way Blast Calculation Helper)
// ============================================================================
export const BOMBER_ROWS = 9;
export const BOMBER_COLS = 11;
export type BomberTile = 0 | 1 | 2; // 0 empty, 1 indestructible wall, 2 destructible crate

export function createBomberStage(stage = 1): {
  grid: BomberTile[][];
  enemySpawns: [number, number][];
} {
  const grid: BomberTile[][] = Array.from({ length: BOMBER_ROWS }, (_, r) =>
    Array.from({ length: BOMBER_COLS }, (_, c) => {
      if (r === 0 || r === BOMBER_ROWS - 1 || c === 0 || c === BOMBER_COLS - 1) return 1;
      if (r % 2 === 0 && c % 2 === 0) return 1;
      // Safe spawn corners for player (1,1) and enemies
      if ((r <= 2 && c <= 2) || (r >= BOMBER_ROWS - 3 && c >= BOMBER_COLS - 3)) return 0;
      if ((r <= 2 && c >= BOMBER_COLS - 3) || (r >= BOMBER_ROWS - 3 && c <= 2)) return 0;
      const hash = (r * 31 + c * 17 + stage * 13) % 5;
      return hash < 3 ? 2 : 0;
    })
  );

  const enemySpawns: [number, number][] = [
    [BOMBER_ROWS - 2, BOMBER_COLS - 2],
    [1, BOMBER_COLS - 2],
    [BOMBER_ROWS - 2, 1],
  ];
  if (stage >= 2) enemySpawns.push([Math.floor(BOMBER_ROWS / 2), BOMBER_COLS - 2]);
  if (stage >= 3) enemySpawns.push([BOMBER_ROWS - 2, Math.floor(BOMBER_COLS / 2)]);
  return { grid, enemySpawns };
}

export function computeBomberBlastCells(
  grid: BomberTile[][],
  r: number,
  c: number,
  range: number
): { flames: [number, number][]; destroyedCrates: [number, number][] } {
  const flames: [number, number][] = [[r, c]];
  const destroyedCrates: [number, number][] = [];
  const dirs: [number, number][] = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];

  for (const [dr, dc] of dirs) {
    for (let step = 1; step <= range; step += 1) {
      const nr = r + dr * step;
      const nc = c + dc * step;
      if (nr < 0 || nr >= BOMBER_ROWS || nc < 0 || nc >= BOMBER_COLS) break;
      const tile = grid[nr][nc];
      if (tile === 1) break;
      flames.push([nr, nc]);
      if (tile === 2) {
        destroyedCrates.push([nr, nc]);
        break;
      }
    }
  }
  return { flames, destroyedCrates };
}

// ============================================================================
// 8. AGEN PENYUSUP: KATA RAHASIA (3–8P Undercover / Among Us Social Deduction)
// ============================================================================
export interface UndercoverWordPair {
  categoryId: string;
  categoryEn: string;
  civilianId: string;
  civilianEn: string;
  undercoverId: string;
  undercoverEn: string;
  civClues: string[];
  underClues: string[];
}

export const UNDERCOVER_WORD_PAIRS: UndercoverWordPair[] = [
  {
    categoryId: 'Minuman Populer',
    categoryEn: 'Popular Drinks',
    civilianId: 'Kopi Susu',
    civilianEn: 'Iced Latte',
    undercoverId: 'Teh Tarik',
    undercoverEn: 'Milk Tea',
    civClues: ['Kafein pagi', 'Biji sangrai', 'Barista kafe', 'Pahit manis'],
    underClues: ['Daun seduh', 'Manis berbusa', 'Hangat sore', 'Aroma melati'],
  },
  {
    categoryId: 'Kuliner Nusantara',
    categoryEn: 'Nusantara Cuisine',
    civilianId: 'Bakso Kuah',
    civilianEn: 'Meatball Soup',
    undercoverId: 'Soto Ayam',
    undercoverEn: 'Chicken Soto',
    civClues: ['Bulat kenyal', 'Gerobak mangkuk', 'Daging giling', 'Sambal cuka'],
    underClues: ['Kuah kuning', 'Suwir hangat', 'Koya jeruk', 'Rempah kunyit'],
  },
  {
    categoryId: 'Satwa Karnivora',
    categoryEn: 'Carnivore Animals',
    civilianId: 'Kucing Rumah',
    civilianEn: 'House Cat',
    undercoverId: 'Harimau Sumatera',
    undercoverEn: 'Sumatran Tiger',
    civClues: ['Manja sofa', 'Mengeong lembut', 'Kumis lucu', 'Suka ikan'],
    underClues: ['Belang rimba', 'Auman buas', 'Berburu hutan', 'Taring tajam'],
  },
  {
    categoryId: 'Olahraga Tim',
    categoryEn: 'Team Sports',
    civilianId: 'Sepak Bola',
    civilianEn: 'Football',
    undercoverId: 'Futsal Indoor',
    undercoverEn: 'Indoor Futsal',
    civClues: ['Stadion rumput', '11 pemain', 'Tendangan sudut', 'Piala dunia'],
    underClues: ['Lapangan atap', '5 pemain', 'Pantulan cepat', 'Sepatu karet'],
  },
  {
    categoryId: 'Transportasi Rel',
    categoryEn: 'Rail Transport',
    civilianId: 'Kereta Api',
    civilianEn: 'Intercity Train',
    undercoverId: 'MRT Bawah Tanah',
    undercoverEn: 'Underground Metro',
    civClues: ['Antar kota', 'Lokomotif panjang', 'Stasiun besar', 'Gerbong makan'],
    underClues: ['Terowongan kota', 'Komuter cepat', 'Kartu tap', 'Peron otomatis'],
  },
  {
    categoryId: 'Wisata Alam',
    categoryEn: 'Nature Destinations',
    civilianId: 'Pantai Pasir',
    civilianEn: 'Sandy Beach',
    undercoverId: 'Pulau Karang',
    undercoverEn: 'Coral Island',
    civClues: ['Ombak tepi', 'Kelapa angin', 'Sunset laut', 'Jemur matahari'],
    underClues: ['Menyeberang kapal', 'Terumbu selam', 'Dikelilingi air', 'Dermaga kayu'],
  },
];

export interface UndercoverAgent {
  seat: number;
  name: string;
  isBot: boolean;
  role: 'civilian' | 'undercover';
  alive: boolean;
  clue: string;
  votedFor: number | null;
}

export interface UndercoverState {
  pairIndex: number;
  round: number;
  phase: 'clue' | 'vote' | 'result';
  agents: UndercoverAgent[];
  turnSeat: number;
  eliminatedSeat: number | null;
  winner: 'civilian' | 'undercover' | null;
  lastSummary: string;
}

const BOT_AGENT_NAMES = ['Agen Bima', 'Agen Citra', 'Agen Dito', 'Agen Kirana', 'Agen Raka', 'Agen Sari'];

export function createUndercoverState(
  humanPlayers: { seat: number; name: string }[] = [{ seat: 1, name: 'Pemain 1' }],
  seed = Date.now(),
  minTotalAgents = 5
): UndercoverState {
  const pairIndex = Math.abs(seed) % UNDERCOVER_WORD_PAIRS.length;
  const pair = UNDERCOVER_WORD_PAIRS[pairIndex];

  const sortedHumans = [...humanPlayers].sort((a, b) => a.seat - b.seat);
  const usedSeats = new Set(sortedHumans.map((h) => h.seat));
  const totalTarget = Math.max(minTotalAgents, Math.min(8, sortedHumans.length));

  const rawList: { seat: number; name: string; isBot: boolean }[] = sortedHumans.map((h) => ({
    seat: h.seat,
    name: h.name,
    isBot: false,
  }));

  let botIdx = 0;
  for (let s = 1; s <= 8 && rawList.length < totalTarget; s += 1) {
    if (!usedSeats.has(s)) {
      rawList.push({
        seat: s,
        name: `${BOT_AGENT_NAMES[botIdx % BOT_AGENT_NAMES.length]} (Bot)`,
        isBot: true,
      });
      botIdx += 1;
    }
  }
  rawList.sort((a, b) => a.seat - b.seat);

  // Pick 1 undercover agent deterministically (or 2 if >= 7 players)
  const undercoverIdx = Math.abs(seed * 31 + 7) % rawList.length;
  const agents: UndercoverAgent[] = rawList.map((item, idx) => {
    const role: 'civilian' | 'undercover' = idx === undercoverIdx ? 'undercover' : 'civilian';
    const botCluePool = role === 'undercover' ? pair.underClues : pair.civClues;
    return {
      seat: item.seat,
      name: item.name,
      isBot: item.isBot,
      role,
      alive: true,
      clue: item.isBot ? botCluePool[(idx + Math.abs(seed)) % botCluePool.length] : '',
      votedFor: null,
    };
  });

  const firstHuman = agents.find((a) => a.alive && !a.isBot) || agents[0];
  const allHumansClued = agents.filter((a) => a.alive && !a.isBot).every((a) => Boolean(a.clue));

  return {
    pairIndex,
    round: 1,
    phase: allHumansClued ? 'vote' : 'clue',
    agents,
    turnSeat: firstHuman.seat,
    eliminatedSeat: null,
    winner: null,
    lastSummary: '',
  };
}

export function submitUndercoverClue(
  state: UndercoverState,
  seat: number,
  rawClue: string
): UndercoverState | null {
  if (state.phase !== 'clue' || state.winner !== null) return null;
  const clue = rawClue.trim().slice(0, 36);
  if (!clue) return null;

  const target = state.agents.find((a) => a.seat === seat && a.alive);
  if (!target) return null;

  const pair = UNDERCOVER_WORD_PAIRS[state.pairIndex];
  const nextAgents = state.agents.map((a) => {
    if (a.seat === seat) return { ...a, clue };
    if (a.alive && a.isBot && !a.clue) {
      const pool = a.role === 'undercover' ? pair.underClues : pair.civClues;
      return { ...a, clue: pool[(a.seat + state.round) % pool.length] };
    }
    return a;
  });

  const nextWaitingHuman = nextAgents.find((a) => a.alive && !a.isBot && !a.clue);
  return {
    ...state,
    agents: nextAgents,
    phase: nextWaitingHuman ? 'clue' : 'vote',
    turnSeat: nextWaitingHuman ? nextWaitingHuman.seat : state.turnSeat,
  };
}

export function castUndercoverVote(
  state: UndercoverState,
  voterSeat: number,
  suspectSeat: number
): UndercoverState | null {
  if (state.phase !== 'vote' || state.winner !== null) return null;
  const voter = state.agents.find((a) => a.seat === voterSeat && a.alive);
  const suspect = state.agents.find((a) => a.seat === suspectSeat && a.alive);
  if (!voter || !suspect || voterSeat === suspectSeat) return null;

  const aliveList = state.agents.filter((a) => a.alive);
  const nextAgents = state.agents.map((a) => {
    if (a.seat === voterSeat) return { ...a, votedFor: suspectSeat };
    if (a.alive && a.isBot && a.votedFor === null) {
      // Bot voting heuristic: 55% chance to suspect undercover (if bot is civilian), else pick another alive agent
      const candidates = aliveList.filter((c) => c.seat !== a.seat);
      const underTarget = candidates.find((c) => c.role === 'undercover');
      const pick =
        a.role === 'civilian' && underTarget && (a.seat + state.round) % 2 === 0
          ? underTarget
          : candidates[(a.seat + state.round) % candidates.length];
      return { ...a, votedFor: pick ? pick.seat : suspectSeat };
    }
    return a;
  });

  const allAliveHumansVoted = nextAgents
    .filter((a) => a.alive && !a.isBot)
    .every((a) => a.votedFor !== null);

  if (!allAliveHumansVoted) {
    return {
      ...state,
      agents: nextAgents,
    };
  }

  // Tally votes across all alive agents
  const tally = new Map<number, number>();
  for (const ag of nextAgents) {
    if (ag.alive && ag.votedFor !== null) {
      tally.set(ag.votedFor, (tally.get(ag.votedFor) || 0) + 1);
    }
  }

  let elimSeat = suspectSeat;
  let maxVotes = -1;
  for (const [s, count] of tally.entries()) {
    if (count > maxVotes) {
      maxVotes = count;
      elimSeat = s;
    }
  }

  const afterElim = nextAgents.map((a) => (a.seat === elimSeat ? { ...a, alive: false } : a));
  const eliminatedAgent = afterElim.find((a) => a.seat === elimSeat);
  const aliveUndercover = afterElim.filter((a) => a.alive && a.role === 'undercover').length;
  const aliveCivilians = afterElim.filter((a) => a.alive && a.role === 'civilian').length;

  let winner: 'civilian' | 'undercover' | null = null;
  if (aliveUndercover === 0) {
    winner = 'civilian';
  } else if (aliveUndercover >= aliveCivilians) {
    winner = 'undercover';
  }

  const pair = UNDERCOVER_WORD_PAIRS[state.pairIndex];
  const resetForNextRound = winner
    ? afterElim
    : afterElim.map((a, idx) => {
        if (!a.alive) return { ...a, votedFor: null };
        const pool = a.role === 'undercover' ? pair.underClues : pair.civClues;
        return {
          ...a,
          votedFor: null,
          clue: a.isBot ? pool[(idx + state.round + 1) % pool.length] : '',
        };
      });

  const firstHuman = resetForNextRound.find((a) => a.alive && !a.isBot) || resetForNextRound[0];

  return {
    ...state,
    round: winner ? state.round : state.round + 1,
    phase: winner ? 'result' : 'clue',
    agents: resetForNextRound,
    turnSeat: firstHuman.seat,
    eliminatedSeat: elimSeat,
    winner,
    lastSummary: eliminatedAgent
      ? `${eliminatedAgent.name} tereliminasi (${
          eliminatedAgent.role === 'undercover' ? 'PENYUSUP' : 'WARGA'
        })`
      : '',
  };
}

// ============================================================================
// 9. ARENA KUIS PESTA (2–8P Multi-User Trivia Battle Royale)
// ============================================================================
export interface PartyQuizItem {
  qId: string;
  qEn: string;
  optionsId: string[];
  optionsEn: string[];
  answerIdx: number;
}

export const PARTY_QUIZ_BANK: PartyQuizItem[] = [
  {
    qId: 'Pulau terbesar yang seluruh wilayahnya berada di Indonesia adalah...',
    qEn: 'Which is the largest island located entirely within Indonesia?',
    optionsId: ['Sumatera', 'Sulawesi', 'Jawa', 'Bali'],
    optionsEn: ['Sumatra', 'Sulawesi', 'Java', 'Bali'],
    answerIdx: 0,
  },
  {
    qId: 'Planet manakah di Tata Surya yang dijuluki Planet Merah?',
    qEn: 'Which planet in our Solar System is known as the Red Planet?',
    optionsId: ['Venus', 'Mars', 'Jupiter', 'Saturnus'],
    optionsEn: ['Venus', 'Mars', 'Jupiter', 'Saturn'],
    answerIdx: 1,
  },
  {
    qId: 'Alat musik tradisional Angklung berasal dari daerah...',
    qEn: 'The traditional bamboo instrument Angklung originates from...',
    optionsId: ['Jawa Barat', 'Sumatera Barat', 'Kalimantan Timur', 'Maluku'],
    optionsEn: ['West Java', 'West Sumatra', 'East Kalimantan', 'Maluku'],
    answerIdx: 0,
  },
  {
    qId: 'Berapakah hasil dari 12 × 8 + 4?',
    qEn: 'What is the result of 12 × 8 + 4?',
    optionsId: ['96', '100', '104', '108'],
    optionsEn: ['96', '100', '104', '108'],
    answerIdx: 1,
  },
  {
    qId: 'Unsur kimia dengan lambang "Au" adalah...',
    qEn: 'The chemical element with the symbol "Au" is...',
    optionsId: ['Perak', 'Tembaga', 'Emas', 'Aluminium'],
    optionsEn: ['Silver', 'Copper', 'Gold', 'Aluminum'],
    answerIdx: 2,
  },
  {
    qId: 'Candi Borobudur terletak di provinsi...',
    qEn: 'Borobudur Temple is located in which province?',
    optionsId: ['DI Yogyakarta', 'Jawa Tengah', 'Jawa Timur', 'Bali'],
    optionsEn: ['DI Yogyakarta', 'Central Java', 'East Java', 'Bali'],
    answerIdx: 1,
  },
  {
    qId: 'Protokol jaringan standar untuk koneksi WebSocket terenkripsi adalah...',
    qEn: 'The standard protocol scheme for encrypted WebSocket connections is...',
    optionsId: ['http://', 'wss://', 'ftp://', 'ssh://'],
    optionsEn: ['http://', 'wss://', 'ftp://', 'ssh://'],
    answerIdx: 1,
  },
  {
    qId: 'Hewan endemik kadal raksasa di Nusa Tenggara Timur adalah...',
    qEn: 'The giant endemic lizard native to East Nusa Tenggara is the...',
    optionsId: ['Komodo', 'Anoa', 'Maleo', 'Bekantan'],
    optionsEn: ['Komodo Dragon', 'Anoa', 'Maleo', 'Proboscis Monkey'],
    answerIdx: 0,
  },
  {
    qId: 'Berapa jumlah sisi pada bangun datar segi delapan (oktagon)?',
    qEn: 'How many sides does an octagon have?',
    optionsId: ['6', '7', '8', '9'],
    optionsEn: ['6', '7', '8', '9'],
    answerIdx: 2,
  },
  {
    qId: 'Lautan terluas di permukaan Bumi adalah...',
    qEn: 'What is the largest ocean on Earth?',
    optionsId: ['Samudra Atlantik', 'Samudra Hindia', 'Samudra Pasifik', 'Samudra Arktik'],
    optionsEn: ['Atlantic Ocean', 'Indian Ocean', 'Pacific Ocean', 'Arctic Ocean'],
    answerIdx: 2,
  },
];

export interface PartyQuizPlayerProgress {
  seat: number;
  name: string;
  qIdx: number;
  score: number;
  streak: number;
  finished: boolean;
}

export interface PartyQuizState {
  seed: number;
  questionIndices: number[];
  contestants: Record<number, PartyQuizPlayerProgress>;
  winnerSeat: number | null;
}

export function createPartyQuizState(
  initialPlayers: { seat: number; name: string }[] = [{ seat: 1, name: 'Pemain 1' }],
  seed = Date.now(),
  questionCount = 6
): PartyQuizState {
  const indices = Array.from({ length: PARTY_QUIZ_BANK.length }, (_, i) => i);
  let s = (seed >>> 0) || 12345;
  for (let i = indices.length - 1; i > 0; i -= 1) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  const questionIndices = indices.slice(0, Math.min(questionCount, PARTY_QUIZ_BANK.length));
  const contestants: Record<number, PartyQuizPlayerProgress> = {};
  for (const p of initialPlayers) {
    contestants[p.seat] = {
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
    contestants,
    winnerSeat: null,
  };
}

export function applyPartyQuizAnswer(
  state: PartyQuizState,
  seat: number,
  choiceIdx: number,
  playerName?: string
): PartyQuizState | null {
  const cur = state.contestants[seat] || {
    seat,
    name: playerName || `P${seat}`,
    qIdx: 0,
    score: 0,
    streak: 0,
    finished: false,
  };
  if (cur.finished || cur.qIdx >= state.questionIndices.length) return null;

  const bankIdx = state.questionIndices[cur.qIdx];
  const item = PARTY_QUIZ_BANK[bankIdx];
  const correct = choiceIdx === item.answerIdx;
  const nextStreak = correct ? cur.streak + 1 : 0;
  const delta = correct ? 150 + nextStreak * 25 : 0;
  const nextQIdx = cur.qIdx + 1;
  const finished = nextQIdx >= state.questionIndices.length;

  const nextContestants: Record<number, PartyQuizPlayerProgress> = {
    ...state.contestants,
    [seat]: {
      ...cur,
      qIdx: nextQIdx,
      score: cur.score + delta,
      streak: nextStreak,
      finished,
    },
  };

  let winnerSeat = state.winnerSeat;
  const allList = Object.values(nextContestants);
  if (allList.length > 0 && allList.every((c) => c.finished)) {
    const sorted = [...allList].sort((a, b) => b.score - a.score);
    winnerSeat = sorted[0].seat;
  }

  return {
    ...state,
    contestants: nextContestants,
    winnerSeat,
  };
}

// ============================================================================
// 10. BALAP KETIK KILAT (2–6P Multi-User Real-Time Typing Speed Race)
// ============================================================================
export const TYPING_RACE_TRACKS: { id: string; en: string }[] = [
  {
    id: 'Cepat kaki ringan tangan bersama membangun karya digital nusantara yang tangguh.',
    en: 'Swift fingers and sharp focus build resilient digital creations across the archipelago.',
  },
  {
    id: 'Teknologi komputasi tepi menghubungkan pemain dari berbagai pulau dalam hitungan milidetik.',
    en: 'Edge computing technology connects players across islands within milliseconds.',
  },
  {
    id: 'Strategi terbaik lahir dari ketenangan pikiran serta latihan yang konsisten setiap hari.',
    en: 'The best strategy comes from a calm mind and consistent daily practice.',
  },
  {
    id: 'Persahabatan di arena permainan dimulai dari sportivitas dan semangat pantang menyerah.',
    en: 'Friendship in the game arena begins with sportsmanship and an unyielding spirit.',
  },
];

export interface TypingRacerState {
  seat: number;
  name: string;
  progressPct: number;
  wpm: number;
  rank: number | null;
}

export interface TypingRaceState {
  trackIndex: number;
  racers: Record<number, TypingRacerState>;
  nextRank: number;
  winnerSeat: number | null;
}

export function createTypingRaceState(
  initialPlayers: { seat: number; name: string }[] = [{ seat: 1, name: 'Pemain 1' }],
  seed = Date.now()
): TypingRaceState {
  const trackIndex = Math.abs(seed) % TYPING_RACE_TRACKS.length;
  const racers: Record<number, TypingRacerState> = {};
  for (const p of initialPlayers) {
    racers[p.seat] = {
      seat: p.seat,
      name: p.name,
      progressPct: 0,
      wpm: 0,
      rank: null,
    };
  }
  return {
    trackIndex,
    racers,
    nextRank: 1,
    winnerSeat: null,
  };
}

export function applyTypingRaceProgress(
  state: TypingRaceState,
  seat: number,
  progressPct: number,
  wpm: number,
  playerName?: string
): TypingRaceState {
  const clampedPct = Math.max(0, Math.min(100, Math.round(progressPct)));
  const clampedWpm = Math.max(0, Math.min(350, Math.round(wpm)));
  const existing = state.racers[seat] || {
    seat,
    name: playerName || `P${seat}`,
    progressPct: 0,
    wpm: 0,
    rank: null,
  };

  let rank = existing.rank;
  let nextRank = state.nextRank;
  let winnerSeat = state.winnerSeat;

  if (clampedPct >= 100 && rank === null) {
    rank = nextRank;
    if (rank === 1 && winnerSeat === null) {
      winnerSeat = seat;
    }
    nextRank += 1;
  }

  return {
    ...state,
    nextRank,
    winnerSeat,
    racers: {
      ...state.racers,
      [seat]: {
        ...existing,
        progressPct: Math.max(existing.progressPct, clampedPct),
        wpm: clampedWpm,
        rank,
      },
    },
  };
}

// ============================================================================
// 11. DUEL TANK TAKTIS PvP (2–4P Tactical Grid Tank Battle)
// ============================================================================
export const TANK_GRID_SIZE = 7;

export interface TankUnit {
  seat: number;
  name: string;
  r: number;
  c: number;
  hp: number;
  maxHp: number;
  shield: boolean;
  alive: boolean;
}

export interface TankTacticalState {
  gridSize: number;
  crates: number[];
  tanks: Record<number, TankUnit>;
  turnOrder: number[];
  turnSeat: number;
  lastLaser: { from: [number, number]; to: [number, number]; seat: number } | null;
  lastNote: string;
  winnerSeat: number | null;
}

const TANK_CORNER_SPAWNS: [number, number][] = [
  [0, 0],
  [TANK_GRID_SIZE - 1, TANK_GRID_SIZE - 1],
  [0, TANK_GRID_SIZE - 1],
  [TANK_GRID_SIZE - 1, 0],
];

export function createTankTacticalState(
  initialPlayers: { seat: number; name: string }[] = [
    { seat: 1, name: 'Komandan 1' },
    { seat: 2, name: 'Komandan 2' },
  ]
): TankTacticalState {
  const tanks: Record<number, TankUnit> = {};
  const turnOrder: number[] = [];

  initialPlayers.slice(0, 4).forEach((p, idx) => {
    const [r, c] = TANK_CORNER_SPAWNS[idx % TANK_CORNER_SPAWNS.length];
    tanks[p.seat] = {
      seat: p.seat,
      name: p.name,
      r,
      c,
      hp: 100,
      maxHp: 100,
      shield: false,
      alive: true,
    };
    turnOrder.push(p.seat);
  });

  // Deterministic center crates for tactical cover
  const crates = [
    1 * TANK_GRID_SIZE + 3,
    2 * TANK_GRID_SIZE + 2,
    2 * TANK_GRID_SIZE + 4,
    3 * TANK_GRID_SIZE + 1,
    3 * TANK_GRID_SIZE + 3,
    3 * TANK_GRID_SIZE + 5,
    4 * TANK_GRID_SIZE + 2,
    4 * TANK_GRID_SIZE + 4,
    5 * TANK_GRID_SIZE + 3,
  ];

  return {
    gridSize: TANK_GRID_SIZE,
    crates,
    tanks,
    turnOrder,
    turnSeat: turnOrder[0] || 1,
    lastLaser: null,
    lastNote: 'Medan tempur siap!',
    winnerSeat: null,
  };
}

function nextAliveTankTurn(tanks: Record<number, TankUnit>, turnOrder: number[], currentSeat: number): number {
  const aliveOrder = turnOrder.filter((s) => tanks[s]?.alive);
  if (aliveOrder.length === 0) return currentSeat;
  const idx = aliveOrder.indexOf(currentSeat);
  return aliveOrder[(idx + 1) % aliveOrder.length];
}

export function applyTankTacticalAction(
  state: TankTacticalState,
  seat: number,
  action: { kind: 'move' | 'fire' | 'shield'; dr?: number; dc?: number }
): TankTacticalState | null {
  if (state.winnerSeat !== null || state.turnSeat !== seat) return null;
  const actor = state.tanks[seat];
  if (!actor || !actor.alive) return null;

  const tanks: Record<number, TankUnit> = {};
  for (const [k, v] of Object.entries(state.tanks)) {
    tanks[Number(k)] = { ...v };
  }
  let crates = [...state.crates];
  let lastLaser: TankTacticalState['lastLaser'] = null;
  let lastNote = '';

  if (action.kind === 'shield') {
    tanks[seat].shield = true;
    tanks[seat].hp = Math.min(tanks[seat].maxHp, tanks[seat].hp + 15);
    lastNote = `${actor.name} mengaktifkan Perisai +15 HP`;
  } else if (action.kind === 'move') {
    const dr = Math.sign(Number(action.dr) || 0);
    const dc = Math.sign(Number(action.dc) || 0);
    if (Math.abs(dr) + Math.abs(dc) !== 1) return null;
    const nr = actor.r + dr;
    const nc = actor.c + dc;
    if (nr < 0 || nr >= state.gridSize || nc < 0 || nc >= state.gridSize) return null;
    const cellIdx = nr * state.gridSize + nc;
    if (crates.includes(cellIdx)) return null;
    const occupied = Object.values(tanks).some((t) => t.alive && t.r === nr && t.c === nc);
    if (occupied) return null;
    tanks[seat].r = nr;
    tanks[seat].c = nc;
    lastNote = `${actor.name} bermanuver ke (${nr + 1},${nc + 1})`;
  } else if (action.kind === 'fire') {
    const dr = Math.sign(Number(action.dr) || 0);
    const dc = Math.sign(Number(action.dc) || 0);
    if (Math.abs(dr) + Math.abs(dc) !== 1) return null;
    let endR = actor.r;
    let endC = actor.c;
    let hitWhat = 'meleset';

    for (let step = 1; step < state.gridSize; step += 1) {
      const nr = actor.r + dr * step;
      const nc = actor.c + dc * step;
      if (nr < 0 || nr >= state.gridSize || nc < 0 || nc >= state.gridSize) break;
      endR = nr;
      endC = nc;
      const cellIdx = nr * state.gridSize + nc;
      if (crates.includes(cellIdx)) {
        crates = crates.filter((x) => x !== cellIdx);
        hitWhat = 'menghancurkan barikade';
        break;
      }
      const target = Object.values(tanks).find((t) => t.alive && t.r === nr && t.c === nc);
      if (target) {
        const dmg = target.shield ? 15 : 35;
        target.shield = false;
        target.hp = Math.max(0, target.hp - dmg);
        if (target.hp === 0) target.alive = false;
        hitWhat = `mengenai ${target.name} (-${dmg} HP)`;
        break;
      }
    }
    lastLaser = { from: [actor.r, actor.c], to: [endR, endC], seat };
    lastNote = `${actor.name} menembak meriam: ${hitWhat}`;
  } else {
    return null;
  }

  const aliveList = Object.values(tanks).filter((t) => t.alive);
  const winnerSeat = aliveList.length === 1 ? aliveList[0].seat : null;
  const nextSeat = winnerSeat ? winnerSeat : nextAliveTankTurn(tanks, state.turnOrder, seat);

  return {
    ...state,
    crates,
    tanks,
    turnSeat: nextSeat,
    lastLaser,
    lastNote,
    winnerSeat,
  };
}

export function chooseTankBotAction(
  state: TankTacticalState,
  botSeat: number
): { kind: 'move' | 'fire' | 'shield'; dr?: number; dc?: number } {
  const bot = state.tanks[botSeat];
  if (!bot || !bot.alive) return { kind: 'shield' };

  const enemies = Object.values(state.tanks).filter((t) => t.alive && t.seat !== botSeat);
  if (enemies.length === 0) return { kind: 'shield' };

  // Sort by Manhattan distance
  enemies.sort(
    (a, b) =>
      Math.abs(a.r - bot.r) + Math.abs(a.c - bot.c) - (Math.abs(b.r - bot.r) + Math.abs(b.c - bot.c))
  );
  const target = enemies[0];

  // If aligned on same row or column, fire toward target!
  if (target.r === bot.r) {
    return { kind: 'fire', dr: 0, dc: target.c > bot.c ? 1 : -1 };
  }
  if (target.c === bot.c) {
    return { kind: 'fire', dr: target.r > bot.r ? 1 : -1, dc: 0 };
  }

  // Otherwise try to move onto the same row or column
  const dirs: [number, number][] = [
    [Math.sign(target.r - bot.r), 0],
    [0, Math.sign(target.c - bot.c)],
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];
  for (const [dr, dc] of dirs) {
    if (Math.abs(dr) + Math.abs(dc) !== 1) continue;
    const tried = applyTankTacticalAction(state, botSeat, { kind: 'move', dr, dc });
    if (tried) return { kind: 'move', dr, dc };
  }

  return { kind: 'shield' };
}

// ============================================================================
// SERVER-AUTHORITATIVE MULTIPLAYER ROOM MANAGER (Node WS & Cloudflare DO)
// ============================================================================
export interface RoomPlayer {
  clientId: string;
  name: string;
  seat: RoomSeat;
  connected: boolean;
  isHost?: boolean;
  authMode?: RoomAuthMode;
  userSub?: string;
}

export type RoomPauseReason = 'player_paused' | 'player_disconnected' | 'player_left';

export interface RoomPauseState {
  pausedByClientId: string;
  pausedBySeat: RoomSeat;
  pausedByName: string;
  pausedAt: number;
  reason: RoomPauseReason;
}

export type RoomPresenceEventType =
  | 'joined'
  | 'paused'
  | 'resumed'
  | 'disconnected'
  | 'left'
  | 'rejoined';

export interface RoomPresenceEvent {
  id: string;
  type: RoomPresenceEventType;
  seat: RoomSeat;
  playerName: string;
  at: number;
}

export interface RoomRecord {
  code: string;
  gameType: MultiplayerGameType;
  maxPlayers: number;
  minPlayers: number;
  hostSub?: string;
  hostName: string;
  players: Partial<Record<RoomSeat, RoomPlayer>>;
  state: unknown;
  pauseState: RoomPauseState | null;
  presenceEvents: RoomPresenceEvent[];
  version: number;
  updatedAt: number;
}

export interface RoomSnapshot {
  code: string;
  gameType: MultiplayerGameType;
  maxPlayers: number;
  minPlayers: number;
  hostName: string;
  players: {
    seat: RoomSeat;
    name: string;
    connected: boolean;
    isHost?: boolean;
    authMode?: RoomAuthMode;
  }[];
  state: unknown;
  pauseState: RoomPauseState | null;
  presenceEvents: RoomPresenceEvent[];
  version: number;
}

export interface RoomHostAuthContext {
  isAuthenticated: boolean;
  sub?: string;
  name?: string;
}

/**
 * Validates the VZ Games multiplayer room rule:
 * - Creating a room (Host) REQUIRES a verified SSO login session.
 * - Joining an existing room works via either SSO OR a 6-character Room Access Code.
 */
export function validateHostCreationAuth(
  actor: RoomHostAuthContext | null | undefined
): { ok: true; hostSub: string; hostName: string } | { ok: false; error: string } {
  if (!actor || !actor.isAuthenticated || !actor.sub) {
    return {
      ok: false,
      error:
        'Pembuat room (Host) wajib login akun SSO terlebih dahulu. Pemain yang ingin ikut dapat langsung bergabung memakai kode akses.',
    };
  }
  return {
    ok: true,
    hostSub: actor.sub,
    hostName: (actor.name || 'Host SSO').trim().slice(0, 28) || 'Host SSO',
  };
}

const ALL_ROOM_SEATS: RoomSeat[] = [1, 2, 3, 4, 5, 6, 7, 8];

export class MultiplayerRoomManager {
  private rooms = new Map<string, RoomRecord>();

  private createInitialGameState(
    gameType: MultiplayerGameType,
    options?: Record<string, unknown>,
    playersList: { seat: number; name: string }[] = [{ seat: 1, name: 'Pemain 1' }]
  ): unknown {
    switch (gameType) {
      case 'tic-tac-toe-duel':
        return createTttState(options?.size === 5 ? 5 : 3);
      case 'dots-and-boxes':
        return createDotsBoxesState();
      case 'math-duel-arena':
        return createMathDuelState(Date.now(), 10);
      case 'ular-tangga-nusantara':
        return createSnakesLaddersState();
      case 'ludo-mini-nusantara':
        return createLudoMiniState();
      case 'duel-pong-neon':
        return createPongRoomState(7);
      case 'undercover-kata-rahasia':
        return createUndercoverState(playersList, Date.now(), 5);
      case 'kuis-pesta-pertempuran':
        return createPartyQuizState(playersList, Date.now(), 6);
      case 'balap-ketik-cepat':
        return createTypingRaceState(playersList, Date.now());
      case 'tank-taktis-pvp':
        return createTankTacticalState(
          playersList.length >= 2
            ? playersList
            : [
                ...playersList,
                { seat: 2, name: 'Komandan 2' },
              ]
        );
      case 'rebutan-kubah-neon':
        return createNeonDomeState(
          playersList.length >= 2 ? playersList : [...playersList, { seat: 2, name: 'Pemain 2' }],
          Date.now()
        );
      case 'duel-meriam-artileri':
        return createArtilleryDuelState(
          playersList.length >= 2 ? playersList : [...playersList, { seat: 2, name: 'Benteng 2' }],
          Date.now()
        );
      case 'heksagon-penakluk':
        return createTerritoryConquestState(
          playersList.length >= 2 ? playersList : [...playersList, { seat: 2, name: 'Komandan 2' }]
        );
      case 'perang-kartu-tinggi':
        return createElementalCardWarState(
          playersList.length >= 2 ? playersList : [...playersList, { seat: 2, name: 'Pemain 2' }],
          Date.now()
        );
      case 'duel-geografi-nusantara':
        return createGeoNusantaraState(playersList, Date.now());
      case 'pancing-laguna-santai':
        return createLagoonFishingState(
          playersList.length >= 2 ? playersList : [...playersList, { seat: 2, name: 'Pemancing 2' }]
        );
      case 'kode-rahasia-master':
        return createMastermindDuelState(
          playersList.length >= 2 ? playersList : [...playersList, { seat: 2, name: 'Dekoder 2' }],
          Date.now()
        );
      case 'rantai-kata-duel':
        return createWordChainState(
          playersList.length >= 2 ? playersList : [...playersList, { seat: 2, name: 'Pemain 2' }],
          Date.now()
        );
      case 'duel-memori-pasangan':
        return createMemoryDuelState(
          playersList.length >= 2 ? playersList : [...playersList, { seat: 2, name: 'Pemain 2' }],
          Date.now()
        );
      case 'bursa-rempah-niaga':
        return createSpiceExchangeState(
          playersList.length >= 2 ? playersList : [...playersList, { seat: 2, name: 'Saudagar 2' }]
        );
      case 'sidang-dewan-kerajaan':
        return createRoyalCouncilState(
          playersList.length >= 2 ? playersList : [...playersList, { seat: 2, name: 'Penasihat 2' }]
        );
      case 'lentera-kilat':
        return createLanternDashState(
          playersList.length >= 2 ? playersList : [...playersList, { seat: 2, name: 'Pemain 2' }],
          Date.now()
        );
      case 'benteng-gurun-badai':
        return createDesertBastionState(
          playersList.length >= 2 ? playersList : [...playersList, { seat: 2, name: 'Benteng 2' }],
          Date.now()
        );
      case 'kafilah-jalur-sutra':
        return createSilkCaravanState(
          playersList.length >= 2 ? playersList : [...playersList, { seat: 2, name: 'Kafilah 2' }]
        );
      case 'dek-hikayat-elemen':
        return createFiveTomeDeckState(
          playersList.length >= 2 ? playersList : [...playersList, { seat: 2, name: 'Pemain 2' }],
          Date.now()
        );
      case 'bintang-ilmu-falak':
        return createFalakQuizState(playersList, Date.now());
      case 'taman-mozaik-batik':
        return createMosaicBatikState(
          playersList.length >= 2 ? playersList : [...playersList, { seat: 2, name: 'Perajin 2' }]
        );
      case 'neraca-timbangan-emas':
        return createGoldenScaleState(
          playersList.length >= 2 ? playersList : [...playersList, { seat: 2, name: 'Pedagang 2' }],
          Date.now()
        );
      case 'jembatan-lima-bahasa':
        return createFiveTongueBridgeState(playersList, Date.now());
      case 'pola-gamelan-oud':
        return createGamelanOudState(
          playersList.length >= 2 ? playersList : [...playersList, { seat: 2, name: 'Pemusik 2' }],
          Date.now()
        );
      case 'bandar-rempah-kopi':
        return createHarborBazaarState(
          playersList.length >= 2 ? playersList : [...playersList, { seat: 2, name: 'Saudagar 2' }]
        );
      case 'hikayat-dua-samudra':
        return createTwoSeasChronicleState(
          playersList.length >= 2 ? playersList : [...playersList, { seat: 2, name: 'Utusan 2' }]
        );
      case 'layang-angin-senja':
        return createKiteDashState(
          playersList.length >= 2 ? playersList : [...playersList, { seat: 2, name: 'Pelayang 2' }],
          Date.now()
        );
      case 'panah-surya-oasis':
        return createSunbowOasisState(
          playersList.length >= 2 ? playersList : [...playersList, { seat: 2, name: 'Pemanah 2' }]
        );
      case 'kapal-pinisi-badai':
        return createPinisiArmadaState(
          playersList.length >= 2 ? playersList : [...playersList, { seat: 2, name: 'Nakhoda 2' }]
        );
      case 'catur-benteng-keraton':
        return createPalaceKeepState(
          playersList.length >= 2 ? playersList : [...playersList, { seat: 2, name: 'Panglima 2' }]
        );
      case 'kartu-sultan-pasar':
        return createSultanAuctionState(
          playersList.length >= 2 ? playersList : [...playersList, { seat: 2, name: 'Saudagar 2' }]
        );
      case 'domino-bintang-lima':
        return createDominoStarState(
          playersList.length >= 2 ? playersList : [...playersList, { seat: 2, name: 'Pemain 2' }]
        );
      case 'jelajah-herbal-rempah':
        return createWave2QuizState(
          playersList.length >= 2 ? playersList : [...playersList, { seat: 2, name: 'Cendekia 2' }],
          'herbs'
        );
      case 'hitung-hisab-kilat':
        return createHisabSprintState(
          playersList.length >= 2 ? playersList : [...playersList, { seat: 2, name: 'Ahli Hisab 2' }]
        );
      case 'racik-teh-rempah':
        return createTeaBrewState(
          playersList.length >= 2 ? playersList : [...playersList, { seat: 2, name: 'Peracik 2' }]
        );
      case 'kolam-koi-teratai':
        return createKoiPondState(
          playersList.length >= 2 ? playersList : [...playersList, { seat: 2, name: 'Penata 2' }]
        );
      case 'gerbang-sandi-astrolab':
        return createAstrolabeLockState(
          playersList.length >= 2 ? playersList : [...playersList, { seat: 2, name: 'Pengamat 2' }],
          Date.now()
        );
      case 'labirin-cahaya-cermin':
        return createMirrorGridState(
          playersList.length >= 2 ? playersList : [...playersList, { seat: 2, name: 'Penjaga 2' }]
        );
      case 'peribahasa-lima-basa':
        return createWave2QuizState(
          playersList.length >= 2 ? playersList : [...playersList, { seat: 2, name: 'Pujangga 2' }],
          'proverbs'
        );
      case 'susun-aksara-pasar':
        return createAnagramDuelState(
          playersList.length >= 2 ? playersList : [...playersList, { seat: 2, name: 'Aksara 2' }]
        );
      case 'pasangan-motif-tenun':
        return createWeavingMemoryState(
          playersList.length >= 2 ? playersList : [...playersList, { seat: 2, name: 'Penenun 2' }],
          Date.now()
        );
      case 'jejak-bintang-pelaut':
        return createStarMemoryState(
          playersList.length >= 2 ? playersList : [...playersList, { seat: 2, name: 'Pelaut 2' }]
        );
      case 'kebun-kurma-cengkeh':
        return createOrchardState(
          playersList.length >= 2 ? playersList : [...playersList, { seat: 2, name: 'Pekebun 2' }]
        );
      case 'bengkel-batik-keramik':
        return createAtelierState(
          playersList.length >= 2 ? playersList : [...playersList, { seat: 2, name: 'Perajin 2' }]
        );
      case 'musafir-seribu-kota':
        return createWave2NarrativeState(
          playersList.length >= 2 ? playersList : [...playersList, { seat: 2, name: 'Musafir 2' }],
          'traveler'
        );
      case 'sidang-penjaga-pustaka':
        return createWave2NarrativeState(
          playersList.length >= 2 ? playersList : [...playersList, { seat: 2, name: 'Penjaga 2' }],
          'library'
        );
      case 'community-custom': {
        const scores: Record<number, number> = {};
        const names: Record<number, string> = {};
        for (const p of playersList) {
          scores[p.seat] = 0;
          names[p.seat] = p.name;
        }
        return {
          gameSlug: typeof options?.gameSlug === 'string' ? options.gameSlug : 'community-custom',
          scores,
          names,
          turnSeat: playersList[0]?.seat || 1,
          lastEvent: 'Room komunitas siap!',
          events: [] as { seat: number; kind: string; score?: number; at: number }[],
          sharedData: {} as Record<string, unknown>,
        };
      }
      default:
        return createTttState(3);
    }
  }

  private syncMultiUserStateOnJoin(room: RoomRecord): void {
    const activePlayers = ALL_ROOM_SEATS.map((s) => room.players[s])
      .filter((p): p is RoomPlayer => Boolean(p))
      .map((p) => ({ seat: p.seat, name: p.name }));

    if (room.gameType === 'undercover-kata-rahasia') {
      const cur = room.state as UndercoverState;
      // Rebuild lobby agents when still in round 1 before votes are cast
      if (cur.round === 1 && cur.eliminatedSeat === null) {
        room.state = createUndercoverState(activePlayers, Date.now(), 5);
      }
    } else if (room.gameType === 'kuis-pesta-pertempuran') {
      const cur = room.state as PartyQuizState;
      const nextContestants = { ...cur.contestants };
      for (const p of activePlayers) {
        if (!nextContestants[p.seat]) {
          nextContestants[p.seat] = {
            seat: p.seat,
            name: p.name,
            qIdx: 0,
            score: 0,
            streak: 0,
            finished: false,
          };
        } else {
          nextContestants[p.seat] = { ...nextContestants[p.seat], name: p.name };
        }
      }
      room.state = { ...cur, contestants: nextContestants };
    } else if (room.gameType === 'balap-ketik-cepat') {
      const cur = room.state as TypingRaceState;
      const nextRacers = { ...cur.racers };
      for (const p of activePlayers) {
        if (!nextRacers[p.seat]) {
          nextRacers[p.seat] = {
            seat: p.seat,
            name: p.name,
            progressPct: 0,
            wpm: 0,
            rank: null,
          };
        } else {
          nextRacers[p.seat] = { ...nextRacers[p.seat], name: p.name };
        }
      }
      room.state = { ...cur, racers: nextRacers };
    } else if (room.gameType === 'tank-taktis-pvp') {
      room.state = createTankTacticalState(activePlayers);
    } else if (room.gameType === 'rebutan-kubah-neon') {
      room.state = createNeonDomeState(activePlayers, Date.now());
    } else if (room.gameType === 'duel-meriam-artileri') {
      room.state = createArtilleryDuelState(activePlayers, Date.now());
    } else if (room.gameType === 'heksagon-penakluk') {
      room.state = createTerritoryConquestState(activePlayers);
    } else if (room.gameType === 'perang-kartu-tinggi') {
      room.state = createElementalCardWarState(activePlayers, Date.now());
    } else if (room.gameType === 'duel-geografi-nusantara') {
      const cur = room.state as GeoNusantaraState;
      const explorers = { ...cur.explorers };
      for (const p of activePlayers) {
        if (!explorers[p.seat]) {
          explorers[p.seat] = {
            seat: p.seat,
            name: p.name,
            qIdx: 0,
            score: 0,
            streak: 0,
            finished: false,
          };
        } else {
          explorers[p.seat] = { ...explorers[p.seat], name: p.name };
        }
      }
      room.state = { ...cur, explorers };
    } else if (room.gameType === 'pancing-laguna-santai') {
      room.state = createLagoonFishingState(activePlayers);
    } else if (room.gameType === 'kode-rahasia-master') {
      room.state = createMastermindDuelState(activePlayers, Date.now());
    } else if (room.gameType === 'rantai-kata-duel') {
      room.state = createWordChainState(activePlayers, Date.now());
    } else if (room.gameType === 'duel-memori-pasangan') {
      room.state = createMemoryDuelState(activePlayers, Date.now());
    } else if (room.gameType === 'bursa-rempah-niaga') {
      room.state = createSpiceExchangeState(activePlayers);
    } else if (room.gameType === 'sidang-dewan-kerajaan') {
      room.state = createRoyalCouncilState(activePlayers);
    } else if (room.gameType === 'lentera-kilat') {
      room.state = createLanternDashState(activePlayers, Date.now());
    } else if (room.gameType === 'benteng-gurun-badai') {
      room.state = createDesertBastionState(activePlayers, Date.now());
    } else if (room.gameType === 'kafilah-jalur-sutra') {
      room.state = createSilkCaravanState(activePlayers);
    } else if (room.gameType === 'dek-hikayat-elemen') {
      room.state = createFiveTomeDeckState(activePlayers, Date.now());
    } else if (room.gameType === 'bintang-ilmu-falak') {
      const cur = room.state as FalakQuizState;
      const scholars = { ...cur.scholars };
      for (const p of activePlayers) {
        if (!scholars[p.seat]) {
          scholars[p.seat] = {
            seat: p.seat,
            name: p.name,
            qIdx: 0,
            score: 0,
            streak: 0,
            finished: false,
          };
        } else {
          scholars[p.seat] = { ...scholars[p.seat], name: p.name };
        }
      }
      room.state = { ...cur, scholars };
    } else if (room.gameType === 'taman-mozaik-batik') {
      room.state = createMosaicBatikState(activePlayers);
    } else if (room.gameType === 'neraca-timbangan-emas') {
      room.state = createGoldenScaleState(activePlayers, Date.now());
    } else if (room.gameType === 'jembatan-lima-bahasa') {
      const cur = room.state as FiveTongueBridgeState;
      const players = { ...cur.players };
      for (const p of activePlayers) {
        if (!players[p.seat]) {
          players[p.seat] = {
            seat: p.seat,
            name: p.name,
            rIdx: 0,
            score: 0,
            streak: 0,
            finished: false,
          };
        } else {
          players[p.seat] = { ...players[p.seat], name: p.name };
        }
      }
      room.state = { ...cur, players };
    } else if (room.gameType === 'pola-gamelan-oud') {
      room.state = createGamelanOudState(activePlayers, Date.now());
    } else if (room.gameType === 'bandar-rempah-kopi') {
      room.state = createHarborBazaarState(activePlayers);
    } else if (room.gameType === 'hikayat-dua-samudra') {
      room.state = createTwoSeasChronicleState(activePlayers);
    } else if (room.gameType === 'layang-angin-senja') {
      room.state = createKiteDashState(activePlayers, Date.now());
    } else if (room.gameType === 'panah-surya-oasis') {
      room.state = createSunbowOasisState(activePlayers);
    } else if (room.gameType === 'kapal-pinisi-badai') {
      room.state = createPinisiArmadaState(activePlayers);
    } else if (room.gameType === 'catur-benteng-keraton') {
      room.state = createPalaceKeepState(activePlayers);
    } else if (room.gameType === 'kartu-sultan-pasar') {
      room.state = createSultanAuctionState(activePlayers);
    } else if (room.gameType === 'domino-bintang-lima') {
      room.state = createDominoStarState(activePlayers);
    } else if (room.gameType === 'jelajah-herbal-rempah') {
      room.state = createWave2QuizState(activePlayers, 'herbs');
    } else if (room.gameType === 'hitung-hisab-kilat') {
      room.state = createHisabSprintState(activePlayers);
    } else if (room.gameType === 'racik-teh-rempah') {
      room.state = createTeaBrewState(activePlayers);
    } else if (room.gameType === 'kolam-koi-teratai') {
      room.state = createKoiPondState(activePlayers);
    } else if (room.gameType === 'gerbang-sandi-astrolab') {
      room.state = createAstrolabeLockState(activePlayers, Date.now());
    } else if (room.gameType === 'labirin-cahaya-cermin') {
      room.state = createMirrorGridState(activePlayers);
    } else if (room.gameType === 'peribahasa-lima-basa') {
      room.state = createWave2QuizState(activePlayers, 'proverbs');
    } else if (room.gameType === 'susun-aksara-pasar') {
      room.state = createAnagramDuelState(activePlayers);
    } else if (room.gameType === 'pasangan-motif-tenun') {
      room.state = createWeavingMemoryState(activePlayers, Date.now());
    } else if (room.gameType === 'jejak-bintang-pelaut') {
      room.state = createStarMemoryState(activePlayers);
    } else if (room.gameType === 'kebun-kurma-cengkeh') {
      room.state = createOrchardState(activePlayers);
    } else if (room.gameType === 'bengkel-batik-keramik') {
      room.state = createAtelierState(activePlayers);
    } else if (room.gameType === 'musafir-seribu-kota') {
      room.state = createWave2NarrativeState(activePlayers, 'traveler');
    } else if (room.gameType === 'sidang-penjaga-pustaka') {
      room.state = createWave2NarrativeState(activePlayers, 'library');
    } else if (room.gameType === 'community-custom') {
      const cur = (room.state || {}) as {
        gameSlug?: string;
        scores?: Record<number, number>;
        names?: Record<number, string>;
        turnSeat?: number;
        lastEvent?: string;
        events?: { seat: number; kind: string; score?: number; at: number }[];
        sharedData?: Record<string, unknown>;
      };
      const scores = { ...(cur.scores || {}) };
      const names = { ...(cur.names || {}) };
      for (const p of activePlayers) {
        if (scores[p.seat] === undefined) scores[p.seat] = 0;
        names[p.seat] = p.name;
      }
      room.state = {
        ...cur,
        scores,
        names,
        lastEvent: `${activePlayers[activePlayers.length - 1]?.name || 'Pemain'} bergabung ke room!`,
      };
    }
  }

  private appendPresenceEvent(
    room: RoomRecord,
    type: RoomPresenceEventType,
    seat: RoomSeat,
    playerName: string
  ): void {
    const now = Date.now();
    const list = Array.isArray(room.presenceEvents) ? room.presenceEvents : [];
    const next: RoomPresenceEvent = {
      id: `${type}-${seat}-${now}-${list.length}`,
      type,
      seat,
      playerName,
      at: now,
    };
    room.presenceEvents = [...list.slice(-11), next];
  }

  createRoom(
    gameType: MultiplayerGameType,
    clientId: string,
    playerName: string,
    options?: Record<string, unknown>
  ): RoomRecord {
    const preferred =
      typeof options?.preferredCode === 'string' ? normalizeRoomCode(options.preferredCode) : '';
    let code = preferred.length === 6 && !this.rooms.has(preferred) ? preferred : generateRoomCode();
    while (this.rooms.has(code)) {
      code = generateRoomCode();
    }

    const cfg = MULTIPLAYER_GAME_CONFIG[gameType] || { minPlayers: 2, maxPlayers: 2 };
    const cleanName = playerName.trim().slice(0, 28) || 'Pemain 1';
    const hostSub = typeof options?.hostSub === 'string' ? options.hostSub : undefined;
    const authMode: RoomAuthMode = options?.authMode === 'access_code' ? 'access_code' : 'sso';
    const now = Date.now();

    const room: RoomRecord = {
      code,
      gameType,
      maxPlayers: cfg.maxPlayers,
      minPlayers: cfg.minPlayers,
      hostSub,
      hostName: cleanName,
      players: {
        1: {
          clientId,
          name: cleanName,
          seat: 1,
          connected: true,
          isHost: true,
          authMode,
          userSub: hostSub,
        },
      },
      state: this.createInitialGameState(gameType, options, [{ seat: 1, name: cleanName }]),
      pauseState: null,
      presenceEvents: [
        {
          id: `joined-1-${now}-0`,
          type: 'joined',
          seat: 1,
          playerName: cleanName,
          at: now,
        },
      ],
      version: 1,
      updatedAt: now,
    };
    this.rooms.set(code, room);
    return room;
  }

  joinRoom(
    rawCode: string,
    gameType: MultiplayerGameType,
    clientId: string,
    playerName: string,
    meta?: { authMode?: RoomAuthMode; userSub?: string }
  ): { ok: true; room: RoomRecord; seat: RoomSeat } | { ok: false; error: string } {
    const code = normalizeRoomCode(rawCode);
    const room = this.rooms.get(code);
    if (!room) return { ok: false, error: 'Kode akses room tidak ditemukan.' };
    if (room.gameType !== gameType) {
      return { ok: false, error: 'Kode akses ini milik permainan yang berbeda.' };
    }

    const allowedSeats = ALL_ROOM_SEATS.slice(0, room.maxPlayers);

    // Rejoin existing seat idempotently
    for (const s of allowedSeats) {
      const existing = room.players[s];
      if (existing && existing.clientId === clientId) {
        const wasDisconnected = !existing.connected;
        existing.connected = true;
        if (wasDisconnected) {
          this.appendPresenceEvent(room, 'rejoined', s, existing.name);
        }
        if (
          room.pauseState &&
          room.pauseState.reason === 'player_disconnected' &&
          room.pauseState.pausedByClientId === clientId
        ) {
          room.pauseState = null;
        }
        room.version += 1;
        room.updatedAt = Date.now();
        return { ok: true, room, seat: s };
      }
    }

    // Take lowest open seat up to room.maxPlayers
    const openSeat = allowedSeats.find((s) => !room.players[s]) || null;
    if (!openSeat) {
      return {
        ok: false,
        error: `Room sudah penuh (${room.maxPlayers}/${room.maxPlayers} pemain).`,
      };
    }

    const cleanName = playerName.trim().slice(0, 28) || `Pemain ${openSeat}`;
    room.players[openSeat] = {
      clientId,
      name: cleanName,
      seat: openSeat,
      connected: true,
      isHost: openSeat === 1,
      authMode: meta?.authMode || 'access_code',
      userSub: meta?.userSub,
    };

    this.appendPresenceEvent(room, 'joined', openSeat, cleanName);
    const connectedCount = allowedSeats.filter((s) => Boolean(room.players[s]?.connected)).length;
    if (room.pauseState?.reason === 'player_left' && connectedCount >= room.minPlayers) {
      room.pauseState = null;
    }

    this.syncMultiUserStateOnJoin(room);
    room.version += 1;
    room.updatedAt = Date.now();
    return { ok: true, room, seat: openSeat };
  }

  applyMove(
    rawCode: string,
    clientId: string,
    action: Record<string, unknown>
  ): { ok: true; room: RoomRecord } | { ok: false; error: string } {
    const code = normalizeRoomCode(rawCode);
    const room = this.rooms.get(code);
    if (!room) return { ok: false, error: 'Room tidak ditemukan.' };

    const allowedSeats = ALL_ROOM_SEATS.slice(0, room.maxPlayers);
    const seat = allowedSeats.find((s) => room.players[s]?.clientId === clientId) || null;
    if (!seat) return { ok: false, error: 'Anda bukan peserta di room ini.' };

    if (room.pauseState) {
      return {
        ok: false,
        error: `Permainan sedang dijeda (${room.pauseState.pausedByName}). Lanjutkan permainan terlebih dahulu.`,
      };
    }

    const activePlayerCount = allowedSeats.filter((s) => Boolean(room.players[s])).length;
    if (activePlayerCount < room.minPlayers) {
      return {
        ok: false,
        error: `Menunggu minimal ${room.minPlayers} pemain bergabung ke room.`,
      };
    }

    const seat2P: PlayerSeat = seat === 2 ? 2 : 1;
    let nextState: unknown = null;

    if (room.gameType === 'tic-tac-toe-duel') {
      nextState = applyTttMove(room.state as TttState, Number(action.index), seat2P);
    } else if (room.gameType === 'dots-and-boxes') {
      const kind = action.kind === 'v' ? 'v' : 'h';
      nextState = applyDotsBoxesEdge(
        room.state as DotsBoxesState,
        kind,
        Number(action.r),
        Number(action.c),
        seat2P
      );
    } else if (room.gameType === 'math-duel-arena') {
      const res = applyMathDuelAnswer(room.state as MathDuelState, seat2P, Number(action.value));
      nextState = res.state;
    } else if (room.gameType === 'ular-tangga-nusantara') {
      nextState = rollSnakesLaddersTurn(room.state as SnakesLaddersState, seat2P);
    } else if (room.gameType === 'ludo-mini-nusantara') {
      const ludo = room.state as LudoMiniState;
      if (action.type === 'roll') {
        nextState = rollLudoDice(ludo, seat2P);
      } else if (action.type === 'move') {
        nextState = applyLudoTokenMove(ludo, seat2P, Number(action.tokenIdx));
      }
    } else if (room.gameType === 'duel-pong-neon') {
      if (seat === 1 && (action.scorer === 1 || action.scorer === 2)) {
        const cur = room.state as PongRoomState;
        if (cur.winner === null) {
          const scores = { ...cur.scores };
          scores[action.scorer as PlayerSeat] += 1;
          const winner =
            scores[action.scorer as PlayerSeat] >= cur.winTarget
              ? (action.scorer as PlayerSeat)
              : null;
          nextState = { ...cur, scores, winner };
        }
      }
    } else if (room.gameType === 'undercover-kata-rahasia') {
      const cur = room.state as UndercoverState;
      if (action.type === 'clue') {
        nextState = submitUndercoverClue(cur, seat, String(action.clue || ''));
      } else if (action.type === 'vote') {
        nextState = castUndercoverVote(cur, seat, Number(action.suspectSeat));
      }
    } else if (room.gameType === 'kuis-pesta-pertempuran') {
      nextState = applyPartyQuizAnswer(
        room.state as PartyQuizState,
        seat,
        Number(action.choiceIdx),
        room.players[seat]?.name
      );
    } else if (room.gameType === 'balap-ketik-cepat') {
      nextState = applyTypingRaceProgress(
        room.state as TypingRaceState,
        seat,
        Number(action.progressPct),
        Number(action.wpm),
        room.players[seat]?.name
      );
    } else if (room.gameType === 'tank-taktis-pvp') {
      const kind =
        action.kind === 'fire' ? 'fire' : action.kind === 'shield' ? 'shield' : 'move';
      nextState = applyTankTacticalAction(room.state as TankTacticalState, seat, {
        kind,
        dr: Number(action.dr),
        dc: Number(action.dc),
      });
    } else if (room.gameType === 'rebutan-kubah-neon') {
      nextState = applyNeonDomeClaim(room.state as NeonDomeState, seat, Number(action.cellIdx));
    } else if (room.gameType === 'duel-meriam-artileri') {
      nextState = applyArtilleryAction(
        room.state as ArtilleryDuelState,
        seat,
        String(action.command || 'cannon_low') as ArtilleryCommand,
        action.targetSeat ? Number(action.targetSeat) : undefined
      );
    } else if (room.gameType === 'heksagon-penakluk') {
      nextState = applyTerritoryMove(
        room.state as TerritoryConquestState,
        seat,
        Number(action.cellIdx)
      );
    } else if (room.gameType === 'perang-kartu-tinggi') {
      nextState = applyElementalCardPlay(
        room.state as ElementalCardWarState,
        seat,
        Number(action.cardIdx)
      );
    } else if (room.gameType === 'duel-geografi-nusantara') {
      nextState = applyGeoNusantaraAnswer(
        room.state as GeoNusantaraState,
        seat,
        Number(action.choiceIdx),
        room.players[seat]?.name
      );
    } else if (room.gameType === 'pancing-laguna-santai') {
      nextState = applyLagoonCast(
        room.state as LagoonFishingState,
        seat,
        String(action.zoneId || 'karang') as LagoonZoneId
      );
    } else if (room.gameType === 'kode-rahasia-master') {
      nextState = applyMastermindGuess(
        room.state as MastermindDuelState,
        seat,
        Array.isArray(action.digits) ? (action.digits as number[]) : [1, 2, 3, 4]
      );
    } else if (room.gameType === 'rantai-kata-duel') {
      nextState = applyWordChainSubmit(
        room.state as WordChainState,
        seat,
        String(action.word || '')
      );
    } else if (room.gameType === 'duel-memori-pasangan') {
      nextState = applyMemoryPairPick(
        room.state as MemoryDuelState,
        seat,
        Number(action.idxA),
        Number(action.idxB)
      );
    } else if (room.gameType === 'bursa-rempah-niaga') {
      nextState = applySpiceTradeAction(
        room.state as SpiceExchangeState,
        seat,
        String(action.cmd || 'dividend') as SpiceTradeCmd
      );
    } else if (room.gameType === 'sidang-dewan-kerajaan') {
      nextState = applyRoyalCouncilVote(
        room.state as RoyalCouncilState,
        seat,
        Number(action.choiceIdx)
      );
    } else if (room.gameType === 'lentera-kilat') {
      nextState = applyLanternClaim(room.state as LanternDashState, seat, Number(action.cellIdx));
    } else if (room.gameType === 'benteng-gurun-badai') {
      nextState = applyBastionAction(
        room.state as DesertBastionState,
        seat,
        String(action.command || 'fire_arrow') as BastionCommand,
        action.targetSeat ? Number(action.targetSeat) : undefined
      );
    } else if (room.gameType === 'kafilah-jalur-sutra') {
      nextState = applySilkCaravanMove(room.state as SilkCaravanState, seat, Number(action.cellIdx));
    } else if (room.gameType === 'dek-hikayat-elemen') {
      nextState = applyFiveTomePlay(room.state as FiveTomeDeckState, seat, Number(action.cardIdx));
    } else if (room.gameType === 'bintang-ilmu-falak') {
      nextState = applyFalakAnswer(
        room.state as FalakQuizState,
        seat,
        Number(action.choiceIdx),
        room.players[seat]?.name
      );
    } else if (room.gameType === 'taman-mozaik-batik') {
      nextState = applyMosaicPlacement(
        room.state as MosaicBatikState,
        seat,
        Number(action.cellIdx),
        String(action.motif || 'zellige_star') as CourtyardMotif
      );
    } else if (room.gameType === 'neraca-timbangan-emas') {
      if (action.kind === 'declare' && Array.isArray(action.guess)) {
        const g = (action.guess as number[]).slice(0, 4);
        if (g.length === 4) {
          nextState = applyGoldenScaleAction(room.state as GoldenScaleState, seat, {
            kind: 'declare',
            guess: [Number(g[0]), Number(g[1]), Number(g[2]), Number(g[3])],
          });
        }
      } else {
        nextState = applyGoldenScaleAction(room.state as GoldenScaleState, seat, {
          kind: 'weigh',
          leftJars: Array.isArray(action.leftJars) ? (action.leftJars as number[]).map(Number) : [0],
          rightJars: Array.isArray(action.rightJars) ? (action.rightJars as number[]).map(Number) : [1],
        });
      }
    } else if (room.gameType === 'jembatan-lima-bahasa') {
      nextState = applyFiveTongueAnswer(
        room.state as FiveTongueBridgeState,
        seat,
        Number(action.pickedWordIdx),
        room.players[seat]?.name
      );
    } else if (room.gameType === 'pola-gamelan-oud') {
      nextState = applyGamelanEchoSubmit(
        room.state as GamelanOudState,
        seat,
        Array.isArray(action.notes) ? (action.notes as number[]).map(Number) : []
      );
    } else if (room.gameType === 'bandar-rempah-kopi') {
      nextState = applyHarborBazaarAction(
        room.state as HarborBazaarState,
        seat,
        String(action.cmd || 'harbor_toll') as BazaarActionCmd
      );
    } else if (room.gameType === 'hikayat-dua-samudra') {
      nextState = applyTwoSeasVote(
        room.state as TwoSeasChronicleState,
        seat,
        Number(action.choiceIdx)
      );
    } else if (room.gameType === 'layang-angin-senja') {
      nextState = applyKiteDashClaim(room.state as KiteDashState, seat, Number(action.cellIdx));
    } else if (room.gameType === 'panah-surya-oasis') {
      const pwr: BowPower =
        action.power === 'low' || action.power === 'high' ? action.power : 'mid';
      nextState = applySunbowShot(room.state as SunbowOasisState, seat, pwr);
    } else if (room.gameType === 'kapal-pinisi-badai') {
      const cmd = String(action.action || 'broadside') as PinisiAction;
      nextState = applyPinisiAction(room.state as PinisiArmadaState, seat, cmd);
    } else if (room.gameType === 'catur-benteng-keraton') {
      const piece = String(action.piece || 'sentry') as PalacePieceKind;
      nextState = applyPalaceKeepMove(
        room.state as PalaceKeepState,
        seat,
        Number(action.cellIdx),
        piece
      );
    } else if (room.gameType === 'kartu-sultan-pasar') {
      nextState = applySultanBid(room.state as SultanAuctionState, seat, Number(action.cardValue));
    } else if (room.gameType === 'domino-bintang-lima') {
      if (action.kind === 'draw_pass') {
        nextState = applyDominoMove(room.state as DominoStarState, seat, { kind: 'draw_pass' });
      } else {
        const side = action.side === 'left' ? 'left' : 'right';
        nextState = applyDominoMove(room.state as DominoStarState, seat, {
          kind: 'play',
          tileIdx: Number(action.tileIdx),
          side,
        });
      }
    } else if (
      room.gameType === 'jelajah-herbal-rempah' ||
      room.gameType === 'peribahasa-lima-basa'
    ) {
      nextState = applyWave2QuizAnswer(room.state as Wave2QuizState, seat, Number(action.choiceIdx));
    } else if (room.gameType === 'hitung-hisab-kilat') {
      nextState = applyHisabAnswer(room.state as HisabSprintState, seat, Number(action.value));
    } else if (room.gameType === 'racik-teh-rempah') {
      const ings = Array.isArray(action.ingredients)
        ? (action.ingredients as unknown[]).map(String)
        : [];
      nextState = applyTeaBrewSubmit(room.state as TeaBrewState, seat, ings);
    } else if (room.gameType === 'kolam-koi-teratai') {
      const item = String(action.item || 'lotus') as PondItemKind;
      nextState = applyKoiPondPlace(room.state as KoiPondState, seat, Number(action.cellIdx), item);
    } else if (room.gameType === 'gerbang-sandi-astrolab') {
      const arr = Array.isArray(action.rings) ? (action.rings as number[]).map(Number) : [0, 0, 0];
      nextState = applyAstrolabeGuess(room.state as AstrolabeLockState, seat, [
        arr[0] ?? 0,
        arr[1] ?? 0,
        arr[2] ?? 0,
      ]);
    } else if (room.gameType === 'labirin-cahaya-cermin') {
      nextState = applyMirrorToggle(room.state as MirrorGridState, seat, Number(action.cellIdx));
    } else if (room.gameType === 'susun-aksara-pasar') {
      nextState = applyAnagramSubmit(
        room.state as AnagramDuelState,
        seat,
        Boolean(action.isCorrect)
      );
    } else if (room.gameType === 'pasangan-motif-tenun') {
      nextState = applyWeavingPairPick(
        room.state as WeavingMemoryState,
        seat,
        Number(action.idxA),
        Number(action.idxB)
      );
    } else if (room.gameType === 'jejak-bintang-pelaut') {
      const cells = Array.isArray(action.cells) ? (action.cells as unknown[]).map(Number) : [];
      nextState = applyStarMemorySubmit(room.state as StarMemoryState, seat, cells);
    } else if (room.gameType === 'kebun-kurma-cengkeh') {
      const act = String(action.action || 'harvest') as OrchardAction;
      nextState = applyOrchardAction(room.state as OrchardState, seat, act);
    } else if (room.gameType === 'bengkel-batik-keramik') {
      const act = String(action.action || 'royal_showcase') as AtelierAction;
      nextState = applyAtelierAction(room.state as AtelierState, seat, act);
    } else if (
      room.gameType === 'musafir-seribu-kota' ||
      room.gameType === 'sidang-penjaga-pustaka'
    ) {
      nextState = applyWave2NarrativeVote(
        room.state as Wave2NarrativeState,
        seat,
        Number(action.choiceIdx)
      );
    } else if (room.gameType === 'community-custom') {
      const cur = (room.state || {}) as {
        gameSlug?: string;
        scores?: Record<number, number>;
        names?: Record<number, string>;
        turnSeat?: number;
        lastEvent?: string;
        events?: { seat: number; kind: string; score?: number; at: number }[];
        sharedData?: Record<string, unknown>;
      };
      const scores = { ...(cur.scores || {}) };
      if (typeof action.score === 'number' && Number.isFinite(action.score)) {
        scores[seat] = Math.max(0, Math.min(10_000_000, Math.round(action.score)));
      }
      const kind = String(action.kind || 'move').slice(0, 48);
      const events = [
        ...(Array.isArray(cur.events) ? cur.events : []).slice(-19),
        { seat, kind, score: scores[seat], at: Date.now() },
      ];
      const activeSeats = allowedSeats.filter((s) => Boolean(room.players[s]));
      const curIdx = activeSeats.indexOf(seat);
      const nextTurn = activeSeats.length > 0 ? activeSeats[(curIdx + 1) % activeSeats.length] : seat;
      const sharedData =
        action.sharedData && typeof action.sharedData === 'object'
          ? { ...(cur.sharedData || {}), ...(action.sharedData as Record<string, unknown>) }
          : cur.sharedData || {};
      nextState = {
        ...cur,
        scores,
        turnSeat: nextTurn,
        lastEvent: `P${seat} (${room.players[seat]?.name || `P${seat}`}) → ${kind}`,
        events,
        sharedData,
      };
    }

    if (!nextState) {
      return { ok: false, error: 'Langkah tidak valid atau bukan giliran Anda.' };
    }
    room.state = nextState;
    room.version += 1;
    room.updatedAt = Date.now();
    return { ok: true, room };
  }

  pauseRoom(
    rawCode: string,
    clientId: string
  ): { ok: true; room: RoomRecord } | { ok: false; error: string } {
    const code = normalizeRoomCode(rawCode);
    const room = this.rooms.get(code);
    if (!room) return { ok: false, error: 'Room tidak ditemukan.' };

    const allowedSeats = ALL_ROOM_SEATS.slice(0, room.maxPlayers);
    const seat = allowedSeats.find((s) => room.players[s]?.clientId === clientId) || null;
    if (!seat) return { ok: false, error: 'Anda bukan peserta di room ini.' };
    const player = room.players[seat]!;

    if (room.pauseState && room.pauseState.reason === 'player_paused') {
      return { ok: true, room };
    }

    room.pauseState = {
      pausedByClientId: clientId,
      pausedBySeat: seat,
      pausedByName: player.name,
      pausedAt: Date.now(),
      reason: 'player_paused',
    };
    this.appendPresenceEvent(room, 'paused', seat, player.name);
    room.version += 1;
    room.updatedAt = Date.now();
    return { ok: true, room };
  }

  resumeRoom(
    rawCode: string,
    clientId: string
  ): { ok: true; room: RoomRecord } | { ok: false; error: string } {
    const code = normalizeRoomCode(rawCode);
    const room = this.rooms.get(code);
    if (!room) return { ok: false, error: 'Room tidak ditemukan.' };

    const allowedSeats = ALL_ROOM_SEATS.slice(0, room.maxPlayers);
    const seat = allowedSeats.find((s) => room.players[s]?.clientId === clientId) || null;
    if (!seat) return { ok: false, error: 'Anda bukan peserta di room ini.' };
    const player = room.players[seat]!;

    if (!room.pauseState) {
      return { ok: true, room };
    }

    const canForceResume =
      room.pauseState.pausedByClientId === clientId ||
      Boolean(player.isHost) ||
      room.pauseState.reason !== 'player_paused';

    if (!canForceResume) {
      return {
        ok: false,
        error: `Menunggu ${room.pauseState.pausedByName} (atau Host) untuk melanjutkan permainan.`,
      };
    }

    room.pauseState = null;
    this.appendPresenceEvent(room, 'resumed', seat, player.name);
    room.version += 1;
    room.updatedAt = Date.now();
    return { ok: true, room };
  }

  leaveRoom(rawCode: string, clientId: string): RoomRecord | null {
    const code = normalizeRoomCode(rawCode);
    const room = this.rooms.get(code);
    if (!room) return null;

    let leavingPlayer: RoomPlayer | null = null;
    for (const s of ALL_ROOM_SEATS) {
      if (room.players[s]?.clientId === clientId) {
        leavingPlayer = room.players[s]!;
        delete room.players[s];
        break;
      }
    }

    const remainingConnected = ALL_ROOM_SEATS.map((s) => room.players[s]).filter(
      (p): p is RoomPlayer => Boolean(p && p.connected)
    );

    if (remainingConnected.length === 0) {
      this.rooms.delete(code);
      return null;
    }

    if (leavingPlayer) {
      this.appendPresenceEvent(room, 'left', leavingPlayer.seat, leavingPlayer.name);
      // Promote first connected player to Host if Host left
      if (leavingPlayer.isHost && remainingConnected[0]) {
        remainingConnected[0].isHost = true;
        room.hostName = remainingConnected[0].name;
      }
      room.pauseState = {
        pausedByClientId: leavingPlayer.clientId,
        pausedBySeat: leavingPlayer.seat,
        pausedByName: leavingPlayer.name,
        pausedAt: Date.now(),
        reason: 'player_left',
      };
    }

    room.version += 1;
    room.updatedAt = Date.now();
    return room;
  }

  rematch(rawCode: string, clientId: string, options?: Record<string, unknown>): RoomRecord | null {
    const code = normalizeRoomCode(rawCode);
    const room = this.rooms.get(code);
    if (!room) return null;
    const allowedSeats = ALL_ROOM_SEATS.slice(0, room.maxPlayers);
    const isParticipant = allowedSeats.some((s) => room.players[s]?.clientId === clientId);
    if (!isParticipant) return null;

    const activePlayers = allowedSeats
      .map((s) => room.players[s])
      .filter((p): p is RoomPlayer => Boolean(p))
      .map((p) => ({ seat: p.seat, name: p.name }));

    room.state = this.createInitialGameState(room.gameType, options, activePlayers);
    room.pauseState = null;
    room.version += 1;
    room.updatedAt = Date.now();
    return room;
  }

  markDisconnected(rawCode: string, clientId: string): RoomRecord | null {
    const code = normalizeRoomCode(rawCode);
    const room = this.rooms.get(code);
    if (!room) return null;

    let disconnectedPlayer: RoomPlayer | null = null;
    for (const s of ALL_ROOM_SEATS) {
      if (room.players[s]?.clientId === clientId) {
        if (room.players[s]!.connected) {
          disconnectedPlayer = room.players[s]!;
        }
        room.players[s]!.connected = false;
      }
    }

    const remainingConnected = Object.values(room.players).filter((p) => p?.connected);
    if (remainingConnected.length === 0) {
      this.rooms.delete(code);
      return null;
    }

    if (disconnectedPlayer) {
      this.appendPresenceEvent(room, 'disconnected', disconnectedPlayer.seat, disconnectedPlayer.name);
      if (!room.pauseState) {
        room.pauseState = {
          pausedByClientId: disconnectedPlayer.clientId,
          pausedBySeat: disconnectedPlayer.seat,
          pausedByName: disconnectedPlayer.name,
          pausedAt: Date.now(),
          reason: 'player_disconnected',
        };
      }
    }

    room.version += 1;
    room.updatedAt = Date.now();
    return room;
  }

  getRoom(rawCode: string): RoomRecord | undefined {
    return this.rooms.get(normalizeRoomCode(rawCode));
  }

  hydrateRoom(record: RoomRecord): void {
    if (record && record.code) {
      this.rooms.set(normalizeRoomCode(record.code), {
        ...record,
        pauseState: record.pauseState ?? null,
        presenceEvents: Array.isArray(record.presenceEvents) ? record.presenceEvents : [],
      });
    }
  }

  toSnapshot(room: RoomRecord): RoomSnapshot {
    const players: RoomSnapshot['players'] = [];
    for (const s of ALL_ROOM_SEATS) {
      const p = room.players[s];
      if (p) {
        players.push({
          seat: p.seat,
          name: p.name,
          connected: p.connected,
          isHost: p.isHost,
          authMode: p.authMode,
        });
      }
    }
    return {
      code: room.code,
      gameType: room.gameType,
      maxPlayers: room.maxPlayers,
      minPlayers: room.minPlayers,
      hostName: room.hostName,
      players,
      state: room.state,
      pauseState: room.pauseState ?? null,
      presenceEvents: Array.isArray(room.presenceEvents) ? room.presenceEvents : [],
      version: room.version,
    };
  }

  cleanupStaleRooms(maxIdleMs = 30 * 60 * 1000): void {
    const now = Date.now();
    for (const [code, room] of this.rooms.entries()) {
      if (now - room.updatedAt > maxIdleMs) {
        this.rooms.delete(code);
      }
    }
  }
}


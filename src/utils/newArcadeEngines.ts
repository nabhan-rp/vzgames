/**
 * Pure, deterministic game engines for the 10 new built-in client-only mini-games:
 * Congklak Nusantara, Balok Jatuh (Tetris), Mahjong Solitaire Santai,
 * Empat Beruntun (Connect 4), Gudang Logika (Sokoban), Cocok Kartu Satwa,
 * Studio Piksel Ceria, and Susun Kata Ceria.
 */

// ============================================================================
// 1. CONGKLAK NUSANTARA (7x2 Pits + 2 Lumbung Stores)
// Indices:
//   0..6   -> Player pits (left to right)
//   7      -> Player lumbung (store)
//   8..14  -> Bot pits (right to left visually on top row)
//   15     -> Bot lumbung (store)
// ============================================================================
export interface CongklakState {
  pits: number[]; // length 16
  turn: 'player' | 'bot';
  gameOver: boolean;
  winner: 'player' | 'bot' | 'draw' | null;
  lastEventId: string;
  lastEventEn: string;
}

export function createCongklakState(): CongklakState {
  const pits = [
    7, 7, 7, 7, 7, 7, 7, // 0..6 player pits
    0,                   // 7 player lumbung
    7, 7, 7, 7, 7, 7, 7, // 8..14 bot pits
    0,                   // 15 bot lumbung
  ];
  return {
    pits,
    turn: 'player',
    gameOver: false,
    winner: null,
    lastEventId: 'Pilih salah satu lubang bawah untuk mulai menebar 7 biji congklak.',
    lastEventEn: 'Tap any bottom pit to sow 7 Congklak seeds.',
  };
}

export function getValidCongklakMoves(state: CongklakState, side: 'player' | 'bot'): number[] {
  const start = side === 'player' ? 0 : 8;
  const valid: number[] = [];
  for (let i = start; i < start + 7; i += 1) {
    if (state.pits[i] > 0) valid.push(i);
  }
  return valid;
}

export function sowCongklakPit(state: CongklakState, pitIdx: number): CongklakState {
  if (state.gameOver) return state;
  const isPlayer = state.turn === 'player';
  const minPit = isPlayer ? 0 : 8;
  const maxPit = isPlayer ? 6 : 14;
  if (pitIdx < minPit || pitIdx > maxPit || state.pits[pitIdx] <= 0) {
    return state;
  }

  const pits = [...state.pits];
  const ownStore = isPlayer ? 7 : 15;
  const oppStore = isPlayer ? 15 : 7;

  let seeds = pits[pitIdx];
  pits[pitIdx] = 0;
  let curr = pitIdx;

  // Authentic single-lap sowing with capture ("nembak") and free turn on own store
  while (seeds > 0) {
    curr = (curr + 1) % 16;
    if (curr === oppStore) continue;
    pits[curr] += 1;
    seeds -= 1;
  }

  let extraTurn = false;
  let captured = 0;

  if (curr === ownStore) {
    extraTurn = true;
  } else if (curr >= minPit && curr <= maxPit && pits[curr] === 1) {
    // Nembak: landed in own previously empty pit; capture opposite pit if non-empty
    const oppositeIdx = 14 - curr;
    if (pits[oppositeIdx] > 0) {
      captured = pits[oppositeIdx] + 1;
      pits[ownStore] += captured;
      pits[oppositeIdx] = 0;
      pits[curr] = 0;
    }
  }

  let nextTurn: 'player' | 'bot' = extraTurn ? state.turn : isPlayer ? 'bot' : 'player';

  // Check if either side has no seeds left; sweep remaining seeds into respective stores
  const playerRemaining = pits.slice(0, 7).reduce((a, b) => a + b, 0);
  const botRemaining = pits.slice(8, 15).reduce((a, b) => a + b, 0);

  let gameOver = false;
  let winner: 'player' | 'bot' | 'draw' | null = null;

  if (playerRemaining === 0 || botRemaining === 0) {
    pits[7] += playerRemaining;
    pits[15] += botRemaining;
    for (let i = 0; i < 7; i += 1) pits[i] = 0;
    for (let i = 8; i < 15; i += 1) pits[i] = 0;
    gameOver = true;
    winner = pits[7] > pits[15] ? 'player' : pits[15] > pits[7] ? 'bot' : 'draw';
  } else {
    // If next player has no seeds (handled above), safety check
    const nextHasMoves =
      nextTurn === 'player' ? playerRemaining > 0 : botRemaining > 0;
    if (!nextHasMoves) {
      nextTurn = nextTurn === 'player' ? 'bot' : 'player';
    }
  }

  const actorId = isPlayer ? 'Anda' : 'Bot Nusantara';
  const actorEn = isPlayer ? 'You' : 'Bot';

  let lastEventId = `${actorId} menebar dari lubang ${(pitIdx % 8) + 1}.`;
  let lastEventEn = `${actorEn} sowed from pit ${(pitIdx % 8) + 1}.`;

  if (gameOver) {
    lastEventId =
      winner === 'player'
        ? `Permainan selesai! Anda menang ${pits[7]} – ${pits[15]}.`
        : winner === 'bot'
        ? `Permainan selesai! Bot unggul ${pits[15]} – ${pits[7]}.`
        : `Seri! Skor akhir ${pits[7]} – ${pits[15]}.`;
    lastEventEn =
      winner === 'player'
        ? `Game over! You won ${pits[7]} – ${pits[15]}.`
        : winner === 'bot'
        ? `Game over! Bot won ${pits[15]} – ${pits[7]}.`
        : `Draw! Final score ${pits[7]} – ${pits[15]}.`;
  } else if (extraTurn) {
    lastEventId = `${actorId} mendarat di Lumbung — dapat giliran bonus!`;
    lastEventEn = `${actorEn} landed in the store — bonus turn!`;
  } else if (captured > 0) {
    lastEventId = `${actorId} MENEMBAK +${captured} biji dari lubang seberang!`;
    lastEventEn = `${actorEn} CAPTURED +${captured} seeds from across the board!`;
  }

  return {
    pits,
    turn: nextTurn,
    gameOver,
    winner,
    lastEventId,
    lastEventEn,
  };
}

export function chooseCongklakBotMove(state: CongklakState): number | null {
  const moves = getValidCongklakMoves(state, 'bot');
  if (moves.length === 0) return null;

  let bestMove = moves[0];
  let bestScore = -Infinity;

  for (const pit of moves) {
    const sim = sowCongklakPit(state, pit);
    const storeGain = sim.pits[15] - state.pits[15];
    const bonusTurnVal = !sim.gameOver && sim.turn === 'bot' ? 3.5 : 0;
    const score = storeGain * 2 + bonusTurnVal + (14 - pit) * 0.05;
    if (score > bestScore) {
      bestScore = score;
      bestMove = pit;
    }
  }
  return bestMove;
}

// ============================================================================
// 2. EMPAT BERUNTUN (CONNECT 4 TAKTIS — 6x7 Grid + 3-Difficulty Bot)
// ============================================================================
export type C4Cell = 0 | 1 | 2; // 0 empty, 1 player, 2 bot
export const C4_ROWS = 6;
export const C4_COLS = 7;

export function createConnect4Board(): C4Cell[][] {
  return Array.from({ length: C4_ROWS }, () => Array<C4Cell>(C4_COLS).fill(0));
}

export function dropConnect4Piece(
  board: C4Cell[][],
  col: number,
  piece: 1 | 2
): { board: C4Cell[][]; row: number } | null {
  if (col < 0 || col >= C4_COLS) return null;
  for (let r = C4_ROWS - 1; r >= 0; r -= 1) {
    if (board[r][col] === 0) {
      const next = board.map((row) => [...row]);
      next[r][col] = piece;
      return { board: next, row: r };
    }
  }
  return null;
}

export function checkConnect4Winner(
  board: C4Cell[][]
): { winner: 1 | 2 | 'draw' | null; line: [number, number][] } {
  const dirs: [number, number][] = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];

  for (let r = 0; r < C4_ROWS; r += 1) {
    for (let c = 0; c < C4_COLS; c += 1) {
      const p = board[r][c];
      if (p === 0) continue;
      for (const [dr, dc] of dirs) {
        const line: [number, number][] = [[r, c]];
        for (let k = 1; k < 4; k += 1) {
          const nr = r + dr * k;
          const nc = c + dc * k;
          if (
            nr >= 0 &&
            nr < C4_ROWS &&
            nc >= 0 &&
            nc < C4_COLS &&
            board[nr][nc] === p
          ) {
            line.push([nr, nc]);
          }
        }
        if (line.length === 4) {
          return { winner: p, line };
        }
      }
    }
  }

  const isFull = board[0].every((cell) => cell !== 0);
  if (isFull) return { winner: 'draw', line: [] };
  return { winner: null, line: [] };
}

function evaluateC4Window(cells: C4Cell[], piece: 1 | 2): number {
  const opp: 1 | 2 = piece === 2 ? 1 : 2;
  let ownCount = 0;
  let oppCount = 0;
  let emptyCount = 0;
  for (const c of cells) {
    if (c === piece) ownCount += 1;
    else if (c === opp) oppCount += 1;
    else emptyCount += 1;
  }
  if (ownCount === 4) return 1000;
  if (ownCount === 3 && emptyCount === 1) return 12;
  if (ownCount === 2 && emptyCount === 2) return 3;
  if (oppCount === 3 && emptyCount === 1) return -16;
  return 0;
}

function scoreConnect4Board(board: C4Cell[][]): number {
  let score = 0;
  // Prefer center column control
  for (let r = 0; r < C4_ROWS; r += 1) {
    if (board[r][3] === 2) score += 4;
    else if (board[r][3] === 1) score -= 3;
  }
  // Horizontal
  for (let r = 0; r < C4_ROWS; r += 1) {
    for (let c = 0; c <= C4_COLS - 4; c += 1) {
      score += evaluateC4Window(
        [board[r][c], board[r][c + 1], board[r][c + 2], board[r][c + 3]],
        2
      );
    }
  }
  // Vertical
  for (let c = 0; c < C4_COLS; c += 1) {
    for (let r = 0; r <= C4_ROWS - 4; r += 1) {
      score += evaluateC4Window(
        [board[r][c], board[r + 1][c], board[r + 2][c], board[r + 3][c]],
        2
      );
    }
  }
  // Diagonals
  for (let r = 0; r <= C4_ROWS - 4; r += 1) {
    for (let c = 0; c <= C4_COLS - 4; c += 1) {
      score += evaluateC4Window(
        [board[r][c], board[r + 1][c + 1], board[r + 2][c + 2], board[r + 3][c + 3]],
        2
      );
      score += evaluateC4Window(
        [board[r + 3][c], board[r + 2][c + 1], board[r + 1][c + 2], board[r][c + 3]],
        2
      );
    }
  }
  return score;
}

function minimaxC4(
  board: C4Cell[][],
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean
): { col: number; score: number } {
  const status = checkConnect4Winner(board);
  if (status.winner === 2) return { col: -1, score: 100000 + depth };
  if (status.winner === 1) return { col: -1, score: -100000 - depth };
  if (status.winner === 'draw' || depth === 0) {
    return { col: -1, score: scoreConnect4Board(board) };
  }

  const order = [3, 2, 4, 1, 5, 0, 6];
  const validCols = order.filter((c) => board[0][c] === 0);

  if (maximizing) {
    let bestScore = -Infinity;
    let bestCol = validCols[0];
    for (const col of validCols) {
      const dropped = dropConnect4Piece(board, col, 2);
      if (!dropped) continue;
      const evalRes = minimaxC4(dropped.board, depth - 1, alpha, beta, false);
      if (evalRes.score > bestScore) {
        bestScore = evalRes.score;
        bestCol = col;
      }
      alpha = Math.max(alpha, bestScore);
      if (alpha >= beta) break;
    }
    return { col: bestCol, score: bestScore };
  } else {
    let bestScore = Infinity;
    let bestCol = validCols[0];
    for (const col of validCols) {
      const dropped = dropConnect4Piece(board, col, 1);
      if (!dropped) continue;
      const evalRes = minimaxC4(dropped.board, depth - 1, alpha, beta, true);
      if (evalRes.score < bestScore) {
        bestScore = evalRes.score;
        bestCol = col;
      }
      beta = Math.min(beta, bestScore);
      if (alpha >= beta) break;
    }
    return { col: bestCol, score: bestScore };
  }
}

export function chooseConnect4BotCol(
  board: C4Cell[][],
  difficulty: 'easy' | 'medium' | 'hard'
): number {
  const validCols = [3, 2, 4, 1, 5, 0, 6].filter((c) => board[0][c] === 0);
  if (validCols.length === 0) return -1;

  // Always take immediate winning move or block immediate player win
  for (const col of validCols) {
    const winTest = dropConnect4Piece(board, col, 2);
    if (winTest && checkConnect4Winner(winTest.board).winner === 2) return col;
  }
  if (difficulty !== 'easy') {
    for (const col of validCols) {
      const blockTest = dropConnect4Piece(board, col, 1);
      if (blockTest && checkConnect4Winner(blockTest.board).winner === 1) return col;
    }
  }

  const depth = difficulty === 'easy' ? 1 : difficulty === 'medium' ? 3 : 4;
  return minimaxC4(board, depth, -Infinity, Infinity, true).col;
}

// ============================================================================
// 3. GUDANG LOGIKA (SOKOBAN — 8 Verified Solvable Levels)
// Legend: '#' wall, ' ' floor, '.' goal, '$' box, '*' box on goal, '@' player, '+' player on goal
// ============================================================================
export interface SokobanLevelSpec {
  id: number;
  titleId: string;
  titleEn: string;
  parMoves: number;
  rows: string[];
}

export const SOKOBAN_LEVELS: SokobanLevelSpec[] = [
  {
    id: 1,
    titleId: 'Gudang Pemula',
    titleEn: 'Starter Depot',
    parMoves: 8,
    rows: [
      '#######',
      '#  .  #',
      '#  $  #',
      '#  @  #',
      '#     #',
      '#######',
    ],
  },
  {
    id: 2,
    titleId: 'Dua Jalur Logistik',
    titleEn: 'Twin Lanes',
    parMoves: 16,
    rows: [
      '########',
      '# .  . #',
      '# $  $ #',
      '#  @@  #'.replace('@@', '@ '),
      '#      #',
      '########',
    ],
  },
  {
    id: 3,
    titleId: 'Tikungan Pelabuhan',
    titleEn: 'Harbor Corner',
    parMoves: 20,
    rows: [
      '########',
      '#   .  #',
      '# #$$# #',
      '#  @ . #',
      '#      #',
      '########',
    ],
  },
  {
    id: 4,
    titleId: 'Tiga Peti Rempah',
    titleEn: 'Three Spice Crates',
    parMoves: 26,
    rows: [
      '#########',
      '# . . . #',
      '#  $$$  #',
      '#   @   #',
      '#       #',
      '#########',
    ],
  },
  {
    id: 5,
    titleId: 'Koridor Tengah',
    titleEn: 'Central Corridor',
    parMoves: 30,
    rows: [
      '########',
      '#  .   #',
      '# # $# #',
      '#. $@$ #',
      '#  # . #',
      '#      #',
      '########',
    ],
  },
  {
    id: 6,
    titleId: 'Pilar Simetris',
    titleEn: 'Symmetric Pillars',
    parMoves: 32,
    rows: [
      '#########',
      '# .   . #',
      '# $ # $ #',
      '#   @   #',
      '#   #   #',
      '#  $ .  #',
      '#       #',
      '#########',
    ],
  },
  {
    id: 7,
    titleId: 'Bongkar Muat Dermaga',
    titleEn: 'Dockside Sort',
    parMoves: 38,
    rows: [
      '#########',
      '#  ...  #',
      '# # # # #',
      '#  $$$  #',
      '#   @   #',
      '#       #',
      '#########',
    ],
  },
  {
    id: 8,
    titleId: 'Ruang Brankas Utama',
    titleEn: 'Master Vault',
    parMoves: 44,
    rows: [
      '#########',
      '# .   . #',
      '#  $ $  #',
      '#  #@#  #',
      '#  $ $  #',
      '# .   . #',
      '#########',
    ],
  },
];

export interface SokobanState {
  walls: boolean[][];
  goals: boolean[][];
  boxes: Set<string>;
  player: [number, number];
  rows: number;
  cols: number;
  moves: number;
  pushes: number;
}

export function sokobanKey(r: number, c: number): string {
  return `${r},${c}`;
}

export function parseSokobanLevel(spec: SokobanLevelSpec): SokobanState {
  const rows = spec.rows.length;
  const cols = Math.max(...spec.rows.map((r) => r.length));
  const walls: boolean[][] = Array.from({ length: rows }, () => Array(cols).fill(false));
  const goals: boolean[][] = Array.from({ length: rows }, () => Array(cols).fill(false));
  const boxes = new Set<string>();
  let player: [number, number] = [1, 1];

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const ch = spec.rows[r][c] || ' ';
      if (ch === '#') walls[r][c] = true;
      if (ch === '.' || ch === '*' || ch === '+') goals[r][c] = true;
      if (ch === '$' || ch === '*') boxes.add(sokobanKey(r, c));
      if (ch === '@' || ch === '+') player = [r, c];
    }
  }

  return { walls, goals, boxes, player, rows, cols, moves: 0, pushes: 0 };
}

export function moveSokobanPlayer(
  state: SokobanState,
  dr: number,
  dc: number
): SokobanState | null {
  const [pr, pc] = state.player;
  const nr = pr + dr;
  const nc = pc + dc;

  if (nr < 0 || nr >= state.rows || nc < 0 || nc >= state.cols) return null;
  if (state.walls[nr][nc]) return null;

  const nextBoxes = new Set(state.boxes);
  let pushed = false;

  if (nextBoxes.has(sokobanKey(nr, nc))) {
    const br = nr + dr;
    const bc = nc + dc;
    if (
      br < 0 ||
      br >= state.rows ||
      bc < 0 ||
      bc >= state.cols ||
      state.walls[br][bc] ||
      nextBoxes.has(sokobanKey(br, bc))
    ) {
      return null;
    }
    nextBoxes.delete(sokobanKey(nr, nc));
    nextBoxes.add(sokobanKey(br, bc));
    pushed = true;
  }

  return {
    ...state,
    boxes: nextBoxes,
    player: [nr, nc],
    moves: state.moves + 1,
    pushes: state.pushes + (pushed ? 1 : 0),
  };
}

export function isSokobanSolved(state: SokobanState): boolean {
  if (state.boxes.size === 0) return false;
  for (const key of state.boxes) {
    const [r, c] = key.split(',').map(Number);
    if (!state.goals[r]?.[c]) return false;
  }
  return true;
}

// ============================================================================
// 4. MAHJONG SOLITAIRE SANTAI (3-Layer Stacked Tiles + Free-Tile Rule)
// ============================================================================
export interface MahjongTile {
  id: string;
  symbol: string;
  labelId: string;
  labelEn: string;
  tint: string;
  x: number; // grid column (0..7)
  y: number; // grid row (0..4)
  z: number; // layer (0, 1, 2)
  removed: boolean;
}

const MAHJONG_SYMBOLS: { symbol: string; labelId: string; labelEn: string; tint: string }[] = [
  { symbol: '🌺', labelId: 'Bunga', labelEn: 'Hibiscus', tint: 'text-rose-600 dark:text-rose-400' },
  { symbol: '🎋', labelId: 'Bambu', labelEn: 'Bamboo', tint: 'text-emerald-600 dark:text-emerald-400' },
  { symbol: '🌊', labelId: 'Ombak', labelEn: 'Wave', tint: 'text-sky-600 dark:text-sky-400' },
  { symbol: '☀️', labelId: 'Surya', labelEn: 'Sun', tint: 'text-amber-600 dark:text-amber-400' },
  { symbol: '🌙', labelId: 'Bulan', labelEn: 'Moon', tint: 'text-indigo-600 dark:text-indigo-400' },
  { symbol: '⛰️', labelId: 'Gunung', labelEn: 'Mountain', tint: 'text-slate-700 dark:text-slate-300' },
  { symbol: '🪷', labelId: 'Teratai', labelEn: 'Lotus', tint: 'text-pink-600 dark:text-pink-400' },
  { symbol: '💎', labelId: 'Permata', labelEn: 'Gem', tint: 'text-cyan-600 dark:text-cyan-400' },
  { symbol: '🏮', labelId: 'Lentera', labelEn: 'Lantern', tint: 'text-red-600 dark:text-red-400' },
  { symbol: '🦋', labelId: 'Kupu', labelEn: 'Butterfly', tint: 'text-blue-600 dark:text-blue-400' },
  { symbol: '⭐', labelId: 'Bintang', labelEn: 'Star', tint: 'text-yellow-600 dark:text-yellow-400' },
  { symbol: '🍃', labelId: 'Daun', labelEn: 'Leaf', tint: 'text-green-600 dark:text-green-400' },
];

function deterministicShuffle<T>(arr: T[], seed: number): T[] {
  const out = [...arr];
  let s = seed >>> 0;
  for (let i = out.length - 1; i > 0; i -= 1) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function createMahjongBoard(seed = Date.now()): MahjongTile[] {
  // 48-tile balanced pyramid layout (even count = 24 matching pairs!)
  // Layer 0: 8x4 = 32 tiles (x:0..7, y:0..3)
  // Layer 1: 4x3 = 12 tiles (x:2..5, y:0..2)
  // Layer 2: 2x2 = 4 tiles  (x:3..4, y:1..2)
  const coords: [number, number, number][] = [];
  for (let y = 0; y < 4; y += 1) {
    for (let x = 0; x < 8; x += 1) {
      coords.push([x, y, 0]);
    }
  }
  for (let y = 0; y < 3; y += 1) {
    for (let x = 2; x <= 5; x += 1) {
      coords.push([x, y, 1]);
    }
  }
  for (let y = 1; y <= 2; y += 1) {
    for (let x = 3; x <= 4; x += 1) {
      coords.push([x, y, 2]);
    }
  }

  // 24 pairs across 12 distinct high-contrast symbols (4 of each symbol)
  const pool: typeof MAHJONG_SYMBOLS = [];
  for (const sym of MAHJONG_SYMBOLS) {
    pool.push(sym, sym, sym, sym);
  }
  const shuffled = deterministicShuffle(pool, seed);

  return coords.map(([x, y, z], idx) => ({
    id: `mj-${z}-${y}-${x}`,
    ...shuffled[idx],
    x,
    y,
    z,
    removed: false,
  }));
}

export function isMahjongTileFree(tiles: MahjongTile[], target: MahjongTile): boolean {
  if (target.removed) return false;
  // Blocked from above?
  const coveredAbove = tiles.some(
    (t) => !t.removed && t.z > target.z && t.x === target.x && t.y === target.y
  );
  if (coveredAbove) return false;

  const hasLeft = tiles.some(
    (t) => !t.removed && t.z === target.z && t.y === target.y && t.x === target.x - 1
  );
  const hasRight = tiles.some(
    (t) => !t.removed && t.z === target.z && t.y === target.y && t.x === target.x + 1
  );
  return !hasLeft || !hasRight;
}

export function findMahjongHint(tiles: MahjongTile[]): [string, string] | null {
  const free = tiles.filter((t) => isMahjongTileFree(tiles, t));
  for (let i = 0; i < free.length; i += 1) {
    for (let j = i + 1; j < free.length; j += 1) {
      if (free[i].symbol === free[j].symbol) {
        return [free[i].id, free[j].id];
      }
    }
  }
  return null;
}

export function shuffleMahjongRemaining(tiles: MahjongTile[], seed = Date.now()): MahjongTile[] {
  const activeIndices = tiles
    .map((t, i) => (!t.removed ? i : -1))
    .filter((i) => i >= 0);
  const activeMeta = activeIndices.map((i) => ({
    symbol: tiles[i].symbol,
    labelId: tiles[i].labelId,
    labelEn: tiles[i].labelEn,
    tint: tiles[i].tint,
  }));
  const mixed = deterministicShuffle(activeMeta, seed);
  const next = tiles.map((t) => ({ ...t }));
  activeIndices.forEach((tileIdx, k) => {
    next[tileIdx] = { ...next[tileIdx], ...mixed[k] };
  });
  return next;
}

// ============================================================================
// 5. BALOK JATUH (TETRIS KLASIK 10x20)
// ============================================================================
export const TETRIS_ROWS = 20;
export const TETRIS_COLS = 10;

export type TetrominoKey = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L';

export interface TetrominoSpec {
  key: TetrominoKey;
  color: string;
  matrix: number[][];
}

export const TETROMINOES: Record<TetrominoKey, TetrominoSpec> = {
  I: {
    key: 'I',
    color: '#38bdf8',
    matrix: [
      [0, 0, 0, 0],
      [1, 1, 1, 1],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
  },
  O: {
    key: 'O',
    color: '#facc15',
    matrix: [
      [1, 1],
      [1, 1],
    ],
  },
  T: {
    key: 'T',
    color: '#a855f7',
    matrix: [
      [0, 1, 0],
      [1, 1, 1],
      [0, 0, 0],
    ],
  },
  S: {
    key: 'S',
    color: '#22c55e',
    matrix: [
      [0, 1, 1],
      [1, 1, 0],
      [0, 0, 0],
    ],
  },
  Z: {
    key: 'Z',
    color: '#f43f5e',
    matrix: [
      [1, 1, 0],
      [0, 1, 1],
      [0, 0, 0],
    ],
  },
  J: {
    key: 'J',
    color: '#3b82f6',
    matrix: [
      [1, 0, 0],
      [1, 1, 1],
      [0, 0, 0],
    ],
  },
  L: {
    key: 'L',
    color: '#f97316',
    matrix: [
      [0, 0, 1],
      [1, 1, 1],
      [0, 0, 0],
    ],
  },
};

export const TETROMINO_KEYS: TetrominoKey[] = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];

export function createEmptyTetrisBoard(): (string | null)[][] {
  return Array.from({ length: TETRIS_ROWS }, () => Array<string | null>(TETRIS_COLS).fill(null));
}

export function rotateMatrixCW(matrix: number[][]): number[][] {
  const n = matrix.length;
  const out = Array.from({ length: n }, () => Array<number>(n).fill(0));
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      out[c][n - 1 - r] = matrix[r][c];
    }
  }
  return out;
}

export function canPlaceTetromino(
  board: (string | null)[][],
  matrix: number[][],
  px: number,
  py: number
): boolean {
  for (let r = 0; r < matrix.length; r += 1) {
    for (let c = 0; c < matrix[r].length; c += 1) {
      if (!matrix[r][c]) continue;
      const nx = px + c;
      const ny = py + r;
      if (nx < 0 || nx >= TETRIS_COLS || ny >= TETRIS_ROWS) return false;
      if (ny >= 0 && board[ny][nx] !== null) return false;
    }
  }
  return true;
}

export function computeGhostY(
  board: (string | null)[][],
  matrix: number[][],
  px: number,
  py: number
): number {
  let gy = py;
  while (canPlaceTetromino(board, matrix, px, gy + 1)) {
    gy += 1;
  }
  return gy;
}

export function lockAndClearTetrisLines(
  board: (string | null)[][],
  matrix: number[][],
  color: string,
  px: number,
  py: number
): { board: (string | null)[][]; linesCleared: number } {
  const next = board.map((row) => [...row]);
  for (let r = 0; r < matrix.length; r += 1) {
    for (let c = 0; c < matrix[r].length; c += 1) {
      if (!matrix[r][c]) continue;
      const ny = py + r;
      const nx = px + c;
      if (ny >= 0 && ny < TETRIS_ROWS && nx >= 0 && nx < TETRIS_COLS) {
        next[ny][nx] = color;
      }
    }
  }

  const keptRows = next.filter((row) => row.some((cell) => cell === null));
  const linesCleared = TETRIS_ROWS - keptRows.length;
  while (keptRows.length < TETRIS_ROWS) {
    keptRows.unshift(Array<string | null>(TETRIS_COLS).fill(null));
  }
  return { board: keptRows, linesCleared };
}

// ============================================================================
// 6. COCOK KARTU SATWA NUSANTARA (Kids & Teens Wildlife Memory Pairs)
// ============================================================================
export interface AnimalSpecies {
  key: string;
  emoji: string;
  nameId: string;
  nameEn: string;
  factId: string;
  factEn: string;
}

export const ANIMAL_SPECIES: AnimalSpecies[] = [
  { key: 'komodo', emoji: '🦎', nameId: 'Komodo', nameEn: 'Komodo', factId: 'Kadal terbesar di dunia asli NTT.', factEn: 'World’s largest lizard native to Indonesia.' },
  { key: 'orangutan', emoji: '🦧', nameId: 'Orangutan', nameEn: 'Orangutan', factId: 'Penjaga hutan tropis Kalimantan & Sumatra.', factEn: 'Rainforest guardian of Borneo & Sumatra.' },
  { key: 'harimau', emoji: '🐯', nameId: 'Harimau', nameEn: 'Tiger', factId: 'Kucing besar perenang andal dari Sumatra.', factEn: 'Powerful swimming big cat of Sumatra.' },
  { key: 'penyu', emoji: '🐢', nameId: 'Penyu Hijau', nameEn: 'Sea Turtle', factId: 'Penjelajah laut yang kembali ke pantai asalnya.', factEn: 'Ocean traveler returning to its birth beach.' },
  { key: 'gajah', emoji: '🐘', nameId: 'Gajah', nameEn: 'Elephant', factId: 'Mamalia darat cerdas penyebar biji hutan.', factEn: 'Clever mammal that helps forests grow.' },
  { key: 'elang', emoji: '🦅', nameId: 'Elang Jawa', nameEn: 'Javan Hawk', factId: 'Inspirasi satwa gagah Garuda Nusantara.', factEn: 'Majestic raptor inspiring Garuda.' },
  { key: 'lumba', emoji: '🐬', nameId: 'Lumba-Lumba', nameEn: 'Dolphin', factId: 'Satwa laut ramah yang berkomunikasi dengan sonar.', factEn: 'Friendly marine mammal using echolocation.' },
  { key: 'kupu', emoji: '🦋', nameId: 'Kupu-Kupu', nameEn: 'Butterfly', factId: 'Membantu penyerbukan bunga di seluruh taman.', factEn: 'Helps pollinate flowers across gardens.' },
  { key: 'paus', emoji: '🐳', nameId: 'Paus Biru', nameEn: 'Blue Whale', factId: 'Melintasi perairan dalam Laut Banda & Alor.', factEn: 'Migrates through deep Banda & Alor seas.' },
  { key: 'burung', emoji: '🦜', nameId: 'Kakatua', nameEn: 'Cockatoo', factId: 'Burung cerdas berjambul khas Indonesia Timur.', factEn: 'Clever crested parrot of Eastern Indonesia.' },
];

export interface MemoryCardItem {
  id: string;
  speciesKey: string;
  emoji: string;
  nameId: string;
  nameEn: string;
  matched: boolean;
}

export function createAnimalMemoryDeck(pairCount: number, seed = Date.now()): MemoryCardItem[] {
  const chosen = ANIMAL_SPECIES.slice(0, Math.min(pairCount, ANIMAL_SPECIES.length));
  const raw: MemoryCardItem[] = [];
  chosen.forEach((sp) => {
    raw.push(
      { id: `${sp.key}-a`, speciesKey: sp.key, emoji: sp.emoji, nameId: sp.nameId, nameEn: sp.nameEn, matched: false },
      { id: `${sp.key}-b`, speciesKey: sp.key, emoji: sp.emoji, nameId: sp.nameId, nameEn: sp.nameEn, matched: false }
    );
  });
  return deterministicShuffle(raw, seed);
}

// ============================================================================
// 7. STUDIO PIKSEL CERIA (10x10 Guided Kids/Teens Pixel Art Templates)
// ============================================================================
export interface PixelTemplate {
  id: string;
  titleId: string;
  titleEn: string;
  grid: string[]; // 10 rows of 10 single-char color keys ('.' = empty)
}

export const PIXEL_PALETTE: Record<string, { hex: string; nameId: string; nameEn: string }> = {
  '.': { hex: 'transparent', nameId: 'Hapus', nameEn: 'Eraser' },
  R: { hex: '#ef4444', nameId: 'Merah', nameEn: 'Red' },
  O: { hex: '#f97316', nameId: 'Oranye', nameEn: 'Orange' },
  Y: { hex: '#facc15', nameId: 'Kuning', nameEn: 'Yellow' },
  G: { hex: '#22c55e', nameId: 'Hijau', nameEn: 'Green' },
  B: { hex: '#3b82f6', nameId: 'Biru', nameEn: 'Blue' },
  C: { hex: '#38bdf8', nameId: 'Biru Langit', nameEn: 'Sky' },
  P: { hex: '#a855f7', nameId: 'Ungu', nameEn: 'Purple' },
  K: { hex: '#1e293b', nameId: 'Hitam', nameEn: 'Dark' },
};

export const PIXEL_TEMPLATES: PixelTemplate[] = [
  {
    id: 'heart',
    titleId: 'Hati Ceria',
    titleEn: 'Bright Heart',
    grid: [
      '..........',
      '..RR..RR..',
      '.RRRRRRRR.',
      '.RRRRRRRR.',
      '.RRRRRRRR.',
      '..RRRRRR..',
      '...RRRR...',
      '....RR....',
      '..........',
      '..........',
    ],
  },
  {
    id: 'rocket',
    titleId: 'Roket Angkasa',
    titleEn: 'Space Rocket',
    grid: [
      '....RR....',
      '...RRRR...',
      '...BBBB...',
      '...BYYB...',
      '...BBBB...',
      '..RBBBBR..',
      '..RBBBBR..',
      '...OOOO...',
      '....YY....',
      '..........',
    ],
  },
  {
    id: 'tree',
    titleId: 'Pohon Tropis',
    titleEn: 'Tropical Tree',
    grid: [
      '....GG....',
      '...GGGG...',
      '..GGGGGG..',
      '..GGGGGG..',
      '...GGGG...',
      '....OO....',
      '....OO....',
      '...OOOO...',
      '..GGGGGG..',
      '..........',
    ],
  },
  {
    id: 'cat',
    titleId: 'Kucing Pintar',
    titleEn: 'Clever Cat',
    grid: [
      '..O....O..',
      '..OO..OO..',
      '..OOOOOO..',
      '.OOKOOOKO.',
      '.OOOOOOOO.',
      '.OOORROOO.',
      '..OOOOOO..',
      '...OOOO...',
      '..........',
      '..........',
    ],
  },
];

export function evaluatePixelTemplateMatch(
  canvas: string[][],
  template: PixelTemplate
): { matched: number; totalTarget: number; accuracyPct: number } {
  let matched = 0;
  let totalTarget = 0;
  for (let r = 0; r < 10; r += 1) {
    for (let c = 0; c < 10; c += 1) {
      const targetCh = template.grid[r]?.[c] || '.';
      if (targetCh !== '.') {
        totalTarget += 1;
        if (canvas[r]?.[c] === targetCh) matched += 1;
      }
    }
  }
  const accuracyPct = totalTarget === 0 ? 100 : Math.round((matched / totalTarget) * 100);
  return { matched, totalTarget, accuracyPct };
}

// ============================================================================
// 8. SUSUN KATA CERIA (Kids & Teens Tap-to-Spell Scramble)
// ============================================================================
export interface ScrambleWordItem {
  wordId: string;
  wordEn: string;
  emoji: string;
  categoryId: string;
  categoryEn: string;
  clueId: string;
  clueEn: string;
}

export const WORD_SCRAMBLE_BANK: ScrambleWordItem[] = [
  { wordId: 'PELANGI', wordEn: 'RAINBOW', emoji: '🌈', categoryId: 'Alam', categoryEn: 'Nature', clueId: 'Lengkungan 7 warna di langit usai hujan.', clueEn: 'Seven-color arc across the sky after rain.' },
  { wordId: 'ROKET', wordEn: 'ROCKET', emoji: '🚀', categoryId: 'Antariksa', categoryEn: 'Space', clueId: 'Wahana cepat yang terbang menembus angkasa.', clueEn: 'Fast vehicle blasting into outer space.' },
  { wordId: 'KOMODO', wordEn: 'KOMODO', emoji: '🦎', categoryId: 'Satwa', categoryEn: 'Animals', clueId: 'Kadal raksasa kebanggaan Indonesia.', clueEn: 'Giant lizard native to Indonesia.' },
  { wordId: 'MANGGA', wordEn: 'MANGO', emoji: '🥭', categoryId: 'Buah', categoryEn: 'Fruits', clueId: 'Buah tropis manis berwarna kuning oranye.', clueEn: 'Sweet golden tropical fruit.' },
  { wordId: 'PLANET', wordEn: 'PLANET', emoji: '🪐', categoryId: 'Antariksa', categoryEn: 'Space', clueId: 'Benda langit yang mengorbit matahari.', clueEn: 'Celestial world orbiting a star.' },
  { wordId: 'GUNUNG', wordEn: 'VOLCANO', emoji: '🌋', categoryId: 'Alam', categoryEn: 'Nature', clueId: 'Puncak alam menjulang tinggi ke awan.', clueEn: 'Tall natural peak rising to the clouds.' },
  { wordId: 'PENYU', wordEn: 'TURTLE', emoji: '🐢', categoryId: 'Satwa', categoryEn: 'Animals', clueId: 'Satwa bercangkang yang berenang di samudra.', clueEn: 'Shelled swimmer of the ocean.' },
  { wordId: 'BINTANG', wordEn: 'STAR', emoji: '⭐', categoryId: 'Antariksa', categoryEn: 'Space', clueId: 'Cahaya berkelip di langit malam.', clueEn: 'Shining light in the night sky.' },
  { wordId: 'SEPEDA', wordEn: 'BICYCLE', emoji: '🚲', categoryId: 'Hobi', categoryEn: 'Hobbies', clueId: 'Kendaraan roda dua yang dikayuh kaki.', clueEn: 'Two-wheeled ride powered by pedals.' },
  { wordId: 'KOMPAS', wordEn: 'COMPASS', emoji: '🧭', categoryId: 'Sains', categoryEn: 'Science', clueId: 'Alat penunjuk arah utara dan selatan.', clueEn: 'Tool pointing north and south.' },
  { wordId: 'PERAHU', wordEn: 'BOAT', emoji: '⛵', categoryId: 'Alam', categoryEn: 'Nature', clueId: 'Kendaraan layar yang meluncur di atas air.', clueEn: 'Sailing craft gliding over water.' },
  { wordId: 'ROBOT', wordEn: 'ROBOT', emoji: '🤖', categoryId: 'Sains', categoryEn: 'Science', clueId: 'Mesin pintar yang dapat diprogram membantu manusia.', clueEn: 'Smart programmable machine helper.' },
];

export function scrambleWordLetters(word: string, seed = 42): string[] {
  const letters = word.split('');
  if (letters.length <= 1) return letters;
  let mixed = deterministicShuffle(letters, seed);
  if (mixed.join('') === word) {
    mixed = [...letters.slice(1), letters[0]];
  }
  return mixed;
}

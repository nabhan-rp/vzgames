// Pure client-only game engines & curated puzzle data for VZ Games built-in mini-games.
// Zero database or Node.js dependencies; fully unit-testable.

// ============================================================================
// 1. RANJAU LOGIKA (MINESWEEPER)
// ============================================================================

export interface MinesweeperCell {
  row: number;
  col: number;
  isMine: boolean;
  adjacent: number;
  revealed: boolean;
  flagged: boolean;
}

export function createEmptyMinesweeperBoard(rows: number, cols: number): MinesweeperCell[][] {
  return Array.from({ length: rows }, (_, row) =>
    Array.from({ length: cols }, (_, col) => ({
      row,
      col,
      isMine: false,
      adjacent: 0,
      revealed: false,
      flagged: false,
    })),
  );
}

export function placeMinesSafely(
  board: MinesweeperCell[][],
  mineCount: number,
  safeRow: number,
  safeCol: number,
  rng: () => number = Math.random,
): MinesweeperCell[][] {
  const rows = board.length;
  const cols = board[0]?.length ?? 0;
  const next = board.map((r) => r.map((c) => ({ ...c, isMine: false, adjacent: 0 })));

  const candidates: Array<[number, number]> = [];
  const fallbackCandidates: Array<[number, number]> = [];

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (r === safeRow && c === safeCol) continue;
      if (Math.abs(r - safeRow) <= 1 && Math.abs(c - safeCol) <= 1) {
        fallbackCandidates.push([r, c]);
      } else {
        candidates.push([r, c]);
      }
    }
  }

  const shuffleInPlace = (arr: Array<[number, number]>) => {
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
  };

  shuffleInPlace(candidates);
  shuffleInPlace(fallbackCandidates);
  const pool = [...candidates, ...fallbackCandidates];
  const actualMines = Math.min(mineCount, pool.length);

  for (let i = 0; i < actualMines; i += 1) {
    const [r, c] = pool[i];
    next[r][c].isMine = true;
  }

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (next[r][c].isMine) continue;
      let count = 0;
      for (let dr = -1; dr <= 1; dr += 1) {
        for (let dc = -1; dc <= 1; dc += 1) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && next[nr][nc].isMine) {
            count += 1;
          }
        }
      }
      next[r][c].adjacent = count;
    }
  }

  return next;
}

export function revealMinesweeperCell(
  board: MinesweeperCell[][],
  startRow: number,
  startCol: number,
): { board: MinesweeperCell[][]; hitMine: boolean; revealedCount: number } {
  const rows = board.length;
  const cols = board[0]?.length ?? 0;
  const next = board.map((r) => r.map((c) => ({ ...c })));
  const start = next[startRow]?.[startCol];
  if (!start || start.revealed || start.flagged) {
    return { board: next, hitMine: false, revealedCount: 0 };
  }

  if (start.isMine) {
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        if (next[r][c].isMine) next[r][c].revealed = true;
      }
    }
    return { board: next, hitMine: true, revealedCount: 1 };
  }

  const queue: Array<[number, number]> = [[startRow, startCol]];
  let revealedCount = 0;

  while (queue.length > 0) {
    const [r, c] = queue.shift()!;
    const cell = next[r][c];
    if (cell.revealed || cell.flagged || cell.isMine) continue;
    cell.revealed = true;
    revealedCount += 1;
    if (cell.adjacent === 0) {
      for (let dr = -1; dr <= 1; dr += 1) {
        for (let dc = -1; dc <= 1; dc += 1) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
            const neighbor = next[nr][nc];
            if (!neighbor.revealed && !neighbor.flagged && !neighbor.isMine) {
              queue.push([nr, nc]);
            }
          }
        }
      }
    }
  }

  return { board: next, hitMine: false, revealedCount };
}

export function toggleMinesweeperFlag(
  board: MinesweeperCell[][],
  row: number,
  col: number,
): MinesweeperCell[][] {
  const next = board.map((r) => r.map((c) => ({ ...c })));
  const cell = next[row]?.[col];
  if (cell && !cell.revealed) {
    cell.flagged = !cell.flagged;
  }
  return next;
}

export function checkMinesweeperWin(board: MinesweeperCell[][]): boolean {
  for (const row of board) {
    for (const cell of row) {
      if (!cell.isMine && !cell.revealed) return false;
    }
  }
  return true;
}

// ============================================================================
// 2. REVERSI DUEL (OTHELLO)
// ============================================================================

export type ReversiCell = 0 | 1 | 2; // 1 = Player (Dark), 2 = Bot (Light)

const REVERSI_DIRS: ReadonlyArray<[number, number]> = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1],           [0, 1],
  [1, -1],  [1, 0],  [1, 1],
];

const REVERSI_WEIGHTS: ReadonlyArray<ReadonlyArray<number>> = [
  [100, -25, 12, 6, 6, 12, -25, 100],
  [-25, -30, -4, -2, -2, -4, -30, -25],
  [12, -4, 4, 2, 2, 4, -4, 12],
  [6, -2, 2, 1, 1, 2, -2, 6],
  [6, -2, 2, 1, 1, 2, -2, 6],
  [12, -4, 4, 2, 2, 4, -4, 12],
  [-25, -30, -4, -2, -2, -4, -30, -25],
  [100, -25, 12, 6, 6, 12, -25, 100],
];

export function createReversiBoard(): ReversiCell[][] {
  const board: ReversiCell[][] = Array.from({ length: 8 }, () =>
    Array.from({ length: 8 }, () => 0 as ReversiCell),
  );
  board[3][3] = 2;
  board[3][4] = 1;
  board[4][3] = 1;
  board[4][4] = 2;
  return board;
}

export function getReversiFlips(
  board: ReversiCell[][],
  row: number,
  col: number,
  player: 1 | 2,
): Array<[number, number]> {
  if (board[row]?.[col] !== 0) return [];
  const opponent: 1 | 2 = player === 1 ? 2 : 1;
  const flips: Array<[number, number]> = [];

  for (const [dr, dc] of REVERSI_DIRS) {
    const line: Array<[number, number]> = [];
    let nr = row + dr;
    let nc = col + dc;
    while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && board[nr][nc] === opponent) {
      line.push([nr, nc]);
      nr += dr;
      nc += dc;
    }
    if (line.length > 0 && nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && board[nr][nc] === player) {
      flips.push(...line);
    }
  }
  return flips;
}

export function getReversiValidMoves(
  board: ReversiCell[][],
  player: 1 | 2,
): Array<{ r: number; c: number; flips: Array<[number, number]> }> {
  const moves: Array<{ r: number; c: number; flips: Array<[number, number]> }> = [];
  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      const flips = getReversiFlips(board, r, c, player);
      if (flips.length > 0) {
        moves.push({ r, c, flips });
      }
    }
  }
  return moves;
}

export function applyReversiMove(
  board: ReversiCell[][],
  row: number,
  col: number,
  player: 1 | 2,
): ReversiCell[][] {
  const flips = getReversiFlips(board, row, col, player);
  if (flips.length === 0) return board;
  const next = board.map((r) => [...r]);
  next[row][col] = player;
  for (const [fr, fc] of flips) {
    next[fr][fc] = player;
  }
  return next;
}

export function pickReversiBotMove(
  board: ReversiCell[][],
  botPlayer: 1 | 2 = 2,
): { r: number; c: number; flips: Array<[number, number]> } | null {
  const moves = getReversiValidMoves(board, botPlayer);
  if (moves.length === 0) return null;
  let best = moves[0];
  let bestScore = -Infinity;

  for (const move of moves) {
    const positional = REVERSI_WEIGHTS[move.r][move.c];
    const score = positional + move.flips.length * 2.5;
    if (score > bestScore) {
      bestScore = score;
      best = move;
    }
  }
  return best;
}

export function countReversiPieces(board: ReversiCell[][]): {
  black: number;
  white: number;
  empty: number;
} {
  let black = 0;
  let white = 0;
  let empty = 0;
  for (const row of board) {
    for (const cell of row) {
      if (cell === 1) black += 1;
      else if (cell === 2) white += 1;
      else empty += 1;
    }
  }
  return { black, white, empty };
}

// ============================================================================
// 3. CATUR MINI (5x6 MINI CHESS)
// ============================================================================

export type ChessSide = 'w' | 'b';
export type ChessPieceType = 'K' | 'Q' | 'R' | 'N' | 'P';

export interface ChessPiece {
  side: ChessSide;
  type: ChessPieceType;
}

export interface ChessMove {
  fromR: number;
  fromC: number;
  toR: number;
  toC: number;
  captured?: ChessPiece;
  promoteTo?: 'Q';
}

export const CHESS_PIECE_VALUES: Record<ChessPieceType, number> = {
  K: 10000,
  Q: 90,
  R: 50,
  N: 32,
  P: 10,
};

export function createMiniChessBoard(): (ChessPiece | null)[][] {
  const backRank: ChessPieceType[] = ['R', 'N', 'Q', 'K', 'R'];
  return [
    backRank.map((type) => ({ side: 'b', type })),
    Array.from({ length: 5 }, () => ({ side: 'b', type: 'P' as ChessPieceType })),
    [null, null, null, null, null],
    [null, null, null, null, null],
    Array.from({ length: 5 }, () => ({ side: 'w', type: 'P' as ChessPieceType })),
    backRank.map((type) => ({ side: 'w', type })),
  ];
}

function getPseudoMovesForPiece(
  board: (ChessPiece | null)[][],
  r: number,
  c: number,
  piece: ChessPiece,
): ChessMove[] {
  const rows = board.length;
  const cols = board[0].length;
  const moves: ChessMove[] = [];
  const inBounds = (nr: number, nc: number) => nr >= 0 && nr < rows && nc >= 0 && nc < cols;

  if (piece.type === 'P') {
    const dir = piece.side === 'w' ? -1 : 1;
    const promoRow = piece.side === 'w' ? 0 : rows - 1;
    const nr = r + dir;
    if (inBounds(nr, c) && !board[nr][c]) {
      moves.push({
        fromR: r,
        fromC: c,
        toR: nr,
        toC: c,
        promoteTo: nr === promoRow ? 'Q' : undefined,
      });
    }
    for (const dc of [-1, 1]) {
      const nc = c + dc;
      if (inBounds(nr, nc)) {
        const target = board[nr][nc];
        if (target && target.side !== piece.side) {
          moves.push({
            fromR: r,
            fromC: c,
            toR: nr,
            toC: nc,
            captured: target,
            promoteTo: nr === promoRow ? 'Q' : undefined,
          });
        }
      }
    }
    return moves;
  }

  if (piece.type === 'N') {
    const jumps = [
      [-2, -1], [-2, 1], [-1, -2], [-1, 2],
      [1, -2], [1, 2], [2, -1], [2, 1],
    ];
    for (const [dr, dc] of jumps) {
      const nr = r + dr;
      const nc = c + dc;
      if (!inBounds(nr, nc)) continue;
      const target = board[nr][nc];
      if (!target || target.side !== piece.side) {
        moves.push({ fromR: r, fromC: c, toR: nr, toC: nc, captured: target ?? undefined });
      }
    }
    return moves;
  }

  if (piece.type === 'K') {
    for (const [dr, dc] of REVERSI_DIRS) {
      const nr = r + dr;
      const nc = c + dc;
      if (!inBounds(nr, nc)) continue;
      const target = board[nr][nc];
      if (!target || target.side !== piece.side) {
        moves.push({ fromR: r, fromC: c, toR: nr, toC: nc, captured: target ?? undefined });
      }
    }
    return moves;
  }

  const rayDirs =
    piece.type === 'R'
      ? [[-1, 0], [1, 0], [0, -1], [0, 1]]
      : REVERSI_DIRS;

  for (const [dr, dc] of rayDirs) {
    let nr = r + dr;
    let nc = c + dc;
    while (inBounds(nr, nc)) {
      const target = board[nr][nc];
      if (!target) {
        moves.push({ fromR: r, fromC: c, toR: nr, toC: nc });
      } else {
        if (target.side !== piece.side) {
          moves.push({ fromR: r, fromC: c, toR: nr, toC: nc, captured: target });
        }
        break;
      }
      nr += dr;
      nc += dc;
    }
  }

  return moves;
}

export function applyMiniChessMove(
  board: (ChessPiece | null)[][],
  move: ChessMove,
): (ChessPiece | null)[][] {
  const next = board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
  const piece = next[move.fromR][move.fromC];
  if (!piece) return next;
  next[move.fromR][move.fromC] = null;
  next[move.toR][move.toC] = {
    side: piece.side,
    type: move.promoteTo ?? piece.type,
  };
  return next;
}

export function isKingInCheck(board: (ChessPiece | null)[][], side: ChessSide): boolean {
  let kingR = -1;
  let kingC = -1;
  for (let r = 0; r < board.length; r += 1) {
    for (let c = 0; c < board[0].length; c += 1) {
      const p = board[r][c];
      if (p && p.side === side && p.type === 'K') {
        kingR = r;
        kingC = c;
      }
    }
  }
  if (kingR === -1) return true;
  const enemy: ChessSide = side === 'w' ? 'b' : 'w';
  for (let r = 0; r < board.length; r += 1) {
    for (let c = 0; c < board[0].length; c += 1) {
      const p = board[r][c];
      if (p && p.side === enemy) {
        const attacks = getPseudoMovesForPiece(board, r, c, p);
        if (attacks.some((m) => m.toR === kingR && m.toC === kingC)) {
          return true;
        }
      }
    }
  }
  return false;
}

export function getMiniChessLegalMoves(
  board: (ChessPiece | null)[][],
  side: ChessSide,
): ChessMove[] {
  const legal: ChessMove[] = [];
  for (let r = 0; r < board.length; r += 1) {
    for (let c = 0; c < board[0].length; c += 1) {
      const piece = board[r][c];
      if (!piece || piece.side !== side) continue;
      const pseudo = getPseudoMovesForPiece(board, r, c, piece);
      for (const move of pseudo) {
        const after = applyMiniChessMove(board, move);
        if (!isKingInCheck(after, side)) {
          legal.push(move);
        }
      }
    }
  }
  return legal;
}

export function getMiniChessStatus(
  board: (ChessPiece | null)[][],
  turnSide: ChessSide,
): 'playing' | 'check' | 'white_wins' | 'black_wins' | 'draw' {
  let hasWhiteKing = false;
  let hasBlackKing = false;
  for (const row of board) {
    for (const p of row) {
      if (p?.type === 'K') {
        if (p.side === 'w') hasWhiteKing = true;
        else hasBlackKing = true;
      }
    }
  }
  if (!hasBlackKing) return 'white_wins';
  if (!hasWhiteKing) return 'black_wins';

  const moves = getMiniChessLegalMoves(board, turnSide);
  const inCheck = isKingInCheck(board, turnSide);
  if (moves.length === 0) {
    if (inCheck) return turnSide === 'w' ? 'black_wins' : 'white_wins';
    return 'draw';
  }
  return inCheck ? 'check' : 'playing';
}

function evaluateMiniChessBoard(board: (ChessPiece | null)[][], perspective: ChessSide): number {
  let score = 0;
  for (let r = 0; r < board.length; r += 1) {
    for (let c = 0; c < board[0].length; c += 1) {
      const p = board[r][c];
      if (!p) continue;
      const centerBonus = (2 - Math.abs(2 - c)) * 1.5;
      const advanceBonus = p.type === 'P' ? (p.side === 'w' ? (5 - r) * 2.2 : r * 2.2) : 0;
      const val = CHESS_PIECE_VALUES[p.type] + centerBonus + advanceBonus;
      score += p.side === perspective ? val : -val;
    }
  }
  return score;
}

export function pickMiniChessBotMove(
  board: (ChessPiece | null)[][],
  botSide: ChessSide = 'b',
): ChessMove | null {
  const moves = getMiniChessLegalMoves(board, botSide);
  if (moves.length === 0) return null;
  const opponent: ChessSide = botSide === 'w' ? 'b' : 'w';

  let bestMove = moves[0];
  let bestVal = -Infinity;

  for (const move of moves) {
    const afterBot = applyMiniChessMove(board, move);
    const oppMoves = getMiniChessLegalMoves(afterBot, opponent);
    let worstForBot = Infinity;

    if (oppMoves.length === 0) {
      worstForBot = isKingInCheck(afterBot, opponent) ? 99999 : 0;
    } else {
      for (const reply of oppMoves) {
        const afterReply = applyMiniChessMove(afterBot, reply);
        const evalScore = evaluateMiniChessBoard(afterReply, botSide);
        if (evalScore < worstForBot) worstForBot = evalScore;
      }
    }

    const immediateBonus = move.captured ? CHESS_PIECE_VALUES[move.captured.type] * 0.15 : 0;
    const total = worstForBot + immediateBonus;
    if (total > bestVal) {
      bestVal = total;
      bestMove = move;
    }
  }

  return bestMove;
}

// ============================================================================
// 4. NONOGRAM PIKSEL
// ============================================================================

export interface NonogramPuzzle {
  id: string;
  titleId: string;
  titleEn: string;
  size: number;
  solution: number[][];
}

export const NONOGRAM_PUZZLES: NonogramPuzzle[] = [
  {
    id: 'hati',
    titleId: 'Hati Hangat',
    titleEn: 'Warm Heart',
    size: 5,
    solution: [
      [0, 1, 0, 1, 0],
      [1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1],
      [0, 1, 1, 1, 0],
      [0, 0, 1, 0, 0],
    ],
  },
  {
    id: 'rumah',
    titleId: 'Rumah Kecil',
    titleEn: 'Cozy House',
    size: 5,
    solution: [
      [0, 0, 1, 0, 0],
      [0, 1, 1, 1, 0],
      [1, 1, 1, 1, 1],
      [1, 0, 1, 0, 1],
      [1, 1, 1, 1, 1],
    ],
  },
  {
    id: 'pohon',
    titleId: 'Pohon Cemara',
    titleEn: 'Pine Tree',
    size: 5,
    solution: [
      [0, 0, 1, 0, 0],
      [0, 1, 1, 1, 0],
      [1, 1, 1, 1, 1],
      [0, 0, 1, 0, 0],
      [0, 1, 1, 1, 0],
    ],
  },
  {
    id: 'cangkir',
    titleId: 'Cangkir Teh',
    titleEn: 'Tea Cup',
    size: 5,
    solution: [
      [0, 1, 0, 1, 0],
      [1, 1, 1, 1, 0],
      [1, 1, 1, 1, 1],
      [1, 1, 1, 1, 0],
      [0, 1, 1, 0, 0],
    ],
  },
  {
    id: 'perahu',
    titleId: 'Perahu Layar',
    titleEn: 'Sailboat',
    size: 7,
    solution: [
      [0, 0, 0, 1, 0, 0, 0],
      [0, 0, 1, 1, 0, 0, 0],
      [0, 1, 1, 1, 0, 0, 0],
      [0, 0, 0, 1, 0, 0, 0],
      [1, 1, 1, 1, 1, 1, 1],
      [0, 1, 1, 1, 1, 1, 0],
      [0, 0, 1, 1, 1, 0, 0],
    ],
  },
  {
    id: 'kucing',
    titleId: 'Wajah Kucing',
    titleEn: 'Cat Face',
    size: 7,
    solution: [
      [1, 0, 0, 0, 0, 0, 1],
      [1, 1, 0, 0, 0, 1, 1],
      [1, 1, 1, 1, 1, 1, 1],
      [1, 0, 1, 1, 1, 0, 1],
      [1, 1, 1, 0, 1, 1, 1],
      [0, 1, 1, 1, 1, 1, 0],
      [0, 0, 1, 1, 1, 0, 0],
    ],
  },
];

export function computeLineClues(line: number[]): number[] {
  const clues: number[] = [];
  let run = 0;
  for (const val of line) {
    if (val === 1) {
      run += 1;
    } else if (run > 0) {
      clues.push(run);
      run = 0;
    }
  }
  if (run > 0) clues.push(run);
  return clues.length > 0 ? clues : [0];
}

export function isNonogramSolved(grid: number[][], solution: number[][]): boolean {
  const size = solution.length;
  if (grid.length !== size) return false;

  const sameClues = (a: number[], b: number[]) =>
    a.length === b.length && a.every((v, i) => v === b[i]);

  for (let r = 0; r < size; r += 1) {
    const rowPlayer = grid[r].map((v) => (v === 1 ? 1 : 0));
    if (!sameClues(computeLineClues(rowPlayer), computeLineClues(solution[r]))) {
      return false;
    }
  }
  for (let c = 0; c < size; c += 1) {
    const colPlayer = grid.map((row) => (row[c] === 1 ? 1 : 0));
    const colSol = solution.map((row) => row[c]);
    if (!sameClues(computeLineClues(colPlayer), computeLineClues(colSol))) {
      return false;
    }
  }
  return true;
}

// ============================================================================
// 5. SOLITAIRE SANTAI (KLONDIKE)
// ============================================================================

export type CardSuit = 'spades' | 'hearts' | 'diamonds' | 'clubs';

export interface SolitaireCard {
  id: string;
  suit: CardSuit;
  rank: number; // 1 = A ... 13 = K
  faceUp: boolean;
}

export interface SolitaireState {
  stock: SolitaireCard[];
  waste: SolitaireCard[];
  foundations: SolitaireCard[][];
  tableau: SolitaireCard[][];
}

export function isRedSuit(suit: CardSuit): boolean {
  return suit === 'hearts' || suit === 'diamonds';
}

export function createSolitaireDeck(): SolitaireCard[] {
  const suits: CardSuit[] = ['spades', 'hearts', 'diamonds', 'clubs'];
  const deck: SolitaireCard[] = [];
  for (const suit of suits) {
    for (let rank = 1; rank <= 13; rank += 1) {
      deck.push({ id: `${suit}-${rank}`, suit, rank, faceUp: false });
    }
  }
  return deck;
}

export function shuffleSolitaireDeck(
  deck: SolitaireCard[],
  rng: () => number = Math.random,
): SolitaireCard[] {
  const copy = deck.map((c) => ({ ...c }));
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function dealSolitaire(deck?: SolitaireCard[]): SolitaireState {
  const source = (deck ?? shuffleSolitaireDeck(createSolitaireDeck())).map((c) => ({
    ...c,
    faceUp: false,
  }));
  const tableau: SolitaireCard[][] = Array.from({ length: 7 }, () => []);
  let cursor = 0;

  for (let col = 0; col < 7; col += 1) {
    for (let row = 0; row <= col; row += 1) {
      const card = { ...source[cursor], faceUp: row === col };
      tableau[col].push(card);
      cursor += 1;
    }
  }

  const stock = source.slice(cursor).map((c) => ({ ...c, faceUp: false }));
  return {
    stock,
    waste: [],
    foundations: [[], [], [], []],
    tableau,
  };
}

export function canPlaceOnTableau(
  movingCard: SolitaireCard,
  targetColumn: SolitaireCard[],
): boolean {
  if (targetColumn.length === 0) {
    return movingCard.rank === 13;
  }
  const top = targetColumn[targetColumn.length - 1];
  if (!top.faceUp) return false;
  return isRedSuit(movingCard.suit) !== isRedSuit(top.suit) && movingCard.rank === top.rank - 1;
}

export function canPlaceOnFoundation(
  card: SolitaireCard,
  foundationPile: SolitaireCard[],
): boolean {
  if (foundationPile.length === 0) {
    return card.rank === 1;
  }
  const top = foundationPile[foundationPile.length - 1];
  return card.suit === top.suit && card.rank === top.rank + 1;
}

export function isSolitaireWon(foundations: SolitaireCard[][]): boolean {
  return foundations.length === 4 && foundations.every((pile) => pile.length === 13);
}

// ============================================================================
// 6. TEKA-TEKI SILANG MINI (CURATED 7x7 CROSSWORDS)
// ============================================================================

export interface CrosswordClue {
  number: number;
  direction: 'across' | 'down';
  row: number;
  col: number;
  answer: string;
  clueId: string;
  clueEn: string;
}

export interface CrosswordPuzzle {
  id: string;
  titleId: string;
  titleEn: string;
  grid: string[]; // 7 strings of length 7 ('#' = blocked cell)
  clues: CrosswordClue[];
}

export const CROSSWORD_PUZZLES: CrosswordPuzzle[] = [
  {
    id: 'alam-nusantara',
    titleId: 'Edisi 1: Alam & Hari',
    titleEn: 'Edition 1: Nature & Days',
    grid: [
      'LEMAS##',
      'I#A#E##',
      'PELANGI',
      'A#A#I#N',
      'TAMAN#D',
      '######A',
      '##RUMAH',
    ],
    clues: [
      { number: 1, direction: 'across', row: 0, col: 0, answer: 'LEMAS', clueId: 'Kondisi tubuh kurang bertenaga', clueEn: 'Feeling weak or low on energy (Indonesian)' },
      { number: 4, direction: 'across', row: 2, col: 0, answer: 'PELANGI', clueId: 'Lengkungan warna-warni di langit seusai hujan', clueEn: 'Colorful arc in the sky after rain (Indonesian)' },
      { number: 6, direction: 'across', row: 4, col: 0, answer: 'TAMAN', clueId: 'Kebun bunga untuk bersantai bersama keluarga', clueEn: 'Garden or park to relax (Indonesian)' },
      { number: 7, direction: 'across', row: 6, col: 2, answer: 'RUMAH', clueId: 'Bangunan tempat tinggal keluarga', clueEn: 'House / home (Indonesian)' },
      { number: 1, direction: 'down', row: 0, col: 0, answer: 'LIPAT', clueId: 'Tekuk kertas atau pakaian agar rapi', clueEn: 'To fold clothes or paper (Indonesian)' },
      { number: 2, direction: 'down', row: 0, col: 2, answer: 'MALAM', clueId: 'Waktu setelah matahari terbenam', clueEn: 'Nighttime after sunset (Indonesian)' },
      { number: 3, direction: 'down', row: 0, col: 4, answer: 'SENIN', clueId: 'Hari pertama setelah Minggu', clueEn: 'Monday in Indonesian' },
      { number: 5, direction: 'down', row: 2, col: 6, answer: 'INDAH', clueId: 'Cantik dan sangat elok dipandang', clueEn: 'Beautiful / scenic (Indonesian)' },
    ],
  },
  {
    id: 'keseharian',
    titleId: 'Edisi 2: Kehidupan Sehari-hari',
    titleEn: 'Edition 2: Daily Life',
    grid: [
      'KERAS##',
      'I#A#A##',
      'SEKOLAH',
      'A#I#O#U',
      'HUTAN#J',
      '######A',
      '##MAKAN',
    ],
    clues: [
      { number: 1, direction: 'across', row: 0, col: 0, answer: 'KERAS', clueId: 'Lawan kata lunak; juga berarti bersuara nyaring', clueEn: 'Hard or loud (Indonesian)' },
      { number: 4, direction: 'across', row: 2, col: 0, answer: 'SEKOLAH', clueId: 'Tempat siswa belajar menuntut ilmu', clueEn: 'School (Indonesian)' },
      { number: 6, direction: 'across', row: 4, col: 0, answer: 'HUTAN', clueId: 'Kawasan luas yang dipenuhi pepohonan lebat', clueEn: 'Forest (Indonesian)' },
      { number: 7, direction: 'across', row: 6, col: 2, answer: 'MAKAN', clueId: 'Kegiatan menyantap hidangan', clueEn: 'To eat a meal (Indonesian)' },
      { number: 1, direction: 'down', row: 0, col: 0, answer: 'KISAH', clueId: 'Cerita tentang suatu kejadian atau tokoh', clueEn: 'Story or tale (Indonesian)' },
      { number: 2, direction: 'down', row: 0, col: 2, answer: 'RAKIT', clueId: 'Perahu datar tradisional dari susunan bambu', clueEn: 'Bamboo raft (Indonesian)' },
      { number: 3, direction: 'down', row: 0, col: 4, answer: 'SALON', clueId: 'Tempat memotong dan merawat rambut', clueEn: 'Hair salon (Indonesian)' },
      { number: 5, direction: 'down', row: 2, col: 6, answer: 'HUJAN', clueId: 'Titik-titik air yang turun dari awan', clueEn: 'Rain (Indonesian)' },
    ],
  },
  {
    id: 'sains-wawasan',
    titleId: 'Edisi 3: Sains & Olahraga',
    titleEn: 'Edition 3: Science & Sports',
    grid: [
      'BALAP##',
      'E#E#A##',
      'SAMUDRA',
      'A#A#A#N',
      'RAKET#G',
      '######K',
      '##BUNGA',
    ],
    clues: [
      { number: 1, direction: 'across', row: 0, col: 0, answer: 'BALAP', clueId: 'Perlombaan adu cepat lari atau kendaraan', clueEn: 'Race / racing (Indonesian)' },
      { number: 4, direction: 'across', row: 2, col: 0, answer: 'SAMUDRA', clueId: 'Lautan yang sangat luas di permukaan Bumi', clueEn: 'Ocean (Indonesian)' },
      { number: 6, direction: 'across', row: 4, col: 0, answer: 'RAKET', clueId: 'Alat pemukul pada bulu tangkis dan tenis', clueEn: 'Racket for badminton or tennis (Indonesian)' },
      { number: 7, direction: 'across', row: 6, col: 2, answer: 'BUNGA', clueId: 'Bagian tumbuhan yang mekar indah dan harum', clueEn: 'Flower (Indonesian)' },
      { number: 1, direction: 'down', row: 0, col: 0, answer: 'BESAR', clueId: 'Lawan kata kecil', clueEn: 'Big / large (Indonesian)' },
      { number: 2, direction: 'down', row: 0, col: 2, answer: 'LEMAK', clueId: 'Zat gizi cadangan energi di dalam tubuh', clueEn: 'Fat / lipid (Indonesian)' },
      { number: 3, direction: 'down', row: 0, col: 4, answer: 'PADAT', clueId: 'Wujud zat yang bentuknya tetap seperti batu', clueEn: 'Solid state of matter (Indonesian)' },
      { number: 5, direction: 'down', row: 2, col: 6, answer: 'ANGKA', clueId: 'Lambang bilangan dari 0 sampai 9', clueEn: 'Number / digit (Indonesian)' },
    ],
  },
];

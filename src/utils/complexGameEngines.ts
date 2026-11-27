/**
 * Pure, deterministic game logic engines for VZ Games' 5 complex built-in titles:
 * 1. Dam Taktis 8x8 (Checkers / Draughts with multi-jump chains, King promotion, and heuristic AI)
 * 2. Jaringan Energi (Circuit / Pipe Flow BFS network solver on 6x6 grids)
 * 3. Duel Kartu Taktis (Turn-based tactical deck-builder & card combat engine with enemy intents)
 * 4. Kerajaan Nusantara (4-pillar Kingdom Policy & Infrastructure simulator)
 * 5. Benteng Nusantara (Grid Tower Defense pathing, 3 tower types, 3 enemy archetypes, wave ticks)
 */

// ============================================================================
// 1. DAM TAKTIS 8x8 (Checkers / Draughts Engine)
// ============================================================================

export type CheckersSide = 'p' | 'b'; // 'p' = Player (Bottom, moves up -1), 'b' = Bot (Top, moves down +1)

export interface CheckersPiece {
  side: CheckersSide;
  king: boolean;
}

export type CheckersBoard = (CheckersPiece | null)[][];

export interface CheckersMove {
  fromR: number;
  fromC: number;
  toR: number;
  toC: number;
  captured: [number, number][];
  promoted: boolean;
}

export function createCheckersBoard(): CheckersBoard {
  const board: CheckersBoard = Array.from({ length: 8 }, () =>
    Array.from({ length: 8 }, () => null)
  );
  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      if ((r + c) % 2 === 1) {
        board[r][c] = { side: 'b', king: false };
      }
    }
  }
  for (let r = 5; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      if ((r + c) % 2 === 1) {
        board[r][c] = { side: 'p', king: false };
      }
    }
  }
  return board;
}

export function cloneCheckersBoard(board: CheckersBoard): CheckersBoard {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

function getPieceDirections(piece: CheckersPiece): [number, number][] {
  if (piece.king) {
    return [
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1],
    ];
  }
  return piece.side === 'p'
    ? [
        [-1, -1],
        [-1, 1],
      ]
    : [
        [1, -1],
        [1, 1],
      ];
}

function findJumpSequences(
  board: CheckersBoard,
  startR: number,
  startC: number,
  curR: number,
  curC: number,
  piece: CheckersPiece,
  capturedSoFar: [number, number][]
): CheckersMove[] {
  const dirs = getPieceDirections(piece);
  const results: CheckersMove[] = [];

  for (const [dr, dc] of dirs) {
    const midR = curR + dr;
    const midC = curC + dc;
    const landR = curR + dr * 2;
    const landC = curC + dc * 2;
    if (landR < 0 || landR >= 8 || landC < 0 || landC >= 8) continue;

    const midPiece = board[midR][midC];
    const alreadyCaptured = capturedSoFar.some(([cr, cc]) => cr === midR && cc === midC);
    if (
      midPiece &&
      midPiece.side !== piece.side &&
      !alreadyCaptured &&
      board[landR][landC] === null
    ) {
      const nextBoard = cloneCheckersBoard(board);
      nextBoard[curR][curC] = null;
      nextBoard[midR][midC] = null;
      const reachesCrownRow =
        (piece.side === 'p' && landR === 0) || (piece.side === 'b' && landR === 7);
      const promoted = !piece.king && reachesCrownRow;
      const nextPiece: CheckersPiece = {
        side: piece.side,
        king: piece.king || reachesCrownRow,
      };
      nextBoard[landR][landC] = nextPiece;
      const nextCaptured: [number, number][] = [...capturedSoFar, [midR, midC]];

      // If newly promoted on this jump, standard draughts ends the turn or continues as king
      const further = promoted
        ? []
        : findJumpSequences(nextBoard, startR, startC, landR, landC, nextPiece, nextCaptured);

      if (further.length === 0) {
        results.push({
          fromR: startR,
          fromC: startC,
          toR: landR,
          toC: landC,
          captured: nextCaptured,
          promoted,
        });
      } else {
        results.push(...further);
      }
    }
  }

  return results;
}

export function getCheckersLegalMoves(
  board: CheckersBoard,
  side: CheckersSide
): CheckersMove[] {
  const jumpMoves: CheckersMove[] = [];
  const stepMoves: CheckersMove[] = [];

  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      const piece = board[r][c];
      if (!piece || piece.side !== side) continue;

      const jumps = findJumpSequences(board, r, c, r, c, piece, []);
      if (jumps.length > 0) {
        jumpMoves.push(...jumps);
      }

      const dirs = getPieceDirections(piece);
      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && board[nr][nc] === null) {
          const promoted =
            !piece.king && ((side === 'p' && nr === 0) || (side === 'b' && nr === 7));
          stepMoves.push({
            fromR: r,
            fromC: c,
            toR: nr,
            toC: nc,
            captured: [],
            promoted,
          });
        }
      }
    }
  }

  // Mandatory capture rule: if any capture jump exists, player/bot must take a capture move
  return jumpMoves.length > 0 ? jumpMoves : stepMoves;
}

export function applyCheckersMove(
  board: CheckersBoard,
  move: CheckersMove
): CheckersBoard {
  const next = cloneCheckersBoard(board);
  const piece = next[move.fromR][move.fromC];
  if (!piece) return next;
  next[move.fromR][move.fromC] = null;
  for (const [cr, cc] of move.captured) {
    next[cr][cc] = null;
  }
  const becomesKing =
    piece.king ||
    move.promoted ||
    (piece.side === 'p' && move.toR === 0) ||
    (piece.side === 'b' && move.toR === 7);
  next[move.toR][move.toC] = {
    side: piece.side,
    king: becomesKing,
  };
  return next;
}

export function evaluateCheckersBoard(board: CheckersBoard): number {
  let score = 0;
  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      const p = board[r][c];
      if (!p) continue;
      const base = p.king ? 18 : 10;
      const centerBonus = c >= 2 && c <= 5 && r >= 2 && r <= 5 ? 2 : 0;
      const advanceBonus = p.king ? 0 : p.side === 'b' ? r : 7 - r;
      const val = base + centerBonus + advanceBonus;
      score += p.side === 'b' ? val : -val;
    }
  }
  return score;
}

export function pickCheckersBotMove(
  board: CheckersBoard,
  side: CheckersSide = 'b'
): CheckersMove | null {
  const moves = getCheckersLegalMoves(board, side);
  if (moves.length === 0) return null;

  let bestMove = moves[0];
  let bestScore = -Infinity;

  for (const move of moves) {
    const afterBot = applyCheckersMove(board, move);
    // 1-ply opponent reply lookahead
    const oppSide: CheckersSide = side === 'b' ? 'p' : 'b';
    const oppMoves = getCheckersLegalMoves(afterBot, oppSide);
    let worstReplyScore = evaluateCheckersBoard(afterBot);

    if (oppMoves.length === 0) {
      worstReplyScore = 1000;
    } else {
      let minVal = Infinity;
      for (const opp of oppMoves) {
        const afterOpp = applyCheckersMove(afterBot, opp);
        const val = evaluateCheckersBoard(afterOpp);
        if (val < minVal) minVal = val;
      }
      worstReplyScore = minVal;
    }

    const totalScore =
      worstReplyScore + move.captured.length * 14 + (move.promoted ? 9 : 0);
    if (totalScore > bestScore) {
      bestScore = totalScore;
      bestMove = move;
    }
  }

  return bestMove;
}

// ============================================================================
// 2. JARINGAN ENERGI (Quantum Circuit & Power Flow BFS Puzzle)
// ============================================================================

export type PipeTileKind = 'source' | 'straight' | 'corner' | 'tee' | 'cross' | 'node';

export interface CircuitTile {
  r: number;
  c: number;
  kind: PipeTileKind;
  rotation: number; // 0, 1, 2, 3 (multiples of 90 deg clockwise)
  powered: boolean;
  locked?: boolean;
}

export interface CircuitLevelSpec {
  id: string;
  titleId: string;
  titleEn: string;
  parMoves: number;
  layout: { kind: PipeTileKind; solvedRot: number; startRot: number; locked?: boolean }[][];
}

// Directions: 0 = Up (-1,0), 1 = Right (0,+1), 2 = Down (+1,0), 3 = Left (0,-1)
const BASE_OPENINGS: Record<PipeTileKind, number[]> = {
  source: [0, 1, 2, 3], // Generator radiates in all 4 cardinal directions
  node: [3], // Base points Left
  straight: [0, 2], // Up & Down
  corner: [0, 1], // Up & Right
  tee: [0, 1, 2], // Up, Right, Down
  cross: [0, 1, 2, 3], // All 4
};

export function getTileOpenings(kind: PipeTileKind, rotation: number): Set<number> {
  const norm = ((rotation % 4) + 4) % 4;
  return new Set(BASE_OPENINGS[kind].map((dir) => (dir + norm) % 4));
}

export function evaluateCircuitFlow(grid: CircuitTile[][]): {
  grid: CircuitTile[][];
  totalNodes: number;
  poweredNodes: number;
  isSolved: boolean;
} {
  const rows = grid.length;
  const cols = grid[0]?.length || 0;
  const nextGrid: CircuitTile[][] = grid.map((row) =>
    row.map((tile) => ({ ...tile, powered: tile.kind === 'source' }))
  );

  const queue: [number, number][] = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (nextGrid[r][c].kind === 'source') {
        queue.push([r, c]);
      }
    }
  }

  const deltas: [number, number, number, number][] = [
    [-1, 0, 0, 2], // Up: needs my 0 and neighbor 2
    [0, 1, 1, 3], // Right: needs my 1 and neighbor 3
    [1, 0, 2, 0], // Down: needs my 2 and neighbor 0
    [0, -1, 3, 1], // Left: needs my 3 and neighbor 1
  ];

  while (queue.length > 0) {
    const [r, c] = queue.shift()!;
    const current = nextGrid[r][c];
    const myOpen = getTileOpenings(current.kind, current.rotation);

    for (const [dr, dc, myDir, oppDir] of deltas) {
      if (!myOpen.has(myDir)) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
      const neighbor = nextGrid[nr][nc];
      if (neighbor.powered) continue;
      const neighborOpen = getTileOpenings(neighbor.kind, neighbor.rotation);
      if (neighborOpen.has(oppDir)) {
        neighbor.powered = true;
        queue.push([nr, nc]);
      }
    }
  }

  let totalNodes = 0;
  let poweredNodes = 0;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (nextGrid[r][c].kind === 'node') {
        totalNodes += 1;
        if (nextGrid[r][c].powered) poweredNodes += 1;
      }
    }
  }

  return {
    grid: nextGrid,
    totalNodes,
    poweredNodes,
    isSolved: totalNodes > 0 && poweredNodes === totalNodes,
  };
}

export const CIRCUIT_LEVELS: CircuitLevelSpec[] = [
  {
    id: 'sektor-alpha',
    titleId: 'Sektor 1: Gardu Distribusi Alpha',
    titleEn: 'Sector 1: Alpha Substation',
    parMoves: 10,
    layout: [
      [
        { kind: 'source', solvedRot: 0, startRot: 0, locked: true },
        { kind: 'straight', solvedRot: 1, startRot: 0 },
        { kind: 'tee', solvedRot: 1, startRot: 3 },
        { kind: 'straight', solvedRot: 1, startRot: 0 },
        { kind: 'corner', solvedRot: 2, startRot: 1 },
      ],
      [
        { kind: 'corner', solvedRot: 1, startRot: 3 },
        { kind: 'straight', solvedRot: 1, startRot: 0 },
        { kind: 'cross', solvedRot: 0, startRot: 0 },
        { kind: 'corner', solvedRot: 2, startRot: 0 },
        { kind: 'straight', solvedRot: 0, startRot: 1 },
      ],
      [
        { kind: 'straight', solvedRot: 0, startRot: 1 },
        { kind: 'node', solvedRot: 2, startRot: 1 },
        { kind: 'tee', solvedRot: 3, startRot: 1 },
        { kind: 'tee', solvedRot: 0, startRot: 2 },
        { kind: 'node', solvedRot: 1, startRot: 2 },
      ],
      [
        { kind: 'corner', solvedRot: 0, startRot: 2 },
        { kind: 'straight', solvedRot: 1, startRot: 0 },
        { kind: 'tee', solvedRot: 2, startRot: 0 },
        { kind: 'node', solvedRot: 1, startRot: 3 },
        { kind: 'corner', solvedRot: 2, startRot: 0 },
      ],
      [
        { kind: 'node', solvedRot: 2, startRot: 0 },
        { kind: 'straight', solvedRot: 1, startRot: 0 },
        { kind: 'tee', solvedRot: 3, startRot: 1 },
        { kind: 'node', solvedRot: 0, startRot: 2 },
        { kind: 'corner', solvedRot: 3, startRot: 1 },
      ],
    ],
  },
  {
    id: 'sektor-beta',
    titleId: 'Sektor 2: Jaringan Inti Kembar',
    titleEn: 'Sector 2: Twin Core Grid',
    parMoves: 14,
    layout: [
      [
        { kind: 'node', solvedRot: 2, startRot: 0 },
        { kind: 'tee', solvedRot: 1, startRot: 3 },
        { kind: 'straight', solvedRot: 1, startRot: 0 },
        { kind: 'corner', solvedRot: 1, startRot: 2 },
        { kind: 'node', solvedRot: 0, startRot: 3 },
      ],
      [
        { kind: 'corner', solvedRot: 1, startRot: 2 },
        { kind: 'cross', solvedRot: 0, startRot: 0 },
        { kind: 'source', solvedRot: 2, startRot: 0, locked: true },
        { kind: 'tee', solvedRot: 3, startRot: 0 },
        { kind: 'corner', solvedRot: 2, startRot: 1 },
      ],
      [
        { kind: 'straight', solvedRot: 0, startRot: 1 },
        { kind: 'straight', solvedRot: 0, startRot: 1 },
        { kind: 'node', solvedRot: 1, startRot: 2 },
        { kind: 'straight', solvedRot: 0, startRot: 1 },
        { kind: 'tee', solvedRot: 2, startRot: 0 },
      ],
      [
        { kind: 'tee', solvedRot: 0, startRot: 2 },
        { kind: 'cross', solvedRot: 0, startRot: 0 },
        { kind: 'tee', solvedRot: 1, startRot: 3 },
        { kind: 'cross', solvedRot: 0, startRot: 0 },
        { kind: 'straight', solvedRot: 0, startRot: 1 },
      ],
      [
        { kind: 'node', solvedRot: 1, startRot: 3 },
        { kind: 'node', solvedRot: 1, startRot: 2 },
        { kind: 'node', solvedRot: 1, startRot: 0 },
        { kind: 'corner', solvedRot: 3, startRot: 1 },
        { kind: 'node', solvedRot: 1, startRot: 2 },
      ],
    ],
  },
  {
    id: 'sektor-omega',
    titleId: 'Sektor 3: Reaktor Sinkronisasi Omega',
    titleEn: 'Sector 3: Omega Sync Reactor',
    parMoves: 16,
    layout: [
      [
        { kind: 'corner', solvedRot: 1, startRot: 0 },
        { kind: 'straight', solvedRot: 1, startRot: 0 },
        { kind: 'tee', solvedRot: 1, startRot: 2 },
        { kind: 'straight', solvedRot: 1, startRot: 0 },
        { kind: 'node', solvedRot: 0, startRot: 2 },
      ],
      [
        { kind: 'straight', solvedRot: 0, startRot: 1 },
        { kind: 'node', solvedRot: 3, startRot: 0 },
        { kind: 'cross', solvedRot: 0, startRot: 0 },
        { kind: 'tee', solvedRot: 2, startRot: 0 },
        { kind: 'node', solvedRot: 3, startRot: 1 },
      ],
      [
        { kind: 'tee', solvedRot: 0, startRot: 3 },
        { kind: 'cross', solvedRot: 0, startRot: 0 },
        { kind: 'source', solvedRot: 2, startRot: 0, locked: true },
        { kind: 'cross', solvedRot: 0, startRot: 0 },
        { kind: 'tee', solvedRot: 2, startRot: 1 },
      ],
      [
        { kind: 'straight', solvedRot: 0, startRot: 1 },
        { kind: 'tee', solvedRot: 1, startRot: 2 },
        { kind: 'tee', solvedRot: 1, startRot: 3 },
        { kind: 'cross', solvedRot: 0, startRot: 0 },
        { kind: 'straight', solvedRot: 0, startRot: 1 },
      ],
      [
        { kind: 'node', solvedRot: 1, startRot: 2 },
        { kind: 'node', solvedRot: 1, startRot: 3 },
        { kind: 'node', solvedRot: 1, startRot: 3 },
        { kind: 'node', solvedRot: 1, startRot: 2 },
        { kind: 'node', solvedRot: 1, startRot: 3 },
      ],
    ],
  },
];

export function buildCircuitGridFromLevel(
  level: CircuitLevelSpec,
  useSolved = false
): CircuitTile[][] {
  const raw = level.layout.map((row, r) =>
    row.map((cell, c) => ({
      r,
      c,
      kind: cell.kind,
      rotation: useSolved ? cell.solvedRot : cell.startRot,
      powered: false,
      locked: cell.locked,
    }))
  );
  return evaluateCircuitFlow(raw).grid;
}

// ============================================================================
// 3. DUEL KARTU TAKTIS (Turn-Based Deck-Builder & Card Battle Engine)
// ============================================================================

export interface TacticalCard {
  id: string;
  titleId: string;
  titleEn: string;
  cost: number;
  kind: 'attack' | 'skill' | 'power';
  damage?: number;
  shield?: number;
  poison?: number;
  heal?: number;
  draw?: number;
  energyGain?: number;
  descId: string;
  descEn: string;
}

export interface EnemyIntent {
  type: 'attack' | 'heavy_attack' | 'defend_buff';
  value: number;
  shield?: number;
  strengthGain?: number;
  labelId: string;
  labelEn: string;
}

export interface EnemyBossSpec {
  id: string;
  nameId: string;
  nameEn: string;
  maxHp: number;
  intents: EnemyIntent[];
}

export const TACTICAL_STARTER_DECK: TacticalCard[] = [
  {
    id: 'tebasan-baja-1',
    titleId: 'Tebasan Baja',
    titleEn: 'Steel Slash',
    cost: 1,
    kind: 'attack',
    damage: 7,
    descId: 'Serang lawan 7 kerusakan.',
    descEn: 'Deal 7 damage.',
  },
  {
    id: 'tebasan-baja-2',
    titleId: 'Tebasan Baja',
    titleEn: 'Steel Slash',
    cost: 1,
    kind: 'attack',
    damage: 7,
    descId: 'Serang lawan 7 kerusakan.',
    descEn: 'Deal 7 damage.',
  },
  {
    id: 'perisai-kayu-1',
    titleId: 'Perisai Jati',
    titleEn: 'Teak Shield',
    cost: 1,
    kind: 'skill',
    shield: 7,
    descId: 'Tambah +7 Perisai.',
    descEn: 'Gain +7 Shield.',
  },
  {
    id: 'perisai-kayu-2',
    titleId: 'Perisai Jati',
    titleEn: 'Teak Shield',
    cost: 1,
    kind: 'skill',
    shield: 7,
    descId: 'Tambah +7 Perisai.',
    descEn: 'Gain +7 Shield.',
  },
  {
    id: 'tombak-racun',
    titleId: 'Belati Bisa',
    titleEn: 'Venom Dagger',
    cost: 1,
    kind: 'attack',
    damage: 4,
    poison: 4,
    descId: '4 kerusakan + 4 Racun setiap giliran.',
    descEn: 'Deal 4 damage + 4 Poison per turn.',
  },
  {
    id: 'hantaman-gada',
    titleId: 'Hantaman Gada',
    titleEn: 'Mace Smash',
    cost: 2,
    kind: 'attack',
    damage: 15,
    descId: 'Serangan berat 15 kerusakan.',
    descEn: 'Heavy blow dealing 15 damage.',
  },
  {
    id: 'benteng-kencana',
    titleId: 'Benteng Kencana',
    titleEn: 'Golden Bastion',
    cost: 2,
    kind: 'skill',
    shield: 14,
    draw: 1,
    descId: '+14 Perisai & tarik 1 kartu.',
    descEn: 'Gain +14 Shield & draw 1 card.',
  },
  {
    id: 'meditasi-fokus',
    titleId: 'Fokus Batin',
    titleEn: 'Inner Focus',
    cost: 0,
    kind: 'power',
    energyGain: 1,
    heal: 4,
    descId: '+1 Energi instan & pulihkan 4 HP.',
    descEn: 'Gain +1 Energy & heal 4 HP.',
  },
  {
    id: 'serangan-kilat',
    titleId: 'Sabetan Kilat',
    titleEn: 'Lightning Strike',
    cost: 1,
    kind: 'attack',
    damage: 6,
    draw: 1,
    descId: '6 kerusakan & tarik 1 kartu.',
    descEn: 'Deal 6 damage & draw 1 card.',
  },
  {
    id: 'kabut-beracun',
    titleId: 'Kabut Racun',
    titleEn: 'Toxic Mist',
    cost: 1,
    kind: 'skill',
    poison: 6,
    shield: 4,
    descId: 'Terapkan 6 Racun & +4 Perisai.',
    descEn: 'Apply 6 Poison & gain +4 Shield.',
  },
];

export const TACTICAL_BOSSES: EnemyBossSpec[] = [
  {
    id: 'penjaga-rimba',
    nameId: 'Babak 1: Penjaga Rimba',
    nameEn: 'Stage 1: Jungle Warden',
    maxHp: 46,
    intents: [
      { type: 'attack', value: 8, labelId: 'Serang 8', labelEn: 'Attack 8' },
      {
        type: 'defend_buff',
        value: 0,
        shield: 8,
        strengthGain: 2,
        labelId: 'Perisai +8 & Kekuatan +2',
        labelEn: 'Shield +8 & Strength +2',
      },
      { type: 'heavy_attack', value: 13, labelId: 'Hantaman 13', labelEn: 'Heavy Strike 13' },
    ],
  },
  {
    id: 'golem-perunggu',
    nameId: 'Babak 2: Golem Perunggu',
    nameEn: 'Stage 2: Bronze Golem',
    maxHp: 64,
    intents: [
      {
        type: 'defend_buff',
        value: 0,
        shield: 12,
        strengthGain: 2,
        labelId: 'Perisai Baja +12 & Kekuatan +2',
        labelEn: 'Iron Shield +12 & Strength +2',
      },
      { type: 'attack', value: 11, labelId: 'Tinju Perunggu 11', labelEn: 'Bronze Fist 11' },
      { type: 'heavy_attack', value: 16, labelId: 'Gempa Golem 16', labelEn: 'Golem Quake 16' },
    ],
  },
  {
    id: 'raja-bayangan',
    nameId: 'Babak Final: Raja Bayangan',
    nameEn: 'Final Stage: Shadow Sovereign',
    maxHp: 85,
    intents: [
      { type: 'attack', value: 12, labelId: 'Tombak Gelap 12', labelEn: 'Dark Spear 12' },
      { type: 'heavy_attack', value: 18, labelId: 'Sabit Bayangan 18', labelEn: 'Shadow Scythe 18' },
      {
        type: 'defend_buff',
        value: 0,
        shield: 14,
        strengthGain: 3,
        labelId: 'Jubah Malam +14 & Kekuatan +3',
        labelEn: 'Night Cloak +14 & Strength +3',
      },
    ],
  },
];

export interface CardCombatState {
  stageIndex: number;
  playerHp: number;
  playerMaxHp: number;
  playerShield: number;
  energy: number;
  maxEnergy: number;
  enemyHp: number;
  enemyMaxHp: number;
  enemyShield: number;
  enemyPoison: number;
  enemyStrength: number;
  intentIndex: number;
  turnNumber: number;
}

export function resolveCardPlay(
  state: CardCombatState,
  card: TacticalCard
): CardCombatState | null {
  if (state.energy < card.cost || state.playerHp <= 0 || state.enemyHp <= 0) {
    return null;
  }

  let enemyShield = state.enemyShield;
  let enemyHp = state.enemyHp;
  if (card.damage && card.damage > 0) {
    const blocked = Math.min(enemyShield, card.damage);
    enemyShield -= blocked;
    const remaining = card.damage - blocked;
    enemyHp = Math.max(0, enemyHp - remaining);
  }

  const nextEnergy = state.energy - card.cost + (card.energyGain || 0);
  const nextShield = state.playerShield + (card.shield || 0);
  const nextHp = Math.min(state.playerMaxHp, state.playerHp + (card.heal || 0));
  const nextPoison = state.enemyPoison + (card.poison || 0);

  return {
    ...state,
    energy: nextEnergy,
    playerShield: nextShield,
    playerHp: nextHp,
    enemyShield,
    enemyHp,
    enemyPoison: nextPoison,
  };
}

export function resolveEndOfTurn(
  state: CardCombatState,
  boss: EnemyBossSpec
): CardCombatState {
  // 1. Tick enemy poison at start of enemy action
  let enemyHp = state.enemyHp;
  let enemyPoison = state.enemyPoison;
  if (enemyPoison > 0 && enemyHp > 0) {
    enemyHp = Math.max(0, enemyHp - enemyPoison);
    enemyPoison = Math.max(0, enemyPoison - 1);
  }

  if (enemyHp <= 0) {
    return {
      ...state,
      enemyHp: 0,
      enemyPoison,
    };
  }

  // 2. Enemy executes its current telegraphed intent
  const intent = boss.intents[state.intentIndex % boss.intents.length];
  let playerShield = state.playerShield;
  let playerHp = state.playerHp;
  let enemyShield = 0; // Enemy resets old shield before acting
  let enemyStrength = state.enemyStrength;

  if (intent.type === 'attack' || intent.type === 'heavy_attack') {
    const rawDamage = intent.value + enemyStrength;
    const blocked = Math.min(playerShield, rawDamage);
    playerShield -= blocked;
    playerHp = Math.max(0, playerHp - (rawDamage - blocked));
  } else if (intent.type === 'defend_buff') {
    enemyShield += intent.shield || 0;
    enemyStrength += intent.strengthGain || 0;
  }

  return {
    ...state,
    playerHp,
    playerShield: 0, // Player block resets at start of new player turn
    energy: state.maxEnergy,
    enemyHp,
    enemyShield,
    enemyPoison,
    enemyStrength,
    intentIndex: (state.intentIndex + 1) % boss.intents.length,
    turnNumber: state.turnNumber + 1,
  };
}

// ============================================================================
// 4. KERAJAAN NUSANTARA (Kingdom Policy & Resource Balance Simulator)
// ============================================================================

export interface KingdomMeters {
  treasury: number; // Kas Emas (0..100)
  food: number; // Pangan (0..100)
  military: number; // Militer (0..100)
  harmony: number; // Kesejahteraan Rakyat (0..100)
}

export interface KingdomChoice {
  labelId: string;
  labelEn: string;
  effects: Partial<KingdomMeters>;
  outcomeId: string;
  outcomeEn: string;
}

export interface KingdomEventCard {
  id: string;
  titleId: string;
  titleEn: string;
  speakerId: string;
  speakerEn: string;
  promptId: string;
  promptEn: string;
  choices: [KingdomChoice, KingdomChoice];
}

export const KINGDOM_EVENTS: KingdomEventCard[] = [
  {
    id: 'panen-raya',
    titleId: 'Surplus Panen Lembah Sungai',
    titleEn: 'River Valley Harvest Surplus',
    speakerId: 'Menteri Pertanian',
    speakerEn: 'Minister of Agriculture',
    promptId:
      'Hasil panen padi tahun ini melimpah. Apakah kita menyimpannya di lumbung rakyat atau mengekspor sebagian ke pelabuhan dagang?',
    promptEn:
      'Rice yields are abundant this season. Should we store the surplus in public granaries or export half through the trade port?',
    choices: [
      {
        labelId: 'Simpan di Lumbung Rakyat',
        labelEn: 'Store in Public Granaries',
        effects: { food: 14, harmony: 8, treasury: -6 },
        outcomeId: 'Cadangan pangan warga melimpah dan harga beras stabil.',
        outcomeEn: 'Public food reserves swell and grain prices stay calm.',
      },
      {
        labelId: 'Ekspor ke Pelabuhan Dagang',
        labelEn: 'Export via Trade Port',
        effects: { treasury: 16, food: -6, harmony: -4 },
        outcomeId: 'Kas kerajaan bertambah pesat dari bea pelabuhan.',
        outcomeEn: 'Royal coffers grow rapidly from port tariffs.',
      },
    ],
  },
  {
    id: 'armada-selat',
    titleId: 'Patroli Bajak Laut di Selat',
    titleEn: 'Corsair Activity in the Strait',
    speakerId: 'Laksamana Armada',
    speakerEn: 'Fleet Admiral',
    promptId:
      'Kapal dagang melaporkan gangguan perompak di jalur rempah. Laksamana meminta dana membangun kapal patroli cepat.',
    promptEn:
      'Merchant ships report corsair raids along the spice lane. The Admiral requests funds for fast patrol galleys.',
    choices: [
      {
        labelId: 'Danai Armada Patroli',
        labelEn: 'Fund Patrol Fleet',
        effects: { military: 15, treasury: -12, harmony: 5 },
        outcomeId: 'Jalur laut kembali aman di bawah kawalan armada baru.',
        outcomeEn: 'Sea lanes are secured under the new patrol squadron.',
      },
      {
        labelId: 'Bayar Upeti Pengamanan Sementara',
        labelEn: 'Negotiate Temporary Safe Passage',
        effects: { treasury: -6, military: -8, food: 6 },
        outcomeId: 'Biaya hemat dalam jangka pendek, namun wibawa militer turun.',
        outcomeEn: 'Short-term gold is saved, though military prestige drops.',
      },
    ],
  },
  {
    id: 'irigasi-lereng',
    titleId: 'Bendungan Irigasi Lereng Gunung',
    titleEn: 'Highland Irrigation Aqueduct',
    speakerId: 'Kepala Pekerjaan Umum',
    speakerEn: 'Chief Royal Engineer',
    promptId:
      'Pembangunan saluran air batu membutuhkan tenaga prajurit dan dana kas, namun akan menjamin sawah tetap subur saat kemarau.',
    promptEn:
      'Carving the stone aqueduct requires garrison labor and treasury gold, but guarantees fertile terraces during dry months.',
    choices: [
      {
        labelId: 'Kerahkan Prajurit & Kas',
        labelEn: 'Deploy Garrison & Gold',
        effects: { food: 16, harmony: 8, treasury: -10, military: -6 },
        outcomeId: 'Saluran irigasi baru mengairi ribuan petak sawah warga.',
        outcomeEn: 'The new stone aqueduct waters thousands of village terraces.',
      },
      {
        labelId: 'Tunda Proyek Tahun Ini',
        labelEn: 'Defer Construction',
        effects: { treasury: 6, food: -8, harmony: -6 },
        outcomeId: 'Kas terjaga, tetapi desa lereng mengalami kekeringan ringan.',
        outcomeEn: 'Gold is conserved, though hillside villages face mild drought.',
      },
    ],
  },
  {
    id: 'pajak-pasar',
    titleId: 'Reformasi Bea Pasar Agung',
    titleEn: 'Grand Market Tariff Reform',
    speakerId: 'Bendahara Kerajaan',
    speakerEn: 'Royal Treasurer',
    promptId:
      'Serikat pedagang memohon keringanan pajak pasar agar harga kebutuhan pokok turun, sementara bendahara memperingatkan defisit kas.',
    promptEn:
      'Merchant guilds petition for lower market taxes to ease living costs, while the Treasurer warns of a budget shortfall.',
    choices: [
      {
        labelId: 'Turunkan Pajak Pasar',
        labelEn: 'Lower Market Taxes',
        effects: { harmony: 14, food: 6, treasury: -12 },
        outcomeId: 'Pasar ramai dan rakyat bersuka cita, meski kas menyusut.',
        outcomeEn: 'Markets bustle and citizens rejoice as royal reserves dip.',
      },
      {
        labelId: 'Tegakkan Tarif Penuh',
        labelEn: 'Enforce Full Tariffs',
        effects: { treasury: 15, harmony: -10, military: 4 },
        outcomeId: 'Pemasukan emas stabil, tetapi keluhan warga meningkat.',
        outcomeEn: 'Gold revenue climbs, though merchant complaints rise.',
      },
    ],
  },
  {
    id: 'festival-budaya',
    titleId: 'Pesta Rakyat & Gelar Budaya',
    titleEn: 'Archipelago Cultural Festival',
    speakerId: 'Penasihat Keraton',
    speakerEn: 'Court Chancellor',
    promptId:
      'Mengadakan gelar budaya nusantara akan menyatukan semangat rakyat dan prajurit, namun mengonsumsi persediaan pangan dan emas.',
    promptEn:
      'Hosting the grand cultural festival will boost civic and troop morale, at the cost of food stores and gold.',
    choices: [
      {
        labelId: 'Rayakan Secara Meriah',
        labelEn: 'Host Grand Festival',
        effects: { harmony: 15, military: 6, treasury: -10, food: -8 },
        outcomeId: 'Persatuan kerajaan menguat lewat perayaan lintas pulau.',
        outcomeEn: 'Realm unity flourishes across the islands.',
      },
      {
        labelId: 'Upacara Sederhana Saja',
        labelEn: 'Hold Modest Ceremony',
        effects: { treasury: 4, food: 4, harmony: -5 },
        outcomeId: 'Sumber daya hemat, acara berlangsung khidmat dan singkat.',
        outcomeEn: 'Resources are spared in a brief, modest observance.',
      },
    ],
  },
  {
    id: 'benteng-perbatasan',
    titleId: 'Ekspedisi Perbatasan Utara',
    titleEn: 'Northern Frontier Garrison',
    speakerId: 'Panglima Darat',
    speakerEn: 'High Commander',
    promptId:
      'Kerajaan tetangga melakukan latihan perang di perbatasan. Panglima menyarankan wajib militer singkat bagi pemuda desa.',
    promptEn:
      'A neighboring realm stages drills near our border. The Commander proposes a short levy of village youths.',
    choices: [
      {
        labelId: 'Perkuat Benteng Perbatasan',
        labelEn: 'Reinforce Border Forts',
        effects: { military: 16, food: -8, harmony: -8 },
        outcomeId: 'Benteng utara kokoh, namun tenaga panen di desa berkurang.',
        outcomeEn: 'Northern forts stand strong, though fewer hands work the harvest.',
      },
      {
        labelId: 'Kirim Utusan Diplomasi Dagang',
        labelEn: 'Send Trade Envoys',
        effects: { treasury: -8, harmony: 8, food: 6, military: -5 },
        outcomeId: 'Perjanjian dagang berhasil meredakan ketegangan perbatasan.',
        outcomeEn: 'A trade accord cools tensions along the frontier.',
      },
    ],
  },
];

export function applyKingdomEffects(
  current: KingdomMeters,
  effects: Partial<KingdomMeters>
): {
  meters: KingdomMeters;
  collapsedPillar: keyof KingdomMeters | null;
} {
  const clamp = (val: number) => Math.max(0, Math.min(100, Math.round(val)));
  const next: KingdomMeters = {
    treasury: clamp(current.treasury + (effects.treasury || 0)),
    food: clamp(current.food + (effects.food || 0)),
    military: clamp(current.military + (effects.military || 0)),
    harmony: clamp(current.harmony + (effects.harmony || 0)),
  };

  const keys: (keyof KingdomMeters)[] = ['treasury', 'food', 'military', 'harmony'];
  const collapsed = keys.find((k) => next[k] <= 0) || null;
  return { meters: next, collapsedPillar: collapsed };
}

// ============================================================================
// 5. BENTENG NUSANTARA (Tactical 2D Grid Tower Defense Engine)
// ============================================================================

export type TowerArchetypeKey = 'archer' | 'cannon' | 'frost';

export interface TowerArchetypeSpec {
  key: TowerArchetypeKey;
  nameId: string;
  nameEn: string;
  roleId: string;
  roleEn: string;
  cost: number;
  range: number; // in grid tiles
  damage: number;
  cooldownTicks: number;
  splashRadius: number;
  slowTicks: number;
}

export const TOWER_ARCHETYPES: Record<TowerArchetypeKey, TowerArchetypeSpec> = {
  archer: {
    key: 'archer',
    nameId: 'Menara Panah',
    nameEn: 'Archer Tower',
    roleId: 'Tembakan Cepat · Target Tunggal',
    roleEn: 'Rapid Fire · Single Target',
    cost: 50,
    range: 2.3,
    damage: 16,
    cooldownTicks: 2,
    splashRadius: 0,
    slowTicks: 0,
  },
  cannon: {
    key: 'cannon',
    nameId: 'Meriam Lebur',
    nameEn: 'Siege Cannon',
    roleId: 'Ledakan Area · Anti-Armor',
    roleEn: 'Area Splash · Armor Breaker',
    cost: 80,
    range: 1.9,
    damage: 34,
    cooldownTicks: 4,
    splashRadius: 1.25,
    slowTicks: 0,
  },
  frost: {
    key: 'frost',
    nameId: 'Menara Kabut Es',
    nameEn: 'Frost Spire',
    roleId: 'Perlambat Musuh · Kontrol Jalur',
    roleEn: 'Slows Enemies · Crowd Control',
    cost: 65,
    range: 2.0,
    damage: 11,
    cooldownTicks: 3,
    splashRadius: 0,
    slowTicks: 3,
  },
};

export type TdEnemyArchetype = 'scout' | 'brute' | 'raider';

export interface TdEnemyUnit {
  id: string;
  archetype: TdEnemyArchetype;
  hp: number;
  maxHp: number;
  speed: number; // path nodes advanced per tick
  pathProgress: number; // float index into TD_PATH_COORDS
  rewardGold: number;
  slowTimer: number;
}

export interface TdPlacedTower {
  r: number;
  c: number;
  kind: TowerArchetypeKey;
  level: number;
  cooldown: number;
  lastTargetId?: string;
}

// 8 cols (0..7) x 5 rows (0..4) winding tactical path
export const TD_PATH_COORDS: [number, number][] = [
  [0, 0],
  [0, 1],
  [0, 2],
  [1, 2],
  [2, 2],
  [3, 2],
  [3, 3],
  [3, 4],
  [3, 5],
  [2, 5],
  [1, 5],
  [1, 6],
  [1, 7],
  [2, 7],
  [3, 7],
  [4, 7],
];

export function isTdPathCell(r: number, c: number): boolean {
  return TD_PATH_COORDS.some(([pr, pc]) => pr === r && pc === c);
}

export function spawnTdWaveEnemies(waveNumber: number): TdEnemyUnit[] {
  const count = 4 + waveNumber * 2;
  const units: TdEnemyUnit[] = [];
  const scale = 1 + (waveNumber - 1) * 0.28;

  for (let i = 0; i < count; i += 1) {
    const mod = i % 3;
    const archetype: TdEnemyArchetype =
      mod === 0 ? 'scout' : mod === 1 ? 'raider' : 'brute';
    const baseHp = archetype === 'brute' ? 115 : archetype === 'raider' ? 68 : 46;
    const speed = archetype === 'scout' ? 0.55 : archetype === 'raider' ? 0.42 : 0.28;
    const rewardGold = archetype === 'brute' ? 24 : archetype === 'raider' ? 16 : 12;
    const maxHp = Math.round(baseHp * scale);

    units.push({
      id: `w${waveNumber}-e${i}`,
      archetype,
      hp: maxHp,
      maxHp,
      speed,
      pathProgress: -i * 1.15, // staggered spawn entry
      rewardGold,
      slowTimer: 0,
    });
  }
  return units;
}

export function stepTowerDefenseTick(state: {
  towers: TdPlacedTower[];
  enemies: TdEnemyUnit[];
  gold: number;
  baseHp: number;
  score: number;
}): {
  towers: TdPlacedTower[];
  enemies: TdEnemyUnit[];
  gold: number;
  baseHp: number;
  score: number;
  shotsFired: { fromR: number; fromC: number; toR: number; toC: number; kind: TowerArchetypeKey }[];
} {
  let { gold, baseHp, score } = state;
  const enemies = state.enemies.map((e) => ({ ...e }));
  const towers: TdPlacedTower[] = state.towers.map((t) => ({ ...t, lastTargetId: undefined }));
  const shotsFired: {
    fromR: number;
    fromC: number;
    toR: number;
    toC: number;
    kind: TowerArchetypeKey;
  }[] = [];

  // 1. Advance enemies along TD_PATH_COORDS
  const survivingAfterMove: TdEnemyUnit[] = [];
  for (const enemy of enemies) {
    const effSpeed = enemy.slowTimer > 0 ? enemy.speed * 0.55 : enemy.speed;
    enemy.pathProgress += effSpeed;
    if (enemy.slowTimer > 0) enemy.slowTimer -= 1;

    if (enemy.pathProgress >= TD_PATH_COORDS.length - 1) {
      baseHp = Math.max(0, baseHp - (enemy.archetype === 'brute' ? 2 : 1));
    } else {
      survivingAfterMove.push(enemy);
    }
  }

  // Helper to get enemy grid position
  const getEnemyCoord = (e: TdEnemyUnit): [number, number] | null => {
    const idx = Math.floor(e.pathProgress);
    if (idx < 0 || idx >= TD_PATH_COORDS.length) return null;
    return TD_PATH_COORDS[idx];
  };

  // 2. Towers fire at front-most enemy in range
  for (const tower of towers) {
    if (tower.cooldown > 0) {
      tower.cooldown -= 1;
    }
    if (tower.cooldown > 0) continue;

    const spec = TOWER_ARCHETYPES[tower.kind];
    const dmg = Math.round(spec.damage * (1 + (tower.level - 1) * 0.45));
    const range = spec.range + (tower.level - 1) * 0.25;

    // Candidate targets active on the map sorted by furthest progress
    const candidates = survivingAfterMove
      .filter((e) => e.hp > 0 && e.pathProgress >= 0)
      .sort((a, b) => b.pathProgress - a.pathProgress);

    let target: TdEnemyUnit | null = null;
    let targetCoord: [number, number] | null = null;

    for (const cand of candidates) {
      const coord = getEnemyCoord(cand);
      if (!coord) continue;
      const dist = Math.hypot(coord[0] - tower.r, coord[1] - tower.c);
      if (dist <= range) {
        target = cand;
        targetCoord = coord;
        break;
      }
    }

    if (target && targetCoord) {
      tower.cooldown = spec.cooldownTicks;
      tower.lastTargetId = target.id;
      shotsFired.push({
        fromR: tower.r,
        fromC: tower.c,
        toR: targetCoord[0],
        toC: targetCoord[1],
        kind: tower.kind,
      });

      if (spec.splashRadius > 0) {
        for (const other of survivingAfterMove) {
          if (other.hp <= 0 || other.pathProgress < 0) continue;
          const oCoord = getEnemyCoord(other);
          if (!oCoord) continue;
          if (Math.hypot(oCoord[0] - targetCoord[0], oCoord[1] - targetCoord[1]) <= spec.splashRadius) {
            other.hp -= dmg;
          }
        }
      } else {
        target.hp -= dmg;
        if (spec.slowTicks > 0) {
          target.slowTimer = Math.max(target.slowTimer, spec.slowTicks);
        }
      }
    }
  }

  // 3. Collect rewards for defeated enemies
  const remainingEnemies: TdEnemyUnit[] = [];
  for (const enemy of survivingAfterMove) {
    if (enemy.hp <= 0) {
      gold += enemy.rewardGold;
      score += enemy.rewardGold * 10;
    } else {
      remainingEnemies.push(enemy);
    }
  }

  return {
    towers,
    enemies: remainingEnemies,
    gold,
    baseHp,
    score,
    shotsFired,
  };
}

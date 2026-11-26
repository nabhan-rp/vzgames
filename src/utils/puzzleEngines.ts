/**
 * Pure deterministic puzzle & game logic engines for VZ Games mini-games.
 * Decoupled from React UI so every rule can be verified via node:test.
 */

// ---------------------------------------------------------------------------
// 1. Kata Nusantara (5-letter Word Logic)
// ---------------------------------------------------------------------------

export type LetterStatus = 'correct' | 'present' | 'absent';

export function evaluateWordGuess(guessRaw: string, targetRaw: string): LetterStatus[] {
  const guess = guessRaw.toUpperCase().trim();
  const target = targetRaw.toUpperCase().trim();
  const len = target.length;
  const result: LetterStatus[] = Array(len).fill('absent');
  const remainingCounts: Record<string, number> = {};

  for (let i = 0; i < len; i += 1) {
    if (guess[i] === target[i]) {
      result[i] = 'correct';
    } else {
      remainingCounts[target[i]] = (remainingCounts[target[i]] || 0) + 1;
    }
  }

  for (let i = 0; i < len; i += 1) {
    if (result[i] === 'correct') continue;
    const ch = guess[i];
    if (remainingCounts[ch] && remainingCounts[ch] > 0) {
      result[i] = 'present';
      remainingCounts[ch] -= 1;
    }
  }

  return result;
}

export const WORD_BANK_ID: { word: string; hint: string }[] = [
  { word: 'KARYA', hint: 'Hasil ciptaan seni, sastra, atau perangkat lunak.' },
  { word: 'SUARA', hint: 'Bunyi yang terdengar oleh telinga manusia.' },
  { word: 'CAHAYA'.slice(0, 5), hint: 'Sinar terang.' }, // filtered below
  { word: 'DAMAI', hint: 'Suasana tenang tanpa perselisihan.' },
  { word: 'PULAU', hint: 'Daratan yang dikelilingi perairan.' },
  { word: 'CERIA', hint: 'Raut wajah gembira dan bersemangat.' },
  { word: 'BATIK', hint: 'Kain bermotif warisan budaya Nusantara.' },
  { word: 'OMBAK', hint: 'Gelombang air laut yang bergerak ke pantai.' },
  { word: 'WAKTU', hint: 'Rangkaian saat dari masa lalu hingga kini.' },
  { word: 'LOGIK', hint: 'Cara berpikir runtut dan masuk akal.' },
  { word: 'SINAR', hint: 'Pancaran terang dari matahari atau lampu.' },
  { word: 'PINTU', hint: 'Akses keluar masuk sebuah ruangan.' },
  { word: 'LAYAR', hint: 'Bidang tampilan monitor atau perahu.' },
  { word: 'KABAR', hint: 'Berita atau informasi terbaru.' },
  { word: 'HUTAN', hint: 'Kawasan luas yang ditumbuhi pepohonan lebat.' },
  { word: 'KOTAK', hint: 'Wadah berbentuk persegi atau kubus.' },
  { word: 'RANGK'.length === 5 ? 'ARENA' : 'ARENA', hint: 'Gelanggang tempat bertanding atau bermain.' },
].filter((item) => item.word.length === 5 && item.word !== 'CAHAY');

export const WORD_BANK_EN: { word: string; hint: string }[] = [
  { word: 'CRAFT', hint: 'Skillful making or designing by hand or code.' },
  { word: 'LIGHT', hint: 'Natural agent that makes things visible.' },
  { word: 'OCEAN', hint: 'Vast expanse of salt water covering Earth.' },
  { word: 'LOGIC', hint: 'Reasoning conducted according to strict principles.' },
  { word: 'QUEST', hint: 'A long or arduous search for something.' },
  { word: 'SPARK', hint: 'A small fiery particle or flash of inspiration.' },
  { word: 'CHESS', hint: 'Classic strategy board game for two players.' },
  { word: 'ORBIT', hint: 'Curved path of a celestial object or satellite.' },
  { word: 'BLOOM', hint: 'A flower opening into full beauty.' },
  { word: 'TRAIL', hint: 'A path through a forest or countryside.' },
  { word: 'SWIFT', hint: 'Happening quickly or promptly.' },
  { word: 'STONE', hint: 'Hard solid nonmetallic mineral matter.' },
];

// ---------------------------------------------------------------------------
// 2. Taktik 2048+ Engine
// ---------------------------------------------------------------------------

export type Direction2048 = 'left' | 'right' | 'up' | 'down';

export function slideRowLeft(row: number[]): { row: number[]; gained: number; moved: boolean } {
  const nonZero = row.filter((v) => v !== 0);
  const merged: number[] = [];
  let gained = 0;

  let i = 0;
  while (i < nonZero.length) {
    if (i + 1 < nonZero.length && nonZero[i] === nonZero[i + 1]) {
      const nextVal = nonZero[i] * 2;
      merged.push(nextVal);
      gained += nextVal;
      i += 2;
    } else {
      merged.push(nonZero[i]);
      i += 1;
    }
  }

  while (merged.length < row.length) {
    merged.push(0);
  }

  const moved = merged.some((val, idx) => val !== row[idx]);
  return { row: merged, gained, moved };
}

export function moveBoard2048(
  board: number[][],
  dir: Direction2048
): { board: number[][]; gained: number; moved: boolean } {
  const size = board.length;
  const next = board.map((r) => [...r]);
  let totalGained = 0;
  let anyMoved = false;

  if (dir === 'left' || dir === 'right') {
    for (let r = 0; r < size; r += 1) {
      const source = dir === 'left' ? next[r] : [...next[r]].reverse();
      const res = slideRowLeft(source);
      next[r] = dir === 'left' ? res.row : res.row.reverse();
      totalGained += res.gained;
      if (res.moved) anyMoved = true;
    }
  } else {
    for (let c = 0; c < size; c += 1) {
      const col = Array.from({ length: size }, (_, r) => next[r][c]);
      const source = dir === 'up' ? col : [...col].reverse();
      const res = slideRowLeft(source);
      const finalCol = dir === 'up' ? res.row : res.row.reverse();
      for (let r = 0; r < size; r += 1) {
        next[r][c] = finalCol[r];
      }
      totalGained += res.gained;
      if (res.moved) anyMoved = true;
    }
  }

  return { board: next, gained: totalGained, moved: anyMoved };
}

export function hasMoves2048(board: number[][]): boolean {
  const size = board.length;
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const val = board[r][c];
      if (val === 0) return true;
      if (r + 1 < size && board[r + 1][c] === val) return true;
      if (c + 1 < size && board[r][c + 1] === val) return true;
    }
  }
  return false;
}

export function spawnTile2048(board: number[][], rng: () => number = Math.random): number[][] {
  const empty: [number, number][] = [];
  for (let r = 0; r < board.length; r += 1) {
    for (let c = 0; c < board[r].length; c += 1) {
      if (board[r][c] === 0) empty.push([r, c]);
    }
  }
  if (empty.length === 0) return board;
  const [r, c] = empty[Math.floor(rng() * empty.length)];
  const next = board.map((row) => [...row]);
  next[r][c] = rng() < 0.9 ? 2 : 4;
  return next;
}

// ---------------------------------------------------------------------------
// 3. Sudoku Klasik (6x6 Senior-Friendly & 9x9 Classic)
// ---------------------------------------------------------------------------

export interface SudokuValidation {
  conflicts: Set<string>;
  isComplete: boolean;
  isSolved: boolean;
}

export function validateSudokuGrid(grid: number[][]): SudokuValidation {
  const size = grid.length;
  const boxRows = size === 6 ? 2 : 3;
  const boxCols = 3;
  const conflicts = new Set<string>();
  let filled = 0;

  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const v = grid[r][c];
      if (v === 0) continue;
      filled += 1;

      // Row check
      for (let c2 = 0; c2 < size; c2 += 1) {
        if (c2 !== c && grid[r][c2] === v) {
          conflicts.add(`${r}-${c}`);
          conflicts.add(`${r}-${c2}`);
        }
      }
      // Col check
      for (let r2 = 0; r2 < size; r2 += 1) {
        if (r2 !== r && grid[r2][c] === v) {
          conflicts.add(`${r}-${c}`);
          conflicts.add(`${r2}-${c}`);
        }
      }
      // Sub-box check
      const startR = Math.floor(r / boxRows) * boxRows;
      const startC = Math.floor(c / boxCols) * boxCols;
      for (let br = startR; br < startR + boxRows; br += 1) {
        for (let bc = startC; bc < startC + boxCols; bc += 1) {
          if ((br !== r || bc !== c) && grid[br][bc] === v) {
            conflicts.add(`${r}-${c}`);
            conflicts.add(`${br}-${bc}`);
          }
        }
      }
    }
  }

  const isComplete = filled === size * size;
  return {
    conflicts,
    isComplete,
    isSolved: isComplete && conflicts.size === 0,
  };
}

// ---------------------------------------------------------------------------
// 4. Cari Kata Santai (Accessible Word Search for Seniors & Adults)
// ---------------------------------------------------------------------------

export interface PlacedWord {
  word: string;
  row: number;
  col: number;
  dRow: number;
  dCol: number;
  orientation: 'horizontal' | 'vertical' | 'diagonal';
  cells: [number, number][];
}

export interface WordSearchPuzzle {
  size: number;
  grid: string[][];
  placed: PlacedWord[];
}

export function buildWordSearchPuzzle(words: string[], size = 9, seed = 42): WordSearchPuzzle {
  let state = seed;
  const rng = () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };

  const grid: string[][] = Array.from({ length: size }, () => Array(size).fill(''));
  const placed: PlacedWord[] = [];
  const directions: { dRow: number; dCol: number; orientation: PlacedWord['orientation'] }[] = [
    { dRow: 0, dCol: 1, orientation: 'horizontal' },
    { dRow: 1, dCol: 0, orientation: 'vertical' },
    { dRow: 1, dCol: 1, orientation: 'diagonal' },
  ];

  const cleanWords = words
    .map((w) => w.toUpperCase().replace(/[^A-Z]/g, ''))
    .filter((w) => w.length >= 3 && w.length <= size)
    .sort((a, b) => b.length - a.length);

  for (const word of cleanWords) {
    let inserted = false;
    for (let attempt = 0; attempt < 80 && !inserted; attempt += 1) {
      const dir = directions[Math.floor(rng() * directions.length)];
      const maxRow = dir.dRow === 0 ? size - 1 : size - word.length;
      const maxCol = dir.dCol === 0 ? size - 1 : size - word.length;
      const row = Math.floor(rng() * (maxRow + 1));
      const col = Math.floor(rng() * (maxCol + 1));

      let fits = true;
      const cells: [number, number][] = [];
      for (let i = 0; i < word.length; i += 1) {
        const r = row + dir.dRow * i;
        const c = col + dir.dCol * i;
        const existing = grid[r][c];
        if (existing !== '' && existing !== word[i]) {
          fits = false;
          break;
        }
        cells.push([r, c]);
      }

      if (fits) {
        for (let i = 0; i < word.length; i += 1) {
          const [r, c] = cells[i];
          grid[r][c] = word[i];
        }
        placed.push({
          word,
          row,
          col,
          dRow: dir.dRow,
          dCol: dir.dCol,
          orientation: dir.orientation,
          cells,
        });
        inserted = true;
      }
    }
  }

  const alphabet = 'ABCDEFGHIKLMNOPRSTUW';
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (grid[r][c] === '') {
        grid[r][c] = alphabet[Math.floor(rng() * alphabet.length)];
      }
    }
  }

  return { size, grid, placed };
}

export function matchWordSearchSelection(
  start: [number, number],
  end: [number, number],
  placed: PlacedWord[]
): PlacedWord | null {
  for (const item of placed) {
    const first = item.cells[0];
    const last = item.cells[item.cells.length - 1];
    const forward =
      first[0] === start[0] && first[1] === start[1] && last[0] === end[0] && last[1] === end[1];
    const backward =
      last[0] === start[0] && last[1] === start[1] && first[0] === end[0] && first[1] === end[1];
    if (forward || backward) return item;
  }
  return null;
}

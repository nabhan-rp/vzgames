import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ChevronsDown,
  Pause,
  Play,
  Repeat2,
  RotateCcw,
  RotateCw,
} from 'lucide-react';
import { useGamePaused } from '../../context/GamePauseContext';
import type { Language } from '../../types/games';
import {
  TETRIS_COLS,
  TETRIS_ROWS,
  TETROMINO_KEYS,
  TETROMINOES,
  canPlaceTetromino,
  computeGhostY,
  createEmptyTetrisBoard,
  lockAndClearTetrisLines,
  rotateMatrixCW,
  type TetrominoKey,
} from '../../utils/newArcadeEngines';

interface BalokJatuhGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

interface ActivePiece {
  key: TetrominoKey;
  matrix: number[][];
  color: string;
  x: number;
  y: number;
}

function randomKey(): TetrominoKey {
  return TETROMINO_KEYS[Math.floor(Math.random() * TETROMINO_KEYS.length)];
}

function spawnPiece(key: TetrominoKey): ActivePiece {
  const spec = TETROMINOES[key];
  const matrix = spec.matrix.map((row) => [...row]);
  return {
    key,
    matrix,
    color: spec.color,
    x: Math.floor((TETRIS_COLS - matrix[0].length) / 2),
    y: 0,
  };
}

export function BalokJatuhGame({ lang, onScoreSubmit }: BalokJatuhGameProps) {
  const arenaPaused = useGamePaused();
  const [board, setBoard] = useState<(string | null)[][]>(() => createEmptyTetrisBoard());
  const [piece, setPiece] = useState<ActivePiece>(() => spawnPiece(randomKey()));
  const [nextKey, setNextKey] = useState<TetrominoKey>(() => randomKey());
  const [holdKey, setHoldKey] = useState<TetrominoKey | null>(null);
  const [holdUsed, setHoldUsed] = useState(false);
  const [score, setScore] = useState(0);
  const [lines, setLines] = useState(0);
  const [paused, setPaused] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const submittedRef = useRef(false);

  const level = Math.floor(lines / 10) + 1;
  const dropIntervalMs = Math.max(120, 720 - (level - 1) * 58);

  const restartGame = useCallback(() => {
    submittedRef.current = false;
    setBoard(createEmptyTetrisBoard());
    setPiece(spawnPiece(randomKey()));
    setNextKey(randomKey());
    setHoldKey(null);
    setHoldUsed(false);
    setScore(0);
    setLines(0);
    setPaused(false);
    setGameOver(false);
  }, []);

  useEffect(() => {
    if (gameOver && !submittedRef.current && score > 0) {
      submittedRef.current = true;
      onScoreSubmit(score, lang === 'id' ? `${lines} baris · Lv.${level}` : `${lines} lines · Lv.${level}`);
    }
  }, [gameOver, lang, level, lines, onScoreSubmit, score]);

  const lockPieceAndSpawn = useCallback(
    (currPiece: ActivePiece, dropBonus = 0) => {
      const { board: clearedBoard, linesCleared } = lockAndClearTetrisLines(
        board,
        currPiece.matrix,
        currPiece.color,
        currPiece.x,
        currPiece.y
      );

      const lineScores = [0, 100, 300, 500, 800];
      const gained = (lineScores[linesCleared] || 0) * level + dropBonus;
      const spawned = spawnPiece(nextKey);

      setBoard(clearedBoard);
      setLines((prev) => prev + linesCleared);
      setScore((prev) => prev + gained);
      setHoldUsed(false);

      if (!canPlaceTetromino(clearedBoard, spawned.matrix, spawned.x, spawned.y)) {
        setGameOver(true);
      } else {
        setPiece(spawned);
        setNextKey(randomKey());
      }
    },
    [board, level, nextKey]
  );

  const moveHorizontal = useCallback(
    (dx: number) => {
      if (paused || gameOver) return;
      setPiece((curr) =>
        canPlaceTetromino(board, curr.matrix, curr.x + dx, curr.y)
          ? { ...curr, x: curr.x + dx }
          : curr
      );
    },
    [board, gameOver, paused]
  );

  const rotatePiece = useCallback(() => {
    if (paused || gameOver) return;
    setPiece((curr) => {
      const rotated = rotateMatrixCW(curr.matrix);
      const kicks = [0, -1, 1, -2, 2];
      for (const kx of kicks) {
        if (canPlaceTetromino(board, rotated, curr.x + kx, curr.y)) {
          return { ...curr, matrix: rotated, x: curr.x + kx };
        }
      }
      return curr;
    });
  }, [board, gameOver, paused]);

  const softDrop = useCallback(() => {
    if (paused || gameOver) return;
    if (canPlaceTetromino(board, piece.matrix, piece.x, piece.y + 1)) {
      setPiece((curr) => ({ ...curr, y: curr.y + 1 }));
      setScore((s) => s + 1);
    } else {
      lockPieceAndSpawn(piece, 0);
    }
  }, [board, gameOver, lockPieceAndSpawn, paused, piece]);

  const hardDrop = useCallback(() => {
    if (paused || gameOver) return;
    const gy = computeGhostY(board, piece.matrix, piece.x, piece.y);
    const dist = Math.max(0, gy - piece.y);
    lockPieceAndSpawn({ ...piece, y: gy }, dist * 2);
  }, [board, gameOver, lockPieceAndSpawn, paused, piece]);

  const triggerHold = useCallback(() => {
    if (paused || gameOver || holdUsed) return;
    setHoldUsed(true);
    if (holdKey) {
      const swapped = spawnPiece(holdKey);
      setHoldKey(piece.key);
      if (canPlaceTetromino(board, swapped.matrix, swapped.x, swapped.y)) {
        setPiece(swapped);
      }
    } else {
      setHoldKey(piece.key);
      const spawned = spawnPiece(nextKey);
      setPiece(spawned);
      setNextKey(randomKey());
    }
  }, [board, gameOver, holdKey, holdUsed, nextKey, paused, piece.key]);

  // Gravity ticker
  useEffect(() => {
    if (paused || gameOver || arenaPaused) return;
    const timer = window.setInterval(() => {
      if (canPlaceTetromino(board, piece.matrix, piece.x, piece.y + 1)) {
        setPiece((curr) => ({ ...curr, y: curr.y + 1 }));
      } else {
        lockPieceAndSpawn(piece, 0);
      }
    }, dropIntervalMs);
    return () => window.clearInterval(timer);
  }, [arenaPaused, board, dropIntervalMs, gameOver, lockPieceAndSpawn, paused, piece]);

  // Keyboard bindings
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', ' '].includes(e.key)) {
        e.preventDefault();
      }
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') moveHorizontal(-1);
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') moveHorizontal(1);
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') softDrop();
      else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') rotatePiece();
      else if (e.key === ' ') hardDrop();
      else if (e.key === 'c' || e.key === 'C' || e.key === 'Shift') triggerHold();
      else if (e.key === 'p' || e.key === 'P') setPaused((p) => !p);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hardDrop, moveHorizontal, rotatePiece, softDrop, triggerHold]);

  // Build display matrix including ghost piece and active piece
  const ghostY = computeGhostY(board, piece.matrix, piece.x, piece.y);
  const displayGrid: ({ color: string; ghost?: boolean } | null)[][] = board.map((row) =>
    row.map((c) => (c ? { color: c } : null))
  );

  for (let r = 0; r < piece.matrix.length; r += 1) {
    for (let c = 0; c < piece.matrix[r].length; c += 1) {
      if (!piece.matrix[r][c]) continue;
      const gy = ghostY + r;
      const gx = piece.x + c;
      if (gy >= 0 && gy < TETRIS_ROWS && gx >= 0 && gx < TETRIS_COLS && !displayGrid[gy][gx]) {
        displayGrid[gy][gx] = { color: piece.color, ghost: true };
      }
    }
  }
  for (let r = 0; r < piece.matrix.length; r += 1) {
    for (let c = 0; c < piece.matrix[r].length; c += 1) {
      if (!piece.matrix[r][c]) continue;
      const py = piece.y + r;
      const px = piece.x + c;
      if (py >= 0 && py < TETRIS_ROWS && px >= 0 && px < TETRIS_COLS) {
        displayGrid[py][px] = { color: piece.color, ghost: false };
      }
    }
  }

  const renderMiniPreview = (key: TetrominoKey | null) => {
    if (!key) {
      return <div className="h-14 flex items-center justify-center text-xs text-slate-400">—</div>;
    }
    const spec = TETROMINOES[key];
    return (
      <div
        className="grid gap-0.5 mx-auto w-fit py-1"
        style={{ gridTemplateColumns: `repeat(${spec.matrix[0].length}, 14px)` }}
      >
        {spec.matrix.flatMap((row, rIdx) =>
          row.map((val, cIdx) => (
            <div
              key={`${rIdx}-${cIdx}`}
              className="w-3.5 h-3.5 rounded-[3px]"
              style={{
                backgroundColor: val ? spec.color : 'transparent',
                opacity: val ? 1 : 0,
              }}
            />
          ))
        )}
      </div>
    );
  };

  return (
    <div className="max-w-3xl mx-auto rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] p-4 sm:p-6">
      <div className="grid grid-cols-1 sm:grid-cols-[auto_220px] gap-5 items-start justify-center">
        {/* 10x20 Playfield */}
        <div className="mx-auto relative rounded-xl p-2 bg-slate-950 border-2 border-slate-700">
          <div
            className="grid gap-[2px]"
            style={{
              gridTemplateColumns: `repeat(${TETRIS_COLS}, minmax(20px, 24px))`,
            }}
          >
            {displayGrid.flatMap((row, rIdx) =>
              row.map((cell, cIdx) => (
                <div
                  key={`${rIdx}-${cIdx}`}
                  className="aspect-square rounded-[3px] border border-slate-900/90"
                  style={
                    cell
                      ? cell.ghost
                        ? {
                            backgroundColor: 'transparent',
                            borderColor: cell.color,
                            opacity: 0.45,
                          }
                        : {
                            backgroundColor: cell.color,
                            boxShadow: 'inset 0 2px 3px rgba(255,255,255,0.35)',
                          }
                      : { backgroundColor: '#0f172a' }
                  }
                />
              ))
            )}
          </div>

          {(paused || gameOver) && (
            <div className="absolute inset-0 rounded-xl bg-slate-950/80 flex flex-col items-center justify-center p-4 text-center">
              <p className="font-display text-xl font-bold text-white">
                {gameOver
                  ? lang === 'id'
                    ? 'Permainan Berakhir'
                    : 'Game Over'
                  : lang === 'id'
                  ? 'Dijeda'
                  : 'Paused'}
              </p>
              <p className="mt-1 font-mono text-sm text-sky-300 tabular-nums">
                {lang === 'id' ? 'Skor' : 'Score'}: {score.toLocaleString()}
              </p>
              <button
                type="button"
                onClick={gameOver ? restartGame : () => setPaused(false)}
                className="mt-4 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
              >
                {gameOver
                  ? lang === 'id'
                    ? 'Main Lagi'
                    : 'Play Again'
                  : lang === 'id'
                  ? 'Lanjutkan'
                  : 'Resume'}
              </button>
            </div>
          )}
        </div>

        {/* Right HUD & Touch Controls */}
        <div className="space-y-4">
          <div className="grid grid-cols-3 sm:grid-cols-1 gap-2">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#171B24] border border-slate-200 dark:border-[#252B3B]">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {lang === 'id' ? 'Skor' : 'Score'}
              </div>
              <div className="font-mono text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                {score.toLocaleString()}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#171B24] border border-slate-200 dark:border-[#252B3B]">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {lang === 'id' ? 'Baris' : 'Lines'}
              </div>
              <div className="font-mono text-xl font-bold text-blue-600 dark:text-blue-400 tabular-nums">
                {lines}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#171B24] border border-slate-200 dark:border-[#252B3B]">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Level</div>
              <div className="font-mono text-xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {level}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#171B24] border border-slate-200 dark:border-[#252B3B] text-center">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                {lang === 'id' ? 'Berikutnya' : 'Next'}
              </div>
              {renderMiniPreview(nextKey)}
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#171B24] border border-slate-200 dark:border-[#252B3B] text-center">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                Hold (C)
              </div>
              {renderMiniPreview(holdKey)}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              disabled={gameOver}
              className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#181C26] text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
            >
              {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              <span>{paused ? (lang === 'id' ? 'Lanjut' : 'Resume') : lang === 'id' ? 'Jeda' : 'Pause'}</span>
            </button>
            <button
              type="button"
              onClick={restartGame}
              className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#181C26] text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{lang === 'id' ? 'Ulang' : 'Reset'}</span>
            </button>
          </div>

          {/* Touch Controls for Mobile & Tablet */}
          <div className="grid grid-cols-3 gap-2 pt-1">
            <button
              type="button"
              onClick={() => moveHorizontal(-1)}
              aria-label="Move Left"
              className="min-h-[48px] rounded-xl bg-slate-100 dark:bg-[#1C212E] hover:bg-slate-200 dark:hover:bg-[#252C3D] flex items-center justify-center text-slate-800 dark:text-white cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={rotatePiece}
              aria-label="Rotate"
              className="min-h-[48px] rounded-xl bg-blue-600 hover:bg-blue-700 flex items-center justify-center text-white cursor-pointer"
            >
              <RotateCw className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => moveHorizontal(1)}
              aria-label="Move Right"
              className="min-h-[48px] rounded-xl bg-slate-100 dark:bg-[#1C212E] hover:bg-slate-200 dark:hover:bg-[#252C3D] flex items-center justify-center text-slate-800 dark:text-white cursor-pointer"
            >
              <ArrowRight className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={softDrop}
              aria-label="Soft Drop"
              className="min-h-[46px] rounded-xl bg-slate-100 dark:bg-[#1C212E] hover:bg-slate-200 dark:hover:bg-[#252C3D] flex items-center justify-center text-slate-800 dark:text-white cursor-pointer"
            >
              <ArrowDown className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={hardDrop}
              aria-label="Hard Drop"
              className="min-h-[46px] rounded-xl bg-emerald-600 hover:bg-emerald-700 flex items-center justify-center text-white cursor-pointer"
            >
              <ChevronsDown className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={triggerHold}
              aria-label="Hold Piece"
              className="min-h-[46px] rounded-xl bg-slate-100 dark:bg-[#1C212E] hover:bg-slate-200 dark:hover:bg-[#252C3D] flex items-center justify-center text-slate-800 dark:text-white cursor-pointer"
            >
              <Repeat2 className="w-4 h-4" />
            </button>
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            {lang === 'id'
              ? 'Keyboard: ← → geser · ↑ putar · ↓ turun · Spasi jatuhkan cepat · C tahan balok.'
              : 'Keys: ← → move · ↑ rotate · ↓ soft drop · Space hard drop · C hold.'}
          </p>
        </div>
      </div>
    </div>
  );
}

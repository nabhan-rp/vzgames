import { useEffect, useRef, useState } from 'react';
import { RotateCcw, Trophy } from 'lucide-react';
import type { Language } from '../../types/games';
import {
  C4_COLS,
  C4_ROWS,
  checkConnect4Winner,
  chooseConnect4BotCol,
  createConnect4Board,
  dropConnect4Piece,
  type C4Cell,
} from '../../utils/newArcadeEngines';

interface EmpatBeruntunGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

type Difficulty = 'easy' | 'medium' | 'hard';

export function EmpatBeruntunGame({ lang, onScoreSubmit }: EmpatBeruntunGameProps) {
  const [board, setBoard] = useState<C4Cell[][]>(() => createConnect4Board());
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [turn, setTurn] = useState<1 | 2>(1);
  const [winner, setWinner] = useState<1 | 2 | 'draw' | null>(null);
  const [winLine, setWinLine] = useState<[number, number][]>([]);
  const [movesCount, setMovesCount] = useState(0);
  const scoreSentRef = useRef(false);

  const resetGame = (nextDiff?: Difficulty) => {
    if (nextDiff) setDifficulty(nextDiff);
    scoreSentRef.current = false;
    setBoard(createConnect4Board());
    setTurn(1);
    setWinner(null);
    setWinLine([]);
    setMovesCount(0);
  };

  useEffect(() => {
    if (winner && !scoreSentRef.current) {
      scoreSentRef.current = true;
      const diffMult = difficulty === 'hard' ? 1.5 : difficulty === 'medium' ? 1.2 : 1;
      const base =
        winner === 1
          ? Math.round((1000 - movesCount * 15) * diffMult)
          : winner === 'draw'
          ? 350
          : 100;
      onScoreSubmit(
        Math.max(100, base),
        winner === 1
          ? lang === 'id'
            ? `Menang (${difficulty})`
            : `Win (${difficulty})`
          : winner === 'draw'
          ? lang === 'id'
            ? 'Seri'
            : 'Draw'
          : lang === 'id'
          ? 'Tanding Bot'
          : 'Vs Bot'
      );
    }
  }, [difficulty, lang, movesCount, onScoreSubmit, winner]);

  useEffect(() => {
    if (winner || turn !== 2) return;
    const timer = window.setTimeout(() => {
      const col = chooseConnect4BotCol(board, difficulty);
      if (col >= 0) {
        const res = dropConnect4Piece(board, col, 2);
        if (res) {
          const check = checkConnect4Winner(res.board);
          setBoard(res.board);
          setWinner(check.winner);
          setWinLine(check.line);
          setTurn(1);
        }
      }
    }, 380);
    return () => window.clearTimeout(timer);
  }, [board, difficulty, turn, winner]);

  const handleDrop = (col: number) => {
    if (winner || turn !== 1) return;
    const res = dropConnect4Piece(board, col, 1);
    if (!res) return;
    const check = checkConnect4Winner(res.board);
    setBoard(res.board);
    setMovesCount((m) => m + 1);
    setWinner(check.winner);
    setWinLine(check.line);
    if (!check.winner) {
      setTurn(2);
    }
  };

  const isWinCell = (r: number, c: number) =>
    winLine.some(([wr, wc]) => wr === r && wc === c);

  return (
    <div className="max-w-xl mx-auto rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] p-4 sm:p-6 space-y-5">
      {/* Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#191E2A]">
          {(
            [
              ['easy', lang === 'id' ? 'Santai' : 'Easy'],
              ['medium', lang === 'id' ? 'Taktis' : 'Medium'],
              ['hard', 'Master'],
            ] as [Difficulty, string][]
          ).map(([d, label]) => (
            <button
              key={d}
              type="button"
              onClick={() => resetGame(d)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                difficulty === d
                  ? 'bg-white dark:bg-[#272E40] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => resetGame()}
          className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#181C26] text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{lang === 'id' ? 'Ulang' : 'Reset'}</span>
        </button>
      </div>

      {/* Turn / Outcome Banner */}
      <div className="flex items-center justify-between text-xs sm:text-sm font-medium">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-400 font-semibold">
            <span className="w-3 h-3 rounded-full bg-rose-500 inline-block" />
            {lang === 'id' ? 'Anda' : 'You'}
          </span>
          <span className="inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-semibold">
            <span className="w-3 h-3 rounded-full bg-amber-400 inline-block" />
            Bot
          </span>
        </div>

        <div className="text-slate-700 dark:text-slate-200 font-semibold">
          {winner === 1 ? (
            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
              <Trophy className="w-4 h-4" />
              {lang === 'id' ? 'Anda Menang!' : 'You Win!'}
            </span>
          ) : winner === 2 ? (
            <span className="text-rose-600 dark:text-rose-400">
              {lang === 'id' ? 'Bot Menang!' : 'Bot Wins!'}
            </span>
          ) : winner === 'draw' ? (
            <span>{lang === 'id' ? 'Seri!' : 'Draw!'}</span>
          ) : turn === 1 ? (
            <span>{lang === 'id' ? 'Ketuk kolom untuk menjatuhkan keping' : 'Tap any column to drop'}</span>
          ) : (
            <span>{lang === 'id' ? 'Giliran Bot...' : 'Bot thinking...'}</span>
          )}
        </div>
      </div>

      {/* 7x6 Tactical Board */}
      <div className="rounded-2xl p-3 sm:p-4 bg-blue-700 dark:bg-blue-950 border-2 border-blue-800 dark:border-blue-800 shadow-md">
        <div className="grid grid-cols-7 gap-2 mb-2">
          {Array.from({ length: C4_COLS }).map((_, col) => {
            const full = board[0][col] !== 0;
            return (
              <button
                key={`drop-${col}`}
                type="button"
                disabled={Boolean(winner) || turn !== 1 || full}
                onClick={() => handleDrop(col)}
                aria-label={`Drop in column ${col + 1}`}
                className="min-h-[36px] rounded-lg bg-blue-600/80 hover:bg-blue-500 disabled:opacity-35 text-white font-mono text-xs font-bold cursor-pointer transition-colors"
              >
                ↓{col + 1}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-7 gap-2">
          {Array.from({ length: C4_ROWS }).flatMap((_, r) =>
            Array.from({ length: C4_COLS }).map((__, c) => {
              const cell = board[r][c];
              const winning = isWinCell(r, c);
              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  disabled={Boolean(winner) || turn !== 1 || board[0][c] !== 0}
                  onClick={() => handleDrop(c)}
                  aria-label={`Row ${r + 1} Column ${c + 1}`}
                  className={`aspect-square rounded-full transition-all cursor-pointer disabled:cursor-default ${
                    cell === 1
                      ? 'bg-rose-500 shadow-inner'
                      : cell === 2
                      ? 'bg-amber-400 shadow-inner'
                      : 'bg-slate-100 dark:bg-[#0B0D11]'
                  } ${winning ? 'ring-4 ring-white scale-105' : ''}`}
                />
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

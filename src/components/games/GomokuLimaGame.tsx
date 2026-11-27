import { useMemo, useState } from 'react';
import { RotateCcw, Undo2 } from 'lucide-react';
import type { Language } from '../../types/games';
import {
  GOMOKU_SIZE,
  checkGomokuWinner,
  chooseGomokuBotMove,
  createGomokuBoard,
  type GomokuCell,
} from '../../utils/genreGamesEngines';

interface GomokuLimaGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

const STAR_POINTS = new Set(['2,2', '2,8', '5,5', '8,2', '8,8']);

export function GomokuLimaGame({ lang, onScoreSubmit }: GomokuLimaGameProps) {
  const [board, setBoard] = useState<GomokuCell[][]>(() => createGomokuBoard());
  const [history, setHistory] = useState<GomokuCell[][][]>([]);
  const [lastMove, setLastMove] = useState<[number, number] | null>(null);
  const [movesCount, setMovesCount] = useState(0);
  const [winner, setWinner] = useState<1 | 2 | 'draw' | null>(null);
  const [winLine, setWinLine] = useState<[number, number][]>([]);

  const winSet = useMemo(
    () => new Set(winLine.map(([r, c]) => `${r},${c}`)),
    [winLine]
  );

  const resetGame = () => {
    setBoard(createGomokuBoard());
    setHistory([]);
    setLastMove(null);
    setMovesCount(0);
    setWinner(null);
    setWinLine([]);
  };

  const handleUndo = () => {
    if (history.length === 0 || winner !== null) return;
    const prev = history[history.length - 1];
    setBoard(prev);
    setHistory((h) => h.slice(0, -1));
    setMovesCount((m) => Math.max(0, m - 1));
    setLastMove(null);
  };

  const handleCellClick = (r: number, c: number) => {
    if (winner !== null || board[r][c] !== 0) return;

    const snapshot = board.map((row) => [...row]);
    const next = board.map((row) => [...row]);
    next[r][c] = 1;
    const nextMoves = movesCount + 1;

    const playerCheck = checkGomokuWinner(next);
    if (playerCheck.winner) {
      setBoard(next);
      setHistory((h) => [...h, snapshot]);
      setLastMove([r, c]);
      setMovesCount(nextMoves);
      setWinner(playerCheck.winner);
      setWinLine(playerCheck.line);
      if (playerCheck.winner === 1) {
        const pts = Math.max(300, 1200 - nextMoves * 18);
        onScoreSubmit(pts, lang === 'id' ? `Menang ${nextMoves} langkah` : `Won in ${nextMoves} moves`);
      } else {
        onScoreSubmit(250, lang === 'id' ? 'Seri' : 'Draw');
      }
      return;
    }

    // Immediate tactical Bot AI response
    const botMove = chooseGomokuBotMove(next);
    if (botMove) {
      const [br, bc] = botMove;
      next[br][bc] = 2;
      const botCheck = checkGomokuWinner(next);
      setBoard(next);
      setHistory((h) => [...h, snapshot]);
      setLastMove([br, bc]);
      setMovesCount(nextMoves);
      if (botCheck.winner) {
        setWinner(botCheck.winner);
        setWinLine(botCheck.line);
        if (botCheck.winner === 'draw') {
          onScoreSubmit(250, lang === 'id' ? 'Seri' : 'Draw');
        }
      }
    } else {
      setBoard(next);
      setWinner('draw');
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      {/* Status & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] text-xs">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white">
            <span className="w-3.5 h-3.5 rounded-full bg-slate-900 dark:bg-slate-950 border border-slate-500 inline-block" />
            {lang === 'id' ? 'Anda (Hitam)' : 'You (Black)'}
          </span>
          <span className="text-slate-400">vs</span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
            <span className="w-3.5 h-3.5 rounded-full bg-amber-50 border border-slate-400 inline-block" />
            Bot AI
          </span>
          <span className="font-mono text-slate-500 dark:text-slate-400">
            · {movesCount} {lang === 'id' ? 'langkah' : 'moves'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={history.length === 0 || winner !== null}
            onClick={handleUndo}
            className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] text-slate-700 dark:text-slate-200 hover:border-blue-500 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span>Undo</span>
          </button>
          <button
            type="button"
            onClick={resetGame}
            className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lang === 'id' ? 'Ulang' : 'Reset'}</span>
          </button>
        </div>
      </div>

      {/* Outcome Banner */}
      {winner !== null && (
        <div
          className={`px-4 py-3 rounded-xl border text-center text-sm font-bold ${
            winner === 1
              ? 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
              : winner === 2
              ? 'bg-rose-50 dark:bg-rose-950/35 border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-200'
              : 'bg-slate-100 dark:bg-[#1B202C] border-slate-300 dark:border-[#2A3040] text-slate-800 dark:text-slate-200'
          }`}
        >
          {winner === 1
            ? lang === 'id'
              ? 'Selamat! Anda membentuk 5 batu beruntun dan mengalahkan Bot AI.'
              : 'Victory! You connected 5 stones in a row against Bot AI.'
            : winner === 2
            ? lang === 'id'
              ? 'Bot AI berhasil menyusun 5 batu beruntun. Coba strategi baru!'
              : 'Bot AI connected 5 in a row. Try a fresh tactical opening!'
            : lang === 'id'
            ? 'Papan penuh — Pertandingan berakhir Seri!'
            : 'Board full — Match ended in a Draw!'}
        </div>
      )}

      {/* 11x11 Gomoku Board */}
      <div className="p-2.5 sm:p-4 rounded-2xl bg-amber-100/90 dark:bg-[#1E1A14] border border-amber-300 dark:border-amber-900/60 overflow-x-auto">
        <div
          className="grid gap-0.5 mx-auto aspect-square max-w-[520px] min-w-[300px]"
          style={{ gridTemplateColumns: `repeat(${GOMOKU_SIZE}, minmax(0, 1fr))` }}
        >
          {board.map((row, r) =>
            row.map((cell, c) => {
              const isLast = lastMove && lastMove[0] === r && lastMove[1] === c;
              const isWin = winSet.has(`${r},${c}`);
              const isStar = STAR_POINTS.has(`${r},${c}`);
              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  aria-label={`Row ${r + 1} Col ${c + 1}`}
                  onClick={() => handleCellClick(r, c)}
                  className={`relative aspect-square rounded-sm border border-amber-800/20 dark:border-amber-200/15 flex items-center justify-center transition-colors cursor-pointer ${
                    isWin
                      ? 'bg-emerald-400/40'
                      : 'hover:bg-amber-300/45 dark:hover:bg-amber-700/30'
                  }`}
                >
                  {isStar && cell === 0 && (
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-900/45 dark:bg-amber-200/35" />
                  )}
                  {cell !== 0 && (
                    <span
                      className={`w-[80%] h-[80%] rounded-full shadow-sm transition-transform ${
                        cell === 1
                          ? 'bg-gradient-to-br from-slate-700 to-slate-950 border border-slate-600'
                          : 'bg-gradient-to-br from-white to-slate-200 border border-slate-400'
                      } ${isLast ? 'ring-2 ring-blue-500 ring-offset-1 ring-offset-amber-100 dark:ring-offset-[#1E1A14]' : ''} ${
                        isWin ? 'ring-2 ring-emerald-500 scale-105' : ''
                      }`}
                    />
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>

      <p className="text-center text-xs text-slate-500 dark:text-slate-400">
        {lang === 'id'
          ? 'Susun tepat 5 batu Hitam lurus (horizontal, vertikal, atau diagonal) sebelum Bot AI memblokir atau menyelesaikan barisan putih.'
          : 'Connect 5 Black stones horizontally, vertically, or diagonally before the Bot AI finishes its white line.'}
      </p>
    </div>
  );
}

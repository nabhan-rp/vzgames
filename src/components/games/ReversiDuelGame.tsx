import { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, Trophy } from 'lucide-react';
import type { Language } from '../../types/games';
import {
  applyReversiMove,
  countReversiPieces,
  createReversiBoard,
  getReversiValidMoves,
  pickReversiBotMove,
  type ReversiCell,
} from '../../utils/classicGameEngines';
import { soundEngine } from '../../utils/soundEngine';

interface ReversiDuelGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

export function ReversiDuelGame({ lang, onScoreSubmit }: ReversiDuelGameProps) {
  const [board, setBoard] = useState<ReversiCell[][]>(() => createReversiBoard());
  const [turn, setTurn] = useState<1 | 2>(1);
  const [lastMove, setLastMove] = useState<[number, number] | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [gameOver, setGameOver] = useState(false);
  const submittedRef = useRef(false);

  const counts = useMemo(() => countReversiPieces(board), [board]);
  const playerValidMoves = useMemo(
    () => (turn === 1 && !gameOver ? getReversiValidMoves(board, 1) : []),
    [board, turn, gameOver],
  );
  const validMoveSet = useMemo(
    () => new Set(playerValidMoves.map((m) => `${m.r},${m.c}`)),
    [playerValidMoves],
  );

  useEffect(() => {
    document.body.dataset.state = gameOver ? 'gameover' : 'playing';
    return () => {
      delete document.body.dataset.state;
    };
  }, [gameOver]);

  const finishMatch = (finalBoard: ReversiCell[][]) => {
    setGameOver(true);
    const finalCounts = countReversiPieces(finalBoard);
    if (finalCounts.black >= finalCounts.white) {
      soundEngine.playSuccess();
    } else {
      soundEngine.playHit();
    }
    if (!submittedRef.current) {
      submittedRef.current = true;
      const winBonus = finalCounts.black > finalCounts.white ? 300 : finalCounts.black === finalCounts.white ? 150 : 0;
      const score = finalCounts.black * 20 + winBonus;
      onScoreSubmit(score, `${finalCounts.black} vs ${finalCounts.white}`);
    }
  };

  // Handle Bot turn (turn === 2) automatically with natural 450ms pacing
  useEffect(() => {
    if (gameOver || turn !== 2) return;
    const timer = window.setTimeout(() => {
      const botMove = pickReversiBotMove(board, 2);
      if (!botMove) {
        const humanMoves = getReversiValidMoves(board, 1);
        if (humanMoves.length === 0) {
          finishMatch(board);
        } else {
          setNotice(
            lang === 'id'
              ? 'Bot tidak memiliki langkah sah — giliran kembali ke Anda.'
              : 'Bot has no legal moves — turn returns to you.',
          );
          setTurn(1);
        }
        return;
      }

      const nextBoard = applyReversiMove(board, botMove.r, botMove.c, 2);
      soundEngine.playClick();
      setBoard(nextBoard);
      setLastMove([botMove.r, botMove.c]);

      const humanNextMoves = getReversiValidMoves(nextBoard, 1);
      if (humanNextMoves.length > 0) {
        setNotice(null);
        setTurn(1);
      } else {
        const botAgain = getReversiValidMoves(nextBoard, 2);
        if (botAgain.length > 0) {
          setNotice(
            lang === 'id'
              ? 'Anda tidak memiliki langkah sah — Bot melangkah lagi.'
              : 'No legal moves for you — Bot moves again.',
          );
          // Re-trigger effect by keeping turn 2 with new board reference
        } else {
          finishMatch(nextBoard);
        }
      }
    }, 450);

    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [board, turn, gameOver, lang]);

  const handlePlayerMove = (r: number, c: number) => {
    if (gameOver || turn !== 1) return;
    if (!validMoveSet.has(`${r},${c}`)) return;

    const nextBoard = applyReversiMove(board, r, c, 1);
    soundEngine.playPickup();
    setBoard(nextBoard);
    setLastMove([r, c]);
    setNotice(null);

    const botMoves = getReversiValidMoves(nextBoard, 2);
    if (botMoves.length > 0) {
      setTurn(2);
    } else {
      const humanAgain = getReversiValidMoves(nextBoard, 1);
      if (humanAgain.length > 0) {
        setNotice(
          lang === 'id'
            ? 'Bot tidak punya langkah sah — giliran Anda lagi!'
            : 'Bot has no legal moves — your turn again!',
        );
        setTurn(1);
      } else {
        finishMatch(nextBoard);
      }
    }
  };

  const resetGame = () => {
    setBoard(createReversiBoard());
    setTurn(1);
    setLastMove(null);
    setNotice(null);
    setGameOver(false);
    submittedRef.current = false;
    soundEngine.playClick();
  };

  const winnerText =
    counts.black > counts.white
      ? lang === 'id'
        ? `Anda Menang! (${counts.black} – ${counts.white})`
        : `You Win! (${counts.black} – ${counts.white})`
      : counts.black < counts.white
        ? lang === 'id'
          ? `Bot Menang (${counts.black} – ${counts.white})`
          : `Bot Wins (${counts.black} – ${counts.white})`
        : lang === 'id'
          ? `Seri! (${counts.black} – ${counts.white})`
          : `Draw! (${counts.black} – ${counts.white})`;

  return (
    <div className="max-w-xl mx-auto p-3.5 sm:p-6 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732]">
      {/* Scoreboard HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <div
            className={`px-3 py-2 rounded-xl border flex items-center gap-2.5 ${
              turn === 1 && !gameOver
                ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/30'
                : 'border-slate-200 dark:border-[#2A3040] bg-slate-50 dark:bg-[#0D1016]'
            }`}
          >
            <span className="w-4 h-4 rounded-full bg-slate-900 border-2 border-slate-600 inline-block" />
            <div>
              <span className="block text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {lang === 'id' ? 'Anda (Hitam)' : 'You (Dark)'}
              </span>
              <strong className="font-mono text-base font-bold text-slate-900 dark:text-white tabular-nums">
                {counts.black}
              </strong>
            </div>
          </div>

          <div
            className={`px-3 py-2 rounded-xl border flex items-center gap-2.5 ${
              turn === 2 && !gameOver
                ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/30'
                : 'border-slate-200 dark:border-[#2A3040] bg-slate-50 dark:bg-[#0D1016]'
            }`}
          >
            <span className="w-4 h-4 rounded-full bg-white border-2 border-slate-300 inline-block" />
            <div>
              <span className="block text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {lang === 'id' ? 'Bot (Putih)' : 'Bot (Light)'}
              </span>
              <strong className="font-mono text-base font-bold text-slate-900 dark:text-white tabular-nums">
                {counts.white}
              </strong>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={resetGame}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2A3040] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{lang === 'id' ? 'Papan Baru' : 'New Board'}</span>
        </button>
      </div>

      {/* Turn / End Banner */}
      {gameOver ? (
        <div className="mb-4 px-4 py-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 text-emerald-950 dark:text-emerald-200 flex items-center justify-between gap-2 text-sm font-semibold">
          <span className="inline-flex items-center gap-2">
            <Trophy className="w-4 h-4" />
            <span>{winnerText}</span>
          </span>
          <button
            type="button"
            onClick={resetGame}
            className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
          >
            {lang === 'id' ? 'Main Lagi' : 'Play Again'}
          </button>
        </div>
      ) : (
        <p className="mb-3 text-xs text-slate-600 dark:text-slate-300">
          {notice ||
            (turn === 1
              ? lang === 'id'
                ? `Giliran Anda — pilih salah satu dari ${playerValidMoves.length} titik bertanda untuk membalik keping lawan.`
                : `Your turn — select any of the ${playerValidMoves.length} marked squares to flip opponent discs.`
              : lang === 'id'
                ? 'Bot sedang memilih langkah...'
                : 'Bot is thinking...')}
        </p>
      )}

      {/* 8x8 Classic Green Board */}
      <div className="grid grid-cols-8 gap-1 p-2 rounded-xl bg-[#0F5132] border border-emerald-900 shadow-inner max-w-[460px] mx-auto">
        {board.map((row, r) =>
          row.map((cell, c) => {
            const isLegal = validMoveSet.has(`${r},${c}`);
            const isLast = lastMove && lastMove[0] === r && lastMove[1] === c;
            return (
              <button
                key={`${r}-${c}`}
                type="button"
                disabled={!isLegal}
                aria-label={`Square ${r + 1},${c + 1}`}
                onClick={() => handlePlayerMove(r, c)}
                className={`aspect-square rounded-md flex items-center justify-center relative transition-colors ${
                  isLast
                    ? 'bg-emerald-600/80 ring-2 ring-amber-300/80'
                    : isLegal
                      ? 'bg-emerald-700/90 hover:bg-emerald-600 cursor-pointer'
                      : 'bg-emerald-800/90'
                }`}
              >
                {cell === 1 && (
                  <span className="w-[76%] h-[76%] rounded-full bg-gradient-to-br from-slate-700 to-slate-950 border border-slate-600 shadow-md" />
                )}
                {cell === 2 && (
                  <span className="w-[76%] h-[76%] rounded-full bg-gradient-to-br from-white to-slate-200 border border-slate-300 shadow-md" />
                )}
                {cell === 0 && isLegal && (
                  <span className="w-3 h-3 rounded-full bg-amber-300/75 ring-2 ring-amber-200/40" />
                )}
              </button>
            );
          }),
        )}
      </div>
    </div>
  );
}

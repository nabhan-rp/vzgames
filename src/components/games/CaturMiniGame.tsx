import { useEffect, useMemo, useRef, useState } from 'react';
import { Crown, RotateCcw, Trophy } from 'lucide-react';
import type { Language } from '../../types/games';
import {
  CHESS_PIECE_VALUES,
  applyMiniChessMove,
  createMiniChessBoard,
  getMiniChessLegalMoves,
  getMiniChessStatus,
  pickMiniChessBotMove,
  type ChessMove,
  type ChessPiece,
  type ChessSide,
} from '../../utils/classicGameEngines';
import { soundEngine } from '../../utils/soundEngine';

interface CaturMiniGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

const PIECE_GLYPHS: Record<ChessSide, Record<ChessPiece['type'], string>> = {
  w: { K: '♔', Q: '♕', R: '♖', N: '♘', P: '♙' },
  b: { K: '♚', Q: '♛', R: '♜', N: '♞', P: '♟' },
};

export function CaturMiniGame({ lang, onScoreSubmit }: CaturMiniGameProps) {
  const [board, setBoard] = useState<(ChessPiece | null)[][]>(() => createMiniChessBoard());
  const [turn, setTurn] = useState<ChessSide>('w');
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [lastMove, setLastMove] = useState<ChessMove | null>(null);
  const [moveCount, setMoveCount] = useState(0);
  const [capturedByPlayer, setCapturedByPlayer] = useState<ChessPiece[]>([]);
  const submittedRef = useRef(false);

  const status = useMemo(() => getMiniChessStatus(board, turn), [board, turn]);
  const isFinished = status === 'white_wins' || status === 'black_wins' || status === 'draw';

  const legalMovesForWhite = useMemo(
    () => (turn === 'w' && !isFinished ? getMiniChessLegalMoves(board, 'w') : []),
    [board, turn, isFinished],
  );

  const selectedMoves = useMemo(() => {
    if (!selected) return [];
    return legalMovesForWhite.filter((m) => m.fromR === selected[0] && m.fromC === selected[1]);
  }, [legalMovesForWhite, selected]);

  useEffect(() => {
    document.body.dataset.state = isFinished ? 'gameover' : 'playing';
    return () => {
      delete document.body.dataset.state;
    };
  }, [isFinished]);

  useEffect(() => {
    if (!isFinished || submittedRef.current) return;
    submittedRef.current = true;
    const capturePoints = capturedByPlayer.reduce((acc, p) => acc + CHESS_PIECE_VALUES[p.type] * 4, 0);
    if (status === 'white_wins') {
      soundEngine.playSuccess();
      const score = Math.max(400, 1200 + capturePoints - moveCount * 10);
      onScoreSubmit(score, lang === 'id' ? `Menang (${moveCount} langkah)` : `Win (${moveCount} moves)`);
    } else if (status === 'draw') {
      soundEngine.playClick();
      onScoreSubmit(300 + capturePoints, lang === 'id' ? 'Remis / Seri' : 'Stalemate');
    } else {
      soundEngine.playHit();
      if (capturePoints > 0) {
        onScoreSubmit(capturePoints, lang === 'id' ? 'Skor Tangkapan' : 'Capture Points');
      }
    }
  }, [capturedByPlayer, isFinished, lang, moveCount, onScoreSubmit, status]);

  // Bot turn (black) with natural 450ms pacing
  useEffect(() => {
    if (turn !== 'b' || isFinished) return;
    const timer = window.setTimeout(() => {
      const botMove = pickMiniChessBotMove(board, 'b');
      if (!botMove) {
        setTurn('w');
        return;
      }
      const nextBoard = applyMiniChessMove(board, botMove);
      if (botMove.captured) soundEngine.playHit();
      else soundEngine.playClick();
      setBoard(nextBoard);
      setLastMove(botMove);
      setTurn('w');
    }, 450);

    return () => window.clearTimeout(timer);
  }, [board, turn, isFinished]);

  const handleSquareClick = (r: number, c: number) => {
    if (turn !== 'w' || isFinished) return;

    const matchingMove = selectedMoves.find((m) => m.toR === r && m.toC === c);
    if (matchingMove) {
      const nextBoard = applyMiniChessMove(board, matchingMove);
      if (matchingMove.captured) {
        setCapturedByPlayer((prev) => [...prev, matchingMove.captured!]);
        soundEngine.playPickup();
      } else {
        soundEngine.playClick();
      }
      setBoard(nextBoard);
      setLastMove(matchingMove);
      setSelected(null);
      setMoveCount((prev) => prev + 1);
      setTurn('b');
      return;
    }

    const piece = board[r][c];
    if (piece && piece.side === 'w') {
      soundEngine.playClick();
      setSelected([r, c]);
    } else {
      setSelected(null);
    }
  };

  const resetGame = () => {
    setBoard(createMiniChessBoard());
    setTurn('w');
    setSelected(null);
    setLastMove(null);
    setMoveCount(0);
    setCapturedByPlayer([]);
    submittedRef.current = false;
    soundEngine.playClick();
  };

  return (
    <div className="max-w-lg mx-auto p-3.5 sm:p-6 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732]">
      {/* Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
            <Crown className="w-4 h-4 text-amber-500" />
            <span>
              {status === 'white_wins'
                ? lang === 'id'
                  ? 'Skakmat! Anda Menang!'
                  : 'Checkmate! You Win!'
                : status === 'black_wins'
                  ? lang === 'id'
                    ? 'Skakmat — Bot Menang'
                    : 'Checkmate — Bot Wins'
                  : status === 'draw'
                    ? lang === 'id'
                      ? 'Permainan Seri (Pat)'
                      : 'Draw (Stalemate)'
                    : status === 'check'
                      ? lang === 'id'
                        ? turn === 'w'
                          ? 'SKAK! Lindungi Raja Putih Anda.'
                          : 'SKAK ke Raja Hitam!'
                        : turn === 'w'
                          ? 'CHECK! Protect your White King.'
                          : 'CHECK against Black King!'
                      : turn === 'w'
                        ? lang === 'id'
                          ? 'Giliran Anda (Bidak Putih)'
                          : 'Your Turn (White Pieces)'
                        : lang === 'id'
                          ? 'Bot Hitam sedang berpikir...'
                          : 'Black Bot is thinking...'}
            </span>
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            {lang === 'id'
              ? `Papan Catur Mini 5×6 · Langkah: ${moveCount} · Pion mencapai ujung otomatis jadi Menteri`
              : `5×6 Mini Chess · Moves: ${moveCount} · Pawns auto-promote to Queen`}
          </p>
        </div>

        <button
          type="button"
          onClick={resetGame}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2A3040] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{lang === 'id' ? 'Ulangi' : 'Reset'}</span>
        </button>
      </div>

      {/* Victory Banner */}
      {isFinished && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/60 text-blue-950 dark:text-blue-200 flex items-center justify-between gap-2 text-sm font-semibold">
          <span className="inline-flex items-center gap-2">
            <Trophy className="w-4 h-4" />
            <span>
              {status === 'white_wins'
                ? lang === 'id'
                  ? 'Kemenangan strategis!'
                  : 'Strategic victory!'
                : status === 'draw'
                  ? lang === 'id'
                    ? 'Permainan berakhir seri.'
                    : 'Game ended in a draw.'
                  : lang === 'id'
                    ? 'Coba lagi dengan pembukaan berbeda.'
                    : 'Try again with a different opening.'}
            </span>
          </span>
          <button
            type="button"
            onClick={resetGame}
            className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold cursor-pointer"
          >
            {lang === 'id' ? 'Main Lagi' : 'Play Again'}
          </button>
        </div>
      )}

      {/* 5x6 Chess Board */}
      <div className="grid grid-cols-5 border-2 border-slate-700 dark:border-slate-500 rounded-xl overflow-hidden max-w-[380px] mx-auto shadow-md select-none">
        {board.map((row, r) =>
          row.map((piece, c) => {
            const isDarkSq = (r + c) % 2 === 1;
            const isSelected = selected && selected[0] === r && selected[1] === c;
            const targetMove = selectedMoves.find((m) => m.toR === r && m.toC === c);
            const isLastSquare =
              lastMove &&
              ((lastMove.fromR === r && lastMove.fromC === c) ||
                (lastMove.toR === r && lastMove.toC === c));

            let bgClass = isDarkSq
              ? 'bg-[#6F8FA6] dark:bg-[#3A4D61]'
              : 'bg-[#E9EEF3] dark:bg-[#8EA4BA]';

            if (isSelected) {
              bgClass = 'bg-amber-300 dark:bg-amber-500';
            } else if (isLastSquare) {
              bgClass = isDarkSq
                ? 'bg-[#8AA79B] dark:bg-[#496A5D]'
                : 'bg-[#D7E8C9] dark:bg-[#7A9C72]';
            }

            return (
              <button
                key={`${r}-${c}`}
                type="button"
                aria-label={`Row ${6 - r} Col ${c + 1}`}
                onClick={() => handleSquareClick(r, c)}
                className={`aspect-square flex items-center justify-center relative text-4xl sm:text-5xl leading-none cursor-pointer transition-colors ${bgClass}`}
              >
                {targetMove && !piece && (
                  <span className="w-4 h-4 rounded-full bg-slate-900/35 ring-2 ring-white/50" />
                )}
                {targetMove && piece && (
                  <span className="absolute inset-1 rounded-md border-4 border-rose-500/80 pointer-events-none" />
                )}
                {piece && (
                  <span
                    className={
                      piece.side === 'w'
                        ? 'text-white [-webkit-text-stroke:1px_#0f172a] drop-shadow-[0_2px_2px_rgba(15,23,42,0.55)]'
                        : 'text-slate-950 drop-shadow-[0_1px_1px_rgba(255,255,255,0.45)]'
                    }
                  >
                    {PIECE_GLYPHS[piece.side][piece.type]}
                  </span>
                )}
              </button>
            );
          }),
        )}
      </div>

      {/* Captured Pieces Strip */}
      <div className="mt-4 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span>
          {lang === 'id' ? 'Bidak lawan tertangkap:' : 'Captured opponent pieces:'}{' '}
          <span className="text-base text-slate-900 dark:text-slate-100 ml-1">
            {capturedByPlayer.length > 0
              ? capturedByPlayer.map((p, idx) => <span key={idx}>{PIECE_GLYPHS.b[p.type]}</span>)
              : '—'}
          </span>
        </span>
      </div>
    </div>
  );
}

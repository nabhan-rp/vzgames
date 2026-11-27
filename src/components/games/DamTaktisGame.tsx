import { useEffect, useMemo, useRef, useState } from 'react';
import { Crown, RotateCcw, ShieldAlert, Trophy } from 'lucide-react';
import type { Language } from '../../types/games';
import {
  applyCheckersMove,
  createCheckersBoard,
  getCheckersLegalMoves,
  pickCheckersBotMove,
  type CheckersBoard,
  type CheckersMove,
  type CheckersSide,
} from '../../utils/complexGameEngines';
import { soundEngine } from '../../utils/soundEngine';

interface DamTaktisGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

export function DamTaktisGame({ lang, onScoreSubmit }: DamTaktisGameProps) {
  const [board, setBoard] = useState<CheckersBoard>(() => createCheckersBoard());
  const [turn, setTurn] = useState<CheckersSide>('p');
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [lastMove, setLastMove] = useState<CheckersMove | null>(null);
  const [moveCount, setMoveCount] = useState(0);
  const [playerCaptured, setPlayerCaptured] = useState(0);
  const [botCaptured, setBotCaptured] = useState(0);
  const submittedRef = useRef(false);

  const counts = useMemo(() => {
    let pCount = 0;
    let bCount = 0;
    let pKings = 0;
    let bKings = 0;
    for (let r = 0; r < 8; r += 1) {
      for (let c = 0; c < 8; c += 1) {
        const cell = board[r][c];
        if (!cell) continue;
        if (cell.side === 'p') {
          pCount += 1;
          if (cell.king) pKings += 1;
        } else {
          bCount += 1;
          if (cell.king) bKings += 1;
        }
      }
    }
    return { pCount, bCount, pKings, bKings };
  }, [board]);

  const legalMoves = useMemo(
    () => getCheckersLegalMoves(board, turn),
    [board, turn]
  );

  const hasMandatoryCapture = useMemo(
    () => legalMoves.some((m) => m.captured.length > 0),
    [legalMoves]
  );

  const status: 'playing' | 'player_wins' | 'bot_wins' = useMemo(() => {
    if (counts.bCount === 0 || (turn === 'b' && legalMoves.length === 0)) {
      return 'player_wins';
    }
    if (counts.pCount === 0 || (turn === 'p' && legalMoves.length === 0)) {
      return 'bot_wins';
    }
    return 'playing';
  }, [counts.bCount, counts.pCount, legalMoves.length, turn]);

  const isFinished = status !== 'playing';

  const selectedMoves = useMemo(() => {
    if (!selected || turn !== 'p' || isFinished) return [];
    return legalMoves.filter(
      (m) => m.fromR === selected[0] && m.fromC === selected[1]
    );
  }, [isFinished, legalMoves, selected, turn]);

  const movablePieces = useMemo(() => {
    const set = new Set<string>();
    if (turn === 'p' && !isFinished) {
      for (const m of legalMoves) {
        set.add(`${m.fromR}-${m.fromC}`);
      }
    }
    return set;
  }, [isFinished, legalMoves, turn]);

  useEffect(() => {
    document.body.dataset.state = isFinished ? 'gameover' : 'playing';
    return () => {
      delete document.body.dataset.state;
    };
  }, [isFinished]);

  useEffect(() => {
    if (!isFinished || submittedRef.current) return;
    submittedRef.current = true;
    if (status === 'player_wins') {
      soundEngine.playSuccess();
      const score = Math.max(500, 1400 + counts.pCount * 60 + counts.pKings * 80 - moveCount * 8);
      onScoreSubmit(
        score,
        lang === 'id' ? `Menang (${playerCaptured} tangkapan)` : `Win (${playerCaptured} captures)`
      );
    } else {
      soundEngine.playHit();
      if (playerCaptured > 0) {
        onScoreSubmit(
          playerCaptured * 75,
          lang === 'id' ? `${playerCaptured} Tangkapan` : `${playerCaptured} Captures`
        );
      }
    }
  }, [counts.pCount, counts.pKings, isFinished, lang, moveCount, onScoreSubmit, playerCaptured, status]);

  // Bot turn (Top / Red-Slate pieces)
  useEffect(() => {
    if (turn !== 'b' || isFinished) return;
    const timer = window.setTimeout(() => {
      const botMove = pickCheckersBotMove(board, 'b');
      if (!botMove) return;
      const next = applyCheckersMove(board, botMove);
      if (botMove.captured.length > 0) {
        setBotCaptured((prev) => prev + botMove.captured.length);
        soundEngine.playHit();
      } else {
        soundEngine.playClick();
      }
      setBoard(next);
      setLastMove(botMove);
      setTurn('p');
    }, 480);
    return () => window.clearTimeout(timer);
  }, [board, isFinished, turn]);

  const handleCellClick = (r: number, c: number) => {
    if (turn !== 'p' || isFinished) return;

    const targetMove = selectedMoves.find((m) => m.toR === r && m.toC === c);
    if (targetMove) {
      const next = applyCheckersMove(board, targetMove);
      if (targetMove.captured.length > 0) {
        setPlayerCaptured((prev) => prev + targetMove.captured.length);
        soundEngine.playPickup();
      } else {
        soundEngine.playClick();
      }
      setBoard(next);
      setLastMove(targetMove);
      setSelected(null);
      setMoveCount((prev) => prev + 1);
      setTurn('b');
      return;
    }

    const piece = board[r][c];
    if (piece && piece.side === 'p' && movablePieces.has(`${r}-${c}`)) {
      soundEngine.playClick();
      setSelected([r, c]);
    } else {
      setSelected(null);
    }
  };

  const resetGame = () => {
    setBoard(createCheckersBoard());
    setTurn('p');
    setSelected(null);
    setLastMove(null);
    setMoveCount(0);
    setPlayerCaptured(0);
    setBotCaptured(0);
    submittedRef.current = false;
    soundEngine.playClick();
  };

  return (
    <div className="max-w-xl mx-auto p-3.5 sm:p-6 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
      {/* Top Status & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
            <Crown className="w-4 h-4 text-amber-500" />
            <span>
              {status === 'player_wins'
                ? lang === 'id'
                  ? 'Kemenangan Mutlak! Seluruh Keping Lawan Terkunci/Habis'
                  : 'Total Victory! Opponent Out of Moves'
                : status === 'bot_wins'
                ? lang === 'id'
                  ? 'Permainan Selesai — Bot Menang'
                  : 'Game Over — Bot Wins'
                : turn === 'p'
                ? lang === 'id'
                  ? 'Giliran Anda (Keping Biru)'
                  : 'Your Turn (Blue Pieces)'
                : lang === 'id'
                ? 'Bot Merah sedang menghitung langkah...'
                : 'Red Bot is calculating move...'}
            </span>
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            {lang === 'id'
              ? `Papan 8×8 · Wajib Makan & Lompatan Beruntun · Langkah: ${moveCount}`
              : `8×8 Draughts · Mandatory Multi-Jump & King Promotion · Moves: ${moveCount}`}
          </p>
        </div>

        <button
          type="button"
          onClick={resetGame}
          className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2A3040] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer active:scale-[0.98]"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{lang === 'id' ? 'Ulangi' : 'Reset'}</span>
        </button>
      </div>

      {/* Mandatory Capture Notice */}
      {!isFinished && turn === 'p' && hasMandatoryCapture && (
        <div className="px-3.5 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/60 text-xs font-medium text-amber-900 dark:text-amber-200 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
          <span>
            {lang === 'id'
              ? 'Aturan Wajib Makan Aktif: Pilih keping berbingkai kuning untuk melompati lawan!'
              : 'Mandatory Capture Active: Select a highlighted piece to jump the opponent!'}
          </span>
        </div>
      )}

      {/* Score & Piece Summary Strip */}
      <div className="grid grid-cols-2 gap-3 text-xs">
        <div className="p-2.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/25 border border-blue-200/70 dark:border-blue-900/50 flex items-center justify-between">
          <span className="font-semibold text-blue-900 dark:text-blue-200">
            {lang === 'id' ? 'Keping Anda (Biru)' : 'Your Pieces (Blue)'}
          </span>
          <span className="font-mono font-bold tabular-nums text-blue-700 dark:text-blue-300">
            {counts.pCount} ({counts.pKings} ♔)
          </span>
        </div>
        <div className="p-2.5 rounded-xl bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200/70 dark:border-rose-900/50 flex items-center justify-between">
          <span className="font-semibold text-rose-900 dark:text-rose-200">
            {lang === 'id' ? 'Bot Taktis (Merah)' : 'Tactical Bot (Red)'}
          </span>
          <span className="font-mono font-bold tabular-nums text-rose-700 dark:text-rose-300">
            {counts.bCount} ({counts.bKings} ♔)
          </span>
        </div>
      </div>

      {/* End Game Banner */}
      {isFinished && (
        <div className="px-4 py-3 rounded-xl bg-blue-50 dark:bg-blue-950/35 border border-blue-200 dark:border-blue-800/60 text-blue-950 dark:text-blue-200 flex items-center justify-between gap-2 text-sm font-semibold">
          <span className="inline-flex items-center gap-2">
            <Trophy className="w-4 h-4" />
            <span>
              {status === 'player_wins'
                ? lang === 'id'
                  ? `Anda menang dengan ${playerCaptured} tangkapan!`
                  : `You won with ${playerCaptured} captures!`
                : lang === 'id'
                ? 'Pertahanan Anda berhasil ditembus Bot.'
                : 'The Bot broke through your formation.'}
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

      {/* 8x8 Checkers Board */}
      <div className="grid grid-cols-8 border-2 border-slate-700 dark:border-slate-500 rounded-xl overflow-hidden w-full max-w-[440px] mx-auto shadow-md select-none touch-none">
        {board.map((row, r) =>
          row.map((piece, c) => {
            const isDark = (r + c) % 2 === 1;
            const isSelected = selected && selected[0] === r && selected[1] === c;
            const targetMove = selectedMoves.find((m) => m.toR === r && m.toC === c);
            const canMoveThis = movablePieces.has(`${r}-${c}`);
            const isLast =
              lastMove &&
              ((lastMove.fromR === r && lastMove.fromC === c) ||
                (lastMove.toR === r && lastMove.toC === c));

            let sqBg = isDark
              ? 'bg-[#334155] dark:bg-[#1E293B]'
              : 'bg-[#F1F5F9] dark:bg-[#CBD5E1]';
            if (isSelected) {
              sqBg = 'bg-amber-400 dark:bg-amber-500';
            } else if (isLast) {
              sqBg = 'bg-emerald-700/75 dark:bg-emerald-800/80';
            }

            return (
              <button
                key={`${r}-${c}`}
                type="button"
                aria-label={`Dam Row ${8 - r} Col ${c + 1}`}
                onClick={() => handleCellClick(r, c)}
                className={`aspect-square flex items-center justify-center relative cursor-pointer transition-colors ${sqBg}`}
              >
                {targetMove && (
                  <span
                    className={`w-5 h-5 sm:w-5 sm:h-5 rounded-full ${
                      targetMove.captured.length > 0
                        ? 'bg-amber-400 ring-4 ring-rose-500/80'
                        : 'bg-emerald-400/95 ring-2 ring-white'
                    }`}
                  />
                )}
                {piece && (
                  <span
                    className={`w-[76%] h-[76%] rounded-full flex items-center justify-center font-bold text-xs sm:text-sm shadow-md border-2 transition-transform ${
                      piece.side === 'p'
                        ? 'bg-blue-600 border-blue-200 text-white'
                        : 'bg-rose-600 border-rose-200 text-white'
                    } ${
                      canMoveThis && hasMandatoryCapture
                        ? 'ring-2 ring-amber-300 scale-105'
                        : ''
                    }`}
                  >
                    {piece.king ? '♔' : ''}
                  </span>
                )}
              </button>
            );
          })
        )}
      </div>

      <p className="text-center text-xs text-slate-500 dark:text-slate-400 tabular-nums">
        {lang === 'id'
          ? `Tangkapan Anda: ${playerCaptured} · Tangkapan Bot: ${botCaptured} · Capai baris teratas untuk promosi Raja Dam (♔)`
          : `Your Captures: ${playerCaptured} · Bot Captures: ${botCaptured} · Reach the top row to crown a King (♔)`}
      </p>
    </div>
  );
}

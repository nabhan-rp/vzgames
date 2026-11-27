import { useState } from 'react';
import { RotateCcw, Shield, Trophy } from 'lucide-react';
import type { Language } from '../../types/games';
import {
  chooseAdaptiveSuitBotMove,
  resolveSuitRound,
  type SuitMove,
} from '../../utils/genreGamesEngines';

interface SuitNusantaraGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

const MOVE_META: Record<SuitMove, { emoji: string; labelId: string; labelEn: string }> = {
  rock: { emoji: '✊', labelId: 'Batu', labelEn: 'Rock' },
  scissors: { emoji: '✌️', labelId: 'Gunting', labelEn: 'Scissors' },
  paper: { emoji: '🖐️', labelId: 'Kertas', labelEn: 'Paper' },
  shield: { emoji: '🛡️', labelId: 'Perisai (1×)', labelEn: 'Shield (1×)' },
};

export function SuitNusantaraGame({ lang, onScoreSubmit }: SuitNusantaraGameProps) {
  const [playerScore, setPlayerScore] = useState(0);
  const [botScore, setBotScore] = useState(0);
  const [round, setRound] = useState(1);
  const [shieldUsed, setShieldUsed] = useState(false);
  const [history, setHistory] = useState<SuitMove[]>([]);
  const [lastRound, setLastRound] = useState<{
    player: SuitMove;
    bot: Exclude<SuitMove, 'shield'>;
    outcome: 'win' | 'lose' | 'draw';
  } | null>(null);
  const [streak, setStreak] = useState(0);

  const matchOver = playerScore >= 4 || botScore >= 4;

  const resetMatch = () => {
    setPlayerScore(0);
    setBotScore(0);
    setRound(1);
    setShieldUsed(false);
    setHistory([]);
    setLastRound(null);
    setStreak(0);
  };

  const playMove = (move: SuitMove) => {
    if (matchOver) return;
    if (move === 'shield' && shieldUsed) return;

    const botMove = chooseAdaptiveSuitBotMove(history, round * 37 + playerScore * 11 + Date.now());
    const outcome = resolveSuitRound(move, botMove);

    const nextPlayerScore = outcome === 'win' ? playerScore + 1 : playerScore;
    const nextBotScore = outcome === 'lose' ? botScore + 1 : botScore;
    const nextStreak = outcome === 'win' ? streak + 1 : outcome === 'lose' ? 0 : streak;

    if (move === 'shield') setShieldUsed(true);
    setPlayerScore(nextPlayerScore);
    setBotScore(nextBotScore);
    setStreak(nextStreak);
    setRound((r) => r + 1);
    setHistory((prev) => [...prev, move]);
    setLastRound({ player: move, bot: botMove, outcome });

    if (nextPlayerScore >= 4 || nextBotScore >= 4) {
      const pts = nextPlayerScore * 200 + (nextPlayerScore >= 4 ? 400 : 50) + nextStreak * 40;
      onScoreSubmit(
        pts,
        `${nextPlayerScore}–${nextBotScore} (${lang === 'id' ? 'Skor Suit' : 'Arena Score'})`
      );
    }
  };

  return (
    <div className="max-w-xl mx-auto rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] p-5 sm:p-6 space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div className="text-xs sm:text-sm font-mono text-slate-600 dark:text-slate-300 tabular-nums">
          {lang === 'id' ? 'Target 4 Kemenangan · Babak' : 'First to 4 Wins · Round'} {round}
        </div>
        <button
          type="button"
          onClick={resetMatch}
          className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#181C26] text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{lang === 'id' ? 'Ulang' : 'Reset'}</span>
        </button>
      </div>

      {/* Scoreboard */}
      <div className="grid grid-cols-2 gap-3 text-center">
        <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-950/35 border border-blue-200 dark:border-blue-800/60">
          <div className="text-xs font-medium text-blue-700 dark:text-blue-300">
            {lang === 'id' ? 'Anda' : 'You'}
          </div>
          <div className="mt-1 font-mono text-3xl font-bold text-blue-900 dark:text-white tabular-nums">
            {playerScore}
          </div>
        </div>
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800/60">
          <div className="text-xs font-medium text-rose-700 dark:text-rose-300">Bot AI</div>
          <div className="mt-1 font-mono text-3xl font-bold text-rose-900 dark:text-white tabular-nums">
            {botScore}
          </div>
        </div>
      </div>

      {/* Arena Result */}
      <div className="p-5 rounded-2xl bg-slate-50 dark:bg-[#171B24] border border-slate-200 dark:border-[#252B3B] text-center min-h-[120px] flex flex-col items-center justify-center">
        {lastRound ? (
          <>
            <div className="flex items-center justify-center gap-8 text-4xl">
              <span>{MOVE_META[lastRound.player].emoji}</span>
              <span className="font-mono text-sm text-slate-400">VS</span>
              <span>{MOVE_META[lastRound.bot].emoji}</span>
            </div>
            <p
              className={`mt-2 text-sm font-bold ${
                lastRound.outcome === 'win'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : lastRound.outcome === 'lose'
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-amber-600 dark:text-amber-400'
              }`}
            >
              {lastRound.player === 'shield'
                ? lang === 'id'
                  ? 'Perisai menahan serangan Bot! Babak seri.'
                  : 'Shield blocked the Bot! Round tied.'
                : lastRound.outcome === 'win'
                ? lang === 'id'
                  ? 'Anda menang babak ini!'
                  : 'You won this round!'
                : lastRound.outcome === 'lose'
                ? lang === 'id'
                  ? 'Bot membaca langkah Anda!'
                  : 'Bot read your move!'
                : lang === 'id'
                ? 'Seri! Pilih langkah selanjutnya.'
                : 'Draw! Pick your next move.'}
            </p>
          </>
        ) : (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {lang === 'id'
              ? 'Pilih Batu, Gunting, atau Kertas untuk memulai duel melawan Bot adaptif.'
              : 'Choose Rock, Scissors, or Paper to challenge the pattern-reading Bot.'}
          </p>
        )}
      </div>

      {matchOver ? (
        <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/60 flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 text-sm font-bold text-emerald-800 dark:text-emerald-200">
            <Trophy className="w-4 h-4" />
            {playerScore >= 4
              ? lang === 'id'
                ? 'Selamat! Anda menjuarai Duel Suit Nusantara!'
                : 'Victory! You won the Suit Arena match!'
              : lang === 'id'
              ? 'Bot memenangkan laga kali ini. Coba balas dendam!'
              : 'Bot took this match. Try a rematch!'}
          </span>
          <button
            type="button"
            onClick={resetMatch}
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
          >
            {lang === 'id' ? 'Main Lagi' : 'Rematch'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {(['rock', 'scissors', 'paper', 'shield'] as SuitMove[]).map((move) => {
            const disabled = move === 'shield' && shieldUsed;
            return (
              <button
                key={move}
                type="button"
                disabled={disabled}
                onClick={() => playMove(move)}
                className={`min-h-[76px] rounded-xl border-2 p-2.5 flex flex-col items-center justify-center gap-1 transition-all ${
                  disabled
                    ? 'opacity-35 bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-800 cursor-not-allowed'
                    : move === 'shield'
                    ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700 hover:border-amber-500 cursor-pointer'
                    : 'bg-white dark:bg-[#181C26] border-slate-200 dark:border-[#2B3244] hover:border-blue-500 hover:-translate-y-0.5 cursor-pointer'
                }`}
              >
                <span className="text-2xl leading-none">
                  {move === 'shield' ? <Shield className="w-6 h-6 text-amber-600 dark:text-amber-400" /> : MOVE_META[move].emoji}
                </span>
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                  {lang === 'id' ? MOVE_META[move].labelId : MOVE_META[move].labelEn}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

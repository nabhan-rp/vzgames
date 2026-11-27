import { useMemo, useState } from 'react';
import { Lightbulb, RotateCcw, Shuffle, Sparkles } from 'lucide-react';
import type { Language } from '../../types/games';
import {
  WORD_SCRAMBLE_BANK,
  scrambleWordLetters,
} from '../../utils/newArcadeEngines';

interface TanggaKataCeriaGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

export function TanggaKataCeriaGame({ lang, onScoreSubmit }: TanggaKataCeriaGameProps) {
  const [wordIdx, setWordIdx] = useState(0);
  const [shuffleSeed, setShuffleSeed] = useState(42);
  const [pickedIndices, setPickedIndices] = useState<number[]>([]);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [solvedCount, setSolvedCount] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');

  const item = WORD_SCRAMBLE_BANK[wordIdx % WORD_SCRAMBLE_BANK.length];
  const targetWord = lang === 'id' ? item.wordId : item.wordEn;

  const scrambled = useMemo(
    () => scrambleWordLetters(targetWord, shuffleSeed + wordIdx * 17),
    [shuffleSeed, targetWord, wordIdx]
  );

  const builtWord = pickedIndices.map((idx) => scrambled[idx]).join('');

  const advanceNextWord = () => {
    setWordIdx((i) => (i + 1) % WORD_SCRAMBLE_BANK.length);
    setPickedIndices([]);
    setFeedback('idle');
  };

  const handleTapTile = (tileIdx: number) => {
    if (feedback === 'correct' || pickedIndices.includes(tileIdx)) return;
    const nextPicked = [...pickedIndices, tileIdx];
    setPickedIndices(nextPicked);

    if (nextPicked.length === targetWord.length) {
      const attempt = nextPicked.map((i) => scrambled[i]).join('');
      if (attempt === targetWord) {
        const nextStreak = streak + 1;
        const gained = 100 + nextStreak * 25;
        const nextScore = score + gained;
        const nextSolved = solvedCount + 1;
        setFeedback('correct');
        setStreak(nextStreak);
        setScore(nextScore);
        setSolvedCount(nextSolved);
        onScoreSubmit(
          nextScore,
          lang === 'id' ? `${nextSolved} kata · rantai ×${nextStreak}` : `${nextSolved} words · ×${nextStreak}`
        );
        window.setTimeout(() => {
          advanceNextWord();
        }, 900);
      } else {
        setFeedback('wrong');
        setStreak(0);
        window.setTimeout(() => {
          setPickedIndices([]);
          setFeedback('idle');
        }, 650);
      }
    }
  };

  const handleRemoveSlot = (slotPos: number) => {
    if (feedback === 'correct') return;
    setPickedIndices((prev) => prev.filter((_, idx) => idx !== slotPos));
    setFeedback('idle');
  };

  const handleHint = () => {
    if (feedback === 'correct') return;
    const nextPos = pickedIndices.length;
    if (nextPos >= targetWord.length) return;
    const neededChar = targetWord[nextPos];
    const matchIdx = scrambled.findIndex(
      (ch, idx) => ch === neededChar && !pickedIndices.includes(idx)
    );
    if (matchIdx >= 0) {
      handleTapTile(matchIdx);
    }
  };

  const resetAll = () => {
    setWordIdx(0);
    setPickedIndices([]);
    setScore(0);
    setStreak(0);
    setSolvedCount(0);
    setFeedback('idle');
  };

  return (
    <div className="max-w-xl mx-auto rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] p-5 sm:p-6 space-y-6">
      {/* Top Score Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4 font-mono text-xs sm:text-sm">
          <span className="font-bold text-blue-600 dark:text-blue-400 tabular-nums">
            {lang === 'id' ? 'Skor' : 'Score'}: {score}
          </span>
          <span className="text-emerald-600 dark:text-emerald-400 font-semibold tabular-nums">
            {lang === 'id' ? 'Rantai' : 'Streak'} ×{streak}
          </span>
          <span className="text-slate-500 dark:text-slate-400 tabular-nums">
            {wordIdx + 1}/{WORD_SCRAMBLE_BANK.length}
          </span>
        </div>

        <button
          type="button"
          onClick={resetAll}
          className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#181C26] text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{lang === 'id' ? 'Ulang' : 'Reset'}</span>
        </button>
      </div>

      {/* Clue Card */}
      <div className="p-5 rounded-2xl bg-slate-50 dark:bg-[#171B24] border border-slate-200 dark:border-[#252B3B] text-center space-y-2">
        <div className="text-5xl leading-none">{item.emoji}</div>
        <p className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
          {lang === 'id' ? item.categoryId : item.categoryEn}
        </p>
        <p className="text-sm sm:text-base text-slate-700 dark:text-slate-200">
          {lang === 'id' ? item.clueId : item.clueEn}
        </p>
      </div>

      {/* Answer Slots */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {Array.from({ length: targetWord.length }).map((_, slotIdx) => {
          const ch = builtWord[slotIdx] || '';
          return (
            <button
              key={`slot-${slotIdx}`}
              type="button"
              disabled={!ch}
              onClick={() => handleRemoveSlot(slotIdx)}
              aria-label={`Slot ${slotIdx + 1}: ${ch || 'empty'}`}
              className={`w-11 h-12 sm:w-12 sm:h-14 rounded-xl border-2 font-display text-xl font-bold flex items-center justify-center transition-all ${
                feedback === 'correct'
                  ? 'bg-emerald-500 border-emerald-500 text-white'
                  : feedback === 'wrong'
                  ? 'bg-rose-500 border-rose-500 text-white'
                  : ch
                  ? 'bg-blue-600 border-blue-600 text-white cursor-pointer'
                  : 'bg-slate-50 dark:bg-[#0D1017] border-dashed border-slate-300 dark:border-slate-700 text-slate-400'
              }`}
            >
              {ch}
            </button>
          );
        })}
      </div>

      {/* Tappable Scrambled Letters */}
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        {scrambled.map((ch, idx) => {
          const used = pickedIndices.includes(idx);
          return (
            <button
              key={`tile-${idx}`}
              type="button"
              disabled={used}
              onClick={() => handleTapTile(idx)}
              className={`w-12 h-12 sm:w-14 sm:h-14 rounded-xl border-2 font-display text-xl font-bold transition-all ${
                used
                  ? 'opacity-25 bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-800 cursor-not-allowed'
                  : 'bg-white dark:bg-[#1B202E] border-slate-300 dark:border-[#323B52] text-slate-900 dark:text-white hover:border-blue-500 hover:-translate-y-0.5 cursor-pointer shadow-xs'
              }`}
            >
              {ch}
            </button>
          );
        })}
      </div>

      {/* Helper Actions */}
      <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
        <button
          type="button"
          onClick={handleHint}
          className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-amber-300 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/35 text-amber-900 dark:text-amber-200 text-xs font-semibold cursor-pointer"
        >
          <Lightbulb className="w-4 h-4" />
          <span>{lang === 'id' ? 'Buka 1 Huruf' : 'Reveal 1 Letter'}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setPickedIndices([]);
            setShuffleSeed((s) => s + 13);
          }}
          className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#181C26] text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer"
        >
          <Shuffle className="w-4 h-4" />
          <span>{lang === 'id' ? 'Acak Huruf' : 'Shuffle'}</span>
        </button>
        <button
          type="button"
          onClick={advanceNextWord}
          className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 dark:bg-blue-600 text-white text-xs font-semibold cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          <span>{lang === 'id' ? 'Lewati Kata' : 'Skip Word'}</span>
        </button>
      </div>
    </div>
  );
}

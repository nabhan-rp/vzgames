import { useMemo, useState } from 'react';
import { Heart, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import type { Language } from '../../types/games';
import { FLAG_QUESTIONS, type FlagQuestion } from '../../utils/genreGamesEngines';

interface TebakBenderaGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

function buildOptions(correct: FlagQuestion, all: FlagQuestion[], seed: number): FlagQuestion[] {
  const others = all.filter((q) => q.code !== correct.code);
  const picked: FlagQuestion[] = [correct];
  let idx = seed;
  while (picked.length < 4) {
    idx = (idx * 7 + 5) % others.length;
    const candidate = others[idx];
    if (!picked.some((p) => p.code === candidate.code)) {
      picked.push(candidate);
    }
  }
  return picked.sort((a, b) => a.code.localeCompare(b.code));
}

export function TebakBenderaGame({ lang, onScoreSubmit }: TebakBenderaGameProps) {
  const [questionIdx, setQuestionIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [finished, setFinished] = useState(false);

  const current = FLAG_QUESTIONS[questionIdx % FLAG_QUESTIONS.length];
  const options = useMemo(
    () => buildOptions(current, FLAG_QUESTIONS, questionIdx + 13),
    [current, questionIdx]
  );

  const restart = () => {
    setQuestionIdx(0);
    setScore(0);
    setStreak(0);
    setHearts(3);
    setSelectedCode(null);
    setFinished(false);
  };

  const handleAnswer = (opt: FlagQuestion) => {
    if (selectedCode || finished) return;
    setSelectedCode(opt.code);

    const isCorrect = opt.code === current.code;
    const nextStreak = isCorrect ? streak + 1 : 0;
    const nextScore = isCorrect ? score + 100 + nextStreak * 20 : score;
    const nextHearts = isCorrect ? hearts : hearts - 1;

    setStreak(nextStreak);
    setScore(nextScore);
    setHearts(nextHearts);

    if (nextHearts <= 0 || questionIdx + 1 >= FLAG_QUESTIONS.length) {
      window.setTimeout(() => {
        setFinished(true);
        if (nextScore > 0) {
          onScoreSubmit(
            nextScore,
            lang === 'id' ? `${questionIdx + 1} negara` : `${questionIdx + 1} flags`
          );
        }
      }, 1100);
    }
  };

  const nextQuestion = () => {
    if (questionIdx + 1 >= FLAG_QUESTIONS.length || hearts <= 0) {
      setFinished(true);
      return;
    }
    setQuestionIdx((i) => i + 1);
    setSelectedCode(null);
  };

  return (
    <div className="max-w-xl mx-auto rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4 font-mono text-xs sm:text-sm">
          <span className="font-bold text-blue-600 dark:text-blue-400 tabular-nums">
            {lang === 'id' ? 'Skor' : 'Score'}: {score}
          </span>
          <span className="text-slate-500 dark:text-slate-400 tabular-nums">
            {questionIdx + 1}/{FLAG_QUESTIONS.length}
          </span>
          <span className="inline-flex items-center gap-1">
            {Array.from({ length: 3 }).map((_, i) => (
              <Heart
                key={i}
                className={`w-4 h-4 ${i < hearts ? 'fill-rose-500 text-rose-500' : 'text-slate-300 dark:text-slate-700'}`}
              />
            ))}
          </span>
        </div>

        <button
          type="button"
          onClick={restart}
          className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#181C26] text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{lang === 'id' ? 'Ulang' : 'Reset'}</span>
        </button>
      </div>

      {finished ? (
        <div className="py-10 px-6 rounded-2xl bg-blue-50 dark:bg-blue-950/35 border border-blue-200 dark:border-blue-800/60 text-center space-y-3">
          <Trophy className="w-10 h-10 mx-auto text-blue-600 dark:text-blue-400" />
          <h3 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            {lang === 'id' ? 'Sesi Geografi Selesai!' : 'Geography Session Complete!'}
          </h3>
          <p className="font-mono text-lg font-bold text-blue-700 dark:text-blue-300 tabular-nums">
            {score} {lang === 'id' ? 'Poin' : 'Points'}
          </p>
          <button
            type="button"
            onClick={restart}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
          >
            {lang === 'id' ? 'Main Lagi' : 'Play Again'}
          </button>
        </div>
      ) : (
        <>
          <div className="p-6 rounded-2xl bg-slate-50 dark:bg-[#171B24] border border-slate-200 dark:border-[#252B3B] text-center space-y-2">
            <div className="text-7xl leading-none select-none">{current.flag}</div>
            <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
              {lang === 'id' ? 'Kawasan' : 'Region'}:{' '}
              {lang === 'id' ? current.regionId : current.regionEn} ·{' '}
              {lang === 'id' ? 'Ibu Kota' : 'Capital'}: {current.capital}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {options.map((opt) => {
              const isPicked = selectedCode === opt.code;
              const isCorrect = opt.code === current.code;
              const style =
                selectedCode === null
                  ? 'bg-white dark:bg-[#181C26] border-slate-200 dark:border-[#2A3142] hover:border-blue-500 text-slate-900 dark:text-white cursor-pointer'
                  : isCorrect
                  ? 'bg-emerald-600 border-emerald-600 text-white'
                  : isPicked
                  ? 'bg-rose-600 border-rose-600 text-white'
                  : 'bg-slate-50 dark:bg-[#141720] border-slate-200 dark:border-[#232836] text-slate-400';

              return (
                <button
                  key={opt.code}
                  type="button"
                  disabled={selectedCode !== null}
                  onClick={() => handleAnswer(opt)}
                  className={`min-h-[50px] px-4 py-2.5 rounded-xl border-2 text-sm font-semibold transition-colors ${style}`}
                >
                  {lang === 'id' ? opt.countryId : opt.countryEn}
                </button>
              );
            })}
          </div>

          {selectedCode && (
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2 text-xs sm:text-sm text-emerald-900 dark:text-emerald-200 max-w-md">
                <Sparkles className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                <span>{lang === 'id' ? current.factId : current.factEn}</span>
              </div>
              {hearts > 0 && questionIdx + 1 < FLAG_QUESTIONS.length && (
                <button
                  type="button"
                  onClick={nextQuestion}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer shrink-0"
                >
                  {lang === 'id' ? 'Soal Berikutnya →' : 'Next Flag →'}
                </button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

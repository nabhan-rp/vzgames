import { useMemo, useState } from 'react';
import { FlaskConical, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import type { Language } from '../../types/games';
import { SCIENCE_QUESTIONS } from '../../utils/genreGamesEngines';

interface LabKimiaGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

export function LabKimiaGame({ lang, onScoreSubmit }: LabKimiaGameProps) {
  const [filterMode, setFilterMode] = useState<'all' | 'element' | 'compound'>('all');
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const pool = useMemo(
    () =>
      filterMode === 'all'
        ? SCIENCE_QUESTIONS
        : SCIENCE_QUESTIONS.filter((q) => q.mode === filterMode),
    [filterMode]
  );

  const q = pool[idx % pool.length];
  const answer = lang === 'id' ? q.answerId : q.answerEn;
  const options = lang === 'id' ? q.optionsId : q.optionsEn;

  const resetLab = (nextMode?: 'all' | 'element' | 'compound') => {
    if (nextMode) setFilterMode(nextMode);
    setIdx(0);
    setScore(0);
    setCorrectCount(0);
    setPicked(null);
    setDone(false);
  };

  const handlePick = (choice: string) => {
    if (picked || done) return;
    setPicked(choice);
    const isRight = choice === answer;
    const nextScore = isRight ? score + 150 : score;
    const nextCorrect = isRight ? correctCount + 1 : correctCount;
    setScore(nextScore);
    setCorrectCount(nextCorrect);

    if (idx + 1 >= pool.length) {
      window.setTimeout(() => {
        setDone(true);
        if (nextScore > 0) {
          onScoreSubmit(nextScore, `${nextCorrect}/${pool.length} ${lang === 'id' ? 'benar' : 'correct'}`);
        }
      }, 1000);
    }
  };

  return (
    <div className="max-w-xl mx-auto rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#191E2A]">
          {(
            [
              ['all', lang === 'id' ? 'Campuran' : 'Mixed'],
              ['element', lang === 'id' ? 'Unsur' : 'Elements'],
              ['compound', lang === 'id' ? 'Senyawa' : 'Compounds'],
            ] as ['all' | 'element' | 'compound', string][]
          ).map(([m, label]) => (
            <button
              key={m}
              type="button"
              onClick={() => resetLab(m)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                filterMode === m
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
          onClick={() => resetLab()}
          className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#181C26] text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{lang === 'id' ? 'Ulang' : 'Reset'}</span>
        </button>
      </div>

      {done ? (
        <div className="py-10 px-6 rounded-2xl bg-teal-50 dark:bg-teal-950/35 border border-teal-200 dark:border-teal-800/60 text-center space-y-3">
          <Trophy className="w-10 h-10 mx-auto text-teal-600 dark:text-teal-400" />
          <h3 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            {lang === 'id' ? 'Eksperimen Lab Selesai!' : 'Lab Challenge Complete!'}
          </h3>
          <p className="font-mono text-base font-bold text-teal-700 dark:text-teal-300 tabular-nums">
            {correctCount}/{pool.length} · {score} pts
          </p>
          <button
            type="button"
            onClick={() => resetLab()}
            className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold cursor-pointer"
          >
            {lang === 'id' ? 'Uji Ulang' : 'Retry Lab'}
          </button>
        </div>
      ) : (
        <>
          <div className="p-6 rounded-2xl bg-slate-50 dark:bg-[#171B24] border border-slate-200 dark:border-[#252B3B] text-center space-y-3">
            <div className="inline-flex items-center justify-center px-5 py-3 rounded-2xl bg-teal-600 text-white font-mono text-2xl font-bold shadow-xs">
              <FlaskConical className="w-5 h-5 mr-2" />
              {q.badge}
            </div>
            <p className="text-sm sm:text-base font-medium text-slate-800 dark:text-slate-100">
              {lang === 'id' ? q.promptId : q.promptEn}
            </p>
            <p className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {idx + 1}/{pool.length} · {lang === 'id' ? 'Skor' : 'Score'}: {score}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {options.map((opt) => {
              const isCorrect = opt === answer;
              const isSelected = picked === opt;
              const cls =
                picked === null
                  ? 'bg-white dark:bg-[#181C26] border-slate-200 dark:border-[#2A3142] hover:border-teal-500 text-slate-900 dark:text-white cursor-pointer'
                  : isCorrect
                  ? 'bg-emerald-600 border-emerald-600 text-white'
                  : isSelected
                  ? 'bg-rose-600 border-rose-600 text-white'
                  : 'bg-slate-50 dark:bg-[#141720] border-slate-200 dark:border-[#232836] text-slate-400';

              return (
                <button
                  key={opt}
                  type="button"
                  disabled={picked !== null}
                  onClick={() => handlePick(opt)}
                  className={`min-h-[48px] px-4 py-2.5 rounded-xl border-2 text-sm font-semibold transition-colors ${cls}`}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          {picked && (
            <div className="p-4 rounded-xl bg-teal-50 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800/60 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2 text-xs sm:text-sm text-teal-900 dark:text-teal-200 max-w-md">
                <Sparkles className="w-4 h-4 shrink-0 mt-0.5 text-teal-600 dark:text-teal-400" />
                <span>{lang === 'id' ? q.noteId : q.noteEn}</span>
              </div>
              {idx + 1 < pool.length && (
                <button
                  type="button"
                  onClick={() => {
                    setIdx((i) => i + 1);
                    setPicked(null);
                  }}
                  className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold cursor-pointer shrink-0"
                >
                  {lang === 'id' ? 'Lanjut →' : 'Next →'}
                </button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

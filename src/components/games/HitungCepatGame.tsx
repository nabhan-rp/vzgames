import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Clock, Flame, RotateCcw, Trophy, XCircle } from 'lucide-react';
import { useGamePaused } from '../../context/GamePauseContext';
import type { Language } from '../../types/games';
import { soundEngine } from '../../utils/soundEngine';

interface HitungCepatGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

type MathMode = 'relaxed' | 'timed';

interface MathQuestion {
  expression: string;
  answer: number;
  options: number[];
}

function generateQuestion(level: number): MathQuestion {
  const ops = level < 3 ? ['+', '-'] : level < 7 ? ['+', '-', '×'] : ['+', '-', '×', '÷'];
  const op = ops[Math.floor(Math.random() * ops.length)];
  let a = 0;
  let b = 0;
  let answer = 0;

  if (op === '+') {
    const max = Math.min(85, 18 + level * 6);
    a = 4 + Math.floor(Math.random() * max);
    b = 3 + Math.floor(Math.random() * max);
    answer = a + b;
  } else if (op === '-') {
    const max = Math.min(90, 20 + level * 6);
    a = 10 + Math.floor(Math.random() * max);
    b = 2 + Math.floor(Math.random() * Math.max(5, a - 2));
    answer = a - b;
  } else if (op === '×') {
    a = 2 + Math.floor(Math.random() * Math.min(12, 6 + Math.floor(level / 2)));
    b = 2 + Math.floor(Math.random() * 10);
    answer = a * b;
  } else {
    b = 2 + Math.floor(Math.random() * 9);
    answer = 2 + Math.floor(Math.random() * 11);
    a = b * answer;
  }

  const distractors = new Set<number>([answer]);
  while (distractors.size < 4) {
    const offset = (Math.floor(Math.random() * 9) + 1) * (Math.random() < 0.5 ? 1 : -1);
    const candidate = answer + offset;
    if (candidate >= 0 && candidate !== answer) {
      distractors.add(candidate);
    }
  }

  const options = Array.from(distractors).sort(() => Math.random() - 0.5);
  return {
    expression: `${a} ${op} ${b} = ?`,
    answer,
    options,
  };
}

export function HitungCepatGame({ lang, onScoreSubmit }: HitungCepatGameProps) {
  const arenaPaused = useGamePaused();
  const [mode, setMode] = useState<MathMode>('relaxed');
  const [question, setQuestion] = useState<MathQuestion>(() => generateQuestion(1));
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [solvedCount, setSolvedCount] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [finished, setFinished] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const submittedRef = useRef(false);

  const RELAXED_TARGET = 12;

  useEffect(() => {
    document.body.dataset.state = finished ? 'gameover' : 'playing';
    return () => {
      delete document.body.dataset.state;
    };
  }, [finished]);

  const conclude = useCallback(
    (finalScore: number, count: number) => {
      setFinished(true);
      soundEngine.playSuccess();
      if (!submittedRef.current && finalScore > 0) {
        submittedRef.current = true;
        onScoreSubmit(
          finalScore,
          mode === 'timed'
            ? lang === 'id'
              ? `60d · ${count} Benar`
              : `60s · ${count} Correct`
            : lang === 'id'
              ? `Santai · ${count} Soal`
              : `Relaxed · ${count} Solved`,
        );
      }
    },
    [lang, mode, onScoreSubmit],
  );

  useEffect(() => {
    if (mode !== 'timed' || finished || arenaPaused) return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [arenaPaused, finished, mode]);

  useEffect(() => {
    if (mode === 'timed' && !finished && timeLeft <= 0) {
      conclude(score, solvedCount);
    }
  }, [conclude, finished, mode, score, solvedCount, timeLeft]);

  const startMode = (nextMode: MathMode) => {
    setMode(nextMode);
    setScore(0);
    setStreak(0);
    setSolvedCount(0);
    setTimeLeft(60);
    setFinished(false);
    setFeedback(null);
    submittedRef.current = false;
    setQuestion(generateQuestion(1));
    soundEngine.playClick();
  };

  const handleAnswer = useCallback(
    (choice: number) => {
      if (finished) return;
      if (choice === question.answer) {
        const nextStreak = streak + 1;
        const gained = 50 + Math.min(50, nextStreak * 10);
        const nextScore = score + gained;
        const nextSolved = solvedCount + 1;
        soundEngine.playPickup();
        setScore(nextScore);
        setStreak(nextStreak);
        setSolvedCount(nextSolved);
        setFeedback({
          ok: true,
          text: lang === 'id' ? `Tepat! +${gained} poin` : `Correct! +${gained} pts`,
        });

        if (mode === 'relaxed' && nextSolved >= RELAXED_TARGET) {
          conclude(nextScore, nextSolved);
        } else {
          setQuestion(generateQuestion(Math.min(12, 1 + Math.floor(nextSolved / 2))));
        }
      } else {
        soundEngine.playHit();
        setStreak(0);
        setFeedback({
          ok: false,
          text:
            lang === 'id'
              ? `Jawaban tepat adalah ${question.answer}`
              : `Correct answer is ${question.answer}`,
        });
        setQuestion(generateQuestion(Math.max(1, Math.floor(solvedCount / 2))));
      }
    },
    [conclude, finished, lang, mode, question.answer, score, solvedCount, streak],
  );

  // Keyboard shortcuts 1-4
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (finished) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const idx = ['1', '2', '3', '4'].indexOf(e.key);
      if (idx >= 0 && question.options[idx] !== undefined) {
        handleAnswer(question.options[idx]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finished, handleAnswer, question.options]);

  return (
    <div className="max-w-xl mx-auto p-3.5 sm:p-6 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732]">
      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => startMode('relaxed')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              mode === 'relaxed'
                ? 'bg-emerald-600 border-emerald-600 text-white'
                : 'border-slate-200 dark:border-[#2A3040] text-slate-700 dark:text-slate-300'
            }`}
          >
            {lang === 'id' ? 'Santai (Tanpa Timer · 12 Soal)' : 'Relaxed (Untimed · 12 Qs)'}
          </button>
          <button
            type="button"
            onClick={() => startMode('timed')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              mode === 'timed'
                ? 'bg-blue-600 border-blue-600 text-white'
                : 'border-slate-200 dark:border-[#2A3040] text-slate-700 dark:text-slate-300'
            }`}
          >
            {lang === 'id' ? 'Tantangan 60 Detik' : '60s Challenge'}
          </button>
        </div>

        <button
          type="button"
          onClick={() => startMode(mode)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{lang === 'id' ? 'Ulangi' : 'Reset'}</span>
        </button>
      </div>

      {/* Live Metrics */}
      <div className="grid grid-cols-3 gap-3 mb-5">
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0D1016] border border-slate-200 dark:border-[#232732]">
          <span className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
            {lang === 'id' ? 'Skor' : 'Score'}
          </span>
          <strong className="font-mono text-xl font-bold text-slate-900 dark:text-white tabular-nums">
            {score}
          </strong>
        </div>
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0D1016] border border-slate-200 dark:border-[#232732]">
          <span className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1">
            <Flame className="w-3.5 h-3.5 text-amber-500" />
            <span>{lang === 'id' ? 'Beruntun' : 'Streak'}</span>
          </span>
          <strong className="font-mono text-xl font-bold text-slate-900 dark:text-white tabular-nums">
            {streak}×
          </strong>
        </div>
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0D1016] border border-slate-200 dark:border-[#232732]">
          <span className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-blue-500" />
            <span>{mode === 'timed' ? (lang === 'id' ? 'Sisa Waktu' : 'Time Left') : (lang === 'id' ? 'Progres' : 'Progress')}</span>
          </span>
          <strong className="font-mono text-xl font-bold text-slate-900 dark:text-white tabular-nums">
            {mode === 'timed' ? `${timeLeft}s` : `${solvedCount}/${RELAXED_TARGET}`}
          </strong>
        </div>
      </div>

      {finished ? (
        <div className="py-8 px-5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 text-center">
          <Trophy className="w-9 h-9 text-emerald-600 dark:text-emerald-400 mx-auto" />
          <h3 className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white">
            {lang === 'id' ? 'Sesi Selesai!' : 'Session Complete!'}
          </h3>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            {lang === 'id'
              ? `Anda menjawab ${solvedCount} soal dengan benar · Skor akhir ${score}`
              : `You solved ${solvedCount} equations · Final score ${score}`}
          </p>
          <button
            type="button"
            onClick={() => startMode(mode)}
            className="mt-5 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
          >
            {lang === 'id' ? 'Main Ronde Baru' : 'Play Another Round'}
          </button>
        </div>
      ) : (
        <>
          {/* Equation Stage */}
          <div className="py-8 px-4 rounded-2xl bg-slate-900 dark:bg-[#0B0D11] text-center border border-slate-800">
            <p className="font-mono text-3xl sm:text-4xl font-bold text-white tracking-wide tabular-nums">
              {question.expression}
            </p>
          </div>

          {/* 4 Large Accessible Answer Buttons */}
          <div className="mt-4 grid grid-cols-2 gap-3">
            {question.options.map((opt, idx) => (
              <button
                key={`${opt}-${idx}`}
                type="button"
                onClick={() => handleAnswer(opt)}
                className="min-h-[60px] px-4 py-3 rounded-xl border-2 border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#171B24] hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-950/30 font-mono text-2xl font-bold text-slate-900 dark:text-white cursor-pointer transition-colors relative"
              >
                <span className="absolute top-2 left-3 text-[11px] font-normal text-slate-400">
                  {idx + 1}
                </span>
                {opt}
              </button>
            ))}
          </div>

          {feedback && (
            <p
              className={`mt-4 text-sm font-semibold flex items-center justify-center gap-1.5 ${
                feedback.ok
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {feedback.ok ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : (
                <XCircle className="w-4 h-4" />
              )}
              <span>{feedback.text}</span>
            </p>
          )}
        </>
      )}
    </div>
  );
}

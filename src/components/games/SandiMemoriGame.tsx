import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import type { Language } from '../../types/games';
import { soundEngine } from '../../utils/soundEngine';

interface SandiMemoriGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

const PAD_COLORS = [
  'bg-blue-600 border-blue-700',
  'bg-emerald-600 border-emerald-700',
  'bg-amber-500 border-amber-600',
  'bg-rose-600 border-rose-700',
  'bg-teal-600 border-teal-700',
  'bg-indigo-600 border-indigo-700',
  'bg-orange-600 border-orange-700',
  'bg-cyan-600 border-cyan-700',
  'bg-slate-700 border-slate-800',
];

export function SandiMemoriGame({ lang, onScoreSubmit }: SandiMemoriGameProps) {
  const [phase, setPhase] = useState<'title' | 'showing' | 'input' | 'gameover'>('title');
  const [sequence, setSequence] = useState<number[]>([]);
  const [stepIndex, setStepIndex] = useState(0);
  const [activePad, setActivePad] = useState<number | null>(null);
  const [round, setRound] = useState(0);
  const [bestRound, setBestRound] = useState(0);
  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearTimers();
    };
  }, [clearTimers]);

  useEffect(() => {
    document.body.dataset.state =
      phase === 'title' ? 'title' : phase === 'gameover' ? 'gameover' : 'playing';
    return () => {
      delete document.body.dataset.state;
    };
  }, [phase]);

  const playSequence = useCallback(
    (seq: number[]) => {
      clearTimers();
      setPhase('showing');
      setStepIndex(0);
      seq.forEach((pad, idx) => {
        const t1 = window.setTimeout(() => {
          setActivePad(pad);
          soundEngine.playNoteIndex(pad);
        }, 420 + idx * 560);
        const t2 = window.setTimeout(() => {
          setActivePad(null);
        }, 420 + idx * 560 + 320);
        timersRef.current.push(t1, t2);
      });
      const tEnd = window.setTimeout(() => {
        setPhase('input');
      }, 460 + seq.length * 560);
      timersRef.current.push(tEnd);
    },
    [clearTimers]
  );

  const startGame = useCallback(() => {
    const first = [Math.floor(Math.random() * 9)];
    setSequence(first);
    setRound(1);
    playSequence(first);
  }, [playSequence]);

  const handlePadPress = (pad: number) => {
    if (phase !== 'input') return;
    setActivePad(pad);
    soundEngine.playNoteIndex(pad);
    const t = window.setTimeout(() => setActivePad(null), 180);
    timersRef.current.push(t);

    if (sequence[stepIndex] === pad) {
      const nextStep = stepIndex + 1;
      if (nextStep === sequence.length) {
        const completed = sequence.length;
        setBestRound((b) => Math.max(b, completed));
        const nextSeq = [...sequence, Math.floor(Math.random() * 9)];
        setSequence(nextSeq);
        setRound(nextSeq.length);
        const tNext = window.setTimeout(() => playSequence(nextSeq), 480);
        timersRef.current.push(tNext);
      } else {
        setStepIndex(nextStep);
      }
    } else {
      soundEngine.playHit();
      setPhase('gameover');
      const finalScore = Math.max(0, (round - 1) * 120);
      if (finalScore > 0) {
        onScoreSubmit(finalScore, `Ronde ${round - 1}`);
      }
    }
  };

  return (
    <div className="max-w-md mx-auto py-2 flex flex-col items-center gap-5">
      <div className="w-full flex items-center justify-between pb-3 border-b border-slate-200 dark:border-[#232732]">
        <div className="flex items-center gap-6">
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {lang === 'id' ? 'Ronde' : 'Round'}
            </div>
            <div className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
              {round}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {lang === 'id' ? 'Rekor' : 'Best'}
            </div>
            <div className="font-mono text-2xl font-bold text-blue-600 dark:text-blue-400 tabular-nums">
              {bestRound}
            </div>
          </div>
        </div>
        <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
          {phase === 'showing'
            ? lang === 'id'
              ? 'Perhatikan urutan...'
              : 'Watch the pattern...'
            : phase === 'input'
            ? lang === 'id'
              ? `Giliran Anda (${stepIndex}/${sequence.length})`
              : `Your turn (${stepIndex}/${sequence.length})`
            : phase === 'gameover'
            ? lang === 'id'
              ? 'Urutan belum tepat'
              : 'Sequence missed'
            : lang === 'id'
            ? 'Siap mulai'
            : 'Ready to begin'}
        </div>
      </div>

      {/* 3x3 Large Memory Pads */}
      <div className="w-full grid grid-cols-3 gap-3">
        {Array.from({ length: 9 }).map((_, idx) => {
          const lit = activePad === idx;
          return (
            <button
              key={idx}
              type="button"
              disabled={phase !== 'input'}
              onClick={() => handlePadPress(idx)}
              aria-label={`Memory pad ${idx + 1}`}
              className={`aspect-square rounded-2xl border-2 font-mono text-xl font-bold transition-transform duration-150 cursor-pointer select-none ${
                lit
                  ? `${PAD_COLORS[idx]} text-white scale-[0.97]`
                  : 'bg-white dark:bg-[#13161C] border-slate-200 dark:border-[#262D3D] text-slate-700 dark:text-slate-300 hover:border-blue-500 disabled:cursor-default'
              }`}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>

      {(phase === 'title' || phase === 'gameover') && (
        <button
          type="button"
          data-start="true"
          onClick={startGame}
          className="w-full py-3 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          {phase === 'title' ? <Play className="w-4 h-4" /> : <RotateCcw className="w-4 h-4" />}
          <span>
            {phase === 'title'
              ? lang === 'id'
                ? 'Mulai Latihan Memori'
                : 'Start Memory Run'
              : lang === 'id'
              ? 'Coba Lagi'
              : 'Try Again'}
          </span>
        </button>
      )}
    </div>
  );
}

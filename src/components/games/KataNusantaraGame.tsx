import { useCallback, useEffect, useState } from 'react';
import { Delete, Lightbulb, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import type { Language } from '../../types/games';
import {
  WORD_BANK_EN,
  WORD_BANK_ID,
  evaluateWordGuess,
  type LetterStatus,
} from '../../utils/puzzleEngines';
import { soundEngine } from '../../utils/soundEngine';

interface KataNusantaraGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

const KEYBOARD_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BACK'],
];

const MAX_ATTEMPTS = 6;

export function KataNusantaraGame({ lang, onScoreSubmit }: KataNusantaraGameProps) {
  const [wordLang, setWordLang] = useState<'id' | 'en'>(lang);
  const bank = wordLang === 'id' ? WORD_BANK_ID : WORD_BANK_EN;
  const [wordIndex, setWordIndex] = useState(() => new Date().getDate() % bank.length);
  const targetEntry = bank[wordIndex % bank.length];
  const target = targetEntry.word;

  const [guesses, setGuesses] = useState<string[]>([]);
  const [current, setCurrent] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [phase, setPhase] = useState<'playing' | 'won' | 'lost'>('playing');
  const [message, setMessage] = useState('');
  const [muted, setMuted] = useState(soundEngine.isMuted());

  useEffect(() => {
    document.body.dataset.state = phase === 'playing' ? 'playing' : 'gameover';
    return () => {
      delete document.body.dataset.state;
    };
  }, [phase]);

  const startNewRound = useCallback(
    (nextLang?: 'id' | 'en') => {
      const targetBank = (nextLang || wordLang) === 'id' ? WORD_BANK_ID : WORD_BANK_EN;
      setWordIndex((prev) => (prev + 1) % targetBank.length);
      setGuesses([]);
      setCurrent('');
      setShowHint(false);
      setPhase('playing');
      setMessage('');
      soundEngine.playClick();
    },
    [wordLang]
  );

  const submitGuess = useCallback(() => {
    if (phase !== 'playing') return;
    if (current.length !== 5) {
      setMessage(lang === 'id' ? 'Masukkan 5 huruf terlebih dahulu.' : 'Enter 5 letters first.');
      soundEngine.playHit();
      return;
    }

    const nextGuesses = [...guesses, current];
    setGuesses(nextGuesses);
    setCurrent('');
    setMessage('');

    if (current === target) {
      setPhase('won');
      soundEngine.playSuccess();
      const score = Math.max(200, (MAX_ATTEMPTS - nextGuesses.length + 1) * 150 - (showHint ? 50 : 0));
      onScoreSubmit(score, `${nextGuesses.length}/${MAX_ATTEMPTS}`);
    } else if (nextGuesses.length >= MAX_ATTEMPTS) {
      setPhase('lost');
      soundEngine.playHit();
    } else {
      soundEngine.playClick();
    }
  }, [current, guesses, lang, onScoreSubmit, phase, showHint, target]);

  const handleKey = useCallback(
    (key: string) => {
      if (phase !== 'playing') return;
      if (key === 'ENTER') {
        submitGuess();
      } else if (key === 'BACK' || key === 'BACKSPACE') {
        setCurrent((prev) => prev.slice(0, -1));
      } else if (/^[A-Z]$/.test(key) && current.length < 5) {
        setCurrent((prev) => prev + key);
        soundEngine.playClick();
      }
    },
    [current.length, phase, submitGuess]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const targetEl = e.target as HTMLElement | null;
      if (targetEl && (targetEl.tagName === 'INPUT' || targetEl.tagName === 'TEXTAREA')) return;
      const key = e.key.toUpperCase();
      if (key === 'ENTER' || key === 'BACKSPACE' || /^[A-Z]$/.test(key)) {
        e.preventDefault();
        handleKey(key);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleKey]);

  const keyStatuses: Record<string, LetterStatus> = {};
  const priority: Record<LetterStatus, number> = { absent: 1, present: 2, correct: 3 };
  guesses.forEach((g) => {
    const res = evaluateWordGuess(g, target);
    g.split('').forEach((ch, idx) => {
      const nextSt = res[idx];
      if (!keyStatuses[ch] || priority[nextSt] > priority[keyStatuses[ch]]) {
        keyStatuses[ch] = nextSt;
      }
    });
  });

  const statusClasses = (st?: LetterStatus) => {
    if (st === 'correct') return 'bg-emerald-600 text-white border-emerald-600';
    if (st === 'present') return 'bg-amber-500 text-white border-amber-500';
    if (st === 'absent')
      return 'bg-slate-600 text-white border-slate-600 dark:bg-slate-700 dark:border-slate-700';
    return 'bg-white dark:bg-[#13161C] text-slate-900 dark:text-white border-slate-300 dark:border-[#2C3344]';
  };

  return (
    <div className="max-w-xl mx-auto flex flex-col items-center gap-5 py-2">
      {/* Compact Game Toolbar */}
      <div className="w-full flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-[#232732]">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#161A22]">
          <button
            type="button"
            onClick={() => {
              setWordLang('id');
              startNewRound('id');
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              wordLang === 'id'
                ? 'bg-white dark:bg-[#232938] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Kamus ID
          </button>
          <button
            type="button"
            onClick={() => {
              setWordLang('en');
              startNewRound('en');
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              wordLang === 'en'
                ? 'bg-white dark:bg-[#232938] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            English
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowHint((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1A1F2B] cursor-pointer whitespace-nowrap shrink-0"
          >
            <Lightbulb className="w-3.5 h-3.5" />
            <span>{lang === 'id' ? 'Petunjuk' : 'Hint'}</span>
          </button>
          <button
            type="button"
            onClick={() => setMuted(soundEngine.toggleMute())}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="p-2 rounded-lg border border-slate-200 dark:border-[#2A3040] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1A1F2B] cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => startNewRound()}
            aria-label={lang === 'id' ? 'Kata baru' : 'New word'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1A1F2B] cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lang === 'id' ? 'Kata Baru' : 'New Word'}</span>
          </button>
        </div>
      </div>

      {showHint && (
        <div className="w-full px-4 py-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-sm text-amber-950 dark:text-amber-200">
          <span className="font-semibold">{lang === 'id' ? 'Petunjuk Makna: ' : 'Clue: '}</span>
          {targetEntry.hint}
        </div>
      )}

      {/* 6x5 Letter Grid */}
      <div className="grid grid-rows-6 gap-2" role="grid" aria-label="Kata Nusantara grid">
        {Array.from({ length: MAX_ATTEMPTS }).map((_, rowIdx) => {
          const isSubmitted = rowIdx < guesses.length;
          const isActive = rowIdx === guesses.length && phase === 'playing';
          const word = isSubmitted ? guesses[rowIdx] : isActive ? current : '';
          const evaluated = isSubmitted ? evaluateWordGuess(word, target) : null;

          return (
            <div key={rowIdx} className="grid grid-cols-5 gap-2" role="row">
              {Array.from({ length: 5 }).map((__, colIdx) => {
                const ch = word[colIdx] || '';
                const st = evaluated ? evaluated[colIdx] : undefined;
                return (
                  <div
                    key={colIdx}
                    role="gridcell"
                    className={`w-13 h-13 sm:w-14 sm:h-14 rounded-xl border-2 flex items-center justify-center font-display text-xl sm:text-2xl font-bold select-none transition-colors ${statusClasses(
                      st
                    )} ${isActive && ch ? 'border-blue-600 dark:border-blue-400' : ''}`}
                  >
                    {ch}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      {message && (
        <p className="text-sm font-medium text-rose-600 dark:text-rose-400" role="status">
          {message}
        </p>
      )}

      {phase !== 'playing' && (
        <div className="w-full p-4 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] flex flex-col sm:flex-row items-center justify-between gap-3">
          <div>
            <p className="font-display font-bold text-base text-slate-900 dark:text-white">
              {phase === 'won'
                ? lang === 'id'
                  ? `Tepat! Kata rahasia: ${target}`
                  : `Solved! Secret word: ${target}`
                : lang === 'id'
                ? `Kesempatan habis. Kata yang benar: ${target}`
                : `Out of tries. The word was: ${target}`}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{targetEntry.hint}</p>
          </div>
          <button
            type="button"
            data-start="true"
            onClick={() => startNewRound()}
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer whitespace-nowrap shrink-0"
          >
            {lang === 'id' ? 'Main Ronde Baru' : 'Play Next Word'}
          </button>
        </div>
      )}

      {/* High-contrast On-screen Keyboard */}
      <div className="w-full flex flex-col gap-1.5 pt-1">
        {KEYBOARD_ROWS.map((row, rIdx) => (
          <div key={rIdx} className="flex items-center justify-center gap-1 sm:gap-1.5">
            {row.map((key) => {
              const isAction = key === 'ENTER' || key === 'BACK';
              const st = keyStatuses[key];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleKey(key)}
                  className={`h-11 sm:h-12 ${
                    isAction
                      ? 'px-2 sm:px-3.5 text-[11px] sm:text-xs shrink-0'
                      : 'flex-1 min-w-0 max-w-[44px] text-xs sm:text-base'
                  } rounded-lg border font-semibold flex items-center justify-center transition-colors cursor-pointer select-none ${
                    st
                      ? statusClasses(st)
                      : 'bg-slate-100 dark:bg-[#1B202C] border-slate-200 dark:border-[#2A3040] text-slate-900 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-[#252B3B]'
                  }`}
                  aria-label={key === 'BACK' ? 'Backspace' : key}
                >
                  {key === 'BACK' ? <Delete className="w-4 h-4" /> : key}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

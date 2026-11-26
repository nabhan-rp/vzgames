import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, HelpCircle, RotateCcw } from 'lucide-react';
import type { Language } from '../../types/games';
import { buildWordSearchPuzzle, matchWordSearchSelection } from '../../utils/puzzleEngines';
import { soundEngine } from '../../utils/soundEngine';

interface CariKataGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

const THEMES = [
  {
    id: 'nusantara',
    labelId: 'Alam Nusantara',
    labelEn: 'Archipelago Nature',
    wordsId: ['PULAU', 'OMBAK', 'HUTAN', 'BATIK', 'SINAR', 'DAMAI'],
    wordsEn: ['ISLAND', 'OCEAN', 'FOREST', 'CORAL', 'LIGHT', 'PEACE'],
  },
  {
    id: 'sehat',
    labelId: 'Bugar & Tenang',
    labelEn: 'Calm & Wellness',
    wordsId: ['SEHAT', 'TENANG', 'SENYUM', 'MINUM', 'JALAN', 'FOKUS'],
    wordsEn: ['HEALTH', 'CALM', 'SMILE', 'WATER', 'WALK', 'FOCUS'],
  },
  {
    id: 'budaya',
    labelId: 'Karya & Literasi',
    labelEn: 'Craft & Reading',
    wordsId: ['BUKU', 'KARYA', 'PENA', 'SUARA', 'IRAMA', 'CERITA'],
    wordsEn: ['BOOKS', 'CRAFT', 'STORY', 'MUSIC', 'VOICE', 'LOGIC'],
  },
];

export function CariKataGame({ lang, onScoreSubmit }: CariKataGameProps) {
  const [themeIdx, setThemeIdx] = useState(0);
  const [seed, setSeed] = useState(101);
  const [foundWords, setFoundWords] = useState<string[]>([]);
  const [startCell, setStartCell] = useState<[number, number] | null>(null);
  const [hintTier, setHintTier] = useState(0); // 0..4 progressive hint system for seniors
  const [feedback, setFeedback] = useState('');

  const theme = THEMES[themeIdx];
  const targetWords = lang === 'id' ? theme.wordsId : theme.wordsEn;

  const puzzle = useMemo(() => buildWordSearchPuzzle(targetWords, 9, seed), [targetWords, seed]);

  const foundCellSet = useMemo(() => {
    const set = new Set<string>();
    puzzle.placed.forEach((p) => {
      if (foundWords.includes(p.word)) {
        p.cells.forEach(([r, c]) => set.add(`${r}-${c}`));
      }
    });
    return set;
  }, [puzzle, foundWords]);

  const remainingWord = puzzle.placed.find((p) => !foundWords.includes(p.word)) || null;
  const allSolved = puzzle.placed.length > 0 && foundWords.length === puzzle.placed.length;

  useEffect(() => {
    setFoundWords([]);
    setStartCell(null);
    setHintTier(0);
    setFeedback('');
  }, [lang]);

  useEffect(() => {
    document.body.dataset.state = allSolved ? 'gameover' : 'playing';
    return () => {
      delete document.body.dataset.state;
    };
  }, [allSolved]);

  const resetPuzzle = (nextThemeIdx?: number) => {
    if (nextThemeIdx !== undefined) setThemeIdx(nextThemeIdx);
    setSeed((s) => s + 17);
    setFoundWords([]);
    setStartCell(null);
    setHintTier(0);
    setFeedback('');
    soundEngine.playClick();
  };

  const handleCellClick = (r: number, c: number) => {
    if (allSolved) return;
    if (!startCell) {
      setStartCell([r, c]);
      setFeedback(
        lang === 'id'
          ? 'Huruf awal dipilih. Sekarang klik huruf terakhir kata tersebut.'
          : 'First letter selected. Now click the last letter of the word.'
      );
      soundEngine.playClick();
      return;
    }

    if (startCell[0] === r && startCell[1] === c) {
      setStartCell(null);
      setFeedback('');
      return;
    }

    const matched = matchWordSearchSelection(startCell, [r, c], puzzle.placed);
    if (matched && !foundWords.includes(matched.word)) {
      const next = [...foundWords, matched.word];
      setFoundWords(next);
      setHintTier(0);
      setStartCell(null);
      setFeedback(
        lang === 'id' ? `Ditemukan: ${matched.word}!` : `Found: ${matched.word}!`
      );
      soundEngine.playSuccess();

      if (next.length === puzzle.placed.length) {
        onScoreSubmit(next.length * 150, `${next.length}/${puzzle.placed.length}`);
      }
    } else {
      setStartCell(null);
      setFeedback(
        lang === 'id'
          ? 'Belum cocok. Pilih huruf pertama lalu huruf terakhir secara lurus.'
          : 'Not a match yet. Click the first and last letters along a straight line.'
      );
      soundEngine.playHit();
    }
  };

  const hintText = useMemo(() => {
    if (!remainingWord || hintTier === 0) return '';
    const orientMap = {
      horizontal: lang === 'id' ? 'Mendatar (kiri ke kanan)' : 'Horizontal (left to right)',
      vertical: lang === 'id' ? 'Menurun (atas ke bawah)' : 'Vertical (top to bottom)',
      diagonal: lang === 'id' ? 'Miring (diagonal)' : 'Diagonal',
    };
    if (hintTier === 1) {
      return lang === 'id'
        ? `Bantuan 1/4: Cari kata "${remainingWord.word}" yang diawali huruf "${remainingWord.word[0]}".`
        : `Hint 1/4: Look for "${remainingWord.word}", starting with "${remainingWord.word[0]}".`;
    }
    if (hintTier === 2) {
      return lang === 'id'
        ? `Bantuan 2/4: Kata "${remainingWord.word}" tersusun ${orientMap[remainingWord.orientation]}.`
        : `Hint 2/4: "${remainingWord.word}" runs ${orientMap[remainingWord.orientation]}.`;
    }
    if (hintTier === 3) {
      return lang === 'id'
        ? `Bantuan 3/4: Huruf pertamanya berada di Baris ${remainingWord.row + 1}, Kolom ${remainingWord.col + 1}.`
        : `Hint 3/4: Its first letter is in Row ${remainingWord.row + 1}, Column ${remainingWord.col + 1}.`;
    }
    return lang === 'id'
      ? `Bantuan 4/4: Kotak awal kata "${remainingWord.word}" ditandai bingkai biru pada papan.`
      : `Hint 4/4: The starting square for "${remainingWord.word}" is highlighted on the board.`;
  }, [hintTier, lang, remainingWord]);

  return (
    <div className="max-w-4xl mx-auto py-2">
      {/* Top Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-[#232732]">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#161A22]">
          {THEMES.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => resetPuzzle(idx)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                themeIdx === idx
                  ? 'bg-white dark:bg-[#232938] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {lang === 'id' ? item.labelId : item.labelEn}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={allSolved}
            onClick={() => setHintTier((t) => Math.min(4, t + 1))}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-[#2A3040] text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-[#1B202C] disabled:opacity-40 cursor-pointer whitespace-nowrap shrink-0"
          >
            <HelpCircle className="w-4 h-4" />
            <span>
              {lang === 'id' ? `Bantuan Bertahap (${hintTier}/4)` : `Step Hint (${hintTier}/4)`}
            </span>
          </button>
          <button
            type="button"
            onClick={() => resetPuzzle()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-[#2A3040] text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-[#1B202C] cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lang === 'id' ? 'Acak Papan' : 'Shuffle'}</span>
          </button>
        </div>
      </div>

      {hintText && (
        <div className="mt-4 px-4 py-3 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/60 text-sm text-blue-950 dark:text-blue-200">
          {hintText}
        </div>
      )}

      <div className="mt-5 grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-6 items-start">
        {/* Large-Type High-Contrast Grid (responsive mobile fit + senior accessibility) */}
        <div className="p-3 sm:p-5 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732]">
          <div
            className="grid gap-1 sm:gap-1.5 mx-auto w-full max-w-[440px]"
            style={{ gridTemplateColumns: `repeat(${puzzle.size}, minmax(0, 1fr))` }}
          >
            {puzzle.grid.map((row, r) =>
              row.map((ch, c) => {
                const key = `${r}-${c}`;
                const isFound = foundCellSet.has(key);
                const isSelected = startCell?.[0] === r && startCell?.[1] === c;
                const isHintStart =
                  hintTier >= 4 && remainingWord && remainingWord.row === r && remainingWord.col === c;

                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleCellClick(r, c)}
                    aria-label={`Row ${r + 1} Column ${c + 1} letter ${ch}`}
                    className={`aspect-square w-full rounded-lg border font-display text-sm sm:text-xl font-bold flex items-center justify-center transition-colors cursor-pointer select-none ${
                      isSelected
                        ? 'bg-blue-600 text-white border-blue-600'
                        : isFound
                        ? 'bg-emerald-600/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/50'
                        : isHintStart
                        ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-900 dark:text-amber-200 border-amber-500 ring-2 ring-amber-400'
                        : 'bg-[#FAFAFA] dark:bg-[#181C26] text-slate-900 dark:text-slate-100 border-slate-200 dark:border-[#2A3040] hover:border-blue-500'
                    }`}
                  >
                    {ch}
                  </button>
                );
              })
            )}
          </div>
          <p className="mt-4 text-xs sm:text-sm text-slate-600 dark:text-slate-400 text-center">
            {feedback ||
              (lang === 'id'
                ? 'Cara main santai: Klik huruf PERTAMA lalu klik huruf TERAKHIR dari kata yang Anda temukan. Tanpa batas waktu.'
                : 'Relaxed play: Click the FIRST letter then the LAST letter of a word you spot. No timer pressure.')}
          </p>
        </div>

        {/* Word Target Checklist */}
        <aside className="p-5 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732]">
          <div className="flex items-baseline justify-between">
            <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
              {lang === 'id' ? 'Daftar Kata' : 'Word List'}
            </h3>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {foundWords.length} / {puzzle.placed.length}
            </span>
          </div>

          <ul className="mt-4 space-y-2">
            {puzzle.placed.map((item) => {
              const done = foundWords.includes(item.word);
              return (
                <li
                  key={item.word}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-lg border text-sm font-semibold ${
                    done
                      ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/50 text-emerald-800 dark:text-emerald-300 line-through'
                      : 'bg-[#FAFAFA] dark:bg-[#171B24] border-slate-200 dark:border-[#252B39] text-slate-900 dark:text-slate-100'
                  }`}
                >
                  <span className="tracking-wider font-mono">{item.word}</span>
                  {done && <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />}
                </li>
              );
            })}
          </ul>

          {allSolved && (
            <div className="mt-5 pt-4 border-t border-slate-200 dark:border-[#232732]">
              <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                {lang === 'id' ? 'Semua kata berhasil ditemukan!' : 'All words found!'}
              </p>
              <button
                type="button"
                data-start="true"
                onClick={() => resetPuzzle((themeIdx + 1) % THEMES.length)}
                className="mt-3 w-full py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
              >
                {lang === 'id' ? 'Tema Berikutnya' : 'Next Theme'}
              </button>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

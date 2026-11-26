import { useEffect, useMemo, useRef, useState } from 'react';
import { Lightbulb, RotateCcw, Trophy } from 'lucide-react';
import type { Language } from '../../types/games';
import { CROSSWORD_PUZZLES, type CrosswordClue } from '../../utils/classicGameEngines';
import { soundEngine } from '../../utils/soundEngine';

interface TtsMiniGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

function createEmptyLetters(grid: string[]): string[][] {
  return grid.map((row) => row.split('').map((ch) => (ch === '#' ? '#' : '')));
}

export function TtsMiniGame({ lang, onScoreSubmit }: TtsMiniGameProps) {
  const [puzzleIdx, setPuzzleIdx] = useState(0);
  const puzzle = CROSSWORD_PUZZLES[puzzleIdx];

  const [letters, setLetters] = useState<string[][]>(() => createEmptyLetters(puzzle.grid));
  const [cursor, setCursor] = useState<[number, number]>([0, 0]);
  const [direction, setDirection] = useState<'across' | 'down'>('across');
  const [hintsUsed, setHintsUsed] = useState(0);
  const [solved, setSolved] = useState(false);
  const submittedRef = useRef(false);

  const cellNumbers = useMemo(() => {
    const map = new Map<string, number>();
    for (const clue of puzzle.clues) {
      map.set(`${clue.row},${clue.col}`, clue.number);
    }
    return map;
  }, [puzzle]);

  const activeClue: CrosswordClue | undefined = useMemo(() => {
    const [r, c] = cursor;
    const findInDir = (dir: 'across' | 'down') =>
      puzzle.clues.find((cl) => {
        if (cl.direction !== dir) return false;
        if (dir === 'across') {
          return cl.row === r && c >= cl.col && c < cl.col + cl.answer.length;
        }
        return cl.col === c && r >= cl.row && r < cl.row + cl.answer.length;
      });
    return findInDir(direction) || findInDir(direction === 'across' ? 'down' : 'across');
  }, [cursor, direction, puzzle.clues]);

  const activeCells = useMemo(() => {
    const set = new Set<string>();
    if (!activeClue) return set;
    for (let i = 0; i < activeClue.answer.length; i += 1) {
      const r = activeClue.direction === 'across' ? activeClue.row : activeClue.row + i;
      const c = activeClue.direction === 'across' ? activeClue.col + i : activeClue.col;
      set.add(`${r},${c}`);
    }
    return set;
  }, [activeClue]);

  useEffect(() => {
    document.body.dataset.state = solved ? 'won' : 'playing';
    return () => {
      delete document.body.dataset.state;
    };
  }, [solved]);

  const checkSolved = (nextLetters: string[][], totalHints: number) => {
    for (let r = 0; r < puzzle.grid.length; r += 1) {
      for (let c = 0; c < puzzle.grid[r].length; c += 1) {
        const expected = puzzle.grid[r][c];
        if (expected !== '#' && nextLetters[r][c] !== expected) {
          return false;
        }
      }
    }
    setSolved(true);
    soundEngine.playSuccess();
    if (!submittedRef.current) {
      submittedRef.current = true;
      const score = Math.max(300, 1000 - totalHints * 75);
      onScoreSubmit(score, lang === 'id' ? puzzle.titleId : puzzle.titleEn);
    }
    return true;
  };

  const advanceCursor = (r: number, c: number, dir: 'across' | 'down', step: 1 | -1) => {
    const nr = dir === 'down' ? r + step : r;
    const nc = dir === 'across' ? c + step : c;
    if (
      nr >= 0 &&
      nr < puzzle.grid.length &&
      nc >= 0 &&
      nc < puzzle.grid[0].length &&
      puzzle.grid[nr][nc] !== '#'
    ) {
      setCursor([nr, nc]);
    }
  };

  const inputChar = (char: string) => {
    if (solved) return;
    const [r, c] = cursor;
    if (puzzle.grid[r][c] === '#') return;
    const effectiveDir = activeClue?.direction ?? direction;

    const next = letters.map((row) => [...row]);
    if (char === 'BACKSPACE') {
      if (next[r][c]) {
        next[r][c] = '';
        setLetters(next);
      } else {
        advanceCursor(r, c, effectiveDir, -1);
      }
      soundEngine.playClick();
      return;
    }

    const upper = char.toUpperCase();
    if (!/^[A-Z]$/.test(upper)) return;

    next[r][c] = upper;
    setLetters(next);
    soundEngine.playClick();
    if (!checkSolved(next, hintsUsed)) {
      advanceCursor(r, c, effectiveDir, 1);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (solved) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'Backspace') {
        e.preventDefault();
        inputChar('BACKSPACE');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setDirection('across');
        advanceCursor(cursor[0], cursor[1], 'across', 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setDirection('across');
        advanceCursor(cursor[0], cursor[1], 'across', -1);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setDirection('down');
        advanceCursor(cursor[0], cursor[1], 'down', 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setDirection('down');
        advanceCursor(cursor[0], cursor[1], 'down', -1);
      } else if (/^[a-zA-Z]$/.test(e.key)) {
        e.preventDefault();
        inputChar(e.key);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cursor, direction, letters, solved, hintsUsed]);

  const handleCellClick = (r: number, c: number) => {
    if (puzzle.grid[r][c] === '#') return;
    soundEngine.playClick();
    const hasAcross = puzzle.clues.some(
      (cl) => cl.direction === 'across' && cl.row === r && c >= cl.col && c < cl.col + cl.answer.length,
    );
    const hasDown = puzzle.clues.some(
      (cl) => cl.direction === 'down' && cl.col === c && r >= cl.row && r < cl.row + cl.answer.length,
    );
    if (cursor[0] === r && cursor[1] === c) {
      if (hasAcross && hasDown) {
        setDirection((prev) => (prev === 'across' ? 'down' : 'across'));
      }
    } else {
      setCursor([r, c]);
      if (direction === 'across' && !hasAcross && hasDown) {
        setDirection('down');
      } else if (direction === 'down' && !hasDown && hasAcross) {
        setDirection('across');
      }
    }
  };

  const handleRevealOneLetter = () => {
    if (solved) return;
    const [cr, cc] = cursor;
    let target: [number, number] | null = null;
    if (puzzle.grid[cr][cc] !== '#' && letters[cr][cc] !== puzzle.grid[cr][cc]) {
      target = [cr, cc];
    } else {
      for (let r = 0; r < puzzle.grid.length && !target; r += 1) {
        for (let c = 0; c < puzzle.grid[r].length && !target; c += 1) {
          if (puzzle.grid[r][c] !== '#' && letters[r][c] !== puzzle.grid[r][c]) {
            target = [r, c];
          }
        }
      }
    }
    if (!target) return;
    const [tr, tc] = target;
    const next = letters.map((row) => [...row]);
    next[tr][tc] = puzzle.grid[tr][tc];
    const nextHints = hintsUsed + 1;
    setLetters(next);
    setHintsUsed(nextHints);
    setCursor([tr, tc]);
    soundEngine.playPickup();
    checkSolved(next, nextHints);
  };

  const loadEdition = (nextIdx: number) => {
    const nextPuzzle = CROSSWORD_PUZZLES[nextIdx];
    setPuzzleIdx(nextIdx);
    setLetters(createEmptyLetters(nextPuzzle.grid));
    setCursor([0, 0]);
    setDirection('across');
    setHintsUsed(0);
    setSolved(false);
    submittedRef.current = false;
    soundEngine.playClick();
  };

  const acrossClues = puzzle.clues.filter((c) => c.direction === 'across');
  const downClues = puzzle.clues.filter((c) => c.direction === 'down');

  return (
    <div className="max-w-4xl mx-auto p-3.5 sm:p-6 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732]">
      {/* Edition Selector & Tools */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex flex-wrap gap-2">
          {CROSSWORD_PUZZLES.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => loadEdition(idx)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                idx === puzzleIdx
                  ? 'bg-blue-600 border-blue-600 text-white'
                  : 'border-slate-200 dark:border-[#2A3040] text-slate-700 dark:text-slate-300'
              }`}
            >
              {lang === 'id' ? item.titleId : item.titleEn}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRevealOneLetter}
            disabled={solved}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-200 text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            <Lightbulb className="w-3.5 h-3.5" />
            <span>{lang === 'id' ? 'Buka 1 Huruf' : 'Reveal 1 Letter'}</span>
          </button>
          <button
            type="button"
            onClick={() => loadEdition(puzzleIdx)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lang === 'id' ? 'Ulangi' : 'Reset'}</span>
          </button>
        </div>
      </div>

      {/* Active Clue Strip */}
      {activeClue && !solved && (
        <div className="mb-4 px-4 py-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/60 text-xs sm:text-sm text-blue-950 dark:text-blue-200">
          <strong className="font-mono mr-2">
            {activeClue.number}{' '}
            {activeClue.direction === 'across'
              ? lang === 'id'
                ? 'Mendatar'
                : 'Across'
              : lang === 'id'
                ? 'Menurun'
                : 'Down'}
            :
          </strong>
          <span>{lang === 'id' ? activeClue.clueId : activeClue.clueEn}</span>
        </div>
      )}

      {solved && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 text-emerald-950 dark:text-emerald-200 flex flex-wrap items-center justify-between gap-2 text-sm font-semibold">
          <span className="inline-flex items-center gap-2">
            <Trophy className="w-4 h-4" />
            <span>
              {lang === 'id'
                ? 'Hebat! Seluruh Teka-Teki Silang berhasil diselesaikan.'
                : 'Well done! Crossword completely solved.'}
            </span>
          </span>
          <button
            type="button"
            onClick={() => loadEdition((puzzleIdx + 1) % CROSSWORD_PUZZLES.length)}
            className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
          >
            {lang === 'id' ? 'Edisi Berikutnya' : 'Next Edition'}
          </button>
        </div>
      )}

      {/* Main Split: Grid + Clues */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6">
          <div className="grid grid-cols-7 gap-1 max-w-[380px] mx-auto select-none">
            {puzzle.grid.map((rowStr, r) =>
              rowStr.split('').map((expected, c) => {
                if (expected === '#') {
                  return (
                    <div
                      key={`${r}-${c}`}
                      className="aspect-square rounded-md bg-slate-900 dark:bg-[#080A0E]"
                    />
                  );
                }
                const isSelected = cursor[0] === r && cursor[1] === c;
                const isWordCell = activeCells.has(`${r},${c}`);
                const num = cellNumbers.get(`${r},${c}`);
                const val = letters[r][c];
                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    onClick={() => handleCellClick(r, c)}
                    className={`aspect-square rounded-md border-2 relative flex items-center justify-center font-mono text-lg sm:text-xl font-bold cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-blue-600 border-blue-700 text-white'
                        : isWordCell
                          ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-300 dark:border-blue-700 text-slate-900 dark:text-white'
                          : 'bg-white dark:bg-[#171B24] border-slate-300 dark:border-[#2A3040] text-slate-900 dark:text-white'
                    }`}
                  >
                    {num !== undefined && (
                      <span
                        className={`absolute top-0.5 left-1 text-[9px] font-mono leading-none ${
                          isSelected ? 'text-blue-100' : 'text-slate-400'
                        }`}
                      >
                        {num}
                      </span>
                    )}
                    {val}
                  </button>
                );
              }),
            )}
          </div>

          {/* Touch-friendly Mini Keyboard */}
          <div className="mt-4 flex flex-wrap justify-center gap-1">
            {'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((letter) => (
              <button
                key={letter}
                type="button"
                onClick={() => inputChar(letter)}
                className="w-[30px] sm:w-8 h-9 rounded-md border border-slate-200 dark:border-[#2A3040] bg-slate-50 dark:bg-[#171B24] hover:border-blue-500 font-mono text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer"
              >
                {letter}
              </button>
            ))}
            <button
              type="button"
              aria-label="Backspace"
              onClick={() => inputChar('BACKSPACE')}
              className="px-2.5 h-9 rounded-md border border-rose-300 dark:border-rose-800/60 bg-rose-50 dark:bg-rose-950/30 font-mono text-xs font-bold text-rose-700 dark:text-rose-300 cursor-pointer"
            >
              ⌫
            </button>
          </div>
        </div>

        {/* Clues List */}
        <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0D1016] border border-slate-200 dark:border-[#232732]">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              {lang === 'id' ? 'Mendatar' : 'Across'}
            </h3>
            <ul className="space-y-1.5">
              {acrossClues.map((cl) => (
                <li key={`a-${cl.number}`}>
                  <button
                    type="button"
                    onClick={() => {
                      setCursor([cl.row, cl.col]);
                      setDirection('across');
                      soundEngine.playClick();
                    }}
                    className={`w-full text-left text-xs sm:text-sm px-2 py-1.5 rounded-lg cursor-pointer transition-colors ${
                      activeClue?.number === cl.number && activeClue?.direction === 'across'
                        ? 'bg-blue-600 text-white font-semibold'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-[#1B202C]'
                    }`}
                  >
                    <span className="font-mono font-bold mr-1.5">{cl.number}.</span>
                    {lang === 'id' ? cl.clueId : cl.clueEn}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0D1016] border border-slate-200 dark:border-[#232732]">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              {lang === 'id' ? 'Menurun' : 'Down'}
            </h3>
            <ul className="space-y-1.5">
              {downClues.map((cl) => (
                <li key={`d-${cl.number}`}>
                  <button
                    type="button"
                    onClick={() => {
                      setCursor([cl.row, cl.col]);
                      setDirection('down');
                      soundEngine.playClick();
                    }}
                    className={`w-full text-left text-xs sm:text-sm px-2 py-1.5 rounded-lg cursor-pointer transition-colors ${
                      activeClue?.number === cl.number && activeClue?.direction === 'down'
                        ? 'bg-blue-600 text-white font-semibold'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-[#1B202C]'
                    }`}
                  >
                    <span className="font-mono font-bold mr-1.5">{cl.number}.</span>
                    {lang === 'id' ? cl.clueId : cl.clueEn}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

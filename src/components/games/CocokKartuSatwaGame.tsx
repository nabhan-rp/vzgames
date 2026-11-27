import { useMemo, useRef, useState } from 'react';
import { RotateCcw, Sparkles } from 'lucide-react';
import type { Language } from '../../types/games';
import {
  ANIMAL_SPECIES,
  createAnimalMemoryDeck,
  type MemoryCardItem,
} from '../../utils/newArcadeEngines';

interface CocokKartuSatwaGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

type DeckLevel = 'easy' | 'medium' | 'hard';

const LEVEL_PAIRS: Record<DeckLevel, { pairs: number; cols: string; labelId: string; labelEn: string }> = {
  easy: { pairs: 6, cols: 'grid-cols-4', labelId: 'Santai (3×4)', labelEn: 'Easy (3×4)' },
  medium: { pairs: 8, cols: 'grid-cols-4', labelId: 'Seru (4×4)', labelEn: 'Medium (4×4)' },
  hard: { pairs: 10, cols: 'grid-cols-4 sm:grid-cols-5', labelId: 'Ahli (4×5)', labelEn: 'Expert (4×5)' },
};

export function CocokKartuSatwaGame({ lang, onScoreSubmit }: CocokKartuSatwaGameProps) {
  const [level, setLevel] = useState<DeckLevel>('easy');
  const [cards, setCards] = useState<MemoryCardItem[]>(() => createAnimalMemoryDeck(6, 2026));
  const [flippedIds, setFlippedIds] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);
  const [factBanner, setFactBanner] = useState<string | null>(null);
  const scoreSentRef = useRef(false);

  const matchedCount = useMemo(() => cards.filter((c) => c.matched).length / 2, [cards]);
  const totalPairs = LEVEL_PAIRS[level].pairs;
  const isWon = matchedCount === totalPairs;

  const startDeck = (nextLevel: DeckLevel) => {
    setLevel(nextLevel);
    scoreSentRef.current = false;
    setCards(createAnimalMemoryDeck(LEVEL_PAIRS[nextLevel].pairs, Date.now()));
    setFlippedIds([]);
    setMoves(0);
    setLocked(false);
    setFactBanner(null);
  };

  const handleCardTap = (card: MemoryCardItem) => {
    if (locked || card.matched || flippedIds.includes(card.id)) return;
    const nextFlipped = [...flippedIds, card.id];
    setFlippedIds(nextFlipped);

    if (nextFlipped.length === 2) {
      setMoves((m) => m + 1);
      const first = cards.find((c) => c.id === nextFlipped[0]);
      if (first && first.speciesKey === card.speciesKey) {
        const nextCards = cards.map((c) =>
          c.speciesKey === card.speciesKey ? { ...c, matched: true } : c
        );
        setCards(nextCards);
        setFlippedIds([]);

        const species = ANIMAL_SPECIES.find((sp) => sp.key === card.speciesKey);
        if (species) {
          setFactBanner(
            lang === 'id'
              ? `${species.emoji} ${species.nameId}: ${species.factId}`
              : `${species.emoji} ${species.nameEn}: ${species.factEn}`
          );
        }

        const nowMatched = nextCards.filter((c) => c.matched).length / 2;
        if (nowMatched === totalPairs && !scoreSentRef.current) {
          scoreSentRef.current = true;
          const finalScore = Math.max(250, totalPairs * 180 - moves * 18);
          onScoreSubmit(
            finalScore,
            lang === 'id' ? `${totalPairs} pasang · ${moves + 1} langkah` : `${totalPairs} pairs · ${moves + 1} flips`
          );
        }
      } else {
        setLocked(true);
        window.setTimeout(() => {
          setFlippedIds([]);
          setLocked(false);
        }, 720);
      }
    }
  };

  return (
    <div className="max-w-2xl mx-auto rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] p-4 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#191E2A]">
          {(['easy', 'medium', 'hard'] as DeckLevel[]).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => startDeck(lvl)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                level === lvl
                  ? 'bg-white dark:bg-[#272E40] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {lang === 'id' ? LEVEL_PAIRS[lvl].labelId : LEVEL_PAIRS[lvl].labelEn}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums">
            {matchedCount}/{totalPairs} · {moves} {lang === 'id' ? 'langkah' : 'moves'}
          </span>
          <button
            type="button"
            onClick={() => startDeck(level)}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#181C26] text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lang === 'id' ? 'Acak' : 'Reset'}</span>
          </button>
        </div>
      </div>

      {factBanner && (
        <div className="px-4 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/60 text-xs sm:text-sm text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
          <Sparkles className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span>{factBanner}</span>
        </div>
      )}

      <div className={`grid ${LEVEL_PAIRS[level].cols} gap-2.5 sm:gap-3`}>
        {cards.map((card) => {
          const isOpen = card.matched || flippedIds.includes(card.id);
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => handleCardTap(card)}
              aria-label={isOpen ? (lang === 'id' ? card.nameId : card.nameEn) : 'Hidden wildlife card'}
              className={`min-h-[82px] sm:min-h-[96px] rounded-xl border-2 flex flex-col items-center justify-center p-2 transition-all cursor-pointer select-none ${
                card.matched
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 dark:border-emerald-700'
                  : isOpen
                  ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-500'
                  : 'bg-slate-100 dark:bg-[#1B202E] border-slate-200 dark:border-[#2A3142] hover:border-blue-400'
              }`}
            >
              {isOpen ? (
                <>
                  <span className="text-3xl leading-none">{card.emoji}</span>
                  <span className="mt-1.5 text-[11px] font-semibold text-slate-800 dark:text-slate-100 truncate max-w-full">
                    {lang === 'id' ? card.nameId : card.nameEn}
                  </span>
                </>
              ) : (
                <span className="font-display text-xl font-bold text-slate-400 dark:text-slate-500">
                  ?
                </span>
              )}
            </button>
          );
        })}
      </div>

      {isWon && (
        <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-950/35 border border-blue-200 dark:border-blue-800/60 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-semibold text-blue-900 dark:text-blue-200">
            {lang === 'id'
              ? `Semua ${totalPairs} pasang satwa Nusantara ditemukan dalam ${moves} langkah!`
              : `All ${totalPairs} Nusantara wildlife pairs matched in ${moves} moves!`}
          </p>
          <button
            type="button"
            onClick={() => startDeck(level)}
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
          >
            {lang === 'id' ? 'Main Lagi' : 'Play Again'}
          </button>
        </div>
      )}
    </div>
  );
}

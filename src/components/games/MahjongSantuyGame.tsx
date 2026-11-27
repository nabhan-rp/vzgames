import { useMemo, useRef, useState } from 'react';
import { Lightbulb, RotateCcw, Shuffle, Undo2 } from 'lucide-react';
import type { Language } from '../../types/games';
import {
  createMahjongBoard,
  findMahjongHint,
  isMahjongTileFree,
  shuffleMahjongRemaining,
  type MahjongTile,
} from '../../utils/newArcadeEngines';

interface MahjongSantuyGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

export function MahjongSantuyGame({ lang, onScoreSubmit }: MahjongSantuyGameProps) {
  const [tiles, setTiles] = useState<MahjongTile[]>(() => createMahjongBoard(20261126));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hintIds, setHintIds] = useState<[string, string] | null>(null);
  const [history, setHistory] = useState<[string, string][]>([]);
  const [shufflesUsed, setShufflesUsed] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const scoreSentRef = useRef(false);

  const remainingTiles = useMemo(() => tiles.filter((t) => !t.removed), [tiles]);
  const pairsMatched = (tiles.length - remainingTiles.length) / 2;
  const totalPairs = tiles.length / 2;
  const isWon = remainingTiles.length === 0;
  const hasAvailableMatch = useMemo(() => findMahjongHint(tiles) !== null, [tiles]);

  const startNewBoard = () => {
    scoreSentRef.current = false;
    setTiles(createMahjongBoard(Date.now()));
    setSelectedId(null);
    setHintIds(null);
    setHistory([]);
    setShufflesUsed(0);
    setHintsUsed(0);
  };

  const handleTileClick = (tile: MahjongTile) => {
    if (!isMahjongTileFree(tiles, tile)) return;
    setHintIds(null);

    if (selectedId === tile.id) {
      setSelectedId(null);
      return;
    }

    if (!selectedId) {
      setSelectedId(tile.id);
      return;
    }

    const first = tiles.find((t) => t.id === selectedId);
    if (first && first.symbol === tile.symbol) {
      const nextTiles = tiles.map((t) =>
        t.id === first.id || t.id === tile.id ? { ...t, removed: true } : t
      );
      setTiles(nextTiles);
      setHistory((prev) => [...prev, [first.id, tile.id]]);
      setSelectedId(null);

      const leftCount = nextTiles.filter((t) => !t.removed).length;
      if (leftCount === 0 && !scoreSentRef.current) {
        scoreSentRef.current = true;
        const finalScore = Math.max(400, 2400 - hintsUsed * 120 - shufflesUsed * 150);
        onScoreSubmit(
          finalScore,
          lang === 'id' ? '24 pasang selesai' : '24 pairs cleared'
        );
      }
    } else {
      setSelectedId(tile.id);
    }
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const [idA, idB] = history[history.length - 1];
    setTiles((prev) =>
      prev.map((t) => (t.id === idA || t.id === idB ? { ...t, removed: false } : t))
    );
    setHistory((prev) => prev.slice(0, -1));
    setSelectedId(null);
    setHintIds(null);
  };

  const handleHint = () => {
    const pair = findMahjongHint(tiles);
    if (pair) {
      setHintIds(pair);
      setHintsUsed((c) => c + 1);
    }
  };

  const handleShuffle = () => {
    setTiles((prev) => shuffleMahjongRemaining(prev, Date.now()));
    setShufflesUsed((c) => c + 1);
    setSelectedId(null);
    setHintIds(null);
  };

  // Sort ascending by z -> y -> x so higher layers cleanly paint above lower ones
  const orderedTiles = useMemo(
    () =>
      [...tiles].sort((a, b) => a.z - b.z || a.y - b.y || a.x - b.x),
    [tiles]
  );

  return (
    <div className="max-w-4xl mx-auto rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] p-4 sm:p-6 space-y-5">
      {/* Control Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4 text-xs sm:text-sm">
          <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
            {pairsMatched} / {totalPairs} {lang === 'id' ? 'Pasang' : 'Pairs'}
          </span>
          <span className="text-slate-500 dark:text-slate-400">
            {lang === 'id'
              ? 'Pilih 2 ubin identik yang sisi kiri atau kanannya bebas'
              : 'Match 2 identical tiles with a free left or right side'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleHint}
            disabled={isWon || !hasAvailableMatch}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#181C26] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-amber-500 disabled:opacity-40 cursor-pointer"
          >
            <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
            <span>{lang === 'id' ? 'Petunjuk' : 'Hint'}</span>
          </button>
          <button
            type="button"
            onClick={handleUndo}
            disabled={history.length === 0}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#181C26] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 disabled:opacity-40 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span>Undo</span>
          </button>
          <button
            type="button"
            onClick={handleShuffle}
            disabled={isWon}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#181C26] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-emerald-500 disabled:opacity-40 cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>{lang === 'id' ? 'Acak Ulang' : 'Shuffle'}</span>
          </button>
          <button
            type="button"
            onClick={startNewBoard}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-blue-600 text-white text-xs font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lang === 'id' ? 'Papan Baru' : 'New Board'}</span>
          </button>
        </div>
      </div>

      {!isWon && !hasAvailableMatch && (
        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-300 dark:border-amber-700/60 flex items-center justify-between gap-3 text-xs text-amber-900 dark:text-amber-200">
          <span>
            {lang === 'id'
              ? 'Tidak ada pasangan bebas tersisa. Klik Acak Ulang untuk menata ulang ubin yang tersisa.'
              : 'No free pairs left. Tap Shuffle to rearrange the remaining tiles.'}
          </span>
          <button
            type="button"
            onClick={handleShuffle}
            className="px-3 py-1.5 rounded-lg bg-amber-600 text-white font-semibold cursor-pointer shrink-0"
          >
            {lang === 'id' ? 'Acak Sekarang' : 'Shuffle Now'}
          </button>
        </div>
      )}

      {/* 3-Layer Mahjong Stage */}
      {isWon ? (
        <div className="py-12 px-6 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 text-center space-y-3">
          <h3 className="font-display text-2xl font-bold text-emerald-900 dark:text-emerald-200">
            {lang === 'id' ? 'Semua 48 Ubin Berhasil Dibersihkan!' : 'All 48 Tiles Cleared!'}
          </h3>
          <p className="text-sm text-emerald-800 dark:text-emerald-300">
            {lang === 'id'
              ? 'Permainan santai selesai dengan fokus sempurna.'
              : 'Relaxing solitaire board completed cleanly.'}
          </p>
          <button
            type="button"
            onClick={startNewBoard}
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
          >
            {lang === 'id' ? 'Main Papan Baru' : 'Play Another Board'}
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto pb-2">
          <div
            className="relative mx-auto rounded-2xl bg-emerald-950/90 dark:bg-[#0D1714] border border-emerald-800/70"
            style={{ width: 640, height: 370 }}
          >
            {orderedTiles.map((tile) => {
              if (tile.removed) return null;
              const free = isMahjongTileFree(tiles, tile);
              const isSelected = selectedId === tile.id;
              const isHinted = hintIds !== null && (hintIds[0] === tile.id || hintIds[1] === tile.id);
              const leftPx = 36 + tile.x * 70 - tile.z * 6;
              const topPx = 30 + tile.y * 78 - tile.z * 6;

              return (
                <button
                  key={tile.id}
                  type="button"
                  disabled={!free}
                  onClick={() => handleTileClick(tile)}
                  aria-label={`${lang === 'id' ? tile.labelId : tile.labelEn} (${free ? 'free' : 'locked'})`}
                  style={{
                    left: leftPx,
                    top: topPx,
                    zIndex: tile.z * 20 + tile.y + 1,
                    width: 64,
                    height: 74,
                  }}
                  className={`absolute rounded-xl border-b-4 border-r-4 flex flex-col items-center justify-center transition-all select-none ${
                    isSelected
                      ? 'bg-blue-50 dark:bg-blue-950 border-blue-600 ring-2 ring-blue-400 -translate-y-1 cursor-pointer'
                      : isHinted
                      ? 'bg-amber-50 dark:bg-amber-950 border-amber-500 ring-2 ring-amber-400 cursor-pointer'
                      : free
                      ? 'bg-[#FFFDF7] dark:bg-[#1E2430] border-slate-300 dark:border-slate-700 hover:-translate-y-0.5 cursor-pointer shadow-md'
                      : 'bg-slate-200/80 dark:bg-[#131720] border-slate-400/60 dark:border-slate-800 opacity-65 cursor-not-allowed'
                  }`}
                >
                  <span className="text-2xl leading-none">{tile.symbol}</span>
                  <span className={`mt-1 text-[10px] font-semibold truncate max-w-[54px] ${tile.tint}`}>
                    {lang === 'id' ? tile.labelId : tile.labelEn}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

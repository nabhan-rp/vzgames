import { useEffect, useRef, useState } from 'react';
import { RotateCcw, Sparkles, Trophy, Undo2 } from 'lucide-react';
import type { Language } from '../../types/games';
import {
  canPlaceOnFoundation,
  canPlaceOnTableau,
  dealSolitaire,
  isRedSuit,
  isSolitaireWon,
  type CardSuit,
  type SolitaireCard,
  type SolitaireState,
} from '../../utils/classicGameEngines';
import { soundEngine } from '../../utils/soundEngine';

interface SolitaireSantaiGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

type Selection =
  | { source: 'waste' }
  | { source: 'tableau'; col: number; index: number }
  | null;

const SUIT_GLYPH: Record<CardSuit, string> = {
  spades: '♠',
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
};

function formatRank(rank: number): string {
  if (rank === 1) return 'A';
  if (rank === 11) return 'J';
  if (rank === 12) return 'Q';
  if (rank === 13) return 'K';
  return String(rank);
}

function cloneState(s: SolitaireState): SolitaireState {
  return {
    stock: s.stock.map((c) => ({ ...c })),
    waste: s.waste.map((c) => ({ ...c })),
    foundations: s.foundations.map((pile) => pile.map((c) => ({ ...c }))),
    tableau: s.tableau.map((col) => col.map((c) => ({ ...c }))),
  };
}

export function SolitaireSantaiGame({ lang, onScoreSubmit }: SolitaireSantaiGameProps) {
  const [state, setState] = useState<SolitaireState>(() => dealSolitaire());
  const [history, setHistory] = useState<SolitaireState[]>([]);
  const [selected, setSelected] = useState<Selection>(null);
  const [moves, setMoves] = useState(0);
  const [won, setWon] = useState(false);
  const submittedRef = useRef(false);

  useEffect(() => {
    document.body.dataset.state = won ? 'won' : 'playing';
    return () => {
      delete document.body.dataset.state;
    };
  }, [won]);

  const commitState = (next: SolitaireState) => {
    setHistory((prev) => [...prev.slice(-24), cloneState(state)]);
    setState(next);
    setMoves((m) => m + 1);
    setSelected(null);

    if (isSolitaireWon(next.foundations)) {
      setWon(true);
      soundEngine.playSuccess();
      if (!submittedRef.current) {
        submittedRef.current = true;
        const score = Math.max(400, 1800 - moves * 6);
        onScoreSubmit(score, lang === 'id' ? `${moves + 1} Langkah` : `${moves + 1} Moves`);
      }
    }
  };

  const handleDrawStock = () => {
    if (won) return;
    const next = cloneState(state);
    if (next.stock.length > 0) {
      const card = next.stock.pop()!;
      card.faceUp = true;
      next.waste.push(card);
      soundEngine.playClick();
      commitState(next);
    } else if (next.waste.length > 0) {
      next.stock = next.waste.reverse().map((c) => ({ ...c, faceUp: false }));
      next.waste = [];
      soundEngine.playClick();
      commitState(next);
    }
  };

  const tryAutoMoveToFoundation = (source: 'waste' | { col: number; index: number }): boolean => {
    const next = cloneState(state);
    let card: SolitaireCard | undefined;
    if (source === 'waste') {
      card = next.waste[next.waste.length - 1];
    } else {
      const colCards = next.tableau[source.col];
      if (source.index !== colCards.length - 1) return false;
      card = colCards[source.index];
    }
    if (!card || !card.faceUp) return false;

    const targetIdx = next.foundations.findIndex((pile) => canPlaceOnFoundation(card!, pile));
    if (targetIdx === -1) return false;

    if (source === 'waste') {
      next.waste.pop();
    } else {
      next.tableau[source.col].pop();
      const remaining = next.tableau[source.col];
      if (remaining.length > 0) remaining[remaining.length - 1].faceUp = true;
    }
    next.foundations[targetIdx].push(card);
    soundEngine.playPickup();
    commitState(next);
    return true;
  };

  const handleFoundationClick = (fIdx: number) => {
    if (won || !selected) return;
    const next = cloneState(state);
    let card: SolitaireCard | undefined;

    if (selected.source === 'waste') {
      card = next.waste[next.waste.length - 1];
    } else {
      const col = next.tableau[selected.col];
      if (selected.index !== col.length - 1) {
        setSelected(null);
        return;
      }
      card = col[selected.index];
    }

    if (!card || !canPlaceOnFoundation(card, next.foundations[fIdx])) {
      soundEngine.playHit();
      setSelected(null);
      return;
    }

    if (selected.source === 'waste') {
      next.waste.pop();
    } else {
      next.tableau[selected.col].pop();
      const rem = next.tableau[selected.col];
      if (rem.length > 0) rem[rem.length - 1].faceUp = true;
    }
    next.foundations[fIdx].push(card);
    soundEngine.playPickup();
    commitState(next);
  };

  const handleTableauClick = (colIdx: number, cardIdx: number | null) => {
    if (won) return;
    const targetCol = state.tableau[colIdx];

    if (selected) {
      // Clicking the same selected card attempts auto-foundation
      if (selected.source === 'tableau' && selected.col === colIdx && selected.index === cardIdx) {
        if (!tryAutoMoveToFoundation({ col: colIdx, index: cardIdx })) {
          setSelected(null);
        }
        return;
      }

      const next = cloneState(state);
      let movingStack: SolitaireCard[] = [];

      if (selected.source === 'waste') {
        const top = next.waste[next.waste.length - 1];
        if (!top) {
          setSelected(null);
          return;
        }
        movingStack = [top];
      } else {
        if (selected.col === colIdx) {
          setSelected(null);
          return;
        }
        movingStack = next.tableau[selected.col].slice(selected.index);
      }

      if (movingStack.length > 0 && canPlaceOnTableau(movingStack[0], next.tableau[colIdx])) {
        if (selected.source === 'waste') {
          next.waste.pop();
        } else {
          next.tableau[selected.col] = next.tableau[selected.col].slice(0, selected.index);
          const rem = next.tableau[selected.col];
          if (rem.length > 0) rem[rem.length - 1].faceUp = true;
        }
        next.tableau[colIdx].push(...movingStack);
        soundEngine.playClick();
        commitState(next);
        return;
      }
    }

    // Otherwise select clicked face-up card
    if (cardIdx !== null && targetCol[cardIdx]?.faceUp) {
      soundEngine.playClick();
      setSelected({ source: 'tableau', col: colIdx, index: cardIdx });
    } else {
      setSelected(null);
    }
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setState(prev);
    setSelected(null);
    setWon(false);
    soundEngine.playClick();
  };

  const handleNewDeal = () => {
    setState(dealSolitaire());
    setHistory([]);
    setSelected(null);
    setMoves(0);
    setWon(false);
    submittedRef.current = false;
    soundEngine.playClick();
  };

  const foundationCount = state.foundations.reduce((sum, pile) => sum + pile.length, 0);
  const maxTableauHeightPx = Math.max(
    320,
    ...state.tableau.map((col) => {
      if (col.length === 0) return 150;
      const lastIdx = col.length - 1;
      let offset = 0;
      for (let i = 0; i < lastIdx; i += 1) {
        offset += col[i].faceUp ? 26 : 12;
      }
      return offset + 175;
    }),
  );

  return (
    <div className="max-w-4xl mx-auto rounded-2xl overflow-hidden border border-emerald-900/70 bg-[#0F5132] text-white shadow-lg">
      {/* Top Bar */}
      <div className="px-4 sm:px-5 py-3 bg-[#0A3D25] border-b border-emerald-800/70 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4 text-xs sm:text-sm">
          <span className="font-mono font-semibold tabular-nums">
            {lang === 'id' ? `Langkah: ${moves}` : `Moves: ${moves}`}
          </span>
          <span className="font-mono font-semibold text-emerald-200 tabular-nums">
            {lang === 'id' ? `Fondasi: ${foundationCount}/52` : `Foundations: ${foundationCount}/52`}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleUndo}
            disabled={history.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-800/80 hover:bg-emerald-700 disabled:opacity-40 text-xs font-semibold cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span>Undo</span>
          </button>
          <button
            type="button"
            onClick={handleNewDeal}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lang === 'id' ? 'Kocok Ulang' : 'New Deal'}</span>
          </button>
        </div>
      </div>

      {/* Felt Play Surface */}
      <div className="p-2 sm:p-5">
        {won && (
          <div className="mb-4 px-4 py-3 rounded-xl bg-amber-400 text-slate-950 flex flex-wrap items-center justify-between gap-2 text-sm font-bold">
            <span className="inline-flex items-center gap-2">
              <Trophy className="w-5 h-5" />
              <span>
                {lang === 'id'
                  ? `Selamat! Semua 52 kartu tersusun rapi dalam ${moves} langkah!`
                  : `Victory! All 52 cards sorted in ${moves} moves!`}
              </span>
            </span>
            <button
              type="button"
              onClick={handleNewDeal}
              className="px-3 py-1.5 rounded-lg bg-slate-950 text-white text-xs font-semibold cursor-pointer"
            >
              {lang === 'id' ? 'Main Lagi' : 'Play Again'}
            </button>
          </div>
        )}

        {/* Top Row: Stock, Waste & 4 Foundations */}
        <div className="grid grid-cols-7 gap-1 sm:gap-3 mb-4 sm:mb-5">
          {/* Stock Pile */}
          <button
            type="button"
            onClick={handleDrawStock}
            className="aspect-[5/7] rounded-lg border-2 border-emerald-400/50 bg-[#0B3B24] hover:bg-[#125B38] flex flex-col items-center justify-center cursor-pointer transition-colors shadow-sm"
            aria-label={lang === 'id' ? 'Ambil kartu dari tumpukan' : 'Draw from stock'}
          >
            {state.stock.length > 0 ? (
              <>
                <span className="text-lg sm:text-xl font-bold text-emerald-200">♠</span>
                <span className="text-[11px] font-mono text-emerald-300 mt-0.5">
                  {state.stock.length}
                </span>
              </>
            ) : (
              <RotateCcw className="w-5 h-5 text-emerald-300" />
            )}
          </button>

          {/* Waste Pile */}
          <div className="aspect-[5/7]">
            {state.waste.length > 0 ? (() => {
              const top = state.waste[state.waste.length - 1];
              const red = isRedSuit(top.suit);
              const isSel = selected?.source === 'waste';
              return (
                <button
                  type="button"
                  onClick={() => {
                    if (isSel) {
                      if (!tryAutoMoveToFoundation('waste')) setSelected(null);
                    } else {
                      soundEngine.playClick();
                      setSelected({ source: 'waste' });
                    }
                  }}
                  onDoubleClick={() => tryAutoMoveToFoundation('waste')}
                  className={`w-full h-full rounded-md sm:rounded-lg bg-white border-2 p-0.5 sm:p-2 flex flex-col justify-between text-left cursor-pointer shadow-md transition-transform ${
                    isSel ? 'border-amber-400 ring-2 ring-amber-300 -translate-y-0.5' : 'border-slate-300'
                  } ${red ? 'text-rose-600' : 'text-slate-900'}`}
                >
                  <span className="font-mono text-[10px] sm:text-sm font-bold leading-none">
                    {formatRank(top.rank)}
                    {SUIT_GLYPH[top.suit]}
                  </span>
                  <span className="text-center text-base sm:text-2xl leading-none">
                    {SUIT_GLYPH[top.suit]}
                  </span>
                  <span className="hidden sm:inline font-mono text-xs sm:text-sm font-bold leading-none self-end">
                    {formatRank(top.rank)}
                  </span>
                </button>
              );
            })() : (
              <div className="w-full h-full rounded-md sm:rounded-lg border-2 border-dashed border-emerald-600/60" />
            )}
          </div>

          <div aria-hidden="true" />

          {/* 4 Foundation Piles */}
          {state.foundations.map((pile, fIdx) => {
            const top = pile[pile.length - 1];
            const red = top ? isRedSuit(top.suit) : false;
            return (
              <button
                key={`f-${fIdx}`}
                type="button"
                onClick={() => handleFoundationClick(fIdx)}
                className={`aspect-[5/7] rounded-md sm:rounded-lg border-2 flex flex-col justify-between p-0.5 sm:p-2 cursor-pointer transition-colors ${
                  top
                    ? `bg-white border-slate-300 shadow-md ${red ? 'text-rose-600' : 'text-slate-900'}`
                    : 'border-emerald-500/60 bg-[#0B3B24]/70 hover:bg-[#125B38] items-center justify-center text-emerald-300/70'
                }`}
              >
                {top ? (
                  <>
                    <span className="font-mono text-[10px] sm:text-sm font-bold leading-none">
                      {formatRank(top.rank)}
                      {SUIT_GLYPH[top.suit]}
                    </span>
                    <span className="text-center text-base sm:text-2xl leading-none">
                      {SUIT_GLYPH[top.suit]}
                    </span>
                    <span className="hidden sm:inline font-mono text-xs sm:text-sm font-bold leading-none self-end">
                      {formatRank(top.rank)}
                    </span>
                  </>
                ) : (
                  <span className="font-mono text-xs sm:text-sm font-bold">A</span>
                )}
              </button>
            );
          })}
        </div>

        {/* 7 Tableau Columns */}
        <div
          className="grid grid-cols-7 gap-1 sm:gap-3"
          style={{ minHeight: `${maxTableauHeightPx}px` }}
        >
          {state.tableau.map((col, colIdx) => (
            <div key={`t-${colIdx}`} className="relative">
              {col.length === 0 ? (
                <button
                  type="button"
                  onClick={() => handleTableauClick(colIdx, null)}
                  className="w-full aspect-[5/7] rounded-md sm:rounded-lg border-2 border-dashed border-emerald-500/50 hover:border-amber-300 text-emerald-300/60 font-mono text-xs sm:text-sm font-bold flex items-center justify-center cursor-pointer"
                >
                  K
                </button>
              ) : (
                col.map((card, cardIdx) => {
                  const red = isRedSuit(card.suit);
                  const isSel =
                    selected?.source === 'tableau' &&
                    selected.col === colIdx &&
                    cardIdx >= selected.index;
                  let topOffset = 0;
                  for (let i = 0; i < cardIdx; i += 1) {
                    topOffset += col[i].faceUp ? 24 : 11;
                  }

                  return (
                    <button
                      key={card.id}
                      type="button"
                      disabled={!card.faceUp}
                      onClick={() => handleTableauClick(colIdx, cardIdx)}
                      onDoubleClick={() => {
                        if (cardIdx === col.length - 1) {
                          tryAutoMoveToFoundation({ col: colIdx, index: cardIdx });
                        }
                      }}
                      style={{ top: `${topOffset}px` }}
                      className={`absolute left-0 right-0 aspect-[5/7] rounded-md sm:rounded-lg border-2 p-0.5 sm:p-1.5 flex flex-col justify-between text-left transition-transform ${
                        card.faceUp
                          ? `bg-white shadow-md cursor-pointer ${
                              isSel
                                ? 'border-amber-400 ring-2 ring-amber-300 -translate-y-0.5 z-10'
                                : 'border-slate-300'
                            } ${red ? 'text-rose-600' : 'text-slate-900'}`
                          : 'bg-[#173B61] border-blue-200/40 cursor-default'
                      }`}
                    >
                      {card.faceUp ? (
                        <>
                          <span className="font-mono text-[10px] sm:text-sm font-bold leading-none">
                            {formatRank(card.rank)}
                            {SUIT_GLYPH[card.suit]}
                          </span>
                          <span className="text-center text-base sm:text-2xl leading-none">
                            {SUIT_GLYPH[card.suit]}
                          </span>
                          <span className="hidden sm:inline font-mono text-[11px] sm:text-xs font-bold leading-none self-end">
                            {formatRank(card.rank)}
                          </span>
                        </>
                      ) : (
                        <div className="w-full h-full rounded border border-blue-300/25 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.12)_1px,transparent_1px)] [background-size:8px_8px]" />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          ))}
        </div>

        <p className="mt-6 text-xs text-emerald-100/80 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span>
            {lang === 'id'
              ? 'Klik kartu lalu klik kolom tujuan (warna bergantian & urut turun). Klik dua kali kartu teratas untuk naik otomatis ke Fondasi.'
              : 'Click a card then click a destination column (alternating color & descending rank). Double-click any top card to send to Foundation.'}
          </span>
        </p>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { Language } from '../../types/games';
import {
  createShuffledBlackjackDeck,
  evaluateBlackjackHand,
  type PlayingCard,
} from '../../utils/genreGamesEngines';

interface Blackjack21GameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

export function Blackjack21Game({ lang, onScoreSubmit }: Blackjack21GameProps) {
  const [chips, setChips] = useState(1000);
  const [bet, setBet] = useState(100);
  const [deck, setDeck] = useState<PlayingCard[]>([]);
  const [playerHand, setPlayerHand] = useState<PlayingCard[]>([]);
  const [dealerHand, setDealerHand] = useState<PlayingCard[]>([]);
  const [phase, setPhase] = useState<'betting' | 'playing' | 'resolved'>('betting');
  const [resultMsg, setResultMsg] = useState('');

  const playerEval = evaluateBlackjackHand(playerHand);
  const dealerEval = evaluateBlackjackHand(dealerHand);

  const settleRound = (
    pHand: PlayingCard[],
    dHand: PlayingCard[],
    remainingDeck: PlayingCard[],
    wager: number,
    currentChips: number
  ) => {
    const finalDealer = [...dHand];
    const nextDeck = [...remainingDeck];

    const pScore = evaluateBlackjackHand(pHand);
    if (!pScore.isBust) {
      while (evaluateBlackjackHand(finalDealer).total < 17 && nextDeck.length > 0) {
        finalDealer.push(nextDeck.pop()!);
      }
    }

    const dScore = evaluateBlackjackHand(finalDealer);
    let nextChips = currentChips;
    let msg = '';

    if (pScore.isBust) {
      msg = lang === 'id' ? 'Melebihi 21 (Bust)! Dealer menang.' : 'Bust! Dealer wins.';
    } else if (pScore.isBlackjack && !dScore.isBlackjack) {
      const payout = Math.round(wager * 2.5);
      nextChips += payout;
      msg = lang === 'id' ? `BLACKJACK 21! +${payout} poin virtual` : `BLACKJACK 21! +${payout} pts`;
    } else if (dScore.isBust || pScore.total > dScore.total) {
      const payout = wager * 2;
      nextChips += payout;
      msg = lang === 'id' ? `Anda Menang! +${payout} poin` : `You Win! +${payout} pts`;
    } else if (pScore.total === dScore.total) {
      nextChips += wager;
      msg = lang === 'id' ? 'Seri (Push) — Poin dikembalikan.' : 'Push — Wager returned.';
    } else {
      msg = lang === 'id' ? `Dealer menang (${dScore.total} vs ${pScore.total}).` : `Dealer wins (${dScore.total} vs ${pScore.total}).`;
    }

    setDealerHand(finalDealer);
    setDeck(nextDeck);
    setChips(nextChips);
    setPhase('resolved');
    setResultMsg(msg);
    if (nextChips > 1000) {
      onScoreSubmit(nextChips, lang === 'id' ? 'Saldo Poin 21' : '21 Virtual Chips');
    }
  };

  const dealRound = () => {
    const safeBet = Math.min(bet, Math.max(50, chips));
    if (chips < 50) return;
    const freshDeck = createShuffledBlackjackDeck(Date.now());
    const pHand = [freshDeck.pop()!, freshDeck.pop()!];
    const dHand = [freshDeck.pop()!, freshDeck.pop()!];
    const afterWager = chips - safeBet;

    setBet(safeBet);
    setChips(afterWager);
    setDeck(freshDeck);
    setPlayerHand(pHand);
    setDealerHand(dHand);
    setResultMsg('');

    if (evaluateBlackjackHand(pHand).isBlackjack) {
      settleRound(pHand, dHand, freshDeck, safeBet, afterWager);
    } else {
      setPhase('playing');
    }
  };

  const handleHit = () => {
    if (phase !== 'playing' || deck.length === 0) return;
    const nextDeck = [...deck];
    const nextPlayer = [...playerHand, nextDeck.pop()!];
    setPlayerHand(nextPlayer);
    setDeck(nextDeck);
    const ev = evaluateBlackjackHand(nextPlayer);
    if (ev.isBust || ev.total === 21) {
      settleRound(nextPlayer, dealerHand, nextDeck, bet, chips);
    }
  };

  const handleStand = () => {
    if (phase !== 'playing') return;
    settleRound(playerHand, dealerHand, deck, bet, chips);
  };

  const handleDouble = () => {
    if (phase !== 'playing' || playerHand.length !== 2 || chips < bet || deck.length === 0) return;
    const nextDeck = [...deck];
    const nextPlayer = [...playerHand, nextDeck.pop()!];
    const nextChips = chips - bet;
    const doubledBet = bet * 2;
    setPlayerHand(nextPlayer);
    setDeck(nextDeck);
    setChips(nextChips);
    settleRound(nextPlayer, dealerHand, nextDeck, doubledBet, nextChips);
  };

  const renderCard = (card: PlayingCard, hidden = false) => (
    <div
      key={card.id + (hidden ? '-h' : '')}
      className={`w-16 h-24 sm:w-20 sm:h-28 rounded-xl border-2 flex flex-col items-center justify-between p-2 shadow-sm select-none ${
        hidden
          ? 'bg-blue-900 border-blue-400 text-blue-200'
          : 'bg-white border-slate-300'
      }`}
    >
      {hidden ? (
        <div className="m-auto font-display text-lg font-bold">VZ</div>
      ) : (
        <>
          <span className={`self-start font-mono text-sm font-bold ${card.red ? 'text-rose-600' : 'text-slate-900'}`}>
            {card.rank}
          </span>
          <span className={`text-2xl leading-none ${card.red ? 'text-rose-600' : 'text-slate-900'}`}>
            {card.suit}
          </span>
          <span className={`self-end font-mono text-sm font-bold ${card.red ? 'text-rose-600' : 'text-slate-900'}`}>
            {card.rank}
          </span>
        </>
      )}
    </div>
  );

  return (
    <div className="max-w-2xl mx-auto rounded-2xl bg-[#0F5132] dark:bg-[#0B3B24] border-2 border-emerald-700/80 p-5 sm:p-6 text-white space-y-6 shadow-md">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-700/60 pb-3">
        <div className="font-mono text-xs sm:text-sm tabular-nums">
          {lang === 'id' ? 'Poin Virtual' : 'Virtual Chips'}:{' '}
          <strong className="text-amber-300 text-base">{chips.toLocaleString()}</strong>
        </div>
        <button
          type="button"
          onClick={() => {
            setChips(1000);
            setBet(100);
            setPlayerHand([]);
            setDealerHand([]);
            setPhase('betting');
            setResultMsg('');
          }}
          className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-950/60 hover:bg-emerald-950 text-xs font-semibold text-emerald-100 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{lang === 'id' ? 'Reset Poin' : 'Reset Chips'}</span>
        </button>
      </div>

      {/* Dealer Zone */}
      <div className="space-y-2 text-center">
        <p className="text-xs font-mono text-emerald-200">
          Dealer {dealerHand.length > 0 && phase === 'resolved' ? `(${dealerEval.total})` : ''}
        </p>
        <div className="min-h-[104px] flex flex-wrap items-center justify-center gap-2.5">
          {dealerHand.map((c, idx) => renderCard(c, phase === 'playing' && idx === 1))}
        </div>
      </div>

      {/* Status Message */}
      {resultMsg && (
        <div className="px-4 py-2.5 rounded-xl bg-black/35 text-center text-sm font-bold text-amber-200">
          {resultMsg}
        </div>
      )}

      {/* Player Zone */}
      <div className="space-y-2 text-center">
        <p className="text-xs font-mono text-emerald-200">
          {lang === 'id' ? 'Tangan Anda' : 'Your Hand'}{' '}
          {playerHand.length > 0 ? `(${playerEval.total})` : ''}
        </p>
        <div className="min-h-[104px] flex flex-wrap items-center justify-center gap-2.5">
          {playerHand.map((c) => renderCard(c))}
        </div>
      </div>

      {/* Action Controls */}
      {phase === 'playing' ? (
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={handleHit}
            className="min-h-[46px] px-6 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-bold cursor-pointer"
          >
            {lang === 'id' ? 'Ambil Kartu (Hit)' : 'Hit'}
          </button>
          <button
            type="button"
            onClick={handleStand}
            className="min-h-[46px] px-6 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-950 text-sm font-bold cursor-pointer"
          >
            {lang === 'id' ? 'Cukup (Stand)' : 'Stand'}
          </button>
          <button
            type="button"
            disabled={playerHand.length !== 2 || chips < bet}
            onClick={handleDouble}
            className="min-h-[46px] px-5 py-2 rounded-xl bg-emerald-950/70 hover:bg-emerald-950 disabled:opacity-35 text-white text-sm font-semibold cursor-pointer"
          >
            Double (×2)
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          {[50, 100, 250].map((amt) => (
            <button
              key={amt}
              type="button"
              onClick={() => setBet(amt)}
              className={`min-h-[42px] px-3.5 py-1.5 rounded-xl font-mono text-xs font-bold cursor-pointer ${
                bet === amt ? 'bg-amber-400 text-slate-950' : 'bg-emerald-950/60 text-emerald-100'
              }`}
            >
              {amt} pts
            </button>
          ))}
          <button
            type="button"
            disabled={chips < 50}
            onClick={dealRound}
            className="min-h-[44px] px-6 py-2 rounded-xl bg-white hover:bg-slate-100 disabled:opacity-40 text-slate-950 text-sm font-bold cursor-pointer"
          >
            {chips < 50
              ? lang === 'id'
                ? 'Klik Reset Poin'
                : 'Reset Chips'
              : lang === 'id'
              ? 'Bagikan Kartu'
              : 'Deal Cards'}
          </button>
        </div>
      )}
    </div>
  );
}

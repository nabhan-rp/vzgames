import { useEffect, useRef, useState } from 'react';
import { RotateCcw, Trophy } from 'lucide-react';
import type { Language } from '../../types/games';
import {
  canPlayUnoCard,
  chooseUnoBotCard,
  createUnoDeck,
  type UnoCard,
  type UnoColor,
} from '../../utils/genreGamesEngines';

interface UnoWarnaGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

const COLOR_STYLES: Record<UnoColor, string> = {
  red: 'bg-rose-600 border-rose-300 text-white',
  blue: 'bg-blue-600 border-blue-300 text-white',
  green: 'bg-emerald-600 border-emerald-300 text-white',
  yellow: 'bg-amber-400 border-amber-200 text-slate-950',
  wild: 'bg-slate-900 border-slate-400 text-white',
};

const COLOR_NAMES: Record<Exclude<UnoColor, 'wild'>, { id: string; en: string }> = {
  red: { id: 'Merah', en: 'Red' },
  blue: { id: 'Biru', en: 'Blue' },
  green: { id: 'Hijau', en: 'Green' },
  yellow: { id: 'Kuning', en: 'Yellow' },
};

function labelUnoValue(val: UnoCard['value']): string {
  if (val === 'skip') return '⊘';
  if (val === 'reverse') return '⇄';
  if (val === 'wild') return '★';
  return val;
}

export function UnoWarnaGame({ lang, onScoreSubmit }: UnoWarnaGameProps) {
  const [deck, setDeck] = useState<UnoCard[]>([]);
  const [playerHand, setPlayerHand] = useState<UnoCard[]>([]);
  const [botHand, setBotHand] = useState<UnoCard[]>([]);
  const [topCard, setTopCard] = useState<UnoCard>({ id: 'init', color: 'blue', value: '5' });
  const [activeColor, setActiveColor] = useState<Exclude<UnoColor, 'wild'>>('blue');
  const [turn, setTurn] = useState<'player' | 'bot'>('player');
  const [pendingWild, setPendingWild] = useState<UnoCard | null>(null);
  const [winner, setWinner] = useState<'player' | 'bot' | null>(null);
  const [statusLog, setStatusLog] = useState('');
  const scoreSentRef = useRef(false);

  const startNewGame = () => {
    scoreSentRef.current = false;
    const fresh = createUnoDeck(Date.now());
    const pHand = fresh.splice(0, 7);
    const bHand = fresh.splice(0, 7);
    const firstIdx = fresh.findIndex((c) => c.color !== 'wild');
    const starter = fresh.splice(Math.max(0, firstIdx), 1)[0];

    setDeck(fresh);
    setPlayerHand(pHand);
    setBotHand(bHand);
    setTopCard(starter);
    setActiveColor(starter.color === 'wild' ? 'blue' : starter.color);
    setTurn('player');
    setPendingWild(null);
    setWinner(null);
    setStatusLog(
      lang === 'id'
        ? 'Giliran Anda — Cocokkan warna atau angka di tumpukan tengah.'
        : 'Your turn — Match the color or symbol on the center pile.'
    );
  };

  useEffect(() => {
    startNewGame();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const drawCards = (count: number, currentDeck: UnoCard[]): { drawn: UnoCard[]; nextDeck: UnoCard[] } => {
    let working = [...currentDeck];
    if (working.length < count) {
      working = [...working, ...createUnoDeck(Date.now() + 99)];
    }
    const drawn = working.splice(0, count);
    return { drawn, nextDeck: working };
  };

  const finishIfWon = (who: 'player' | 'bot', remainingOpponentCards: number) => {
    setWinner(who);
    if (!scoreSentRef.current) {
      scoreSentRef.current = true;
      const pts = who === 'player' ? 600 + remainingOpponentCards * 40 : 120;
      onScoreSubmit(
        pts,
        who === 'player'
          ? lang === 'id'
            ? 'Menang Kartu Warna'
            : 'Uno Victory'
          : lang === 'id'
          ? 'Tanding Bot'
          : 'Vs Bot'
      );
    }
  };

  const applyPlayerCard = (card: UnoCard, chosenColor: Exclude<UnoColor, 'wild'>) => {
    const nextHand = playerHand.filter((c) => c.id !== card.id);
    let workingDeck = [...deck];
    let nextBotHand = [...botHand];
    let nextTurn: 'player' | 'bot' = 'bot';
    let msg =
      lang === 'id'
        ? `Anda memainkan ${labelUnoValue(card.value)} (${COLOR_NAMES[chosenColor].id}).`
        : `You played ${labelUnoValue(card.value)} (${COLOR_NAMES[chosenColor].en}).`;

    if (card.value === '+2') {
      const { drawn, nextDeck } = drawCards(2, workingDeck);
      workingDeck = nextDeck;
      nextBotHand = [...nextBotHand, ...drawn];
      nextTurn = 'player';
      msg = lang === 'id' ? 'Bot menarik +2 kartu dan giliran dilewati!' : 'Bot draws +2 and loses a turn!';
    } else if (card.value === '+4') {
      const { drawn, nextDeck } = drawCards(4, workingDeck);
      workingDeck = nextDeck;
      nextBotHand = [...nextBotHand, ...drawn];
      nextTurn = 'player';
      msg = lang === 'id' ? 'Wild +4! Bot menarik 4 kartu.' : 'Wild +4! Bot draws 4 cards.';
    } else if (card.value === 'skip' || card.value === 'reverse') {
      nextTurn = 'player';
      msg = lang === 'id' ? 'Giliran Bot dilewati — jalan lagi!' : 'Bot skipped — go again!';
    }

    setPlayerHand(nextHand);
    setBotHand(nextBotHand);
    setDeck(workingDeck);
    setTopCard(card);
    setActiveColor(chosenColor);
    setPendingWild(null);
    setStatusLog(msg);

    if (nextHand.length === 0) {
      finishIfWon('player', nextBotHand.length);
    } else {
      setTurn(nextTurn);
    }
  };

  const handleTapPlayerCard = (card: UnoCard) => {
    if (winner || turn !== 'player' || !canPlayUnoCard(card, topCard, activeColor)) return;
    if (card.color === 'wild') {
      setPendingWild(card);
      return;
    }
    applyPlayerCard(card, card.color);
  };

  const handlePlayerDraw = () => {
    if (winner || turn !== 'player' || pendingWild) return;
    const { drawn, nextDeck } = drawCards(1, deck);
    setPlayerHand((h) => [...h, ...drawn]);
    setDeck(nextDeck);
    setStatusLog(lang === 'id' ? 'Anda menarik 1 kartu.' : 'You drew 1 card.');
    setTurn('bot');
  };

  useEffect(() => {
    if (winner || turn !== 'bot') return;
    const timer = window.setTimeout(() => {
      const decision = chooseUnoBotCard(botHand, topCard, activeColor);
      if (!decision) {
        const { drawn, nextDeck } = drawCards(1, deck);
        setBotHand((h) => [...h, ...drawn]);
        setDeck(nextDeck);
        setStatusLog(lang === 'id' ? 'Bot menarik 1 kartu.' : 'Bot drew 1 card.');
        setTurn('player');
        return;
      }

      const { card, chosenColor } = decision;
      const nextBotHand = botHand.filter((c) => c.id !== card.id);
      let workingDeck = [...deck];
      let nextPlayerHand = [...playerHand];
      let nextTurn: 'player' | 'bot' = 'player';
      let msg =
        lang === 'id'
          ? `Bot memainkan ${labelUnoValue(card.value)} (${COLOR_NAMES[chosenColor].id}).`
          : `Bot played ${labelUnoValue(card.value)} (${COLOR_NAMES[chosenColor].en}).`;

      if (card.value === '+2') {
        const { drawn, nextDeck } = drawCards(2, workingDeck);
        workingDeck = nextDeck;
        nextPlayerHand = [...nextPlayerHand, ...drawn];
        nextTurn = 'bot';
        msg = lang === 'id' ? 'Bot menyerang +2! Anda menarik 2 kartu.' : 'Bot played +2! You draw 2.';
      } else if (card.value === '+4') {
        const { drawn, nextDeck } = drawCards(4, workingDeck);
        workingDeck = nextDeck;
        nextPlayerHand = [...nextPlayerHand, ...drawn];
        nextTurn = 'bot';
        msg = lang === 'id' ? 'Bot memainkan Wild +4! Anda menarik 4 kartu.' : 'Bot played Wild +4! You draw 4.';
      } else if (card.value === 'skip' || card.value === 'reverse') {
        nextTurn = 'bot';
        msg = lang === 'id' ? 'Bot melewati giliran Anda!' : 'Bot skipped your turn!';
      }

      setBotHand(nextBotHand);
      setPlayerHand(nextPlayerHand);
      setDeck(workingDeck);
      setTopCard(card);
      setActiveColor(chosenColor);
      setStatusLog(msg);

      if (nextBotHand.length === 0) {
        finishIfWon('bot', nextPlayerHand.length);
      } else {
        setTurn(nextTurn);
      }
    }, 750);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn, winner, botHand, topCard, activeColor]);

  return (
    <div className="max-w-3xl mx-auto rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] p-4 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200">
          {statusLog}
        </div>
        <button
          type="button"
          onClick={startNewGame}
          className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#181C26] text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{lang === 'id' ? 'Ulang' : 'Restart'}</span>
        </button>
      </div>

      {/* Bot Hand Count */}
      <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-slate-50 dark:bg-[#171B24] border border-slate-200 dark:border-[#252B3B]">
        <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
          Bot AI · {botHand.length} {lang === 'id' ? 'kartu' : 'cards'}
          {botHand.length === 1 ? ' · UNO!' : ''}
        </span>
        <div className="flex -space-x-2">
          {botHand.slice(0, 8).map((c) => (
            <div
              key={c.id}
              className="w-7 h-10 rounded-md bg-slate-800 border border-slate-500"
            />
          ))}
        </div>
      </div>

      {/* Center Table: Draw Pile + Active Top Card */}
      <div className="flex flex-wrap items-center justify-center gap-6 py-4 rounded-2xl bg-slate-100/80 dark:bg-[#0E121A] border border-slate-200 dark:border-[#232836]">
        <button
          type="button"
          disabled={Boolean(winner) || turn !== 'player' || Boolean(pendingWild)}
          onClick={handlePlayerDraw}
          className="w-20 h-28 rounded-2xl bg-slate-900 border-2 border-slate-500 text-white flex flex-col items-center justify-center gap-1 hover:border-blue-400 disabled:opacity-40 cursor-pointer"
        >
          <span className="font-display text-lg font-bold">+1</span>
          <span className="text-[11px] text-slate-300">
            {lang === 'id' ? 'Ambil' : 'Draw'}
          </span>
        </button>

        <div className="text-center space-y-1.5">
          <div
            className={`w-22 h-30 rounded-2xl border-4 flex flex-col items-center justify-center font-display text-3xl font-bold shadow-md ${COLOR_STYLES[topCard.color]}`}
          >
            {labelUnoValue(topCard.value)}
          </div>
          <p className="text-xs font-mono text-slate-600 dark:text-slate-300">
            {lang === 'id' ? 'Warna Aktif:' : 'Active Color:'}{' '}
            <strong>{lang === 'id' ? COLOR_NAMES[activeColor].id : COLOR_NAMES[activeColor].en}</strong>
          </p>
        </div>
      </div>

      {/* Wild Color Picker */}
      {pendingWild && (
        <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-950/35 border border-blue-200 dark:border-blue-800/60 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs sm:text-sm font-semibold text-blue-900 dark:text-blue-200">
            {lang === 'id' ? 'Pilih warna baru untuk kartu Wild:' : 'Pick a new color for Wild:'}
          </span>
          <div className="flex flex-wrap gap-2">
            {(['red', 'blue', 'green', 'yellow'] as Exclude<UnoColor, 'wild'>[]).map((col) => (
              <button
                key={col}
                type="button"
                onClick={() => applyPlayerCard(pendingWild, col)}
                className={`min-h-[40px] px-4 py-1.5 rounded-lg border-2 text-xs font-bold cursor-pointer ${COLOR_STYLES[col]}`}
              >
                {lang === 'id' ? COLOR_NAMES[col].id : COLOR_NAMES[col].en}
              </button>
            ))}
          </div>
        </div>
      )}

      {winner && (
        <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/60 flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 text-sm font-bold text-emerald-800 dark:text-emerald-200">
            <Trophy className="w-4 h-4" />
            {winner === 'player'
              ? lang === 'id'
                ? 'Menang! Seluruh kartu Anda habis lebih dulu!'
                : 'Victory! You emptied your hand first!'
              : lang === 'id'
              ? 'Bot menghabiskan kartunya lebih dulu.'
              : 'Bot cleared its hand first.'}
          </span>
          <button
            type="button"
            onClick={startNewGame}
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
          >
            {lang === 'id' ? 'Main Lagi' : 'Play Again'}
          </button>
        </div>
      )}

      {/* Player Hand */}
      <div className="space-y-2">
        <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
          {lang === 'id' ? 'Kartu Anda' : 'Your Hand'} ({playerHand.length})
          {playerHand.length === 1 ? ' · UNO!' : ''}
        </p>
        <div className="flex flex-wrap gap-2">
          {playerHand.map((card) => {
            const playable = !winner && turn === 'player' && !pendingWild && canPlayUnoCard(card, topCard, activeColor);
            return (
              <button
                key={card.id}
                type="button"
                disabled={!playable}
                onClick={() => handleTapPlayerCard(card)}
                className={`w-16 h-24 sm:w-18 sm:h-26 rounded-xl border-2 font-display text-2xl font-bold flex items-center justify-center transition-all ${
                  COLOR_STYLES[card.color]
                } ${
                  playable
                    ? 'hover:-translate-y-1.5 ring-2 ring-offset-1 ring-blue-400 cursor-pointer shadow-sm'
                    : 'opacity-45 cursor-not-allowed'
                }`}
              >
                {labelUnoValue(card.value)}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

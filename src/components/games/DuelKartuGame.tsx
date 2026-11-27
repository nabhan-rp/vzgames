import { useCallback, useEffect, useRef, useState } from 'react';
import { Flame, Heart, RotateCcw, Shield,Skull, Sparkles, Swords, Trophy, Zap } from 'lucide-react';
import type { Language } from '../../types/games';
import {
  TACTICAL_BOSSES,
  TACTICAL_STARTER_DECK,
  resolveCardPlay,
  resolveEndOfTurn,
  type CardCombatState,
  type TacticalCard,
} from '../../utils/complexGameEngines';
import { soundEngine } from '../../utils/soundEngine';

interface DuelKartuGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

function shuffleCards(cards: TacticalCard[]): TacticalCard[] {
  const arr = [...cards];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function DuelKartuGame({ lang, onScoreSubmit }: DuelKartuGameProps) {
  const createInitialBattle = useCallback((stageIdx = 0, carryHp = 60) => {
    const boss = TACTICAL_BOSSES[stageIdx] || TACTICAL_BOSSES[0];
    const shuffled = shuffleCards(TACTICAL_STARTER_DECK);
    return {
      combat: {
        stageIndex: stageIdx,
        playerHp: carryHp,
        playerMaxHp: 60,
        playerShield: 0,
        energy: 3,
        maxEnergy: 3,
        enemyHp: boss.maxHp,
        enemyMaxHp: boss.maxHp,
        enemyShield: 0,
        enemyPoison: 0,
        enemyStrength: 0,
        intentIndex: 0,
        turnNumber: 1,
      } satisfies CardCombatState,
      hand: shuffled.slice(0, 5),
      drawPile: shuffled.slice(5),
      discardPile: [] as TacticalCard[],
    };
  }, []);

  const [battle, setBattle] = useState(() => createInitialBattle(0, 60));
  const [combatLog, setCombatLog] = useState<string>(() =>
    lang === 'id'
      ? 'Mainkan kartu dengan Energi Anda (3/giliran), perhatikan niat serangan lawan, lalu klik Akhiri Giliran.'
      : 'Play cards using your Energy (3/turn), watch the enemy intent telegraph, then click End Turn.'
  );
  const submittedRef = useRef(false);

  const { combat, hand, drawPile, discardPile } = battle;
  const currentBoss = TACTICAL_BOSSES[combat.stageIndex] || TACTICAL_BOSSES[0];
  const currentIntent =
    currentBoss.intents[combat.intentIndex % currentBoss.intents.length];

  const isPlayerDead = combat.playerHp <= 0;
  const isBossDead = combat.enemyHp <= 0;
  const isCampaignCleared = isBossDead && combat.stageIndex >= TACTICAL_BOSSES.length - 1;
  const isGameOver = isPlayerDead || isCampaignCleared;

  useEffect(() => {
    document.body.dataset.state = isGameOver ? 'gameover' : 'playing';
    return () => {
      delete document.body.dataset.state;
    };
  }, [isGameOver]);

  useEffect(() => {
    if (!isGameOver || submittedRef.current) return;
    submittedRef.current = true;
    if (isCampaignCleared) {
      soundEngine.playSuccess();
      const score = 1500 + combat.playerHp * 15 - combat.turnNumber * 12;
      onScoreSubmit(
        Math.max(600, score),
        lang === 'id' ? '3 Bos Dikalahkan' : 'All 3 Bosses Cleared'
      );
    } else if (isPlayerDead && combat.stageIndex > 0) {
      soundEngine.playHit();
      onScoreSubmit(
        combat.stageIndex * 450,
        lang === 'id' ? `Babak ${combat.stageIndex + 1}` : `Stage ${combat.stageIndex + 1}`
      );
    }
  }, [combat.playerHp, combat.stageIndex, combat.turnNumber, isCampaignCleared, isGameOver, isPlayerDead, lang, onScoreSubmit]);

  const drawCardsFromDeck = (
    count: number,
    curHand: TacticalCard[],
    curDraw: TacticalCard[],
    curDiscard: TacticalCard[]
  ) => {
    const nextHand = [...curHand];
    let nextDraw = [...curDraw];
    let nextDiscard = [...curDiscard];

    for (let i = 0; i < count; i += 1) {
      if (nextDraw.length === 0) {
        if (nextDiscard.length === 0) break;
        nextDraw = shuffleCards(nextDiscard);
        nextDiscard = [];
      }
      const top = nextDraw.shift();
      if (top) nextHand.push(top);
    }
    return { nextHand, nextDraw, nextDiscard };
  };

  const handlePlayCard = (cardIndex: number) => {
    if (isPlayerDead || isBossDead) return;
    const card = hand[cardIndex];
    if (!card) return;
    const nextCombat = resolveCardPlay(combat, card);
    if (!nextCombat) {
      soundEngine.playHit();
      return;
    }

    if (card.damage) soundEngine.playPickup();
    else soundEngine.playClick();

    const remainingHand = hand.filter((_, idx) => idx !== cardIndex);
    const updatedDiscard = [...discardPile, card];
    const drawn = card.draw
      ? drawCardsFromDeck(card.draw, remainingHand, drawPile, updatedDiscard)
      : {
          nextHand: remainingHand,
          nextDraw: drawPile,
          nextDiscard: updatedDiscard,
        };

    setBattle({
      combat: nextCombat,
      hand: drawn.nextHand,
      drawPile: drawn.nextDraw,
      discardPile: drawn.nextDiscard,
    });
    setCombatLog(
      lang === 'id'
        ? `Anda memainkan ${card.titleId} (${card.descId})`
        : `You played ${card.titleEn} (${card.descEn})`
    );
  };

  const handleEndTurn = () => {
    if (isPlayerDead || isBossDead) return;
    const afterEnemy = resolveEndOfTurn(combat, currentBoss);
    if (afterEnemy.playerHp < combat.playerHp) {
      soundEngine.playHit();
    } else {
      soundEngine.playClick();
    }

    const allDiscarded = [...discardPile, ...hand];
    const drawn = drawCardsFromDeck(5, [], drawPile, allDiscarded);

    setBattle({
      combat: afterEnemy,
      hand: drawn.nextHand,
      drawPile: drawn.nextDraw,
      discardPile: drawn.nextDiscard,
    });
    setCombatLog(
      lang === 'id'
        ? `${currentBoss.nameId} mengeksekusi: ${currentIntent.labelId}. Giliran ke-${afterEnemy.turnNumber} dimulai.`
        : `${currentBoss.nameEn} executed: ${currentIntent.labelEn}. Turn ${afterEnemy.turnNumber} begins.`
    );
  };

  const handleNextStage = () => {
    const nextStage = combat.stageIndex + 1;
    const healedHp = Math.min(60, combat.playerHp + 15);
    setBattle(createInitialBattle(nextStage, healedHp));
    soundEngine.playSuccess();
    setCombatLog(
      lang === 'id'
        ? `Memasuki Babak ${nextStage + 1}! HP Anda pulih +15.`
        : `Entering Stage ${nextStage + 1}! Restored +15 HP.`
    );
  };

  const handleRestartCampaign = () => {
    submittedRef.current = false;
    setBattle(createInitialBattle(0, 60));
    soundEngine.playClick();
    setCombatLog(
      lang === 'id'
        ? 'Ekspedisi kartu baru dimulai dari Babak 1.'
        : 'New tactical card expedition started from Stage 1.'
    );
  };

  return (
    <div className="max-w-3xl mx-auto p-3.5 sm:p-6 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-5">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-xs text-blue-600 dark:text-blue-400">
            {lang === 'id'
              ? `Ekspedisi 3 Babak · Giliran ${combat.turnNumber} · Tumpukan Tarik: ${drawPile.length} · Buangan: ${discardPile.length}`
              : `3-Stage Expedition · Turn ${combat.turnNumber} · Draw Pile: ${drawPile.length} · Discard: ${discardPile.length}`}
          </p>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            {lang === 'id' ? currentBoss.nameId : currentBoss.nameEn}
          </h2>
        </div>

        <button
          type="button"
          onClick={handleRestartCampaign}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{lang === 'id' ? 'Mulai Ulang' : 'Restart Run'}</span>
        </button>
      </div>

      {/* Arena Split: Player vs Boss (Compact 2-col even on mobile portrait) */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
        {/* Player Status Box */}
        <div className="p-3 sm:p-4 rounded-xl bg-slate-50 dark:bg-[#0B0D11] border border-slate-200 dark:border-[#1F2430] space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-display text-sm font-bold text-slate-900 dark:text-white">
              {lang === 'id' ? 'Kesatria Nusantara (Anda)' : 'Nusantara Knight (You)'}
            </span>
            <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-amber-600 dark:text-amber-400">
              <Zap className="w-3.5 h-3.5" />
              <span>
                {lang === 'id' ? 'Energi' : 'Energy'}: {combat.energy}/{combat.maxEnergy}
              </span>
            </span>
          </div>

          <div className="flex items-center gap-4 text-xs font-semibold tabular-nums">
            <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
              <Heart className="w-4 h-4" />
              <span>
                HP: {combat.playerHp}/{combat.playerMaxHp}
              </span>
            </span>
            <span className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400">
              <Shield className="w-4 h-4" />
              <span>
                {lang === 'id' ? 'Perisai' : 'Shield'}: {combat.playerShield}
              </span>
            </span>
          </div>

          <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-emerald-500 transition-all"
              style={{
                width: `${Math.max(0, Math.min(100, (combat.playerHp / combat.playerMaxHp) * 100))}%`,
              }}
            />
          </div>
        </div>

        {/* Enemy Boss Status Box */}
        <div className="p-3 sm:p-4 rounded-xl bg-slate-50 dark:bg-[#0B0D11] border border-slate-200 dark:border-[#1F2430] space-y-2">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
            <span className="font-display text-sm font-bold text-slate-900 dark:text-white">
              {lang === 'id' ? currentBoss.nameId : currentBoss.nameEn}
            </span>
            <span className="font-mono text-xs font-semibold text-amber-700 dark:text-amber-300">
              {lang === 'id' ? 'Niat:' : 'Intent:'}{' '}
              {lang === 'id' ? currentIntent.labelId : currentIntent.labelEn}
              {combat.enemyStrength > 0 &&
              (currentIntent.type === 'attack' || currentIntent.type === 'heavy_attack')
                ? ` (+${combat.enemyStrength})`
                : ''}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold tabular-nums">
            <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
              <Skull className="w-4 h-4" />
              <span>
                HP: {combat.enemyHp}/{combat.enemyMaxHp}
              </span>
            </span>
            <span className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400">
              <Shield className="w-4 h-4" />
              <span>
                {lang === 'id' ? 'Perisai' : 'Shield'}: {combat.enemyShield}
              </span>
            </span>
            {combat.enemyPoison > 0 && (
              <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                <Flame className="w-4 h-4" />
                <span>
                  {lang === 'id' ? 'Racun' : 'Poison'}: {combat.enemyPoison}
                </span>
              </span>
            )}
          </div>

          <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-rose-500 transition-all"
              style={{
                width: `${Math.max(0, Math.min(100, (combat.enemyHp / combat.enemyMaxHp) * 100))}%`,
              }}
            />
          </div>
        </div>
      </div>

      {/* Stage Clear / Victory / Defeat Banner */}
      {isBossDead && !isCampaignCleared && (
        <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/60 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm font-semibold text-emerald-950 dark:text-emerald-200">
            {lang === 'id'
              ? `${currentBoss.nameId} berhasil ditaklukkan! Siap menuju babak berikutnya?`
              : `${currentBoss.nameEn} defeated! Ready for the next stage?`}
          </div>
          <button
            type="button"
            onClick={handleNextStage}
            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
          >
            {lang === 'id' ? 'Lanjut Babak Berikutnya (+15 HP)' : 'Next Stage (+15 HP)'}
          </button>
        </div>
      )}

      {isGameOver && (
        <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-950/35 border border-blue-200 dark:border-blue-800/60 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-blue-950 dark:text-blue-200">
            <Trophy className="w-4 h-4" />
            <span>
              {isCampaignCleared
                ? lang === 'id'
                  ? 'Selamat! Anda menaklukkan seluruh 3 Bos Ekspedisi Kartu Taktis!'
                  : 'Victory! You conquered all 3 Tactical Card Bosses!'
                : lang === 'id'
                ? 'Kesatria Anda gugur dalam pertempuran. Susun ulang kombo perisai & serangan.'
                : 'Your knight fell in battle. Try balancing shield and attack cards.'}
            </span>
          </div>
          <button
            type="button"
            onClick={handleRestartCampaign}
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
          >
            {lang === 'id' ? 'Main Lagi' : 'Play Again'}
          </button>
        </div>
      )}

      {/* Active Hand Cards */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            {lang === 'id'
              ? `Kartu di Tangan (${hand.length}) · Ketuk kartu untuk dimainkan`
              : `Cards in Hand (${hand.length}) · Tap a card to play`}
          </span>
          <button
            type="button"
            onClick={handleEndTurn}
            disabled={isPlayerDead || isBossDead}
            className="w-full sm:w-auto min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 disabled:opacity-40 text-white text-xs sm:text-sm font-semibold cursor-pointer active:scale-[0.98]"
          >
            {lang === 'id' ? 'Akhiri Giliran →' : 'End Turn →'}
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {hand.map((card, idx) => {
            const canAfford = combat.energy >= card.cost && !isPlayerDead && !isBossDead;
            const Icon =
              card.kind === 'attack' ? Swords : card.kind === 'skill' ? Shield : Sparkles;

            return (
              <button
                key={`${card.id}-${idx}`}
                type="button"
                disabled={!canAfford}
                onClick={() => handlePlayCard(idx)}
                className={`min-h-[88px] p-3 rounded-xl border text-left flex flex-col justify-between gap-2 transition-transform active:scale-[0.97] ${
                  canAfford
                    ? 'bg-white dark:bg-[#181C26] border-slate-300 dark:border-[#2E3648] hover:-translate-y-0.5 hover:border-blue-500 cursor-pointer'
                    : 'bg-slate-100 dark:bg-[#11141B] border-slate-200 dark:border-[#1E232F] opacity-50 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="inline-flex items-center gap-1 font-display text-xs font-bold text-slate-900 dark:text-white">
                    <Icon className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                    <span className="truncate">
                      {lang === 'id' ? card.titleId : card.titleEn}
                    </span>
                  </span>
                  <span className="font-mono text-xs font-bold text-amber-600 dark:text-amber-400 shrink-0">
                    {card.cost}⚡
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
                  {lang === 'id' ? card.descId : card.descEn}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Combat Log Footer */}
      <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
        {combatLog}
      </p>
    </div>
  );
}

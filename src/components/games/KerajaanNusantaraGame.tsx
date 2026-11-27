import { useEffect, useRef, useState } from 'react';
import { Coins, Crown, HeartHandshake, RotateCcw, Shield, Trophy, Wheat } from 'lucide-react';
import type { Language } from '../../types/games';
import {
  KINGDOM_EVENTS,
  applyKingdomEffects,
  type KingdomChoice,
  type KingdomMeters,
} from '../../utils/complexGameEngines';
import { soundEngine } from '../../utils/soundEngine';

interface KerajaanNusantaraGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

const MAX_SEASONS = 12;

export function KerajaanNusantaraGame({ lang, onScoreSubmit }: KerajaanNusantaraGameProps) {
  const [meters, setMeters] = useState<KingdomMeters>({
    treasury: 60,
    food: 60,
    military: 60,
    harmony: 60,
  });
  const [season, setSeason] = useState(1);
  const [collapsedPillar, setCollapsedPillar] = useState<keyof KingdomMeters | null>(null);
  const [chronicle, setChronicle] = useState<string>(() =>
    lang === 'id'
      ? 'Selamat datang di Singgasana Nusantara. Jaga keempat pilar kerajaan agar tidak jatuh ke titik 0 selama 12 musim pemerintahan.'
      : 'Welcome to the Archipelago Throne. Keep all four realm pillars above 0 across 12 seasons of rule.'
  );
  const [builtGranary, setBuiltGranary] = useState(false);
  const [builtFortress, setBuiltFortress] = useState(false);
  const submittedRef = useRef(false);

  const isVictory = season > MAX_SEASONS && !collapsedPillar;
  const isFinished = Boolean(collapsedPillar) || isVictory;
  const currentEvent = KINGDOM_EVENTS[(season - 1) % KINGDOM_EVENTS.length];

  useEffect(() => {
    document.body.dataset.state = isFinished ? 'gameover' : 'playing';
    return () => {
      delete document.body.dataset.state;
    };
  }, [isFinished]);

  useEffect(() => {
    if (!isFinished || submittedRef.current) return;
    submittedRef.current = true;
    const sumMeters =
      meters.treasury + meters.food + meters.military + meters.harmony;
    if (isVictory) {
      soundEngine.playSuccess();
      const score = 1000 + sumMeters * 4 + (builtGranary ? 120 : 0) + (builtFortress ? 120 : 0);
      onScoreSubmit(
        score,
        lang === 'id' ? '12 Musim Makmur' : '12 Prosperous Seasons'
      );
    } else {
      soundEngine.playHit();
      onScoreSubmit(
        season * 85,
        lang === 'id' ? `Bertahan ${season} Musim` : `Survived ${season} Seasons`
      );
    }
  }, [builtFortress, builtGranary, isFinished, isVictory, lang, meters, onScoreSubmit, season]);

  const handleDecision = (choice: KingdomChoice) => {
    if (isFinished) return;

    const passiveFood = builtGranary ? 3 : 0;
    const passiveMilitary = builtFortress ? 3 : 0;
    const combinedEffects: Partial<KingdomMeters> = {
      treasury: choice.effects.treasury || 0,
      food: (choice.effects.food || 0) + passiveFood,
      military: (choice.effects.military || 0) + passiveMilitary,
      harmony: choice.effects.harmony || 0,
    };

    const res = applyKingdomEffects(meters, combinedEffects);
    setMeters(res.meters);
    setCollapsedPillar(res.collapsedPillar);
    setChronicle(lang === 'id' ? choice.outcomeId : choice.outcomeEn);

    if (res.collapsedPillar) {
      soundEngine.playHit();
    } else {
      soundEngine.playClick();
      setSeason((prev) => prev + 1);
    }
  };

  const handleBuildProject = (project: 'granary' | 'fortress') => {
    if (isFinished) return;
    if (project === 'granary' && !builtGranary && meters.treasury >= 25) {
      const res = applyKingdomEffects(meters, { treasury: -18, food: 10, harmony: 6 });
      setMeters(res.meters);
      setBuiltGranary(true);
      soundEngine.playPickup();
      setChronicle(
        lang === 'id'
          ? 'Lumbung Raya selesai dibangun! Memberikan +3 Pangan otomatis di setiap keputusan.'
          : 'Grand Granary completed! Grants +3 passive Food on every decree.'
      );
    } else if (project === 'fortress' && !builtFortress && meters.treasury >= 25) {
      const res = applyKingdomEffects(meters, { treasury: -18, military: 12 });
      setMeters(res.meters);
      setBuiltFortress(true);
      soundEngine.playPickup();
      setChronicle(
        lang === 'id'
          ? 'Benteng Maritim berdiri kokoh! Memberikan +3 Militer otomatis di setiap keputusan.'
          : 'Maritime Bastion erected! Grants +3 passive Military on every decree.'
      );
    }
  };

  const handleReset = () => {
    setMeters({ treasury: 60, food: 60, military: 60, harmony: 60 });
    setSeason(1);
    setCollapsedPillar(null);
    setBuiltGranary(false);
    setBuiltFortress(false);
    submittedRef.current = false;
    soundEngine.playClick();
    setChronicle(
      lang === 'id'
        ? 'Masa pemerintahan baru dimulai di Singgasana Nusantara.'
        : 'A new reign begins on the Archipelago Throne.'
    );
  };

  const pillars = [
    {
      key: 'treasury' as const,
      label: lang === 'id' ? 'Kas Emas' : 'Treasury',
      val: meters.treasury,
      icon: Coins,
      barColor: 'bg-amber-500',
    },
    {
      key: 'food' as const,
      label: lang === 'id' ? 'Lumbung Pangan' : 'Food Supply',
      val: meters.food,
      icon: Wheat,
      barColor: 'bg-emerald-500',
    },
    {
      key: 'military' as const,
      label: lang === 'id' ? 'Pertahanan' : 'Military',
      val: meters.military,
      icon: Shield,
      barColor: 'bg-blue-500',
    },
    {
      key: 'harmony' as const,
      label: lang === 'id' ? 'Kesejahteraan' : 'Civic Harmony',
      val: meters.harmony,
      icon: HeartHandshake,
      barColor: 'bg-rose-500',
    },
  ];

  return (
    <div className="max-w-2xl mx-auto p-3.5 sm:p-6 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-xs text-blue-600 dark:text-blue-400">
            {lang === 'id'
              ? `Musim Pemerintahan: ${Math.min(season, MAX_SEASONS)} / ${MAX_SEASONS}`
              : `Royal Season: ${Math.min(season, MAX_SEASONS)} / ${MAX_SEASONS}`}
          </p>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Crown className="w-5 h-5 text-amber-500" />
            <span>
              {lang === 'id'
                ? 'Simulasi Kebijakan Kerajaan Nusantara'
                : 'Nusantara Kingdom Policy Simulator'}
            </span>
          </h2>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{lang === 'id' ? 'Ulangi Tahta' : 'Restart Reign'}</span>
        </button>
      </div>

      {/* 4 Resource Pillar Meters */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
        {pillars.map((p) => {
          const Icon = p.icon;
          const isCritical = p.val <= 20;
          return (
            <div
              key={p.key}
              className={`p-3 rounded-xl border space-y-2 transition-colors ${
                isCritical
                  ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-400 dark:border-rose-700'
                  : 'bg-slate-50 dark:bg-[#0B0D11] border-slate-200 dark:border-[#1E232F]'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-300">
                  <Icon className="w-3.5 h-3.5" />
                  <span>{p.label}</span>
                </span>
                <span
                  className={`font-mono font-bold tabular-nums ${
                    isCritical
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-slate-900 dark:text-white'
                  }`}
                >
                  {p.val}
                  {isCritical ? '!' : ''}
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full transition-all ${p.barColor}`}
                  style={{ width: `${p.val}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Royal Infrastructure Projects */}
      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0B0D11] border border-slate-200 dark:border-[#1E232F] flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
          {lang === 'id'
            ? 'Infrastruktur Kerajaan (Biaya 18 Kas Emas):'
            : 'Royal Infrastructure (Cost 18 Treasury):'}
        </span>
        <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            disabled={builtGranary || meters.treasury < 25 || isFinished}
            onClick={() => handleBuildProject('granary')}
            className="min-h-[42px] px-3 py-2 rounded-lg text-xs font-semibold border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/35 text-emerald-900 dark:text-emerald-200 disabled:opacity-45 cursor-pointer active:scale-[0.98]"
          >
            {builtGranary
              ? lang === 'id'
                ? '✓ Lumbung Raya Aktif (+3 Pangan/Musim)'
                : '✓ Grand Granary Active (+3 Food)'
              : lang === 'id'
              ? 'Bangun Lumbung Raya (-18 Emas)'
              : 'Build Grand Granary (-18 Gold)'}
          </button>
          <button
            type="button"
            disabled={builtFortress || meters.treasury < 25 || isFinished}
            onClick={() => handleBuildProject('fortress')}
            className="min-h-[42px] px-3 py-2 rounded-lg text-xs font-semibold border border-blue-300 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/35 text-blue-900 dark:text-blue-200 disabled:opacity-45 cursor-pointer active:scale-[0.98]"
          >
            {builtFortress
              ? lang === 'id'
                ? '✓ Benteng Maritim Aktif (+3 Militer/Musim)'
                : '✓ Maritime Bastion Active (+3 Military)'
              : lang === 'id'
              ? 'Bangun Benteng Maritim (-18 Emas)'
              : 'Build Maritime Bastion (-18 Gold)'}
          </button>
        </div>
      </div>

      {/* Active Royal Dilemma or End Outcome */}
      {!isFinished ? (
        <div className="p-5 rounded-xl bg-slate-50 dark:bg-[#0B0D11] border border-slate-200 dark:border-[#1E232F] space-y-4">
          <div>
            <p className="font-mono text-xs text-amber-600 dark:text-amber-400">
              {lang === 'id' ? currentEvent.speakerId : currentEvent.speakerEn}
            </p>
            <h3 className="mt-1 font-display text-base font-bold text-slate-900 dark:text-white">
              {lang === 'id' ? currentEvent.titleId : currentEvent.titleEn}
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {lang === 'id' ? currentEvent.promptId : currentEvent.promptEn}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {currentEvent.choices.map((choice, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleDecision(choice)}
                className="min-h-[64px] p-4 rounded-xl bg-white dark:bg-[#161B26] border border-slate-300 dark:border-[#2A3244] hover:border-blue-500 text-left space-y-1.5 cursor-pointer transition-transform active:scale-[0.98]"
              >
                <div className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  {lang === 'id' ? choice.labelId : choice.labelEn}
                </div>
                <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap gap-2">
                  {Object.entries(choice.effects).map(([k, v]) => {
                    const labelMap: Record<string, string> =
                      lang === 'id'
                        ? {
                            treasury: 'Emas',
                            food: 'Pangan',
                            military: 'Militer',
                            harmony: 'Rakyat',
                          }
                        : {
                            treasury: 'Gold',
                            food: 'Food',
                            military: 'Military',
                            harmony: 'Harmony',
                          };
                    return (
                      <span
                        key={k}
                        className={
                          (v || 0) > 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }
                      >
                        {labelMap[k] || k}: {(v || 0) > 0 ? `+${v}` : v}
                      </span>
                    );
                  })}
                </div>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="p-5 rounded-xl bg-blue-50 dark:bg-blue-950/35 border border-blue-200 dark:border-blue-800/60 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-display text-base font-bold text-blue-950 dark:text-blue-200">
              <Trophy className="w-5 h-5" />
              <span>
                {isVictory
                  ? lang === 'id'
                    ? 'Zaman Keemasan Tercapai! 12 Musim Pemerintahan Stabil'
                    : 'Golden Age Achieved! 12 Seasons of Stable Rule'
                  : lang === 'id'
                  ? `Kerajaan Runtuh pada Musim ke-${season} (Pilar ${collapsedPillar} Habis)`
                  : `Realm Collapsed in Season ${season} (${collapsedPillar} depleted)`}
              </span>
            </div>
            <p className="text-xs text-blue-900/80 dark:text-blue-200/80">{chronicle}</p>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
          >
            {lang === 'id' ? 'Memerintah Lagi' : 'Rule Again'}
          </button>
        </div>
      )}

      {/* Royal Chronicle Log */}
      <p className="text-xs text-slate-500 dark:text-slate-400 italic">
        {lang === 'id' ? 'Catatan Babad:' : 'Royal Chronicle:'} {chronicle}
      </p>
    </div>
  );
}

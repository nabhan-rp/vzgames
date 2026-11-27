import { useEffect, useRef, useState } from 'react';
import { Coins, Heart, Play, RotateCcw, Shield, Sparkles, Trophy } from 'lucide-react';
import type { Language } from '../../types/games';
import {
  TD_PATH_COORDS,
  TOWER_ARCHETYPES,
  isTdPathCell,
  spawnTdWaveEnemies,
  stepTowerDefenseTick,
  type TdEnemyUnit,
  type TdPlacedTower,
  type TowerArchetypeKey,
} from '../../utils/complexGameEngines';
import { soundEngine } from '../../utils/soundEngine';

interface BentengNusantaraGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

const MAX_WAVES = 5;

export function BentengNusantaraGame({ lang, onScoreSubmit }: BentengNusantaraGameProps) {
  const [selectedTowerKind, setSelectedTowerKind] = useState<TowerArchetypeKey>('archer');
  const [towers, setTowers] = useState<TdPlacedTower[]>([
    { r: 1, c: 1, kind: 'archer', level: 1, cooldown: 0 },
  ]);
  const [enemies, setEnemies] = useState<TdEnemyUnit[]>([]);
  const [gold, setGold] = useState(110);
  const [baseHp, setBaseHp] = useState(15);
  const [wave, setWave] = useState(1);
  const [waveActive, setWaveActive] = useState(false);
  const [score, setScore] = useState(0);
  const [campaignWon, setCampaignWon] = useState(false);
  const submittedRef = useRef(false);

  const isDefeated = baseHp <= 0;
  const isFinished = isDefeated || campaignWon;

  useEffect(() => {
    document.body.dataset.state = isFinished ? 'gameover' : 'playing';
    return () => {
      delete document.body.dataset.state;
    };
  }, [isFinished]);

  useEffect(() => {
    if (!isFinished || submittedRef.current) return;
    submittedRef.current = true;
    if (campaignWon) {
      soundEngine.playSuccess();
      const finalScore = score + baseHp * 50 + gold * 2;
      onScoreSubmit(
        finalScore,
        lang === 'id' ? '5 Gelombang Bertahan' : 'All 5 Waves Defended'
      );
    } else if (score > 0) {
      soundEngine.playHit();
      onScoreSubmit(
        score,
        lang === 'id' ? `Gelombang ${wave}` : `Wave ${wave}`
      );
    }
  }, [baseHp, campaignWon, gold, isFinished, lang, onScoreSubmit, score, wave]);

  // Simulation tick while a wave is active
  useEffect(() => {
    if (!waveActive || isFinished) return;
    const timer = window.setInterval(() => {
      setEnemies((prevEnemies) => {
        const res = stepTowerDefenseTick({
          towers,
          enemies: prevEnemies,
          gold,
          baseHp,
          score,
        });
        setTowers(res.towers);
        setGold(res.gold);
        setBaseHp(res.baseHp);
        setScore(res.score);

        if (res.shotsFired.length > 0) {
          soundEngine.playClick();
        }

        if (res.baseHp <= 0) {
          setWaveActive(false);
          return [];
        }

        if (res.enemies.length === 0) {
          setWaveActive(false);
          if (wave >= MAX_WAVES) {
            setCampaignWon(true);
          } else {
            setWave((w) => w + 1);
            setGold((g) => g + 35); // End-of-wave bonus
          }
        }
        return res.enemies;
      });
    }, 360);

    return () => window.clearInterval(timer);
  }, [baseHp, gold, isFinished, score, towers, wave, waveActive]);

  const handleStartWave = () => {
    if (waveActive || isFinished) return;
    setEnemies(spawnTdWaveEnemies(wave));
    setWaveActive(true);
    soundEngine.playPickup();
  };

  const handleTileClick = (r: number, c: number) => {
    if (isFinished || isTdPathCell(r, c)) return;

    const existingIdx = towers.findIndex((t) => t.r === r && t.c === c);
    if (existingIdx >= 0) {
      // Upgrade existing tower if player has 45 gold and level < 3
      const existing = towers[existingIdx];
      const upgradeCost = 45 * existing.level;
      if (existing.level < 3 && gold >= upgradeCost) {
        setGold((g) => g - upgradeCost);
        setTowers((prev) =>
          prev.map((t, i) => (i === existingIdx ? { ...t, level: t.level + 1 } : t))
        );
        soundEngine.playPickup();
      }
      return;
    }

    const spec = TOWER_ARCHETYPES[selectedTowerKind];
    if (gold < spec.cost) {
      soundEngine.playHit();
      return;
    }

    setGold((g) => g - spec.cost);
    setTowers((prev) => [
      ...prev,
      { r, c, kind: selectedTowerKind, level: 1, cooldown: 0 },
    ]);
    soundEngine.playClick();
  };

  const handleReset = () => {
    setTowers([{ r: 1, c: 1, kind: 'archer', level: 1, cooldown: 0 }]);
    setEnemies([]);
    setGold(110);
    setBaseHp(15);
    setWave(1);
    setWaveActive(false);
    setScore(0);
    setCampaignWon(false);
    submittedRef.current = false;
    soundEngine.playClick();
  };

  return (
    <div className="max-w-3xl mx-auto p-3.5 sm:p-6 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
      {/* Top HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4 text-xs font-semibold tabular-nums">
          <span className="inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
            <Coins className="w-4 h-4" />
            <span>
              {lang === 'id' ? 'Emas' : 'Gold'}: {gold}
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
            <Heart className="w-4 h-4" />
            <span>
              {lang === 'id' ? 'Benteng' : 'Fortress'}: {baseHp}/15
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-blue-600 dark:text-blue-400">
            <Shield className="w-4 h-4" />
            <span>
              {lang === 'id' ? 'Gelombang' : 'Wave'}: {wave}/{MAX_WAVES}
            </span>
          </span>
          <span className="font-mono text-slate-600 dark:text-slate-300">
            {lang === 'id' ? 'Skor' : 'Score'}: {score}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={waveActive || isFinished}
            onClick={handleStartWave}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-45 text-white text-xs font-semibold cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            <span>
              {waveActive
                ? lang === 'id'
                  ? `Pertempuran (${enemies.length} musuh)...`
                  : `Wave Active (${enemies.length} left)...`
                : lang === 'id'
                ? `Luncurkan Gelombang ${wave}`
                : `Launch Wave ${wave}`}
            </span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-[#2A3040] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lang === 'id' ? 'Ulangi' : 'Reset'}</span>
          </button>
        </div>
      </div>

      {/* Buildable Tower Dock */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {(Object.keys(TOWER_ARCHETYPES) as TowerArchetypeKey[]).map((key) => {
          const spec = TOWER_ARCHETYPES[key];
          const active = selectedTowerKind === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setSelectedTowerKind(key)}
              className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                active
                  ? 'bg-blue-50 dark:bg-blue-950/35 border-blue-500 text-slate-900 dark:text-white'
                  : 'bg-slate-50 dark:bg-[#0B0D11] border-slate-200 dark:border-[#1E232F] text-slate-700 dark:text-slate-300'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-bold">
                <span>{lang === 'id' ? spec.nameId : spec.nameEn}</span>
                <span className="font-mono text-amber-600 dark:text-amber-400">
                  {spec.cost} Emas
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {lang === 'id' ? spec.roleId : spec.roleEn}
              </p>
            </button>
          );
        })}
      </div>

      {/* Victory / Defeat Banner */}
      {isFinished && (
        <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/60 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-emerald-950 dark:text-emerald-200">
            <Trophy className="w-4 h-4" />
            <span>
              {campaignWon
                ? lang === 'id'
                  ? 'Benteng Nusantara Tegak Berdiri! Seluruh 5 gelombang berhasil dipatahkan.'
                  : 'Fortress Victorious! All 5 invasion waves were repelled.'
                : lang === 'id'
                ? 'Benteng jatuh! Coba kombinasikan Menara Kabut Es dan Meriam Lebur di tikungan jalur.'
                : 'Fortress breached! Combine Frost Spires and Siege Cannons along path bends.'}
            </span>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
          >
            {lang === 'id' ? 'Main Lagi' : 'Play Again'}
          </button>
        </div>
      )}

      {/* 8x5 Tactical Grid Arena */}
      <div className="grid grid-cols-8 gap-1.5 p-3 rounded-2xl bg-[#0D131A] border border-slate-800 select-none">
        {Array.from({ length: 5 }).map((_, r) =>
          Array.from({ length: 8 }).map((__, c) => {
            const pathIndex = TD_PATH_COORDS.findIndex(([pr, pc]) => pr === r && pc === c);
            const isPath = pathIndex >= 0;
            const isSpawn = pathIndex === 0;
            const isBase = pathIndex === TD_PATH_COORDS.length - 1;
            const tower = towers.find((t) => t.r === r && t.c === c);

            const enemiesHere = isPath
              ? enemies.filter(
                  (e) => e.hp > 0 && Math.floor(e.pathProgress) === pathIndex
                )
              : [];

            return (
              <button
                key={`${r}-${c}`}
                type="button"
                aria-label={`TD Tile ${r + 1}-${c + 1}`}
                onClick={() => handleTileClick(r, c)}
                className={`aspect-square rounded-lg border relative flex flex-col items-center justify-center text-xs transition-colors ${
                  isPath
                    ? isBase
                      ? 'bg-blue-950/80 border-blue-500/70 cursor-default'
                      : isSpawn
                      ? 'bg-rose-950/70 border-rose-500/60 cursor-default'
                      : 'bg-amber-950/30 border-amber-800/40 cursor-default'
                    : tower
                    ? 'bg-slate-800 border-blue-400/70 hover:border-amber-400 cursor-pointer'
                    : 'bg-emerald-950/25 border-emerald-900/40 hover:border-emerald-500/60 cursor-pointer'
                }`}
              >
                {isSpawn && enemiesHere.length === 0 && (
                  <span className="font-mono text-[10px] font-bold text-rose-300">IN</span>
                )}
                {isBase && enemiesHere.length === 0 && (
                  <span className="font-mono text-[10px] font-bold text-blue-300">🏰</span>
                )}

                {tower && (
                  <div className="flex flex-col items-center leading-none">
                    <span className="text-base sm:text-lg">
                      {tower.kind === 'archer'
                        ? '🏹'
                        : tower.kind === 'cannon'
                        ? '💣'
                        : '❄️'}
                    </span>
                    <span className="font-mono text-[10px] font-bold text-amber-300 mt-0.5">
                      Lv.{tower.level}
                    </span>
                  </div>
                )}

                {enemiesHere.length > 0 && (
                  <div className="flex flex-col items-center leading-none">
                    <span className="text-sm sm:text-base">
                      {enemiesHere[0].archetype === 'brute'
                        ? '🛡️'
                        : enemiesHere[0].archetype === 'raider'
                        ? '⚔️'
                        : '👾'}
                    </span>
                    <span className="font-mono text-[10px] font-bold text-rose-300 tabular-nums">
                      {enemiesHere[0].hp}
                      {enemiesHere.length > 1 ? `+${enemiesHere.length - 1}` : ''}
                    </span>
                  </div>
                )}
              </button>
            );
          })
        )}
      </div>

      <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
        <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
        <span>
          {lang === 'id'
            ? 'Tips Taktis: Klik petak hijau di sekitar jalur untuk membangun menara, atau klik menara yang sudah ada untuk meningkatkan levelnya (Lv.2 / Lv.3).'
            : 'Tactical Tip: Click green tiles beside the road to build a tower, or click an existing tower to upgrade it (Lv.2 / Lv.3).'}
        </span>
      </p>
    </div>
  );
}

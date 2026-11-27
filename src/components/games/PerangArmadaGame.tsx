import { useMemo, useState } from 'react';
import { Crosshair, RotateCcw, Shuffle } from 'lucide-react';
import type { Language } from '../../types/games';
import {
  FLEET_SIZE,
  SHIP_SPECS,
  chooseBattleshipBotTarget,
  createRandomFleetBoard,
  fireFleetShot,
  isFleetDefeated,
  type FleetBoard,
} from '../../utils/genreGamesEngines';

interface PerangArmadaGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

const COL_LABELS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

function countSunkShips(board: FleetBoard): Set<string> {
  const remaining = new Set<string>();
  for (let r = 0; r < FLEET_SIZE; r += 1) {
    for (let c = 0; c < FLEET_SIZE; c += 1) {
      const id = board.ships[r][c];
      if (id && board.shots[r][c] !== 'hit') {
        remaining.add(id);
      }
    }
  }
  const sunk = new Set<string>();
  for (const spec of SHIP_SPECS) {
    if (!remaining.has(spec.id)) sunk.add(spec.id);
  }
  return sunk;
}

export function PerangArmadaGame({ lang, onScoreSubmit }: PerangArmadaGameProps) {
  const [seedCounter, setSeedCounter] = useState(1);
  const [playerBoard, setPlayerBoard] = useState<FleetBoard>(() => createRandomFleetBoard(101));
  const [enemyBoard, setEnemyBoard] = useState<FleetBoard>(() => createRandomFleetBoard(202));
  const [shotsFired, setShotsFired] = useState(0);
  const [hitsScored, setHitsScored] = useState(0);
  const [winner, setWinner] = useState<'player' | 'bot' | null>(null);
  const [battleLog, setBattleLog] = useState<string>(
    lang === 'id'
      ? 'Klik kotak di Radar Serangan untuk menembak armada musuh.'
      : 'Click any cell on the Attack Radar to fire at the enemy fleet.'
  );

  const enemySunk = useMemo(() => countSunkShips(enemyBoard), [enemyBoard]);
  const playerSunk = useMemo(() => countSunkShips(playerBoard), [playerBoard]);

  const shuffleMyFleet = () => {
    if (shotsFired > 0 || winner !== null) return;
    const nextSeed = seedCounter + 1;
    setSeedCounter(nextSeed);
    setPlayerBoard(createRandomFleetBoard(Date.now() + nextSeed * 37));
  };

  const resetBattle = () => {
    const nextSeed = seedCounter + 1;
    setSeedCounter(nextSeed);
    setPlayerBoard(createRandomFleetBoard(Date.now() + nextSeed * 53));
    setEnemyBoard(createRandomFleetBoard(Date.now() + nextSeed * 97 + 19));
    setShotsFired(0);
    setHitsScored(0);
    setWinner(null);
    setBattleLog(
      lang === 'id'
        ? 'Armada baru siap tempur! Pilih koordinat tembakan pertama Anda.'
        : 'Fresh fleets deployed! Pick your opening coordinates.'
    );
  };

  const handleFire = (r: number, c: number) => {
    if (winner !== null) return;
    const shot = fireFleetShot(enemyBoard, r, c);
    if (shot.result === 'invalid') return;

    const nextShots = shotsFired + 1;
    const nextHits = hitsScored + (shot.result === 'hit' ? 1 : 0);
    setEnemyBoard(shot.board);
    setShotsFired(nextShots);
    setHitsScored(nextHits);

    const coord = `${COL_LABELS[c]}${r + 1}`;
    let logMsg =
      shot.result === 'hit'
        ? lang === 'id'
          ? `Tembakan ${coord} KENA!`
          : `Shot at ${coord} HIT!`
        : lang === 'id'
        ? `Tembakan ${coord} meleset ke laut.`
        : `Shot at ${coord} missed.`;

    if (shot.sunkShipId) {
      const spec = SHIP_SPECS.find((s) => s.id === shot.sunkShipId);
      if (spec) {
        logMsg =
          lang === 'id'
            ? `${spec.nameId} musuh TENGGELAM di ${coord}!`
            : `Enemy ${spec.nameEn} SUNK at ${coord}!`;
      }
    }

    if (isFleetDefeated(shot.board)) {
      setWinner('player');
      setBattleLog(
        lang === 'id'
          ? 'Kemenangan Mutlak! Seluruh armada musuh berhasil ditenggelamkan.'
          : 'Total Victory! All enemy vessels have been sunk.'
      );
      const accuracy = Math.round((nextHits / Math.max(1, nextShots)) * 100);
      const score = Math.max(400, 1400 - nextShots * 15 + accuracy * 5);
      onScoreSubmit(score, `${accuracy}% Akurasi`);
      return;
    }

    // Bot counter-fire using Hunt/Target AI
    const botTarget = chooseBattleshipBotTarget(playerBoard, nextShots * 31 + r * 7 + c);
    if (botTarget) {
      const [br, bc] = botTarget;
      const botShot = fireFleetShot(playerBoard, br, bc);
      setPlayerBoard(botShot.board);
      const botCoord = `${COL_LABELS[bc]}${br + 1}`;
      if (isFleetDefeated(botShot.board)) {
        setWinner('bot');
        setBattleLog(
          lang === 'id'
            ? `Armada Anda gugur setelah serangan Bot di ${botCoord}.`
            : `Your fleet fell after Bot strike at ${botCoord}.`
        );
        onScoreSubmit(Math.max(100, nextHits * 35), lang === 'id' ? `${nextHits} Kena` : `${nextHits} Hits`);
        return;
      }
      logMsg +=
        botShot.result === 'hit'
          ? lang === 'id'
            ? ` Bot membalas dan mengenai ${botCoord}!`
            : ` Bot struck back at ${botCoord}!`
          : lang === 'id'
          ? ` Balasan Bot di ${botCoord} meleset.`
          : ` Bot return fire at ${botCoord} missed.`;
    }
    setBattleLog(logMsg);
  };

  const accuracyPct = shotsFired > 0 ? Math.round((hitsScored / shotsFired) * 100) : 0;

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      {/* Top Command Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] text-xs">
        <div className="flex flex-wrap items-center gap-3 font-mono">
          <span className="font-bold text-blue-600 dark:text-blue-400">
            {lang === 'id' ? 'Musuh:' : 'Enemy:'} {SHIP_SPECS.length - enemySunk.size}/{SHIP_SPECS.length}
          </span>
          <span className="font-bold text-emerald-600 dark:text-emerald-400">
            {lang === 'id' ? 'Anda:' : 'You:'} {SHIP_SPECS.length - playerSunk.size}/{SHIP_SPECS.length}
          </span>
          <span className="text-slate-500 dark:text-slate-400">
            {shotsFired} {lang === 'id' ? 'tembakan' : 'shots'} · {accuracyPct}%
          </span>
        </div>

        <div className="flex items-center gap-2">
          {shotsFired === 0 && winner === null && (
            <button
              type="button"
              onClick={shuffleMyFleet}
              className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>{lang === 'id' ? 'Acak Formasi' : 'Shuffle Fleet'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={resetBattle}
            className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lang === 'id' ? 'Pertempuran Baru' : 'New Battle'}</span>
          </button>
        </div>
      </div>

      {/* Tactical Log */}
      <div className="px-4 py-2.5 rounded-xl bg-slate-900 text-sky-100 text-xs font-mono flex items-center gap-2">
        <Crosshair className="w-4 h-4 text-sky-400 shrink-0" />
        <span>{battleLog}</span>
      </div>

      {/* Dual Radar Boards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Enemy Attack Radar */}
        <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <h3 className="font-display font-bold text-white">
              {lang === 'id' ? 'Radar Serangan (Perairan Musuh)' : 'Attack Radar (Enemy Waters)'}
            </h3>
            <span className="font-mono text-[11px] text-sky-400">8×8</span>
          </div>

          <div className="grid grid-cols-8 gap-1">
            {enemyBoard.shots.map((row, r) =>
              row.map((shot, c) => {
                const shipId = enemyBoard.ships[r][c];
                const isSunkCell = shipId ? enemySunk.has(shipId) : false;
                const revealOnEnd = winner !== null && shipId && shot === 'none';
                return (
                  <button
                    key={`e-${r}-${c}`}
                    type="button"
                    disabled={shot !== 'none' || winner !== null}
                    onClick={() => handleFire(r, c)}
                    aria-label={`Fire ${COL_LABELS[c]}${r + 1}`}
                    className={`aspect-square rounded-md border text-xs font-bold flex items-center justify-center transition-colors cursor-pointer disabled:cursor-default ${
                      shot === 'hit'
                        ? isSunkCell
                          ? 'bg-rose-700 border-rose-400 text-white'
                          : 'bg-rose-500/80 border-rose-400 text-white'
                        : shot === 'miss'
                        ? 'bg-slate-800/80 border-slate-700 text-slate-400'
                        : revealOnEnd
                        ? 'bg-amber-500/35 border-amber-400 text-amber-200'
                        : 'bg-sky-950/60 border-sky-800/60 hover:bg-sky-800/70 hover:border-sky-400'
                    }`}
                  >
                    {shot === 'hit' ? '✕' : shot === 'miss' ? '•' : ''}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Player Fleet Radar */}
        <div className="p-4 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <h3 className="font-display font-bold text-slate-900 dark:text-white">
              {lang === 'id' ? 'Armada Pertahanan Anda' : 'Your Defense Fleet'}
            </h3>
            <span className="font-mono text-[11px] text-slate-500">8×8</span>
          </div>

          <div className="grid grid-cols-8 gap-1">
            {playerBoard.shots.map((row, r) =>
              row.map((shot, c) => {
                const hasShip = playerBoard.ships[r][c] !== null;
                return (
                  <div
                    key={`p-${r}-${c}`}
                    className={`aspect-square rounded-md border text-xs font-bold flex items-center justify-center ${
                      shot === 'hit'
                        ? 'bg-rose-600 border-rose-500 text-white'
                        : shot === 'miss'
                        ? 'bg-slate-100 dark:bg-[#1B202C] border-slate-200 dark:border-[#2A3040] text-slate-400'
                        : hasShip
                        ? 'bg-blue-600/85 border-blue-500 text-white'
                        : 'bg-slate-50 dark:bg-[#0F131B] border-slate-200/80 dark:border-[#222836]'
                    }`}
                  >
                    {shot === 'hit' ? '✕' : shot === 'miss' ? '•' : ''}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Ship Roster Status */}
      <div className="p-3.5 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-slate-700 dark:text-slate-300">
          {lang === 'id' ? 'Target Armada Musuh:' : 'Enemy Fleet Targets:'}
        </span>
        <div className="flex flex-wrap items-center gap-3 font-mono">
          {SHIP_SPECS.map((ship) => {
            const sunk = enemySunk.has(ship.id);
            return (
              <span
                key={ship.id}
                className={
                  sunk
                    ? 'line-through text-rose-500 dark:text-rose-400'
                    : 'text-slate-700 dark:text-slate-200'
                }
              >
                {lang === 'id' ? ship.nameId : ship.nameEn} ({ship.length})
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}

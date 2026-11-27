import { useState } from 'react';
import { Cloud, CloudRain, Coffee, Flame, RotateCcw, Sparkles, Sun, TrendingUp } from 'lucide-react';
import type { Language } from '../../types/games';
import {
  createCoffeeTycoonState,
  simulateCoffeeDay,
  type CoffeeTycoonState,
  type WeatherKind,
} from '../../utils/genreGamesEngines';

interface WarungKopiTycoonGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

const WEATHER_INFO: Record<
  WeatherKind,
  { id: string; en: string; tipId: string; tipEn: string }
> = {
  sunny: {
    id: 'Cerah Hangat',
    en: 'Warm Sunny',
    tipId: 'Permintaan es kopi stabil (+5%).',
    tipEn: 'Steady iced coffee demand (+5%).',
  },
  cloudy: {
    id: 'Mendung Sejuk',
    en: 'Cool Cloudy',
    tipId: 'Pelanggan suka nongkrong santai (+15%).',
    tipEn: 'Great cozy hangout traffic (+15%).',
  },
  rainy: {
    id: 'Hujan Deras',
    en: 'Heavy Rain',
    tipId: 'Pengunjung turun (-15%), jaga stok jangan berlebihan.',
    tipEn: 'Lower foot traffic (-15%), watch stock costs.',
  },
  festival: {
    id: 'Festival Kota',
    en: 'City Festival',
    tipId: 'Lonjakan pembeli besar (+45%)! Pastikan bahan cukup.',
    tipEn: 'Huge demand surge (+45%)! Stock up supplies.',
  },
};

function formatRp(value: number): string {
  const abs = Math.abs(value).toLocaleString('id-ID');
  return value < 0 ? `-Rp ${abs}` : `Rp ${abs}`;
}

export function WarungKopiTycoonGame({ lang, onScoreSubmit }: WarungKopiTycoonGameProps) {
  const [state, setState] = useState<CoffeeTycoonState>(() => createCoffeeTycoonState());
  const [feedback, setFeedback] = useState<string>('');
  const [scoreSubmitted, setScoreSubmitted] = useState(false);

  const maxCapacity = 18 + state.machineLevel * 12;
  const readyCups = Math.min(state.beans, state.milk, state.sugar);
  const weatherInfo = WEATHER_INFO[state.weather];

  const handleRestart = () => {
    setState(createCoffeeTycoonState());
    setFeedback('');
    setScoreSubmitted(false);
  };

  const buyStock = (
    kind: 'beans' | 'milk' | 'sugar' | 'bundle',
    cost: number,
    amount: number
  ) => {
    if (state.finished) return;
    if (state.cash < cost) {
      setFeedback(
        lang === 'id' ? 'Kas tidak cukup untuk belanja stok ini.' : 'Not enough cash for this order.'
      );
      return;
    }
    setState((prev) => ({
      ...prev,
      cash: prev.cash - cost,
      beans: prev.beans + (kind === 'beans' || kind === 'bundle' ? amount : 0),
      milk: prev.milk + (kind === 'milk' || kind === 'bundle' ? amount : 0),
      sugar: prev.sugar + (kind === 'sugar' || kind === 'bundle' ? amount : 0),
    }));
    setFeedback('');
  };

  const upgradeMachine = () => {
    const cost = state.machineLevel === 1 ? 160000 : 280000;
    if (state.machineLevel >= 3 || state.cash < cost || state.finished) return;
    setState((prev) => ({
      ...prev,
      cash: prev.cash - cost,
      machineLevel: prev.machineLevel + 1,
    }));
    setFeedback(
      lang === 'id'
        ? 'Mesin Espresso ditingkatkan! Kapasitas harian bertambah +12 gelas.'
        : 'Espresso machine upgraded! Daily capacity increased by +12 cups.'
    );
  };

  const upgradePromo = () => {
    const cost = state.promoLevel === 0 ? 110000 : 190000;
    if (state.promoLevel >= 2 || state.cash < cost || state.finished) return;
    setState((prev) => ({
      ...prev,
      cash: prev.cash - cost,
      promoLevel: prev.promoLevel + 1,
    }));
    setFeedback(
      lang === 'id'
        ? 'Promosi kedai aktif! Estimasi pelanggan harian meningkat.'
        : 'Local promo active! Daily customer demand boosted.'
    );
  };

  const handleOpenDay = () => {
    if (state.finished) return;
    const next = simulateCoffeeDay(state);
    setState(next);
    const latest = next.history[0];
    if (latest) {
      setFeedback(
        lang === 'id'
          ? `Hari ${latest.day}: terjual ${latest.cupsSold} gelas · Omzet ${formatRp(latest.revenue)} · Laba bersih ${formatRp(latest.profit)}.`
          : `Day ${latest.day}: sold ${latest.cupsSold} cups · Revenue ${formatRp(latest.revenue)} · Net ${formatRp(latest.profit)}.`
      );
    }
    if (next.finished && !scoreSubmitted) {
      setScoreSubmitted(true);
      const netWorthScore = Math.max(0, Math.round(next.cash / 1000) + next.reputation * 5);
      onScoreSubmit(
        netWorthScore,
        lang === 'id' ? `${next.totalCupsSold} Gelas` : `${next.totalCupsSold} Cups`
      );
    }
  };

  const WeatherIcon =
    state.weather === 'sunny'
      ? Sun
      : state.weather === 'cloudy'
      ? Cloud
      : state.weather === 'rainy'
      ? CloudRain
      : Sparkles;

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Top KPI Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732]">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {lang === 'id' ? 'Hari Operasional' : 'Business Day'}
          </div>
          <div className="mt-1 font-mono text-xl font-bold text-slate-900 dark:text-white tabular-nums">
            {state.day} / {state.maxDays}
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732]">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {lang === 'id' ? 'Saldo Kas' : 'Cash Balance'}
          </div>
          <div
            className={`mt-1 font-mono text-xl font-bold tabular-nums ${
              state.cash >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {formatRp(state.cash)}
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732]">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {lang === 'id' ? 'Reputasi Kedai' : 'Shop Reputation'}
          </div>
          <div className="mt-1 font-mono text-xl font-bold text-amber-600 dark:text-amber-400 tabular-nums">
            {state.reputation} / 100
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732]">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {lang === 'id' ? 'Ramalan Cuaca' : 'Weather Forecast'}
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
            <WeatherIcon className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
            <span className="truncate">{lang === 'id' ? weatherInfo.id : weatherInfo.en}</span>
          </div>
        </div>
      </div>

      {/* Weather Advisory & Feedback */}
      <div className="px-4 py-3 rounded-xl bg-amber-50 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-900/50 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950 dark:text-amber-200">
        <span>
          <strong>{lang === 'id' ? 'Info Pasar:' : 'Market Tip:'}</strong>{' '}
          {lang === 'id' ? weatherInfo.tipId : weatherInfo.tipEn}{' '}
          {lang === 'id' ? 'Sewa harian tetap Rp 45.000.' : 'Fixed daily rent Rp 45,000.'}
        </span>
        <button
          type="button"
          onClick={handleRestart}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-[#181C26] border border-amber-300 dark:border-amber-800 font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{lang === 'id' ? 'Mulai Ulang' : 'Restart'}</span>
        </button>
      </div>

      {feedback && (
        <div className="px-4 py-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/50 text-xs font-medium text-blue-900 dark:text-blue-200">
          {feedback}
        </div>
      )}

      {/* Main Operations Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Supply Chain & Upgrades */}
        <div className="p-5 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-slate-900 dark:text-white">
              {lang === 'id' ? 'Gudang Bahan Baku' : 'Ingredient Inventory'}
            </h3>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
              {lang === 'id' ? `Siap seduh: ${readyCups} gelas` : `Ready: ${readyCups} cups`}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#181C26] border border-slate-200 dark:border-[#262C3B]">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {lang === 'id' ? 'Biji Kopi' : 'Beans'}
              </div>
              <div className="font-mono text-lg font-bold text-slate-900 dark:text-white">
                {state.beans}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#181C26] border border-slate-200 dark:border-[#262C3B]">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {lang === 'id' ? 'Susu Segar' : 'Milk'}
              </div>
              <div className="font-mono text-lg font-bold text-slate-900 dark:text-white">
                {state.milk}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#181C26] border border-slate-200 dark:border-[#262C3B]">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {lang === 'id' ? 'Gula Aren' : 'Palm Sugar'}
              </div>
              <div className="font-mono text-lg font-bold text-slate-900 dark:text-white">
                {state.sugar}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              disabled={state.finished}
              onClick={() => buyStock('beans', 35000, 10)}
              className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-[#2A3040] hover:border-blue-500 text-left cursor-pointer disabled:opacity-45"
            >
              <div className="font-semibold text-slate-900 dark:text-white">+10 {lang === 'id' ? 'Kopi' : 'Beans'}</div>
              <div className="font-mono text-[11px] text-slate-500">Rp 35.000</div>
            </button>
            <button
              type="button"
              disabled={state.finished}
              onClick={() => buyStock('milk', 25000, 10)}
              className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-[#2A3040] hover:border-blue-500 text-left cursor-pointer disabled:opacity-45"
            >
              <div className="font-semibold text-slate-900 dark:text-white">+10 {lang === 'id' ? 'Susu' : 'Milk'}</div>
              <div className="font-mono text-[11px] text-slate-500">Rp 25.000</div>
            </button>
            <button
              type="button"
              disabled={state.finished}
              onClick={() => buyStock('sugar', 18000, 10)}
              className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-[#2A3040] hover:border-blue-500 text-left cursor-pointer disabled:opacity-45"
            >
              <div className="font-semibold text-slate-900 dark:text-white">+10 {lang === 'id' ? 'Gula Aren' : 'Sugar'}</div>
              <div className="font-mono text-[11px] text-slate-500">Rp 18.000</div>
            </button>
            <button
              type="button"
              disabled={state.finished}
              onClick={() => buyStock('bundle', 72000, 10)}
              className="min-h-[42px] px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-300 dark:border-amber-800 hover:border-amber-500 text-left cursor-pointer disabled:opacity-45"
            >
              <div className="font-bold text-amber-900 dark:text-amber-200">+10 {lang === 'id' ? 'Paket Hemat' : 'Full Bundle'}</div>
              <div className="font-mono text-[11px] text-amber-700 dark:text-amber-300">Rp 72.000</div>
            </button>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-[#1E232F] grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              disabled={state.finished || state.machineLevel >= 3}
              onClick={upgradeMachine}
              className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-[#2A3040] hover:border-blue-500 text-left cursor-pointer disabled:opacity-45"
            >
              <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 text-amber-500" />
                <span>{lang === 'id' ? `Mesin Lv.${state.machineLevel}` : `Machine Lv.${state.machineLevel}`}</span>
              </div>
              <div className="font-mono text-[11px] text-slate-500">
                {state.machineLevel >= 3
                  ? 'MAX'
                  : state.machineLevel === 1
                  ? 'Up Rp 160rb'
                  : 'Up Rp 280rb'}
              </div>
            </button>

            <button
              type="button"
              disabled={state.finished || state.promoLevel >= 2}
              onClick={upgradePromo}
              className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-[#2A3040] hover:border-blue-500 text-left cursor-pointer disabled:opacity-45"
            >
              <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
                <span>{lang === 'id' ? `Promo Lv.${state.promoLevel}` : `Promo Lv.${state.promoLevel}`}</span>
              </div>
              <div className="font-mono text-[11px] text-slate-500">
                {state.promoLevel >= 2
                  ? 'MAX'
                  : state.promoLevel === 0
                  ? 'Up Rp 110rb'
                  : 'Up Rp 190rb'}
              </div>
            </button>
          </div>
        </div>

        {/* Pricing & Daily Launch */}
        <div className="p-5 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <h3 className="font-display font-bold text-slate-900 dark:text-white">
              {lang === 'id' ? 'Strategi Harga & Operasional' : 'Pricing & Daily Operations'}
            </h3>

            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-300">
                  {lang === 'id' ? 'Harga Jual Kopi Susu Gula Aren:' : 'Selling Price per Cup:'}
                </span>
                <span className="font-mono text-base font-bold text-blue-600 dark:text-blue-400">
                  {formatRp(state.pricePerCup)}
                </span>
              </div>
              <input
                type="range"
                min={12000}
                max={32000}
                step={1000}
                disabled={state.finished}
                value={state.pricePerCup}
                onChange={(e) =>
                  setState((prev) => ({ ...prev, pricePerCup: Number(e.target.value) }))
                }
                className="w-full mt-2 accent-blue-600 cursor-pointer"
              />
              <div className="flex justify-between text-[11px] font-mono text-slate-400">
                <span>Rp 12rb</span>
                <span>Rp 18rb ({lang === 'id' ? 'Ideal' : 'Sweet Spot'})</span>
                <span>Rp 32rb</span>
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-2.5 text-xs pt-2 border-t border-slate-100 dark:border-[#1E232F]">
              <div>
                <dt className="text-slate-500 dark:text-slate-400">
                  {lang === 'id' ? 'Kapasitas Mesin' : 'Machine Capacity'}
                </dt>
                <dd className="font-mono font-bold text-slate-900 dark:text-white">
                  {maxCapacity} {lang === 'id' ? 'gelas/hari' : 'cups/day'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">
                  {lang === 'id' ? 'Total Terjual' : 'Total Sold'}
                </dt>
                <dd className="font-mono font-bold text-slate-900 dark:text-white">
                  {state.totalCupsSold} {lang === 'id' ? 'gelas' : 'cups'}
                </dd>
              </div>
            </dl>
          </div>

          {state.finished ? (
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 space-y-2 text-center">
              <div className="font-display font-bold text-emerald-900 dark:text-emerald-200">
                {state.cash >= 0
                  ? lang === 'id'
                    ? '14 Hari Bisnis Selesai!'
                    : '14-Day Run Complete!'
                  : lang === 'id'
                  ? 'Kedai Kehabisan Modal'
                  : 'Shop Out of Capital'}
              </div>
              <p className="text-xs text-emerald-800 dark:text-emerald-300 font-mono">
                {lang === 'id' ? 'Kas Akhir:' : 'Final Cash:'} {formatRp(state.cash)} ·{' '}
                {state.totalCupsSold} {lang === 'id' ? 'gelas' : 'cups'}
              </p>
              <button
                type="button"
                onClick={handleRestart}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
              >
                {lang === 'id' ? 'Buka Cabang Baru (Main Lagi)' : 'Start New 14-Day Run'}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleOpenDay}
              data-testid="coffee-open-day-btn"
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold cursor-pointer"
            >
              <Coffee className="w-4 h-4" />
              <span>
                {lang === 'id'
                  ? `Buka Kedai Hari ke-${state.day}`
                  : `Open Shop — Day ${state.day}`}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Daily Profit Ledger */}
      {state.history.length > 0 && (
        <div className="rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#232732] text-slate-500 dark:text-slate-400">
                <th className="py-2.5 px-4">{lang === 'id' ? 'Hari' : 'Day'}</th>
                <th className="py-2.5 px-4">{lang === 'id' ? 'Cuaca' : 'Weather'}</th>
                <th className="py-2.5 px-4 text-right">{lang === 'id' ? 'Terjual' : 'Sold'}</th>
                <th className="py-2.5 px-4 text-right">{lang === 'id' ? 'Omzet' : 'Revenue'}</th>
                <th className="py-2.5 px-4 text-right">{lang === 'id' ? 'Laba Bersih' : 'Net Profit'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#1E232F] font-mono">
              {state.history.slice(0, 6).map((row) => (
                <tr key={row.day}>
                  <td className="py-2 px-4 font-semibold">#{row.day}</td>
                  <td className="py-2 px-4 font-sans">
                    {lang === 'id' ? WEATHER_INFO[row.weather].id : WEATHER_INFO[row.weather].en}
                  </td>
                  <td className="py-2 px-4 text-right">{row.cupsSold}</td>
                  <td className="py-2 px-4 text-right">{formatRp(row.revenue)}</td>
                  <td
                    className={`py-2 px-4 text-right font-bold ${
                      row.profit >= 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {formatRp(row.profit)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

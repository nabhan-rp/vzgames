import { useState } from 'react';
import {
  ExternalLink,
  Play,
  Route,
} from 'lucide-react';
import { getCopy } from '../data/i18n';
import type { GameRecord, GameRoutingKind, Language } from '../types/games';
import {
  buildRoutingSummary,
  normalizeSlug,
  resolveGameDestination,
} from '../utils/routingEngine';

interface RoutingMatrixViewProps {
  lang: Language;
  games: GameRecord[];
  onPlayMiniGame: (game: GameRecord) => void;
  onOpenStandalonePreview: (game: GameRecord) => void;
}

export function RoutingMatrixView({
  lang,
  games,
  onPlayMiniGame,
  onOpenStandalonePreview,
}: RoutingMatrixViewProps) {
  const t = getCopy(lang);
  const [testSlug, setTestSlug] = useState('petualangan-senja');
  const [testKind, setTestKind] = useState<GameRoutingKind>('standalone');

  const normalizedTestSlug = normalizeSlug(testSlug) || 'game-anda';
  const testSummary = buildRoutingSummary(testKind, normalizedTestSlug);

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header */}
      <div className="pb-6 border-b border-slate-200 dark:border-[#232732]">
        <p className="font-mono text-xs text-blue-600 dark:text-blue-400">
          {t.routingMatrix.kicker}
        </p>
        <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
          {t.routingMatrix.title}
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">
          {t.routingMatrix.subtitle}
        </p>
      </div>

      {/* 2-Column Routing Rule Breakdown */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="p-5 sm:p-6 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-3 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-display font-bold text-base text-slate-900 dark:text-white">
              {lang === 'id' ? '1. Mini-Games (Tetap di Portal)' : '1. Mini-Games (In-Portal)'}
            </span>
            <span className="font-mono text-xs text-blue-600 dark:text-blue-400">
              routingKind: &quot;mini&quot;
            </span>
          </div>
          <p className="font-mono text-xs sm:text-sm text-slate-900 dark:text-slate-100 bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-200 dark:border-[#232732] rounded-lg px-3 py-2 break-all">
            https://games.vz.gay/play/&lt;slug&gt;
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {lang === 'id'
              ? 'Tidak pernah keluar dari subdomain games.vz.gay. Cocok untuk teka-teki harian, permainan kata, logika, dan game ringan yang berbagi papan skor dan sesi pemain portal secara instan.'
              : 'Never leaves the games.vz.gay subdomain. Ideal for daily puzzles, word/logic games, and lightweight arcade rounds that share instant portal leaderboards.'}
          </p>
        </div>

        <div className="p-5 sm:p-6 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-3 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-display font-bold text-base text-slate-900 dark:text-white">
              {lang === 'id'
                ? '2. Game Mandiri (Sub-Subdomain Terisolasi)'
                : '2. Standalone Games (Isolated Sub-Subdomain)'}
            </span>
            <span className="font-mono text-xs text-emerald-600 dark:text-emerald-400">
              routingKind: &quot;standalone&quot;
            </span>
          </div>
          <p className="font-mono text-xs sm:text-sm text-slate-900 dark:text-slate-100 bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-200 dark:border-[#232732] rounded-lg px-3 py-2 break-all">
            https://&lt;slug&gt;.game.vz.gay
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {lang === 'id'
              ? 'Diarahkan ke origin mandiri *.game.vz.gay agar cookie/token portal games.vz.gay tidak pernah terbuka ke kode game penuh atau bundel kreator pihak ketiga.'
              : 'Dispatched to its own *.game.vz.gay origin so games.vz.gay dashboard cookies and tokens remain strictly isolated from full-scale or creator-authored game bundles.'}
          </p>
        </div>
      </section>

      {/* Interactive Route Resolver Tester */}
      <section className="p-6 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
        <div className="flex items-center gap-2">
          <Route className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {lang === 'id' ? 'Simulator Resolusi Routing Dinamis' : 'Interactive Routing Resolver'}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div>
            <label
              htmlFor="route-test-slug"
              className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
            >
              {lang === 'id' ? 'Masukkan Slug Game' : 'Enter Game Slug'}
            </label>
            <input
              id="route-test-slug"
              type="text"
              value={testSlug}
              onChange={(e) => setTestSlug(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-300 dark:border-[#2A3040] font-mono text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              {lang === 'id' ? 'Jenis Game' : 'Game Routing Type'}
            </span>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#171B24]">
              <button
                type="button"
                onClick={() => setTestKind('mini')}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  testKind === 'mini'
                    ? 'bg-white dark:bg-[#232938] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Mini-Game
              </button>
              <button
                type="button"
                onClick={() => setTestKind('standalone')}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  testKind === 'standalone'
                    ? 'bg-white dark:bg-[#232938] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Standalone
              </button>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-200 dark:border-[#232732]">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {testSummary.external
                ? lang === 'id'
                  ? 'Keluar ke Sub-Subdomain'
                  : 'Routes to Sub-Subdomain'
                : lang === 'id'
                ? 'Tetap di Portal Utama'
                : 'Stays Inside Portal'}
            </div>
            <div className="mt-0.5 font-mono text-xs font-semibold text-blue-600 dark:text-blue-400 break-all">
              {testSummary.url}
            </div>
          </div>
        </div>
      </section>

      {/* Live Catalog Routing Table */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            {lang === 'id' ? 'Tabel Routing Katalog Aktif' : 'Active Catalog Routing Table'}
          </h2>
          <span className="font-mono text-xs text-slate-500 dark:text-slate-400 break-words">
            game.vz.gay → 301 games.vz.gay · play.vz.gay → catalog feed
          </span>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#232732] text-xs text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4 font-medium">Game</th>
                <th className="py-3 px-4 font-medium">{lang === 'id' ? 'Tipe' : 'Type'}</th>
                <th className="py-3 px-4 font-medium">{lang === 'id' ? 'Tujuan URL' : 'Target URL'}</th>
                <th className="py-3 px-4 font-medium">{lang === 'id' ? 'Isolasi Origin' : 'Origin Isolation'}</th>
                <th className="py-3 px-4 font-medium text-right">{lang === 'id' ? 'Uji' : 'Test'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#1D222E]">
              {games.map((g) => {
                const dest = resolveGameDestination(g);
                return (
                  <tr key={g.id} className="hover:bg-slate-50/80 dark:hover:bg-[#171B24]">
                    <td className="py-3 px-4 font-medium text-slate-900 dark:text-white">
                      {g.title}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-600 dark:text-slate-300">
                      {g.routingKind === 'mini' ? 'mini' : 'standalone'}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-blue-600 dark:text-blue-400">
                      {dest.productionUrl}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">
                      {g.routingKind === 'mini'
                        ? lang === 'id'
                          ? 'Dalam games.vz.gay'
                          : 'Inside games.vz.gay'
                        : lang === 'id'
                        ? 'Origin *.game.vz.gay terpisah'
                        : 'Dedicated *.game.vz.gay origin'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          g.routingKind === 'mini'
                            ? onPlayMiniGame(g)
                            : onOpenStandalonePreview(g)
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 text-white text-xs font-medium cursor-pointer whitespace-nowrap"
                      >
                        <Play className="w-3 h-3" />
                        <span>{g.routingKind === 'mini' ? 'Play' : 'Preview Host'}</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* play.vz.gay & Alias Note */}
      <section className="p-5 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white">
            {lang === 'id'
              ? 'Integrasi play.vz.gay & Redirect Alias game.vz.gay'
              : 'play.vz.gay Integration & game.vz.gay Alias Redirect'}
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
            {lang === 'id'
              ? 'Portal hiburan play.vz.gay dapat menarik katalog publik lewat GET https://games.vz.gay/api/games. Sementara itu, Worker vz-wildcard-proxy meneruskan akses ke game.vz.gay (tanpa s) secara 301 ke games.vz.gay, dan meneruskan *.game.vz.gay langsung ke Worker vz-games-portal.'
              : 'The play.vz.gay hub pulls public catalog items via GET https://games.vz.gay/api/games. Meanwhile, vz-wildcard-proxy redirects apex game.vz.gay to games.vz.gay (301) and routes *.game.vz.gay straight to the vz-games-portal Worker.'}
          </p>
        </div>
        <a
          href="https://play.vz.gay"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-[#2E3648] text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-blue-500 whitespace-nowrap shrink-0"
        >
          <span>play.vz.gay</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </section>
    </div>
  );
}


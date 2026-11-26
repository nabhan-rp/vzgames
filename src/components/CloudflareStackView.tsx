import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Cloud,
  Database,
  Globe,
  HardDrive,
  KeyRound,
  Mail,
  Server,
  ShieldCheck,
} from 'lucide-react';
import { getCopy } from '../data/i18n';
import type { Language } from '../types/games';

interface CloudflareStackViewProps {
  lang: Language;
  adminEmail: string;
  getAccessToken: () => Promise<string | null>;
}

interface AdminStackStatus {
  verifiedAdmin: string;
  runtime: string;
  auth0Domain: string;
  portalDomain: string;
  wildcardDomain: string;
}

export function CloudflareStackView({
  lang,
  adminEmail,
  getAccessToken,
}: CloudflareStackViewProps) {
  const t = getCopy(lang);
  const [serverStatus, setServerStatus] = useState<AdminStackStatus | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const token = await getAccessToken();
        if (!token) return;
        const res = await fetch('/api/admin/stack-status', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!cancelled && res.ok) {
          const data = (await res.json()) as AdminStackStatus;
          setServerStatus(data);
        }
      } catch {
        // Keep static deployment reference visible if API check is unavailable
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [getAccessToken]);

  const stackItems = [
    {
      icon: Cloud,
      title: 'Cloudflare Workers + Static Assets',
      binding: 'wrangler.toml · vz-games-portal',
      detailId:
        'Menyajikan SPA React untuk games.vz.gay sekaligus menangani wildcard *.game.vz.gay dari satu skrip Worker (cloudflare/worker-games.ts).',
      detailEn:
        'Serves the React SPA on games.vz.gay while dynamically dispatching *.game.vz.gay wildcard requests from a single Worker (cloudflare/worker-games.ts).',
    },
    {
      icon: Database,
      title: 'Cloudflare D1 (SQLite Edge)',
      binding: 'GAMES_DB · cloudflare/schema.sql',
      detailId:
        'Menyimpan katalog game (tabel games), papan skor (game_scores), dan tiket laporan abuse (abuse_reports) dengan query berparameter penuh.',
      detailEn:
        'Stores the game catalog (games), leaderboard entries (game_scores), and compliance tickets (abuse_reports) using parameterized SQL queries.',
    },
    {
      icon: HardDrive,
      title: 'Cloudflare R2 Object Storage',
      binding: 'GAMES_R2 · vz-games-bundles',
      detailId:
        'Menampung bundel HTML5/CSS/JS buatan kreator (maks. 512 KB per unggahan) dengan kunci games/<slug>/bundle.json.',
      detailEn:
        'Holds creator-authored HTML5/CSS/JS bundles (<=512 KB per upload) keyed under games/<slug>/bundle.json.',
    },
    {
      icon: Server,
      title: 'Cloudflare KV Edge Cache',
      binding: 'GAMES_KV · slug_map',
      detailId:
        'Mempercepat resolusi host <slug>.game.vz.gay di edge Cloudflare agar respons awal subdomain mandiri sangat cepat.',
      detailEn:
        'Caches <slug>.game.vz.gay host metadata at the Cloudflare edge for low-latency standalone subdomain resolution.',
    },
  ];

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header */}
      <div className="pb-6 border-b border-slate-200 dark:border-[#232732] flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-blue-600 dark:text-blue-400">
            {t.cloudflare.kicker}
          </p>
          <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            {t.cloudflare.title}
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">
            {t.cloudflare.subtitle}
          </p>
        </div>

        <div className="text-right font-mono text-xs text-emerald-700 dark:text-emerald-400">
          <div>
            {lang === 'id' ? 'Akses Pemilik Terverifikasi' : 'Verified Owner Access'}
          </div>
          <div className="text-slate-600 dark:text-slate-300">
            {serverStatus?.verifiedAdmin || adminEmail}
          </div>
        </div>
      </div>

      {/* 4 Bindings Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {stackItems.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="p-5 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-2.5"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-950/35 border border-blue-200/70 dark:border-blue-900/60 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-display font-bold text-sm text-slate-900 dark:text-white">
                    {item.title}
                  </h2>
                  <p className="font-mono text-[11px] text-blue-600 dark:text-blue-400">
                    {item.binding}
                  </p>
                </div>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {lang === 'id' ? item.detailId : item.detailEn}
              </p>
            </div>
          );
        })}
      </section>

      {/* Auth0 SSO + DNS Wildcard Configuration */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="p-6 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-3">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">
              Auth0 SSO ({serverStatus?.auth0Domain || 'accounts.vz.gay'} · Tenant galbay)
            </h2>
          </div>
          <dl className="space-y-2.5 text-xs">
            <div className="pb-2 border-b border-slate-100 dark:border-[#1E232F]">
              <dt className="text-slate-500 dark:text-slate-400">Allowed Callback URLs</dt>
              <dd className="mt-1 font-mono text-slate-900 dark:text-slate-100 break-all">
                https://games.vz.gay, https://games.vz.gay/, https://games.vz.gay/studio, http://localhost:3000, http://localhost:3000/
              </dd>
            </div>
            <div className="pb-2 border-b border-slate-100 dark:border-[#1E232F]">
              <dt className="text-slate-500 dark:text-slate-400">Allowed Logout URLs</dt>
              <dd className="mt-1 font-mono text-slate-900 dark:text-slate-100 break-all">
                https://games.vz.gay, https://games.vz.gay/, http://localhost:3000, http://localhost:3000/
              </dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Allowed Web Origins</dt>
              <dd className="mt-1 font-mono text-slate-900 dark:text-slate-100">
                https://games.vz.gay, http://localhost:3000
              </dd>
              <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                {lang === 'id'
                  ? 'play.vz.gay dan vz app memakai Auth0 App terpisah; akses katalog lintas domain diatur lewat CORS Worker.'
                  : 'play.vz.gay and vz app use separate Auth0 Apps; cross-origin catalog fetches use Worker CORS.'}
              </p>
            </div>
          </dl>
        </div>

        <div className="p-6 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-3">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">
              Cloudflare DNS &amp; Worker Routes
            </h2>
          </div>
          <dl className="space-y-2.5 text-xs">
            <div className="pb-2 border-b border-slate-100 dark:border-[#1E232F]">
              <dt className="text-slate-500 dark:text-slate-400">Portal Route</dt>
              <dd className="mt-1 font-mono text-slate-900 dark:text-slate-100">
                {serverStatus?.portalDomain || 'games.vz.gay'}/* → vz-games-portal
              </dd>
            </div>
            <div className="pb-2 border-b border-slate-100 dark:border-[#1E232F]">
              <dt className="text-slate-500 dark:text-slate-400">Standalone Wildcard Route</dt>
              <dd className="mt-1 font-mono text-slate-900 dark:text-slate-100">
                *.{serverStatus?.wildcardDomain || 'game.vz.gay'}/* → vz-games-portal (origin terisolasi + CSP ketat)
              </dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">SSL/TLS Certificate</dt>
              <dd className="mt-1 font-mono text-slate-900 dark:text-slate-100">
                Cloudflare Advanced Certificate Manager (*.game.vz.gay &amp; *.vz.gay)
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Brevo Transactional Email (imy.li) Secret Setup */}
      <section className="p-6 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-3">
        <div className="flex items-center gap-2">
          <Mail className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">
            {lang === 'id'
              ? 'Notifikasi Email Brevo API v3 (Domain Pengirim imy.li)'
              : 'Brevo Transactional Email API v3 (imy.li Sender)'}
          </h2>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          {lang === 'id'
            ? 'Laporan dari formulir Lapor Abuse / DMCA otomatis disimpan ke D1 (abuse_reports) lalu dikirim via Brevo API ke tim moderasi dan email konfirmasi pelapor. Tambahkan secret BREVO_API_KEY melalui Cloudflare Dashboard (Workers & Pages → vzgames → Settings → Variables and Secrets → Add Secret) atau Wrangler CLI.'
            : 'Abuse / DMCA submissions are logged in D1 (abuse_reports) and dispatched via Brevo API to moderation plus a reporter receipt. Add the BREVO_API_KEY secret in Cloudflare Dashboard (Workers & Pages → vzgames → Settings → Variables and Secrets) or via Wrangler CLI.'}
        </p>
        <dl className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs pt-1">
          <div className="p-3 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-200/80 dark:border-[#1E232F]">
            <dt className="text-slate-500 dark:text-slate-400">Worker Secret (Wajib)</dt>
            <dd className="mt-1 font-mono text-slate-900 dark:text-slate-100">BREVO_API_KEY</dd>
          </div>
          <div className="p-3 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-200/80 dark:border-[#1E232F]">
            <dt className="text-slate-500 dark:text-slate-400">BREVO_SENDER_EMAIL</dt>
            <dd className="mt-1 font-mono text-slate-900 dark:text-slate-100">noreply@imy.li</dd>
          </div>
          <div className="p-3 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-200/80 dark:border-[#1E232F]">
            <dt className="text-slate-500 dark:text-slate-400">BREVO_MODERATION_RECIPIENTS</dt>
            <dd className="mt-1 font-mono text-slate-900 dark:text-slate-100 break-all">
              abuse@imy.li,legal@vz.gay
            </dd>
          </div>
        </dl>
      </section>

      {/* CLI Deployment Commands */}
      <section className="p-6 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">
              {lang === 'id' ? 'Langkah Deploy via Wrangler CLI' : 'Wrangler CLI Deployment Steps'}
            </h2>
          </div>
          <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
            wrangler.toml · cloudflare/schema.sql
          </span>
        </div>

        <pre className="p-4 rounded-xl bg-[#0B0D11] text-slate-100 font-mono text-xs overflow-x-auto leading-relaxed">
{`# 1. Buat resource Cloudflare (D1, R2, KV)
npx wrangler d1 create vz_games_db
npx wrangler r2 bucket create vz-games-bundles
npx wrangler kv namespace create GAMES_KV

# 2. Terapkan skema database D1
npx wrangler d1 execute vz_games_db --remote --file=./cloudflare/schema.sql

# 3. Simpan API key Brevo sebagai Worker Secret (atau lewat Cloudflare Dashboard UI)
npx wrangler secret put BREVO_API_KEY

# 4. Bangun aset statis Vite & deploy Worker
npm run build
npx wrangler deploy`}
        </pre>

        <p className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
          <ArrowRight className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
          <span>
            {lang === 'id'
              ? 'Pastikan variabel VITE_AUTH0_DOMAIN dan VITE_AUTH0_CLIENT_ID diisi saat build produksi agar Auth0 Universal Login aktif penuh.'
              : 'Set VITE_AUTH0_DOMAIN and VITE_AUTH0_CLIENT_ID at build time to enable production Auth0 Universal Login.'}
          </span>
        </p>
      </section>
    </div>
  );
}

export default CloudflareStackView;

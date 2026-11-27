import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  FileText,
  History,
  Lock,
  Server,
} from 'lucide-react';
import { getCopy } from '../data/i18n';
import {
  CHANGELOG_ENTRIES,
  LEGAL_PRIVACY_SECTIONS,
  LEGAL_TERMS_SECTIONS,
  SUB_PROCESSORS,
} from '../data/legalData';
import type {
  AbuseEmailDeliveryStatus,
  AbuseReportPayload,
  AbuseReportRecord,
  Language,
  LegalTab,
} from '../types/games';

interface LegalCenterViewProps {
  lang: Language;
  activeTab: LegalTab;
  onSelectTab: (tab: LegalTab) => void;
}

export function LegalCenterView({
  lang,
  activeTab,
  onSelectTab,
}: LegalCenterViewProps) {
  const t = getCopy(lang);
  const [category, setCategory] = useState<AbuseReportPayload['category']>('gay_rights');
  const [targetUrl, setTargetUrl] = useState('https://games.vz.gay/');
  const [reporterEmail, setReporterEmail] = useState('');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [receipt, setReceipt] = useState<AbuseReportRecord | null>(null);
  const [emailDelivery, setEmailDelivery] = useState<AbuseEmailDeliveryStatus | null>(null);

  const tabs: { id: LegalTab; label: string; icon: typeof FileText }[] = [
    { id: 'terms', label: t.footer.terms, icon: FileText },
    { id: 'privacy', label: t.footer.privacy, icon: Lock },
    { id: 'storage', label: t.footer.storage, icon: Server },
    { id: 'abuse', label: t.footer.abuse, icon: AlertTriangle },
  ];

  const handleSubmitAbuse = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/legal/abuse-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category,
          targetUrl: targetUrl.trim(),
          reporterEmail: reporterEmail.trim(),
          details: details.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal mengirim laporan.');
      }
      setReceipt(data.report);
      setEmailDelivery(data.emailDelivery || null);
      setDetails('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengirim laporan.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="pb-6 border-b border-slate-200 dark:border-[#232732]">
        <p className="font-mono text-xs text-blue-600 dark:text-blue-400">
          PT Galeri Langkah Bahagia Yuwana (galbay) · .gay (GoDaddy) · .li (SWITCH) · UU PDP
        </p>
        <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
          {t.nav.legal}
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">
          {lang === 'id'
            ? 'Dokumen kepatuhan registri domain, kebijakan privasi UU PDP, matriks pemrosesan data Cloudflare & Auth0, serta kanal pelaporan abuse / DMCA untuk games.vz.gay dan *.game.vz.gay.'
            : 'Domain registry compliance, Indonesia UU PDP privacy policy, Cloudflare & Auth0 sub-processor matrix, and abuse / DMCA takedown reporting for games.vz.gay and *.game.vz.gay.'}
        </p>
      </div>

      {/* Tab Selector */}
      <div
        role="tablist"
        aria-label="Legal sections"
        className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#141821] w-fit"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelectTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-white dark:bg-[#232938] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Terms */}
      {activeTab === 'terms' && (
        <div className="space-y-4">
          {LEGAL_TERMS_SECTIONS.map((sec) => (
            <article
              key={sec.id}
              className="p-6 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-2.5"
            >
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {sec.title[lang]}
              </h2>
              {sec.paragraphs[lang].map((p, idx) => (
                <p
                  key={idx}
                  className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed"
                >
                  {p}
                </p>
              ))}
            </article>
          ))}
        </div>
      )}

      {/* Privacy */}
      {activeTab === 'privacy' && (
        <div className="space-y-4">
          {LEGAL_PRIVACY_SECTIONS.map((sec) => (
            <article
              key={sec.id}
              className="p-6 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-2.5"
            >
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {sec.title[lang]}
              </h2>
              {sec.paragraphs[lang].map((p, idx) => (
                <p
                  key={idx}
                  className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed"
                >
                  {p}
                </p>
              ))}
            </article>
          ))}
        </div>
      )}

      {/* Storage & Sub-Processors */}
      {activeTab === 'storage' && (
        <div className="rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#232732] text-xs text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4 font-medium">
                  {lang === 'id' ? 'Penyedia' : 'Provider'}
                </th>
                <th className="py-3 px-4 font-medium">
                  {lang === 'id' ? 'Peran Infrastruktur' : 'Infrastructure Role'}
                </th>
                <th className="py-3 px-4 font-medium">
                  {lang === 'id' ? 'Data yang Disimpan' : 'Stored Data'}
                </th>
                <th className="py-3 px-4 font-medium text-right">
                  {lang === 'id' ? 'Kebijakan' : 'Policy'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#1D222E]">
              {SUB_PROCESSORS.map((sp) => (
                <tr key={sp.provider}>
                  <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-white align-top">
                    {sp.provider}
                  </td>
                  <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 align-top">
                    {sp.role[lang]}
                  </td>
                  <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 align-top">
                    {sp.dataStored[lang]}
                  </td>
                  <td className="py-3.5 px-4 text-right align-top">
                    <a
                      href={sp.policyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
                    >
                      <span>{lang === 'id' ? 'Buka' : 'View'}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Abuse / DMCA Form */}
      {activeTab === 'abuse' && (
        <div className="max-w-2xl p-6 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-5">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {lang === 'id'
                ? 'Formulir Pelaporan Abuse, Kode Berbahaya & DMCA'
                : 'Abuse, Malicious Code & DMCA Takedown Report'}
            </h2>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {lang === 'id'
                ? 'Setiap laporan tercatat dengan nomor tiket resmi (VZG-YYYY-XXXXXX) dan diteruskan ke tim moderasi abuse@imy.li / legal@vz.gay.'
                : 'Every submission receives a tracked ticket number (VZG-YYYY-XXXXXX) routed to abuse@imy.li / legal@vz.gay.'}
            </p>
          </div>

          {receipt && (
            <div
              role="status"
              className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/60 space-y-1"
            >
              <div className="flex items-center gap-2 text-sm font-bold text-emerald-800 dark:text-emerald-300">
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {lang === 'id' ? 'Laporan Diterima' : 'Report Logged'} ·{' '}
                  <span className="font-mono">{receipt.ticketId}</span>
                </span>
              </div>
              <p className="text-xs text-emerald-700 dark:text-emerald-300/90">
                Target: <span className="font-mono">{receipt.targetUrl}</span>
              </p>
              <p className="text-xs text-emerald-700/90 dark:text-emerald-300/80">
                {emailDelivery?.reporterConfirmed
                  ? lang === 'id'
                    ? `Salinan konfirmasi tiket telah dikirim ke ${receipt.reporterEmail} dan diteruskan ke tim moderasi.`
                    : `A ticket confirmation copy has been sent to ${receipt.reporterEmail} and routed to our moderation team.`
                  : lang === 'id'
                  ? 'Tiket tercatat aman di antrean moderasi D1. Simpan nomor tiket di atas untuk tindak lanjut.'
                  : 'Your ticket is safely logged in our moderation queue. Keep the ticket ID above for follow-up.'}
              </p>
            </div>
          )}

          <form onSubmit={handleSubmitAbuse} className="space-y-4">
            <div>
              <label
                htmlFor="abuse-category"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                {lang === 'id' ? 'Kategori Pelanggaran' : 'Violation Category'}
              </label>
              <select
                id="abuse-category"
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as AbuseReportPayload['category'])
                }
                className="w-full px-3 py-2 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-300 dark:border-[#2A3040] text-sm text-slate-900 dark:text-white"
              >
                <option value="gay_rights">
                  .gay Rights Protections (Hate Speech / Harassment)
                </option>
                <option value="malicious_code">
                  {lang === 'id'
                    ? 'Kode Berbahaya / Phishing / Crypto-miner'
                    : 'Malicious Code / Phishing / Crypto-miner'}
                </option>
                <option value="dmca_copyright">
                  {lang === 'id' ? 'Pelanggaran Hak Cipta (DMCA)' : 'Copyright Infringement (DMCA)'}
                </option>
                <option value="li_phishing_spam">
                  .li (SWITCH) Anti-Phishing / Domain Abuse
                </option>
                <option value="pdp_privacy">
                  {lang === 'id' ? 'Pelanggaran Privasi (UU PDP)' : 'Privacy Violation (UU PDP)'}
                </option>
              </select>
            </div>

            <div>
              <label
                htmlFor="abuse-target-url"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                {lang === 'id' ? 'URL Game / Subdomain Terkait' : 'Reported Game / Subdomain URL'}
              </label>
              <input
                id="abuse-target-url"
                type="url"
                required
                value={targetUrl}
                onChange={(e) => setTargetUrl(e.target.value)}
                placeholder="https://contoh.game.vz.gay"
                className="w-full px-3 py-2 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-300 dark:border-[#2A3040] font-mono text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="abuse-email"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                {lang === 'id' ? 'Email Pelapor' : 'Reporter Email'}
              </label>
              <input
                id="abuse-email"
                type="email"
                required
                value={reporterEmail}
                onChange={(e) => setReporterEmail(e.target.value)}
                placeholder="pelapor@contoh.id"
                className="w-full px-3 py-2 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-300 dark:border-[#2A3040] text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="abuse-details"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                {lang === 'id' ? 'Kronologi & Bukti (min. 10 karakter)' : 'Details & Evidence (min 10 chars)'}
              </label>
              <textarea
                id="abuse-details"
                rows={4}
                required
                minLength={10}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder={
                  lang === 'id'
                    ? 'Jelaskan konten atau perilaku yang melanggar kebijakan...'
                    : 'Describe the policy violation or copyright claim...'
                }
                className="w-full px-3 py-2 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-300 dark:border-[#2A3040] text-sm text-slate-900 dark:text-white resize-y"
              />
            </div>

            {errorMsg && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
            >
              {submitting
                ? lang === 'id'
                  ? 'Mengirim...'
                  : 'Submitting...'
                : lang === 'id'
                ? 'Kirim Laporan Resmi'
                : 'Submit Official Report'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

interface ChangelogViewProps {
  lang: Language;
}

export function ChangelogView({ lang }: ChangelogViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<
    'all' | 'games' | 'studio' | 'portal' | 'infra'
  >('all');

  const items = CHANGELOG_ENTRIES.filter((entry) =>
    categoryFilter === 'all' ? true : entry.category === categoryFilter
  );

  const categoryLabels: Record<'games' | 'studio' | 'portal' | 'infra', string> = {
    games: 'Mini-Games',
    studio: 'Studio',
    portal: lang === 'id' ? 'Portal & SEO' : 'Portal & SEO',
    infra: lang === 'id' ? 'Infrastruktur & Keamanan' : 'Infra & Security',
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="pb-6 border-b border-slate-200 dark:border-[#232732] flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-blue-600 dark:text-blue-400">
            v0.5.0-dev · Under Development · games.vz.gay
          </p>
          <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <History className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            <span>{lang === 'id' ? 'Catatan Perubahan (Changelog)' : 'Release Changelog'}</span>
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
            {lang === 'id'
              ? 'Riwayat pengembangan bertahap dari rilis v0.1.0-dev hingga v0.5.0-dev (21+ mini-games bawaan, Studio Kreator HTML5, integrasi Brevo, & SEO).'
              : 'Phased release history from v0.1.0-dev through v0.5.0-dev (21+ built-in mini-games, HTML5 Creator Studio, Brevo integration, & SEO).'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#141821]">
          {(
            [
              ['all', lang === 'id' ? 'Semua' : 'All'],
              ['games', 'Mini-Games'],
              ['studio', 'Studio'],
              ['portal', 'Portal & SEO'],
              ['infra', lang === 'id' ? 'Infrastruktur' : 'Infra'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setCategoryFilter(id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                categoryFilter === id
                  ? 'bg-white dark:bg-[#232938] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        {items.map((entry) => (
          <article
            key={entry.version}
            className="p-6 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
              <div className="flex items-center gap-2">
                <span className="font-bold text-blue-600 dark:text-blue-400">
                  {entry.version} · Under Development
                </span>
                <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-[#1E232F] text-slate-600 dark:text-slate-300 text-[11px]">
                  {categoryLabels[entry.category]}
                </span>
              </div>
              <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                {entry.date}
              </span>
            </div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {entry.title[lang]}
            </h2>
            <ul className="space-y-1.5 text-sm text-slate-600 dark:text-slate-300 list-disc pl-5">
              {entry.notes[lang].map((note, idx) => (
                <li key={idx} className="leading-relaxed">
                  {note}
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </div>
  );
}

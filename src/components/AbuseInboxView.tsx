import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  ExternalLink,
  Inbox,
  Mail,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { getCopy } from '../data/i18n';
import type { AbuseReportPayload, AbuseReportRecord, Language } from '../types/games';
import { ABUSE_CATEGORY_LABELS } from '../utils/brevoAbuseMailer';
import { sanitizeSafeUrl } from '../utils/routingEngine';

interface AbuseInboxViewProps {
  lang: Language;
  adminEmail: string;
  getAccessToken: () => Promise<string | null>;
}

interface AdminAbuseReportsResponse {
  reports: AbuseReportRecord[];
  total: number;
  verifiedAdmin: string;
  brevoConfigured: boolean;
  senderEmail: string;
  moderationRecipients: string[];
  source?: string;
}

type CategoryFilter = 'all' | AbuseReportPayload['category'];

const CATEGORY_ORDER: AbuseReportPayload['category'][] = [
  'gay_rights',
  'malicious_code',
  'dmca_copyright',
  'li_phishing_spam',
  'pdp_privacy',
];

const CATEGORY_SHORT_LABELS: Record<
  AbuseReportPayload['category'],
  { id: string; en: string; tone: string }
> = {
  gay_rights: {
    id: '.gay Rights',
    en: '.gay Rights',
    tone: 'text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900/60',
  },
  malicious_code: {
    id: 'Kode Berbahaya',
    en: 'Malicious Code',
    tone: 'text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900/60',
  },
  dmca_copyright: {
    id: 'DMCA / Hak Cipta',
    en: 'DMCA / Copyright',
    tone: 'text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-900/60',
  },
  li_phishing_spam: {
    id: '.li Anti-Phishing',
    en: '.li Anti-Phishing',
    tone: 'text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/40 border-purple-200 dark:border-purple-900/60',
  },
  pdp_privacy: {
    id: 'Privasi UU PDP',
    en: 'UU PDP Privacy',
    tone: 'text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/40 border-teal-200 dark:border-teal-900/60',
  },
};

function formatDateTime(iso: string, lang: Language): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  try {
    return new Intl.DateTimeFormat(lang === 'id' ? 'id-ID' : 'en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(date);
  } catch {
    return iso;
  }
}

export function AbuseInboxView({
  lang,
  adminEmail,
  getAccessToken,
}: AbuseInboxViewProps) {
  const t = getCopy(lang);
  const [reports, setReports] = useState<AbuseReportRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [actionMsg, setActionMsg] = useState('');
  const [verifiedAdmin, setVerifiedAdmin] = useState(adminEmail);
  const [brevoConfigured, setBrevoConfigured] = useState<boolean | null>(null);
  const [senderEmail, setSenderEmail] = useState('noreply@imy.li');
  const [moderationRecipients, setModerationRecipients] = useState<string[]>([
    'abuse@imy.li',
    'legal@vz.gay',
  ]);

  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadReports = useCallback(
    async (isManualRefresh = false) => {
      if (isManualRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setErrorMsg('');

      try {
        const token = await getAccessToken();
        if (!token) {
          throw new Error(
            lang === 'id'
              ? 'Token Auth0 SSO pemilik tidak tersedia. Silakan masuk ulang.'
              : 'Owner Auth0 SSO token is unavailable. Please sign in again.'
          );
        }

        const res = await fetch('/api/admin/abuse-reports', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = (await res.json().catch(() => ({}))) as Partial<AdminAbuseReportsResponse> & {
          error?: string;
        };

        if (!res.ok) {
          throw new Error(
            data.error ||
              (lang === 'id'
                ? 'Gagal memuat daftar laporan abuse dari server.'
                : 'Failed to load abuse reports from server.')
          );
        }

        setReports(Array.isArray(data.reports) ? data.reports : []);
        if (data.verifiedAdmin) setVerifiedAdmin(data.verifiedAdmin);
        if (typeof data.brevoConfigured === 'boolean') {
          setBrevoConfigured(data.brevoConfigured);
        }
        if (data.senderEmail) setSenderEmail(data.senderEmail);
        if (Array.isArray(data.moderationRecipients) && data.moderationRecipients.length > 0) {
          setModerationRecipients(data.moderationRecipients);
        }
      } catch (err) {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : lang === 'id'
            ? 'Gagal memuat kotak masuk laporan.'
            : 'Failed to load abuse inbox.'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [getAccessToken, lang]
  );

  useEffect(() => {
    void loadReports(false);
  }, [loadReports]);

  const handleDelete = async (ticketId: string) => {
    setDeletingId(ticketId);
    setErrorMsg('');
    setActionMsg('');
    try {
      const token = await getAccessToken();
      if (!token) {
        throw new Error(
          lang === 'id'
            ? 'Sesi Auth0 pemilik diperlukan untuk menghapus tiket.'
            : 'Owner Auth0 session is required to delete tickets.'
        );
      }
      const res = await fetch(`/api/admin/abuse-reports/${encodeURIComponent(ticketId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(
          data.error ||
            (lang === 'id' ? 'Gagal menghapus tiket laporan.' : 'Failed to delete report ticket.')
        );
      }
      setReports((prev) => prev.filter((item) => item.ticketId !== ticketId));
      setConfirmDeleteId(null);
      setActionMsg(
        lang === 'id'
          ? `Tiket ${ticketId} berhasil dihapus dari database.`
          : `Ticket ${ticketId} was permanently deleted.`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : lang === 'id'
          ? 'Gagal menghapus tiket.'
          : 'Failed to delete ticket.'
      );
    } finally {
      setDeletingId(null);
    }
  };

  const handleCopyTicketId = async (ticketId: string) => {
    try {
      await navigator.clipboard.writeText(ticketId);
      setCopiedId(ticketId);
      window.setTimeout(() => {
        setCopiedId((current) => (current === ticketId ? null : current));
      }, 1800);
    } catch {
      // Ignore clipboard permission errors in restricted contexts
    }
  };

  const categoryCounts = useMemo(() => {
    const counts: Record<AbuseReportPayload['category'], number> = {
      gay_rights: 0,
      malicious_code: 0,
      dmca_copyright: 0,
      li_phishing_spam: 0,
      pdp_privacy: 0,
    };
    for (const report of reports) {
      if (report.category in counts) {
        counts[report.category] += 1;
      }
    }
    return counts;
  }, [reports]);

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return reports.filter((report) => {
      if (categoryFilter !== 'all' && report.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        report.ticketId.toLowerCase().includes(q) ||
        report.targetUrl.toLowerCase().includes(q) ||
        report.reporterEmail.toLowerCase().includes(q) ||
        report.details.toLowerCase().includes(q)
      );
    });
  }, [categoryFilter, reports, searchQuery]);

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="pb-6 border-b border-slate-200 dark:border-[#232732] flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-blue-600 dark:text-blue-400">
            {t.abuseInbox.kicker}
          </p>
          <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <Inbox className="w-6 h-6 text-blue-600 dark:text-blue-400 shrink-0" />
            <span>{t.abuseInbox.title}</span>
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">
            {t.abuseInbox.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="text-right font-mono text-xs">
            <div className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{lang === 'id' ? 'Pemilik Terverifikasi' : 'Verified Owner'}</span>
            </div>
            <div className="text-slate-600 dark:text-slate-300">{verifiedAdmin}</div>
          </div>

          <button
            type="button"
            onClick={() => void loadReports(true)}
            disabled={refreshing || loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{lang === 'id' ? 'Muat Ulang' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* Summary & Brevo Delivery Readiness Strip */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732]">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {lang === 'id' ? 'Total Tiket Tercatat (D1)' : 'Total Logged Tickets (D1)'}
          </p>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {reports.length}
          </p>
          <p className="mt-1 font-mono text-[11px] text-slate-500 dark:text-slate-400">
            {lang === 'id'
              ? `Ditampilkan: ${filteredReports.length} tiket`
              : `Showing: ${filteredReports.length} tickets`}
          </p>
        </div>

        <div className="lg:col-span-2 p-4 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
              <Mail className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <span>
                {lang === 'id'
                  ? 'Notifikasi Email Brevo (Domain imy.li)'
                  : 'Brevo Email Delivery (imy.li Domain)'}
              </span>
            </div>
            <p className="font-mono text-[11px] text-slate-600 dark:text-slate-300 break-all">
              {lang === 'id' ? 'Pengirim:' : 'Sender:'} {senderEmail} →{' '}
              {moderationRecipients.join(', ')} (+ {lang === 'id' ? 'konfirmasi pelapor' : 'reporter receipt'})
            </p>
          </div>

          <div
            className={`px-3 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap self-start sm:self-center ${
              brevoConfigured
                ? 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300'
                : 'bg-amber-50 dark:bg-amber-950/35 border-amber-200 dark:border-amber-800/60 text-amber-800 dark:text-amber-300'
            }`}
          >
            {brevoConfigured === null
              ? lang === 'id'
                ? 'Memeriksa Brevo...'
                : 'Checking Brevo...'
              : brevoConfigured
              ? lang === 'id'
                ? 'BREVO_API_KEY Aktif'
                : 'BREVO_API_KEY Active'
              : lang === 'id'
              ? 'Secret BREVO_API_KEY Belum Diisi'
              : 'BREVO_API_KEY Secret Not Set'}
          </div>
        </div>
      </section>

      {/* Filter & Search Bar */}
      <section className="p-4 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              lang === 'id'
                ? 'Cari nomor tiket (VZG-...), URL target, email pelapor, atau isi kronologi...'
                : 'Search ticket ID (VZG-...), target URL, reporter email, or report details...'
            }
            aria-label={lang === 'id' ? 'Cari laporan abuse' : 'Search abuse reports'}
            className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-300 dark:border-[#2A3040] text-sm text-slate-900 dark:text-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
              categoryFilter === 'all'
                ? 'bg-slate-900 dark:bg-blue-600 text-white border-slate-900 dark:border-blue-600'
                : 'bg-[#FAFAFA] dark:bg-[#0B0D11] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-[#232732] hover:border-slate-300 dark:hover:border-slate-600'
            }`}
          >
            {lang === 'id' ? 'Semua' : 'All'} ({reports.length})
          </button>
          {CATEGORY_ORDER.map((cat) => {
            const meta = CATEGORY_SHORT_LABELS[cat];
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-900 dark:bg-blue-600 text-white border-slate-900 dark:border-blue-600'
                    : 'bg-[#FAFAFA] dark:bg-[#0B0D11] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-[#232732] hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                {meta[lang]} ({categoryCounts[cat]})
              </button>
            );
          })}
        </div>
      </section>

      {/* Feedback Alerts */}
      {errorMsg && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-900/60 text-sm text-rose-800 dark:text-rose-200 flex items-center gap-2"
        >
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {actionMsg && (
        <div
          role="status"
          className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-900/60 text-xs font-medium text-emerald-800 dark:text-emerald-300"
        >
          {actionMsg}
        </div>
      )}

      {/* Tickets List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="p-5 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] animate-pulse space-y-3"
            >
              <div className="h-4 w-48 rounded bg-slate-200 dark:bg-[#232732]" />
              <div className="h-3 w-80 rounded bg-slate-100 dark:bg-[#1C212D]" />
              <div className="h-14 w-full rounded bg-slate-100 dark:bg-[#1C212D]" />
            </div>
          ))}
        </div>
      ) : filteredReports.length === 0 ? (
        <div className="p-10 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] text-center space-y-2">
          <Inbox className="w-8 h-8 mx-auto text-slate-400" />
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {reports.length === 0
              ? lang === 'id'
                ? 'Belum ada laporan abuse masuk'
                : 'No abuse reports submitted yet'
              : lang === 'id'
              ? 'Tidak ada tiket yang cocok dengan filter'
              : 'No tickets match your current filter'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {reports.length === 0
              ? lang === 'id'
                ? 'Setiap laporan baru dari halaman Legal & Kepatuhan akan otomatis muncul di sini dan dikirim ke email moderasi via Brevo.'
                : 'New reports submitted through Legal & Compliance will automatically appear here and trigger Brevo notifications.'
              : lang === 'id'
              ? 'Coba ubah kata kunci pencarian atau pilih kategori "Semua".'
              : 'Try adjusting your search keywords or switching back to "All".'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredReports.map((report) => {
            const safeTarget = sanitizeSafeUrl(report.targetUrl);
            const catMeta = CATEGORY_SHORT_LABELS[report.category];
            const fullCatLabel = ABUSE_CATEGORY_LABELS[report.category]?.[lang] || report.category;
            const isConfirming = confirmDeleteId === report.ticketId;
            const isDeleting = deletingId === report.ticketId;
            const mailtoSubject = encodeURIComponent(
              `[Re: ${report.ticketId}] Moderasi VZ Games`
            );

            return (
              <article
                key={report.ticketId}
                className="p-5 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4"
              >
                {/* Top row: Ticket ID, Category, Timestamp */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                      {report.ticketId}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopyTicketId(report.ticketId)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium bg-slate-100 dark:bg-[#1C212D] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                    >
                      {copiedId === report.ticketId ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                          <span>{lang === 'id' ? 'Disalin' : 'Copied'}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>{lang === 'id' ? 'Salin ID' : 'Copy ID'}</span>
                        </>
                      )}
                    </button>
                    <span
                      className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold ${
                        catMeta?.tone ||
                        'text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-[#1C212D] border-slate-200 dark:border-[#232732]'
                      }`}
                    >
                      {fullCatLabel}
                    </span>
                  </div>

                  <time
                    dateTime={report.submittedAt}
                    className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums"
                  >
                    {formatDateTime(report.submittedAt, lang)}
                  </time>
                </div>

                {/* Metadata Grid: Target URL & Reporter Email */}
                <dl className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-200/80 dark:border-[#1E232F]">
                    <dt className="text-slate-500 dark:text-slate-400">
                      {lang === 'id' ? 'URL Game / Subdomain Terlapor' : 'Reported Target URL'}
                    </dt>
                    <dd className="mt-1 font-mono text-slate-900 dark:text-slate-100 break-all">
                      {safeTarget ? (
                        <a
                          href={safeTarget}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline"
                        >
                          <span>{safeTarget}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      ) : (
                        <span>{report.targetUrl}</span>
                      )}
                    </dd>
                  </div>

                  <div className="p-3 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-200/80 dark:border-[#1E232F]">
                    <dt className="text-slate-500 dark:text-slate-400">
                      {lang === 'id' ? 'Email Pelapor' : 'Reporter Email'}
                    </dt>
                    <dd className="mt-1 font-mono text-slate-900 dark:text-slate-100 break-all flex items-center justify-between gap-2">
                      <span>{report.reporterEmail}</span>
                      <a
                        href={`mailto:${encodeURIComponent(report.reporterEmail)}?subject=${mailtoSubject}`}
                        className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline shrink-0 font-sans font-semibold"
                      >
                        <Mail className="w-3 h-3" />
                        <span>{lang === 'id' ? 'Balas' : 'Reply'}</span>
                      </a>
                    </dd>
                  </div>
                </dl>

                {/* Chronology & Evidence */}
                <div className="p-3.5 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-200/80 dark:border-[#1E232F]">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1.5">
                    {lang === 'id' ? 'Kronologi & Bukti' : 'Chronology & Evidence'}
                  </p>
                  <p className="text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap break-words leading-relaxed">
                    {report.details}
                  </p>
                </div>

                {/* Footer Actions: Inline two-step Delete */}
                <div className="pt-1 flex flex-wrap items-center justify-end gap-2">
                  {isConfirming ? (
                    <>
                      <span className="text-xs text-rose-700 dark:text-rose-300 mr-1">
                        {lang === 'id'
                          ? 'Hapus permanen tiket ini dari D1?'
                          : 'Permanently delete this ticket from D1?'}
                      </span>
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => void handleDelete(report.ticketId)}
                        className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                      >
                        {isDeleting
                          ? lang === 'id'
                            ? 'Menghapus...'
                            : 'Deleting...'
                          : lang === 'id'
                          ? 'Ya, Hapus Permanen'
                          : 'Confirm Delete'}
                      </button>
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-[#2A3040] text-slate-700 dark:text-slate-300 text-xs font-semibold cursor-pointer"
                      >
                        {lang === 'id' ? 'Batal' : 'Cancel'}
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(report.ticketId)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{lang === 'id' ? 'Hapus Tiket' : 'Delete Ticket'}</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default AbuseInboxView;

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Globe,
  Inbox,
  Mail,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { getCopy } from '../data/i18n';
import type {
  AbuseReportPayload,
  AbuseReportRecord,
  Language,
  StandaloneAccessRequestRecord,
  StandaloneRequestStatus,
  StandaloneWhitelistEntry,
} from '../types/games';
import { ABUSE_CATEGORY_LABELS } from '../utils/brevoAbuseMailer';
import { sanitizeSafeUrl } from '../utils/routingEngine';

interface AbuseInboxViewProps {
  lang: Language;
  adminEmail: string;
  getAccessToken: () => Promise<string | null>;
  onRefreshCatalog?: () => void;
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

interface AdminStandaloneRequestsResponse {
  requests: StandaloneAccessRequestRecord[];
  whitelist: StandaloneWhitelistEntry[];
  total: number;
  pendingCount: number;
  verifiedAdmin: string;
  brevoConfigured: boolean;
}

type InboxTab = 'abuse' | 'standalone';
type CategoryFilter = 'all' | AbuseReportPayload['category'];
type StandaloneStatusFilter = 'all' | StandaloneRequestStatus;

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
  onRefreshCatalog,
}: AbuseInboxViewProps) {
  const t = getCopy(lang);
  const [inboxTab, setInboxTab] = useState<InboxTab>('abuse');
  const [reports, setReports] = useState<AbuseReportRecord[]>([]);
  const [standaloneRequests, setStandaloneRequests] = useState<StandaloneAccessRequestRecord[]>([]);
  const [standaloneWhitelist, setStandaloneWhitelist] = useState<StandaloneWhitelistEntry[]>([]);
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
  const [standaloneStatusFilter, setStandaloneStatusFilter] =
    useState<StandaloneStatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [reviewingTicketId, setReviewingTicketId] = useState<string | null>(null);
  const [adminNotesByTicket, setAdminNotesByTicket] = useState<Record<string, string>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Manual Whitelist Add State
  const [newWhitelistEmail, setNewWhitelistEmail] = useState('');
  const [newWhitelistNote, setNewWhitelistNote] = useState('');
  const [addingWhitelist, setAddingWhitelist] = useState(false);
  const [removingWhitelistEmail, setRemovingWhitelistEmail] = useState<string | null>(null);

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

        const [abuseRes, standaloneRes] = await Promise.all([
          fetch('/api/admin/abuse-reports', {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch('/api/admin/standalone-requests', {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        const data = (await abuseRes.json().catch(() => ({}))) as Partial<AdminAbuseReportsResponse> & {
          error?: string;
        };

        if (!abuseRes.ok) {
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

        if (standaloneRes.ok) {
          const stData = (await standaloneRes
            .json()
            .catch(() => ({}))) as Partial<AdminStandaloneRequestsResponse>;
          setStandaloneRequests(Array.isArray(stData.requests) ? stData.requests : []);
          setStandaloneWhitelist(Array.isArray(stData.whitelist) ? stData.whitelist : []);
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

  const handleStandaloneDecision = async (
    ticketId: string,
    decision: 'approved' | 'rejected',
    promoteGame = false
  ) => {
    setReviewingTicketId(ticketId);
    setErrorMsg('');
    setActionMsg('');
    try {
      const token = await getAccessToken();
      if (!token) {
        throw new Error(
          lang === 'id'
            ? 'Sesi Auth0 pemilik diperlukan.'
            : 'Owner Auth0 session is required.'
        );
      }
      const res = await fetch(
        `/api/admin/standalone-requests/${encodeURIComponent(ticketId)}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            decision,
            adminNote: (adminNotesByTicket[ticketId] || '').trim() || undefined,
            promoteGame,
          }),
        }
      );
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        request?: StandaloneAccessRequestRecord;
        whitelist?: StandaloneWhitelistEntry[];
        promotedGameSlug?: string | null;
      };
      if (!res.ok || !data.request) {
        throw new Error(
          data.error ||
            (lang === 'id'
              ? 'Gagal memperbarui status permintaan Standalone.'
              : 'Failed to update Standalone request status.')
        );
      }
      setStandaloneRequests((prev) =>
        prev.map((item) => (item.ticketId === ticketId ? data.request! : item))
      );
      if (Array.isArray(data.whitelist)) {
        setStandaloneWhitelist(data.whitelist);
      }
      if (data.promotedGameSlug) {
        onRefreshCatalog?.();
      }
      setActionMsg(
        decision === 'approved'
          ? data.promotedGameSlug
            ? lang === 'id'
              ? `Tiket ${ticketId} disetujui, kreator masuk whitelist, dan ${data.promotedGameSlug}.game.vz.gay diaktifkan.`
              : `Ticket ${ticketId} approved, creator whitelisted, and ${data.promotedGameSlug}.game.vz.gay activated.`
            : lang === 'id'
            ? `Tiket ${ticketId} disetujui & email kreator ditambahkan ke whitelist Standalone.`
            : `Ticket ${ticketId} approved & creator added to Standalone whitelist.`
          : lang === 'id'
          ? `Tiket ${ticketId} ditandai ditolak.`
          : `Ticket ${ticketId} marked as rejected.`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : lang === 'id'
          ? 'Gagal memproses keputusan.'
          : 'Failed to process decision.'
      );
    } finally {
      setReviewingTicketId(null);
    }
  };

  const handleDeleteStandaloneRequest = async (ticketId: string) => {
    setDeletingId(ticketId);
    setErrorMsg('');
    setActionMsg('');
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Unauthorized');
      const res = await fetch(
        `/api/admin/standalone-requests/${encodeURIComponent(ticketId)}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menghapus tiket permintaan.');
      }
      setStandaloneRequests((prev) => prev.filter((item) => item.ticketId !== ticketId));
      setConfirmDeleteId(null);
      setActionMsg(
        lang === 'id'
          ? `Tiket permintaan ${ticketId} berhasil dihapus.`
          : `Request ticket ${ticketId} deleted.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menghapus tiket.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleAddWhitelist = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = newWhitelistEmail.trim().toLowerCase();
    if (!email) return;
    setAddingWhitelist(true);
    setErrorMsg('');
    setActionMsg('');
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Unauthorized');
      const res = await fetch('/api/admin/standalone-whitelist', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          email,
          note: newWhitelistNote.trim() || undefined,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        whitelist?: StandaloneWhitelistEntry[];
      };
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menambahkan email ke whitelist.');
      }
      if (Array.isArray(data.whitelist)) {
        setStandaloneWhitelist(data.whitelist);
      }
      setNewWhitelistEmail('');
      setNewWhitelistNote('');
      onRefreshCatalog?.();
      setActionMsg(
        lang === 'id'
          ? `${email} berhasil ditambahkan ke Whitelist Standalone.`
          : `${email} added to Standalone Whitelist.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menambah whitelist.');
    } finally {
      setAddingWhitelist(false);
    }
  };

  const handleRemoveWhitelist = async (email: string) => {
    setRemovingWhitelistEmail(email);
    setErrorMsg('');
    setActionMsg('');
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Unauthorized');
      const res = await fetch(
        `/api/admin/standalone-whitelist/${encodeURIComponent(email)}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        whitelist?: StandaloneWhitelistEntry[];
      };
      if (!res.ok) {
        throw new Error(data.error || 'Gagal mencabut izin whitelist.');
      }
      if (Array.isArray(data.whitelist)) {
        setStandaloneWhitelist(data.whitelist);
      } else {
        setStandaloneWhitelist((prev) => prev.filter((item) => item.email !== email));
      }
      onRefreshCatalog?.();
      setActionMsg(
        lang === 'id'
          ? `Izin Standalone untuk ${email} telah dicabut.`
          : `Standalone permission revoked for ${email}.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mencabut whitelist.');
    } finally {
      setRemovingWhitelistEmail(null);
    }
  };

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

  const pendingStandaloneCount = useMemo(
    () => standaloneRequests.filter((r) => r.status === 'pending').length,
    [standaloneRequests]
  );

  const filteredStandaloneRequests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return standaloneRequests.filter((req) => {
      if (standaloneStatusFilter !== 'all' && req.status !== standaloneStatusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        req.ticketId.toLowerCase().includes(q) ||
        req.gameSlug.toLowerCase().includes(q) ||
        req.gameTitle.toLowerCase().includes(q) ||
        req.requesterEmail.toLowerCase().includes(q) ||
        req.requesterName.toLowerCase().includes(q) ||
        req.reason.toLowerCase().includes(q)
      );
    });
  }, [standaloneRequests, standaloneStatusFilter, searchQuery]);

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

      {/* Primary Moderation Section Tabs: Abuse Reports vs Standalone URL Requests */}
      <div
        role="tablist"
        aria-label={lang === 'id' ? 'Tab Moderasi Admin' : 'Admin Moderation Tabs'}
        className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-[#232732] pb-3"
      >
        <button
          type="button"
          role="tab"
          aria-selected={inboxTab === 'abuse'}
          data-testid="moderation-tab-abuse"
          onClick={() => {
            setInboxTab('abuse');
            setSearchQuery('');
          }}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
            inboxTab === 'abuse'
              ? 'bg-slate-900 dark:bg-blue-600 text-white border-transparent'
              : 'bg-white dark:bg-[#13161C] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-[#232732] hover:border-slate-300 dark:hover:border-slate-600'
          }`}
        >
          <Inbox className="w-3.5 h-3.5" />
          <span>{lang === 'id' ? 'Laporan Abuse & DMCA' : 'Abuse & DMCA Reports'}</span>
          <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-black/10 dark:bg-white/10">
            {reports.length}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={inboxTab === 'standalone'}
          data-testid="moderation-tab-standalone"
          onClick={() => {
            setInboxTab('standalone');
            setSearchQuery('');
          }}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
            inboxTab === 'standalone'
              ? 'bg-slate-900 dark:bg-blue-600 text-white border-transparent'
              : 'bg-white dark:bg-[#13161C] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-[#232732] hover:border-slate-300 dark:hover:border-slate-600'
          }`}
        >
          <Globe className="w-3.5 h-3.5" />
          <span>
            {lang === 'id' ? 'Permintaan Standalone URL' : 'Standalone URL Requests'}
          </span>
          <span
            className={`font-mono text-[11px] px-1.5 py-0.5 rounded ${
              pendingStandaloneCount > 0
                ? 'bg-amber-500 text-white'
                : 'bg-black/10 dark:bg-white/10'
            }`}
          >
            {pendingStandaloneCount > 0
              ? `${pendingStandaloneCount} ${lang === 'id' ? 'baru' : 'pending'}`
              : standaloneRequests.length}
          </span>
        </button>
      </div>

      {/* Summary & Brevo Delivery Readiness Strip */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732]">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {inboxTab === 'abuse'
              ? lang === 'id'
                ? 'Total Tiket Abuse (D1)'
                : 'Total Abuse Tickets (D1)'
              : lang === 'id'
              ? 'Permintaan Standalone & Whitelist'
              : 'Standalone Requests & Whitelist'}
          </p>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {inboxTab === 'abuse' ? reports.length : standaloneRequests.length}
          </p>
          <p className="mt-1 font-mono text-[11px] text-slate-500 dark:text-slate-400">
            {inboxTab === 'abuse'
              ? lang === 'id'
                ? `Ditampilkan: ${filteredReports.length} tiket`
                : `Showing: ${filteredReports.length} tickets`
              : lang === 'id'
              ? `Menunggu: ${pendingStandaloneCount} · Whitelist: ${standaloneWhitelist.length} kreator`
              : `Pending: ${pendingStandaloneCount} · Whitelist: ${standaloneWhitelist.length} creators`}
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
              {moderationRecipients.join(', ')} (+ {lang === 'id' ? 'konfirmasi pemohon/pelapor' : 'requester/reporter receipt'})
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
              inboxTab === 'abuse'
                ? lang === 'id'
                  ? 'Cari nomor tiket (VZG-...), URL target, email pelapor, atau isi kronologi...'
                  : 'Search ticket ID (VZG-...), target URL, reporter email, or report details...'
                : lang === 'id'
                ? 'Cari nomor tiket (VZS-...), slug subdomain, judul game, email kreator, atau alasan...'
                : 'Search ticket ID (VZS-...), subdomain slug, game title, creator email, or reason...'
            }
            aria-label={lang === 'id' ? 'Cari kotak masuk moderasi' : 'Search moderation inbox'}
            className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-300 dark:border-[#2A3040] text-sm text-slate-900 dark:text-white"
          />
        </div>

        {inboxTab === 'abuse' ? (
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
        ) : (
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', labelId: 'Semua', labelEn: 'All' },
                { id: 'pending', labelId: 'Menunggu', labelEn: 'Pending' },
                { id: 'approved', labelId: 'Disetujui', labelEn: 'Approved' },
                { id: 'rejected', labelId: 'Ditolak', labelEn: 'Rejected' },
              ] as const
            ).map((item) => {
              const count =
                item.id === 'all'
                  ? standaloneRequests.length
                  : standaloneRequests.filter((r) => r.status === item.id).length;
              const active = standaloneStatusFilter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setStandaloneStatusFilter(item.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-slate-900 dark:bg-blue-600 text-white border-slate-900 dark:border-blue-600'
                      : 'bg-[#FAFAFA] dark:bg-[#0B0D11] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-[#232732] hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  {lang === 'id' ? item.labelId : item.labelEn} ({count})
                </button>
              );
            })}
          </div>
        )}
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
      ) : inboxTab === 'abuse' ? (
        filteredReports.length === 0 ? (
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
        )
      ) : (
        <div className="space-y-6">
          {/* Standalone Access Requests List */}
          {filteredStandaloneRequests.length === 0 ? (
            <div className="p-10 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] text-center space-y-2">
              <Globe className="w-8 h-8 mx-auto text-slate-400" />
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {standaloneRequests.length === 0
                  ? lang === 'id'
                    ? 'Belum ada permintaan akses Standalone URL'
                    : 'No Standalone URL access requests yet'
                  : lang === 'id'
                  ? 'Tidak ada permintaan yang cocok dengan filter'
                  : 'No requests match your current filter'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                {standaloneRequests.length === 0
                  ? lang === 'id'
                    ? 'Permintaan akses subdomain *.game.vz.gay dari kreator di Creator Studio akan masuk ke sini dan dikirim via Brevo.'
                    : 'Subdomain *.game.vz.gay access requests from Creator Studio will appear here and trigger Brevo emails.'
                  : lang === 'id'
                  ? 'Coba ubah kata kunci pencarian atau pilih status "Semua".'
                  : 'Try adjusting your search keywords or switching back to "All".'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredStandaloneRequests.map((req) => {
                const isConfirming = confirmDeleteId === req.ticketId;
                const isDeleting = deletingId === req.ticketId;
                const isReviewing = reviewingTicketId === req.ticketId;
                const noteValue = adminNotesByTicket[req.ticketId] ?? req.adminNote ?? '';
                const requestedSubdomain = `${req.gameSlug}.game.vz.gay`;
                const currentPortalUrl = `https://games.vz.gay/play/${req.gameSlug}`;
                const mailtoSubject = encodeURIComponent(
                  `[Re: ${req.ticketId}] Akses Standalone URL ${requestedSubdomain}`
                );
                const statusTone =
                  req.status === 'approved'
                    ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900/60'
                    : req.status === 'rejected'
                    ? 'text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900/60'
                    : 'text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900/60';
                const statusLabel =
                  req.status === 'approved'
                    ? lang === 'id'
                      ? 'Disetujui (Whitelist)'
                      : 'Approved (Whitelisted)'
                    : req.status === 'rejected'
                    ? lang === 'id'
                      ? 'Ditolak'
                      : 'Rejected'
                    : lang === 'id'
                    ? 'Menunggu Review'
                    : 'Pending Review';

                return (
                  <article
                    key={req.ticketId}
                    className="p-5 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4"
                  >
                    {/* Top row */}
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                          {req.ticketId}
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleCopyTicketId(req.ticketId)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium bg-slate-100 dark:bg-[#1C212D] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                        >
                          {copiedId === req.ticketId ? (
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
                          className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold ${statusTone}`}
                        >
                          {statusLabel}
                        </span>
                      </div>

                      <time
                        dateTime={req.submittedAt}
                        className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums"
                      >
                        {formatDateTime(req.submittedAt, lang)}
                      </time>
                    </div>

                    {/* Metadata Grid */}
                    <dl className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                      <div className="p-3 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-200/80 dark:border-[#1E232F]">
                        <dt className="text-slate-500 dark:text-slate-400">
                          {lang === 'id' ? 'Game & Subdomain Diminta' : 'Game & Requested Subdomain'}
                        </dt>
                        <dd className="mt-1 space-y-0.5">
                          <div className="font-semibold text-slate-900 dark:text-white">
                            {req.gameTitle}
                          </div>
                          <div className="font-mono text-blue-600 dark:text-blue-400 break-all">
                            {requestedSubdomain}
                          </div>
                          <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400 break-all">
                            Aktif: {currentPortalUrl}
                          </div>
                        </dd>
                      </div>

                      <div className="p-3 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-200/80 dark:border-[#1E232F]">
                        <dt className="text-slate-500 dark:text-slate-400">
                          {lang === 'id' ? 'Kreator & Email SSO' : 'Creator & SSO Email'}
                        </dt>
                        <dd className="mt-1 space-y-1">
                          <div className="font-semibold text-slate-900 dark:text-white">
                            {req.requesterName}
                          </div>
                          <div className="font-mono text-slate-700 dark:text-slate-200 break-all flex items-center justify-between gap-2">
                            <span>{req.requesterEmail}</span>
                            <a
                              href={`mailto:${encodeURIComponent(req.requesterEmail)}?subject=${mailtoSubject}`}
                              className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline shrink-0 font-sans font-semibold"
                            >
                              <Mail className="w-3 h-3" />
                              <span>{lang === 'id' ? 'Email' : 'Email'}</span>
                            </a>
                          </div>
                        </dd>
                      </div>

                      <div className="p-3 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-200/80 dark:border-[#1E232F]">
                        <dt className="text-slate-500 dark:text-slate-400">
                          {lang === 'id' ? 'Catatan Review Admin' : 'Admin Review Note'}
                        </dt>
                        <dd className="mt-1">
                          <input
                            type="text"
                            value={noteValue}
                            onChange={(e) =>
                              setAdminNotesByTicket((prev) => ({
                                ...prev,
                                [req.ticketId]: e.target.value,
                              }))
                            }
                            placeholder={
                              lang === 'id'
                                ? 'Catatan opsional (dikirim via Brevo)...'
                                : 'Optional note (sent via Brevo)...'
                            }
                            className="w-full px-2.5 py-1.5 rounded-md bg-white dark:bg-[#13161C] border border-slate-300 dark:border-[#2A3040] text-xs text-slate-900 dark:text-white"
                          />
                          {req.reviewedAt && (
                            <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
                              {lang === 'id' ? 'Ditinjau' : 'Reviewed'}: {formatDateTime(req.reviewedAt, lang)}
                            </p>
                          )}
                        </dd>
                      </div>
                    </dl>

                    {/* Reason & Technical Notes */}
                    <div className="p-3.5 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-200/80 dark:border-[#1E232F] space-y-2">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1">
                          {lang === 'id' ? 'Alasan Permintaan Standalone URL' : 'Standalone URL Reason'}
                        </p>
                        <p className="text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap break-words leading-relaxed">
                          {req.reason}
                        </p>
                      </div>
                      {req.cloudflareNotes && (
                        <div className="pt-2 border-t border-slate-200/70 dark:border-[#1E232F]">
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1">
                            {lang === 'id' ? 'Catatan Teknis / Cloudflare' : 'Technical / Cloudflare Notes'}
                          </p>
                          <p className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap break-words">
                            {req.cloudflareNotes}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Action Bar */}
                    <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={isReviewing}
                          onClick={() => void handleStandaloneDecision(req.ticketId, 'approved', false)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>
                            {isReviewing
                              ? lang === 'id'
                                ? 'Memproses...'
                                : 'Processing...'
                              : lang === 'id'
                              ? 'Setujui (+ Whitelist)'
                              : 'Approve (+ Whitelist)'}
                          </span>
                        </button>
                        <button
                          type="button"
                          disabled={isReviewing}
                          onClick={() => void handleStandaloneDecision(req.ticketId, 'approved', true)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                        >
                          <Globe className="w-3.5 h-3.5" />
                          <span>
                            {lang === 'id'
                              ? 'Setujui & Aktifkan Subdomain'
                              : 'Approve & Activate Subdomain'}
                          </span>
                        </button>
                        <button
                          type="button"
                          disabled={isReviewing}
                          onClick={() => void handleStandaloneDecision(req.ticketId, 'rejected', false)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-800/70 text-amber-800 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40 disabled:opacity-50 text-xs font-semibold cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>{lang === 'id' ? 'Tolak' : 'Reject'}</span>
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {isConfirming ? (
                          <>
                            <span className="text-xs text-rose-700 dark:text-rose-300">
                              {lang === 'id' ? 'Hapus permanen tiket ini?' : 'Permanently delete?'}
                            </span>
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => void handleDeleteStandaloneRequest(req.ticketId)}
                              className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                            >
                              {isDeleting
                                ? lang === 'id'
                                  ? 'Menghapus...'
                                  : 'Deleting...'
                                : lang === 'id'
                                ? 'Ya, Hapus'
                                : 'Confirm'}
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
                            onClick={() => setConfirmDeleteId(req.ticketId)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>{lang === 'id' ? 'Hapus' : 'Delete'}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Standalone Whitelist Manager */}
          <section className="p-5 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>
                    {lang === 'id'
                      ? 'Daftar Whitelist Kreator Standalone (*.game.vz.gay)'
                      : 'Standalone Creator Whitelist (*.game.vz.gay)'}
                  </span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {lang === 'id'
                    ? 'Selain Admin Owner, hanya email kreator di daftar ini yang dapat langsung memilih mode Standalone di Creator Studio setelah SSL Cloudflare disiapkan.'
                    : 'Aside from Admin Owner, only whitelisted creator emails here can directly publish to Standalone subdomains once Cloudflare SSL is provisioned.'}
                </p>
              </div>
              <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-slate-100 dark:bg-[#1C212D] text-slate-700 dark:text-slate-300">
                {standaloneWhitelist.length} {lang === 'id' ? 'kreator aktif' : 'active'}
              </span>
            </div>

            <form onSubmit={(e) => void handleAddWhitelist(e)} className="grid grid-cols-1 md:grid-cols-[1fr_1fr_auto] gap-2.5">
              <input
                type="email"
                required
                value={newWhitelistEmail}
                onChange={(e) => setNewWhitelistEmail(e.target.value)}
                placeholder={
                  lang === 'id' ? 'Email kreator (mis. kreator@domain.com)' : 'Creator email (e.g. creator@domain.com)'
                }
                className="px-3 py-2 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-300 dark:border-[#2A3040] text-sm text-slate-900 dark:text-white"
              />
              <input
                type="text"
                value={newWhitelistNote}
                onChange={(e) => setNewWhitelistNote(e.target.value)}
                placeholder={
                  lang === 'id'
                    ? 'Catatan opsional (mis. SSL Advanced aktif)'
                    : 'Optional note (e.g. Cloudflare SSL ready)'
                }
                className="px-3 py-2 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-300 dark:border-[#2A3040] text-sm text-slate-900 dark:text-white"
              />
              <button
                type="submit"
                disabled={addingWhitelist || !newWhitelistEmail.trim()}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>
                  {addingWhitelist
                    ? lang === 'id'
                      ? 'Menambah...'
                      : 'Adding...'
                    : lang === 'id'
                    ? 'Tambah Whitelist'
                    : 'Add Whitelist'}
                </span>
              </button>
            </form>

            {standaloneWhitelist.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
                {lang === 'id'
                  ? 'Belum ada kreator komunitas di whitelist. Saat ini hanya Admin Owner yang memiliki izin publish Standalone langsung.'
                  : 'No community creators whitelisted yet. Currently only Admin Owner can publish directly to Standalone.'}
              </p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-[#232732] border border-slate-200 dark:border-[#232732] rounded-lg overflow-hidden">
                {standaloneWhitelist.map((entry) => (
                  <div
                    key={entry.email}
                    className="p-3 bg-[#FAFAFA] dark:bg-[#0B0D11] flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="font-mono text-xs font-semibold text-slate-900 dark:text-white break-all">
                        {entry.email}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
                        <span>
                          {lang === 'id' ? 'Disetujui oleh' : 'Approved by'}: {entry.approvedBy}
                        </span>
                        <span>•</span>
                        <span>{formatDateTime(entry.approvedAt, lang)}</span>
                        {entry.note && (
                          <>
                            <span>•</span>
                            <span className="text-slate-700 dark:text-slate-300">{entry.note}</span>
                          </>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={removingWhitelistEmail === entry.email}
                      onClick={() => void handleRemoveWhitelist(entry.email)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-50 text-xs font-semibold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>
                        {removingWhitelistEmail === entry.email
                          ? lang === 'id'
                            ? 'Mencabut...'
                            : 'Revoking...'
                          : lang === 'id'
                          ? 'Cabut Izin'
                          : 'Revoke'}
                      </span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

export default AbuseInboxView;

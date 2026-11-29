import { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Globe,
  Lock,
  Mail,
  Send,
  ShieldAlert,
  X,
} from 'lucide-react';
import type {
  AbuseEmailDeliveryStatus,
  AuthUser,
  Language,
  StandaloneAccessRequestRecord,
} from '../../types/games';
import { normalizeSlug } from '../../utils/routingEngine';

interface StandaloneRequestModalProps {
  isOpen: boolean;
  lang: Language;
  user: AuthUser;
  initialGameId?: string;
  initialGameTitle: string;
  initialGameSlug: string;
  getAccessToken: () => Promise<string | null>;
  onOpenSso: () => void;
  onSubmitted: (record: StandaloneAccessRequestRecord) => void;
  onClose: () => void;
}

export function StandaloneRequestModal({
  isOpen,
  lang,
  user,
  initialGameId,
  initialGameTitle,
  initialGameSlug,
  getAccessToken,
  onOpenSso,
  onSubmitted,
  onClose,
}: StandaloneRequestModalProps) {
  const [gameTitle, setGameTitle] = useState(initialGameTitle);
  const [gameSlug, setGameSlug] = useState(normalizeSlug(initialGameSlug));
  const [requesterName, setRequesterName] = useState(user.name || '');
  const [requesterEmail, setRequesterEmail] = useState(user.email || '');
  const [reason, setReason] = useState('');
  const [cloudflareNotes, setCloudflareNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedRecord, setSubmittedRecord] = useState<StandaloneAccessRequestRecord | null>(
    null
  );
  const [emailDelivery, setEmailDelivery] = useState<AbuseEmailDeliveryStatus | null>(null);
  const [copiedTicket, setCopiedTicket] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setGameTitle(initialGameTitle || '');
    setGameSlug(normalizeSlug(initialGameSlug || initialGameTitle || ''));
    setRequesterName(user.name || '');
    setRequesterEmail(user.email || '');
    setReason('');
    setCloudflareNotes('');
    setErrorMsg('');
    setSubmittedRecord(null);
    setEmailDelivery(null);
    setCopiedTicket(false);
  }, [isOpen, initialGameTitle, initialGameSlug, user.name, user.email]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const cleanSlug = normalizeSlug(gameSlug || gameTitle || 'game-anda') || 'game-anda';

  const handleCopyTicket = async (ticketId: string) => {
    try {
      await navigator.clipboard.writeText(ticketId);
      setCopiedTicket(true);
      window.setTimeout(() => setCopiedTicket(false), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!user.isAuthenticated) {
      onOpenSso();
      return;
    }

    if (gameTitle.trim().length < 2) {
      setErrorMsg(
        lang === 'id' ? 'Judul game minimal 2 karakter.' : 'Game title must be at least 2 characters.'
      );
      return;
    }

    if (cleanSlug.length < 3) {
      setErrorMsg(
        lang === 'id'
          ? 'Slug subdomain minimal 3 karakter huruf kecil/angka.'
          : 'Subdomain slug must be at least 3 DNS-safe characters.'
      );
      return;
    }

    if (reason.trim().length < 20) {
      setErrorMsg(
        lang === 'id'
          ? 'Jelaskan alasan teknis kebutuhan subdomain mandiri minimal 20 karakter.'
          : 'Please explain why you need a standalone subdomain (at least 20 characters).'
      );
      return;
    }

    setSubmitting(true);
    try {
      const token = await getAccessToken();
      if (!token) {
        onOpenSso();
        throw new Error(
          lang === 'id'
            ? 'Sesi Auth0 SSO diperlukan untuk mengirim permintaan.'
            : 'An active Auth0 SSO session is required to submit a request.'
        );
      }

      const res = await fetch('/api/standalone-requests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          gameId: initialGameId,
          gameSlug: cleanSlug,
          gameTitle: gameTitle.trim(),
          requesterName: requesterName.trim() || user.name,
          requesterEmail: requesterEmail.trim() || user.email,
          reason: reason.trim(),
          cloudflareNotes: cloudflareNotes.trim() || undefined,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        request?: StandaloneAccessRequestRecord;
        emailDelivery?: AbuseEmailDeliveryStatus;
      };

      if (!res.ok || !data.request) {
        throw new Error(
          data.error ||
            (lang === 'id'
              ? 'Gagal mengirim permintaan akses Standalone URL.'
              : 'Failed to submit Standalone URL access request.')
        );
      }

      setSubmittedRecord(data.request);
      setEmailDelivery(data.emailDelivery || null);
      onSubmitted(data.request);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : lang === 'id'
          ? 'Terjadi kesalahan saat mengirim permintaan.'
          : 'An unexpected error occurred while submitting the request.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="standalone-request-title"
      data-testid="standalone-request-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#252B39] shadow-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">
              <Lock className="w-3.5 h-3.5" />
              <span>Cloudflare 4th-Level SSL · *.game.vz.gay</span>
            </div>
            <h2
              id="standalone-request-title"
              className="font-display text-lg font-bold text-slate-900 dark:text-white"
            >
              {lang === 'id'
                ? 'Ajukan Akses Standalone URL'
                : 'Request Standalone URL Access'}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {lang === 'id'
                ? 'Karena keterbatasan sertifikat SSL Cloudflare pada subdomain tingkat ke-4 (*.game.vz.gay), game komunitas otomatis terbit aman di games.vz.gay/play/$slug. Kirim permintaan ini agar tim pengelola Cloudflare dapat meninjau dan membuka whitelist Standalone untuk akun/game Anda.'
                : 'Due to Cloudflare 4th-level subdomain SSL limits (*.game.vz.gay), community games publish automatically to games.vz.gay/play/$slug. Submit this request so the Cloudflare admin can review and approve Standalone access for your account.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'id' ? 'Tutup dialog' : 'Close modal'}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#1E2430] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {submittedRecord ? (
          <div className="space-y-4" data-testid="standalone-request-success">
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 space-y-2.5">
              <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-semibold text-sm">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  {lang === 'id'
                    ? 'Permintaan Akses Standalone Berhasil Dikirim'
                    : 'Standalone Access Request Submitted'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white dark:bg-[#0B0D11] border border-emerald-200 dark:border-emerald-900/50">
                <div className="text-xs">
                  <span className="text-slate-500 dark:text-slate-400">
                    {lang === 'id' ? 'Nomor Tiket:' : 'Ticket ID:'}
                  </span>{' '}
                  <strong className="font-mono text-slate-900 dark:text-white">
                    {submittedRecord.ticketId}
                  </strong>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopyTicket(submittedRecord.ticketId)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 dark:border-[#2A3040] text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
                >
                  {copiedTicket ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedTicket ? (lang === 'id' ? 'Tersalin' : 'Copied') : (lang === 'id' ? 'Salin' : 'Copy')}</span>
                </button>
              </div>
              <div className="text-xs text-slate-700 dark:text-slate-300 space-y-1">
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Target:</span>{' '}
                  <span className="font-mono text-emerald-700 dark:text-emerald-400">
                    https://{submittedRecord.gameSlug}.game.vz.gay
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">
                    {lang === 'id' ? 'Jalur Aktif Sementara:' : 'Active Safe Portal URL:'}
                  </span>{' '}
                  <span className="font-mono text-blue-600 dark:text-blue-400">
                    https://games.vz.gay/play/{submittedRecord.gameSlug}
                  </span>
                </div>
              </div>
              {emailDelivery && (
                <div className="flex items-start gap-2 pt-1 text-[11px] text-slate-600 dark:text-slate-300">
                  <Mail className="w-3.5 h-3.5 mt-0.5 shrink-0 text-blue-600 dark:text-blue-400" />
                  <span>
                    {emailDelivery.configured
                      ? emailDelivery.moderationNotified
                        ? lang === 'id'
                          ? 'Notifikasi email via Brevo telah dikirim ke Admin Cloudflare & salinan konfirmasi dikirim ke email Anda.'
                          : 'Notification sent via Brevo to the Cloudflare Admin and a receipt was emailed to you.'
                        : lang === 'id'
                        ? 'Tiket tersimpan aman di Inbox Moderasi Admin (pengiriman email Brevo tertunda).'
                        : 'Ticket saved to the Admin Moderation Inbox (Brevo email delivery pending).'
                      : lang === 'id'
                      ? 'Tiket tersimpan langsung di Inbox Moderasi Admin (/moderation) untuk ditinjau.'
                      : 'Ticket saved directly in the Admin Moderation Inbox (/moderation) for review.'}
                  </span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 rounded-xl bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
            >
              {lang === 'id' ? 'Selesai & Kembali ke Studio' : 'Done & Return to Studio'}
            </button>
          </div>
        ) : !user.isAuthenticated ? (
          <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/60 space-y-3">
            <div className="flex items-start gap-2 text-xs text-amber-900 dark:text-amber-200">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                {lang === 'id'
                  ? 'Silakan masuk terlebih dahulu menggunakan Auth0 SSO (accounts.vz.gay) agar kepemilikan akun & email kreator Anda dapat diverifikasi saat disetujui.'
                  : 'Please sign in with Auth0 SSO (accounts.vz.gay) first so your creator identity can be verified and whitelisted upon approval.'}
              </span>
            </div>
            <button
              type="button"
              onClick={onOpenSso}
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
            >
              {lang === 'id' ? 'Masuk dengan Auth0 SSO' : 'Sign in with Auth0 SSO'}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {errorMsg && (
              <div
                role="alert"
                className="px-3 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800/60 text-xs font-medium text-rose-800 dark:text-rose-300"
              >
                {errorMsg}
              </div>
            )}

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0B0D11] border border-slate-200 dark:border-[#232732] space-y-1 text-xs">
              <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <Globe className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>{lang === 'id' ? 'Target Standalone:' : 'Requested Subdomain:'}</span>
                <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400 truncate">
                  https://{cleanSlug}.game.vz.gay
                </span>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate">
                {lang === 'id' ? 'Aktif sekarang:' : 'Active now:'} games.vz.gay/play/{cleanSlug}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="standalone-req-title"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  {lang === 'id' ? 'Judul Game' : 'Game Title'}
                </label>
                <input
                  id="standalone-req-title"
                  type="text"
                  required
                  value={gameTitle}
                  onChange={(e) => setGameTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-300 dark:border-[#2A3040] text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label
                  htmlFor="standalone-req-slug"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  {lang === 'id' ? 'Slug Subdomain' : 'Subdomain Slug'}
                </label>
                <input
                  id="standalone-req-slug"
                  type="text"
                  required
                  value={gameSlug}
                  onChange={(e) => setGameSlug(normalizeSlug(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-300 dark:border-[#2A3040] font-mono text-sm text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="standalone-req-name"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  {lang === 'id' ? 'Nama Kreator' : 'Creator Name'}
                </label>
                <input
                  id="standalone-req-name"
                  type="text"
                  required
                  value={requesterName}
                  onChange={(e) => setRequesterName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-300 dark:border-[#2A3040] text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label
                  htmlFor="standalone-req-email"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  {lang === 'id' ? 'Email Konfirmasi (SSO)' : 'Confirmation Email (SSO)'}
                </label>
                <input
                  id="standalone-req-email"
                  type="email"
                  required
                  value={requesterEmail}
                  onChange={(e) => setRequesterEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-300 dark:border-[#2A3040] font-mono text-xs text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="standalone-req-reason"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                {lang === 'id'
                  ? 'Alasan Kebutuhan Standalone URL (min. 20 karakter)'
                  : 'Why does this game need a Standalone URL? (min. 20 chars)'}
              </label>
              <textarea
                id="standalone-req-reason"
                required
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={
                  lang === 'id'
                    ? 'Contoh: Game ini memerlukan isolasi origin penuh, integrasi PWA mandiri, atau dipakai untuk acara komunitas dengan tautan khusus...'
                    : 'Example: This game requires dedicated origin isolation, standalone PWA manifest scope, or a dedicated event URL...'
                }
                className="w-full px-3 py-2 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-300 dark:border-[#2A3040] text-sm text-slate-900 dark:text-white resize-y"
              />
            </div>

            <div>
              <label
                htmlFor="standalone-req-notes"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                {lang === 'id'
                  ? 'Catatan Teknis / Domain Eksternal (Opsional)'
                  : 'Technical / External Host Notes (Optional)'}
              </label>
              <input
                id="standalone-req-notes"
                type="text"
                value={cloudflareNotes}
                onChange={(e) => setCloudflareNotes(e.target.value)}
                placeholder={
                  lang === 'id'
                    ? 'Opsional: target CNAME, Worker route, atau kebutuhan khusus lainnya'
                    : 'Optional: custom CNAME target, Worker route, or special deployment notes'
                }
                className="w-full px-3 py-2 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-300 dark:border-[#2A3040] text-xs text-slate-900 dark:text-white"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#2A3040] text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#1B202C] cursor-pointer"
              >
                {lang === 'id' ? 'Batal' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={submitting}
                data-testid="standalone-request-submit-btn"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>
                  {submitting
                    ? lang === 'id'
                      ? 'Mengirim...'
                      : 'Submitting...'
                    : lang === 'id'
                    ? 'Kirim Permintaan Akses'
                    : 'Send Access Request'}
                </span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

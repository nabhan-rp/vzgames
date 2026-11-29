import type {
  AbuseEmailDeliveryStatus,
  AbuseReportPayload,
  AbuseReportRecord,
  StandaloneAccessRequestRecord,
} from '../types/games';
import { normalizeSlug, sanitizeSafeUrl } from './routingEngine';

export const BREVO_SMTP_ENDPOINT = 'https://api.brevo.com/v3/smtp/email';
export const DEFAULT_BREVO_SENDER_EMAIL = 'noreply@imy.li';
export const DEFAULT_BREVO_SENDER_NAME = 'VZ Games Moderation';
export const DEFAULT_MODERATION_RECIPIENTS = ['abuse@imy.li', 'legal@vz.gay'];

export const ABUSE_CATEGORY_LABELS: Record<
  AbuseReportPayload['category'],
  { id: string; en: string }
> = {
  gay_rights: {
    id: '.gay Rights Protections (Hate Speech / Harassment)',
    en: '.gay Rights Protections (Hate Speech / Harassment)',
  },
  malicious_code: {
    id: 'Kode Berbahaya / Phishing / Crypto-miner',
    en: 'Malicious Code / Phishing / Crypto-miner',
  },
  dmca_copyright: {
    id: 'Pelanggaran Hak Cipta (DMCA)',
    en: 'Copyright Infringement (DMCA)',
  },
  li_phishing_spam: {
    id: '.li (SWITCH) Anti-Phishing / Domain Abuse',
    en: '.li (SWITCH) Anti-Phishing / Domain Abuse',
  },
  pdp_privacy: {
    id: 'Pelanggaran Privasi (UU PDP)',
    en: 'Privacy Violation (UU PDP)',
  },
};

export interface BrevoMailerConfig {
  apiKey?: string;
  senderEmail?: string;
  senderName?: string;
  moderationRecipients?: string;
  portalDomain?: string;
}

export interface BrevoEmailPayload {
  sender: { name: string; email: string };
  to: { email: string; name?: string }[];
  replyTo?: { email: string; name?: string };
  subject: string;
  htmlContent: string;
  textContent: string;
  tags?: string[];
}

const SIMPLE_EMAIL_REGEX = /^[^\s@<>()[\]\\,;:\s"]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const TICKET_ID_REGEX = /^VZG-\d{4}-[A-F0-9]{6,12}$/i;

export function isValidTicketId(ticketId: string): boolean {
  return TICKET_ID_REGEX.test(ticketId.trim());
}

export function escapeEmailHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeSingleLine(input: string, maxLen = 180): string {
  return input
    .replace(/[\r\n\t\x00-\x1f\x7f]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function parseRecipientList(raw?: string): string[] {
  const candidates = (raw || '')
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter((entry) => entry.length <= 160 && SIMPLE_EMAIL_REGEX.test(entry));

  const unique = Array.from(new Set(candidates));
  return unique.length > 0 ? unique : [...DEFAULT_MODERATION_RECIPIENTS];
}

export function resolveSenderConfig(config: BrevoMailerConfig): {
  email: string;
  name: string;
} {
  const rawEmail = (config.senderEmail || '').trim().toLowerCase();
  const email =
    rawEmail && rawEmail.length <= 160 && SIMPLE_EMAIL_REGEX.test(rawEmail)
      ? rawEmail
      : DEFAULT_BREVO_SENDER_EMAIL;
  const name = sanitizeSingleLine(config.senderName || DEFAULT_BREVO_SENDER_NAME, 80) || DEFAULT_BREVO_SENDER_NAME;
  return { email, name };
}

export function buildBrevoAbusePayloads(
  report: AbuseReportRecord,
  config: BrevoMailerConfig
): {
  moderationPayload: BrevoEmailPayload;
  reporterPayload: BrevoEmailPayload;
} {
  const sender = resolveSenderConfig(config);
  const recipients = parseRecipientList(config.moderationRecipients);
  const portalDomain = sanitizeSingleLine(config.portalDomain || 'games.vz.gay', 80);

  const safeTicketId = sanitizeSingleLine(report.ticketId, 40);
  const categoryLabel =
    ABUSE_CATEGORY_LABELS[report.category]?.id || sanitizeSingleLine(report.category, 60);
  const safeUrl = sanitizeSafeUrl(report.targetUrl) || 'https://games.vz.gay/';
  const safeReporterEmail = sanitizeSingleLine(report.reporterEmail, 160);
  const safeSubmittedAt = sanitizeSingleLine(report.submittedAt, 64);
  const safeDetails = report.details.slice(0, 2000);

  const escTicketId = escapeEmailHtml(safeTicketId);
  const escCategory = escapeEmailHtml(categoryLabel);
  const escUrl = escapeEmailHtml(safeUrl);
  const escReporter = escapeEmailHtml(safeReporterEmail);
  const escSubmittedAt = escapeEmailHtml(safeSubmittedAt);
  const escDetails = escapeEmailHtml(safeDetails).replace(/\r?\n/g, '<br />');
  const escPortal = escapeEmailHtml(portalDomain);

  const moderationSubject = sanitizeSingleLine(
    `[${safeTicketId}] Laporan Abuse VZ Games — ${categoryLabel}`,
    160
  );

  const moderationHtml = `<!doctype html>
<html lang="id">
  <body style="margin:0;padding:24px;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
    <div style="max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
      <div style="background:#0b0d11;color:#ffffff;padding:20px 24px;">
        <div style="font-size:12px;letter-spacing:0.06em;text-transform:uppercase;color:#60a5fa;">VZ Games Moderation · ${escPortal}</div>
        <h1 style="margin:6px 0 0;font-size:20px;line-height:1.3;">Laporan Abuse / DMCA Baru · ${escTicketId}</h1>
      </div>
      <div style="padding:24px;">
        <table style="width:100%;border-collapse:collapse;font-size:14px;">
          <tr>
            <td style="padding:8px 0;color:#64748b;width:150px;vertical-align:top;">Nomor Tiket</td>
            <td style="padding:8px 0;font-family:monospace;font-weight:700;color:#0f172a;">${escTicketId}</td>
          </tr>
          <tr>
            <td style="padding:8px 0;color:#64748b;vertical-align:top;">Kategori</td>
            <td style="padding:8px 0;font-weight:600;color:#0f172a;">${escCategory}</td>
          </tr>
          <tr>
            <td style="padding:8px 0;color:#64748b;vertical-align:top;">URL Terlapor</td>
            <td style="padding:8px 0;font-family:monospace;word-break:break-all;"><a href="${escUrl}" style="color:#2563eb;">${escUrl}</a></td>
          </tr>
          <tr>
            <td style="padding:8px 0;color:#64748b;vertical-align:top;">Email Pelapor</td>
            <td style="padding:8px 0;font-family:monospace;color:#0f172a;">${escReporter}</td>
          </tr>
          <tr>
            <td style="padding:8px 0;color:#64748b;vertical-align:top;">Waktu Masuk</td>
            <td style="padding:8px 0;font-family:monospace;color:#0f172a;">${escSubmittedAt}</td>
          </tr>
        </table>
        <div style="margin-top:20px;padding:16px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;">
          <div style="font-size:12px;font-weight:700;color:#475569;margin-bottom:8px;">KRONOLOGI &amp; BUKTI PELAPOR</div>
          <div style="font-size:14px;line-height:1.6;color:#1e293b;word-break:break-word;">${escDetails}</div>
        </div>
        <p style="margin:20px 0 0;font-size:12px;color:#64748b;line-height:1.5;">
          Tiket ini tersimpan di Cloudflare D1 (<code>abuse_reports</code>) dan dapat ditinjau di tab <strong>Laporan Abuse</strong> pada <code>https://${escPortal}/moderation</code>. Balas email ini untuk langsung menghubungi pelapor.
        </p>
      </div>
    </div>
  </body>
</html>`;

  const moderationText = [
    `VZ Games Moderation (${portalDomain})`,
    `Laporan Abuse / DMCA Baru`,
    ``,
    `Nomor Tiket  : ${safeTicketId}`,
    `Kategori     : ${categoryLabel}`,
    `URL Terlapor : ${safeUrl}`,
    `Email Pelapor: ${safeReporterEmail}`,
    `Waktu Masuk  : ${safeSubmittedAt}`,
    ``,
    `Kronologi & Bukti:`,
    safeDetails,
    ``,
    `Tinjau di dashboard owner: https://${portalDomain}/moderation`,
  ].join('\n');

  const reporterSubject = sanitizeSingleLine(
    `[${safeTicketId}] Laporan Anda di VZ Games Telah Diterima`,
    160
  );

  const reporterHtml = `<!doctype html>
<html lang="id">
  <body style="margin:0;padding:24px;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
    <div style="max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
      <div style="background:#0b0d11;color:#ffffff;padding:20px 24px;">
        <div style="font-size:12px;letter-spacing:0.06em;text-transform:uppercase;color:#60a5fa;">VZ Games · PT Galeri Langkah Bahagia Yuwana (galbay)</div>
        <h1 style="margin:6px 0 0;font-size:20px;line-height:1.3;">Konfirmasi Penerimaan Laporan · ${escTicketId}</h1>
      </div>
      <div style="padding:24px;font-size:14px;line-height:1.6;color:#1e293b;">
        <p style="margin-top:0;">Terima kasih telah membantu menjaga keamanan ekosistem <strong>${escPortal}</strong> dan <strong>*.game.vz.gay</strong>. Laporan Anda telah tercatat di antrean moderasi kami dengan rincian berikut:</p>
        <div style="margin:16px 0;padding:16px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;">
          <div><strong>Nomor Tiket:</strong> <span style="font-family:monospace;">${escTicketId}</span></div>
          <div style="margin-top:6px;"><strong>Kategori:</strong> ${escCategory}</div>
          <div style="margin-top:6px;"><strong>URL Terkait:</strong> <span style="font-family:monospace;word-break:break-all;">${escUrl}</span></div>
          <div style="margin-top:6px;"><strong>Waktu Tercatat:</strong> <span style="font-family:monospace;">${escSubmittedAt}</span></div>
        </div>
        <p style="margin-bottom:0;font-size:13px;color:#475569;">
          Tim moderasi kami akan meninjau laporan ini sesuai kebijakan <code>.gay</code> Rights Protections, <code>.li</code> (SWITCH), DMCA, dan UU PDP. Jika Anda perlu menambahkan bukti tambahan, kirimkan email dengan menyertakan nomor tiket <strong>${escTicketId}</strong> ke <a href="mailto:abuse@imy.li" style="color:#2563eb;">abuse@imy.li</a> atau <a href="mailto:legal@vz.gay" style="color:#2563eb;">legal@vz.gay</a>.
        </p>
      </div>
    </div>
  </body>
</html>`;

  const reporterText = [
    `Konfirmasi Penerimaan Laporan — VZ Games (${portalDomain})`,
    ``,
    `Terima kasih telah melaporkan potensi pelanggaran di ekosistem VZ Games.`,
    `Nomor Tiket   : ${safeTicketId}`,
    `Kategori      : ${categoryLabel}`,
    `URL Terkait   : ${safeUrl}`,
    `Waktu Tercatat: ${safeSubmittedAt}`,
    ``,
    `Untuk bukti tambahan, kirim email dengan mencantumkan nomor tiket ${safeTicketId} ke abuse@imy.li atau legal@vz.gay.`,
  ].join('\n');

  const moderationPayload: BrevoEmailPayload = {
    sender,
    to: recipients.map((email) => ({ email })),
    replyTo: { email: safeReporterEmail },
    subject: moderationSubject,
    htmlContent: moderationHtml,
    textContent: moderationText,
    tags: ['vz-games', 'abuse-moderation'],
  };

  const reporterPayload: BrevoEmailPayload = {
    sender,
    to: [{ email: safeReporterEmail }],
    replyTo: { email: recipients[0] || 'abuse@imy.li', name: 'Tim Moderasi VZ Games' },
    subject: reporterSubject,
    htmlContent: reporterHtml,
    textContent: reporterText,
    tags: ['vz-games', 'abuse-confirmation'],
  };

  return { moderationPayload, reporterPayload };
}

async function postBrevoEmail(
  apiKey: string,
  payload: BrevoEmailPayload,
  fetchImpl: typeof fetch
): Promise<boolean> {
  try {
    const res = await fetchImpl(BREVO_SMTP_ENDPOINT, {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        'api-key': apiKey,
      },
      body: JSON.stringify(payload),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function sendBrevoAbuseEmails(
  report: AbuseReportRecord,
  config: BrevoMailerConfig,
  fetchImpl: typeof fetch = fetch
): Promise<AbuseEmailDeliveryStatus> {
  const apiKey = (config.apiKey || '').trim();
  if (!apiKey) {
    return {
      configured: false,
      moderationNotified: false,
      reporterConfirmed: false,
    };
  }

  const { moderationPayload, reporterPayload } = buildBrevoAbusePayloads(report, config);
  const [moderationRes, reporterRes] = await Promise.allSettled([
    postBrevoEmail(apiKey, moderationPayload, fetchImpl),
    postBrevoEmail(apiKey, reporterPayload, fetchImpl),
  ]);

  return {
    configured: true,
    moderationNotified: moderationRes.status === 'fulfilled' && moderationRes.value === true,
    reporterConfirmed: reporterRes.status === 'fulfilled' && reporterRes.value === true,
  };
}

export function buildBrevoStandaloneRequestPayloads(
  reqRecord: StandaloneAccessRequestRecord,
  config: BrevoMailerConfig & { adminOwnerEmail?: string }
): {
  adminPayload: BrevoEmailPayload;
  requesterPayload: BrevoEmailPayload;
} {
  const sender = resolveSenderConfig(config);
  const rawAdminList = [
    ...(config.adminOwnerEmail ? [config.adminOwnerEmail] : []),
    ...parseRecipientList(config.moderationRecipients),
  ].join(',');
  const recipients = parseRecipientList(rawAdminList);
  const portalDomain = sanitizeSingleLine(config.portalDomain || 'games.vz.gay', 80);

  const safeTicketId = sanitizeSingleLine(reqRecord.ticketId, 40);
  const safeSlug = normalizeSlug(reqRecord.gameSlug) || 'game';
  const safeTitle = sanitizeSingleLine(reqRecord.gameTitle, 100);
  const safeName = sanitizeSingleLine(reqRecord.requesterName, 80);
  const safeEmail = sanitizeSingleLine(reqRecord.requesterEmail, 160);
  const safeSubmittedAt = sanitizeSingleLine(reqRecord.submittedAt, 64);
  const safeReason = reqRecord.reason.slice(0, 2000);
  const safeNotes = (reqRecord.cloudflareNotes || '').slice(0, 800);

  const requestedHost = `${safeSlug}.game.vz.gay`;
  const requestedUrl = `https://${requestedHost}`;
  const safePortalUrl = `https://${portalDomain}/play/${safeSlug}`;

  const escTicket = escapeEmailHtml(safeTicketId);
  const escTitle = escapeEmailHtml(safeTitle);
  const escHost = escapeEmailHtml(requestedHost);
  const escRequestedUrl = escapeEmailHtml(requestedUrl);
  const escPortalUrl = escapeEmailHtml(safePortalUrl);
  const escName = escapeEmailHtml(safeName);
  const escEmail = escapeEmailHtml(safeEmail);
  const escSubmittedAt = escapeEmailHtml(safeSubmittedAt);
  const escReason = escapeEmailHtml(safeReason).replace(/\r?\n/g, '<br />');
  const escNotes = escapeEmailHtml(safeNotes).replace(/\r?\n/g, '<br />');
  const escPortal = escapeEmailHtml(portalDomain);

  const adminSubject = sanitizeSingleLine(
    `[${safeTicketId}] Permintaan Akses Standalone URL — ${requestedHost}`,
    160
  );

  const adminHtml = `<!doctype html>
<html lang="id">
  <body style="margin:0;padding:24px;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
    <div style="max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
      <div style="background:#0b0d11;color:#ffffff;padding:20px 24px;">
        <div style="font-size:12px;letter-spacing:0.06em;text-transform:uppercase;color:#60a5fa;">VZ Games Cloudflare SSL · ${escPortal}</div>
        <h1 style="margin:6px 0 0;font-size:20px;line-height:1.3;">Permintaan Akses Standalone URL · ${escTicket}</h1>
      </div>
      <div style="padding:24px;">
        <table style="width:100%;border-collapse:collapse;font-size:14px;">
          <tr>
            <td style="padding:8px 0;color:#64748b;width:165px;vertical-align:top;">Nomor Tiket</td>
            <td style="padding:8px 0;font-family:monospace;font-weight:700;color:#0f172a;">${escTicket}</td>
          </tr>
          <tr>
            <td style="padding:8px 0;color:#64748b;vertical-align:top;">Judul Game</td>
            <td style="padding:8px 0;font-weight:600;color:#0f172a;">${escTitle}</td>
          </tr>
          <tr>
            <td style="padding:8px 0;color:#64748b;vertical-align:top;">Target Standalone</td>
            <td style="padding:8px 0;font-family:monospace;color:#059669;word-break:break-all;">${escRequestedUrl}</td>
          </tr>
          <tr>
            <td style="padding:8px 0;color:#64748b;vertical-align:top;">URL Portal Saat Ini</td>
            <td style="padding:8px 0;font-family:monospace;word-break:break-all;"><a href="${escPortalUrl}" style="color:#2563eb;">${escPortalUrl}</a></td>
          </tr>
          <tr>
            <td style="padding:8px 0;color:#64748b;vertical-align:top;">Kreator Pemohon</td>
            <td style="padding:8px 0;color:#0f172a;">${escName} (<span style="font-family:monospace;">${escEmail}</span>)</td>
          </tr>
          <tr>
            <td style="padding:8px 0;color:#64748b;vertical-align:top;">Waktu Pengajuan</td>
            <td style="padding:8px 0;font-family:monospace;color:#0f172a;">${escSubmittedAt}</td>
          </tr>
        </table>
        <div style="margin-top:20px;padding:16px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;">
          <div style="font-size:12px;font-weight:700;color:#475569;margin-bottom:8px;">ALASAN KEBUTUHAN SUBDOMAIN MANDIRI</div>
          <div style="font-size:14px;line-height:1.6;color:#1e293b;word-break:break-word;">${escReason}</div>
        </div>
        ${
          safeNotes
            ? `<div style="margin-top:12px;padding:14px;background:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;">
          <div style="font-size:12px;font-weight:700;color:#1d4ed8;margin-bottom:6px;">CATATAN TEKNIS / CLOUDFLARE</div>
          <div style="font-size:13px;line-height:1.5;color:#1e3a8a;word-break:break-word;">${escNotes}</div>
        </div>`
            : ''
        }
        <p style="margin:20px 0 0;font-size:12px;color:#64748b;line-height:1.5;">
          Tinjau, setujui ke daftar whitelist, atau tolak pengajuan ini melalui tab <strong>Permintaan Standalone URL</strong> di <code>https://${escPortal}/moderation</code>.
        </p>
      </div>
    </div>
  </body>
</html>`;

  const adminText = [
    `VZ Games — Permintaan Akses Standalone URL (${portalDomain})`,
    ``,
    `Nomor Tiket     : ${safeTicketId}`,
    `Judul Game      : ${safeTitle}`,
    `Target Subdomain: ${requestedUrl}`,
    `URL Portal Aktif: ${safePortalUrl}`,
    `Pemohon         : ${safeName} <${safeEmail}>`,
    `Waktu Pengajuan : ${safeSubmittedAt}`,
    ``,
    `Alasan Kebutuhan:`,
    safeReason,
    ...(safeNotes ? [``, `Catatan Teknis / Cloudflare:`, safeNotes] : []),
    ``,
    `Kelola di Inbox Moderasi Admin: https://${portalDomain}/moderation`,
  ].join('\n');

  const requesterSubject = sanitizeSingleLine(
    `[${safeTicketId}] Permintaan Standalone URL (${requestedHost}) Diterima`,
    160
  );

  const requesterHtml = `<!doctype html>
<html lang="id">
  <body style="margin:0;padding:24px;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
    <div style="max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
      <div style="background:#0b0d11;color:#ffffff;padding:20px 24px;">
        <div style="font-size:12px;letter-spacing:0.06em;text-transform:uppercase;color:#60a5fa;">VZ Games Creator Studio · ${escPortal}</div>
        <h1 style="margin:6px 0 0;font-size:20px;line-height:1.3;">Permintaan Akses Standalone Tercatat · ${escTicket}</h1>
      </div>
      <div style="padding:24px;font-size:14px;line-height:1.6;color:#1e293b;">
        <p style="margin-top:0;">Halo <strong>${escName}</strong>, permintaan akses subdomain mandiri untuk game <strong>${escTitle}</strong> telah kami terima dan masuk ke antrean peninjauan pengelola Cloudflare <strong>${escPortal}</strong>.</p>
        <div style="margin:16px 0;padding:16px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;">
          <div><strong>Nomor Tiket:</strong> <span style="font-family:monospace;">${escTicket}</span></div>
          <div style="margin-top:6px;"><strong>Subdomain Diminta:</strong> <span style="font-family:monospace;">${escHost}</span></div>
          <div style="margin-top:6px;"><strong>URL Portal Aktif Saat Ini:</strong> <a href="${escPortalUrl}" style="font-family:monospace;color:#2563eb;">${escPortalUrl}</a></div>
          <div style="margin-top:6px;"><strong>Status:</strong> Menunggu Peninjauan Admin</div>
        </div>
        <p style="margin-bottom:0;font-size:13px;color:#475569;">
          Selama menunggu penyiapan sertifikat SSL tingkat ke-4 Cloudflare, game Anda tetap aktif dan dapat dimainkan secara aman melalui jalur <strong>${escPortalUrl}</strong>.
        </p>
      </div>
    </div>
  </body>
</html>`;

  const requesterText = [
    `Konfirmasi Permintaan Akses Standalone URL — VZ Games (${portalDomain})`,
    ``,
    `Halo ${safeName},`,
    `Permintaan subdomain mandiri untuk "${safeTitle}" telah tercatat.`,
    `Nomor Tiket      : ${safeTicketId}`,
    `Target Subdomain : ${requestedUrl}`,
    `URL Portal Aktif : ${safePortalUrl}`,
    `Status           : Menunggu Peninjauan Admin`,
    ``,
    `Selama menunggu peninjauan SSL Cloudflare, game Anda tetap aktif di ${safePortalUrl}.`,
  ].join('\n');

  const adminPayload: BrevoEmailPayload = {
    sender,
    to: recipients.map((email) => ({ email })),
    replyTo: { email: safeEmail, name: safeName },
    subject: adminSubject,
    htmlContent: adminHtml,
    textContent: adminText,
    tags: ['vz-games', 'standalone-request-admin'],
  };

  const requesterPayload: BrevoEmailPayload = {
    sender,
    to: [{ email: safeEmail, name: safeName }],
    replyTo: { email: recipients[0] || 'abuse@imy.li', name: 'Tim VZ Games' },
    subject: requesterSubject,
    htmlContent: requesterHtml,
    textContent: requesterText,
    tags: ['vz-games', 'standalone-request-confirmation'],
  };

  return { adminPayload, requesterPayload };
}

export async function sendBrevoStandaloneRequestEmails(
  reqRecord: StandaloneAccessRequestRecord,
  config: BrevoMailerConfig & { adminOwnerEmail?: string },
  fetchImpl: typeof fetch = fetch
): Promise<AbuseEmailDeliveryStatus> {
  const apiKey = (config.apiKey || '').trim();
  if (!apiKey) {
    return {
      configured: false,
      moderationNotified: false,
      reporterConfirmed: false,
    };
  }

  const { adminPayload, requesterPayload } = buildBrevoStandaloneRequestPayloads(reqRecord, config);
  const [adminRes, requesterRes] = await Promise.allSettled([
    postBrevoEmail(apiKey, adminPayload, fetchImpl),
    postBrevoEmail(apiKey, requesterPayload, fetchImpl),
  ]);

  return {
    configured: true,
    moderationNotified: adminRes.status === 'fulfilled' && adminRes.value === true,
    reporterConfirmed: requesterRes.status === 'fulfilled' && requesterRes.value === true,
  };
}

export async function sendBrevoStandaloneDecisionEmail(
  reqRecord: StandaloneAccessRequestRecord,
  config: BrevoMailerConfig,
  fetchImpl: typeof fetch = fetch
): Promise<boolean> {
  const apiKey = (config.apiKey || '').trim();
  if (!apiKey) return false;

  const sender = resolveSenderConfig(config);
  const portalDomain = sanitizeSingleLine(config.portalDomain || 'games.vz.gay', 80);
  const safeTicket = sanitizeSingleLine(reqRecord.ticketId, 40);
  const safeSlug = normalizeSlug(reqRecord.gameSlug) || 'game';
  const safeTitle = sanitizeSingleLine(reqRecord.gameTitle, 100);
  const safeName = sanitizeSingleLine(reqRecord.requesterName, 80);
  const safeEmail = sanitizeSingleLine(reqRecord.requesterEmail, 160);
  const safeNote = (reqRecord.adminNote || '').slice(0, 500);
  const approved = reqRecord.status === 'approved';
  const requestedHost = `${safeSlug}.game.vz.gay`;

  const subject = sanitizeSingleLine(
    approved
      ? `[${safeTicket}] Akses Standalone URL Disetujui — ${requestedHost}`
      : `[${safeTicket}] Pembaruan Permintaan Standalone URL — ${requestedHost}`,
    160
  );

  const htmlContent = `<!doctype html>
<html lang="id">
  <body style="margin:0;padding:24px;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
    <div style="max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
      <div style="background:${approved ? '#064e3b' : '#1e293b'};color:#ffffff;padding:20px 24px;">
        <div style="font-size:12px;letter-spacing:0.06em;text-transform:uppercase;color:${approved ? '#6ee7b7' : '#94a3b8'};">VZ Games Creator Studio · ${escapeEmailHtml(portalDomain)}</div>
        <h1 style="margin:6px 0 0;font-size:20px;line-height:1.3;">${
          approved ? 'Akses Standalone URL Disetujui' : 'Permintaan Standalone URL Belum Dapat Disetujui'
        }</h1>
      </div>
      <div style="padding:24px;font-size:14px;line-height:1.6;color:#1e293b;">
        <p style="margin-top:0;">Halo <strong>${escapeEmailHtml(safeName)}</strong>,</p>
        <p>${
          approved
            ? `Akun Anda telah ditambahkan ke daftar whitelist Standalone URL di <strong>${escapeEmailHtml(portalDomain)}</strong>. Anda kini dapat memilih opsi Standalone (<code>${escapeEmailHtml(requestedHost)}</code>) di Creator Studio setelah konfigurasi SSL Cloudflare selesai.`
            : `Untuk saat ini permintaan subdomain mandiri <code>${escapeEmailHtml(requestedHost)}</code> bagi game <strong>${escapeEmailHtml(safeTitle)}</strong> belum dapat disetujui. Game Anda tetap aktif penuh di <code>https://${escapeEmailHtml(portalDomain)}/play/${escapeEmailHtml(safeSlug)}</code>.`
        }</p>
        ${
          safeNote
            ? `<div style="margin:16px 0;padding:14px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;">
          <div style="font-size:12px;font-weight:700;color:#475569;margin-bottom:6px;">CATATAN ADMIN</div>
          <div>${escapeEmailHtml(safeNote).replace(/\r?\n/g, '<br />')}</div>
        </div>`
            : ''
        }
      </div>
    </div>
  </body>
</html>`;

  const textContent = [
    `Pembaruan Permintaan Standalone URL (${safeTicket})`,
    `Game: ${safeTitle} (${requestedHost})`,
    `Status: ${approved ? 'DISETUJUI (Whitelist Aktif)' : 'DITOLAK'}`,
    ...(safeNote ? [`Catatan Admin: ${safeNote}`] : []),
  ].join('\n');

  return postBrevoEmail(
    apiKey,
    {
      sender,
      to: [{ email: safeEmail, name: safeName }],
      subject,
      htmlContent,
      textContent,
      tags: ['vz-games', approved ? 'standalone-approved' : 'standalone-rejected'],
    },
    fetchImpl
  );
}

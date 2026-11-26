import type { AbuseEmailDeliveryStatus, AbuseReportPayload, AbuseReportRecord } from '../types/games';
import { sanitizeSafeUrl } from './routingEngine';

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

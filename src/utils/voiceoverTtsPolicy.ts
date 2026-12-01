import type { GameLanguage } from '../types/games';

export const TTS_MODEL_NAME = 'gemini-3.8-flash-lite-tts';
export const TTS_FALLBACK_MODEL_NAME = 'gemini-3.8-flash-tts';
export const TRANSLATE_MODEL_NAME = 'gemini-3.1-flash-lite';
export const TRANSLATE_FALLBACK_MODEL_NAME = 'gemini-4-hydrogen';

export const TTS_MAX_TEXT_LENGTH = 280;
export const TTS_ALLOWED_LANGUAGES: readonly GameLanguage[] = ['id', 'en', 'jv', 'su', 'ar'];

export const I18N_MAX_BATCH_ITEMS = 40;
export const I18N_MAX_ITEM_LENGTH = 260;
export const I18N_MAX_TOTAL_CHARS = 4500;

export type TtsProviderId = 'azure' | 'gemini' | 'none';
export type ActiveTtsProviderId = 'azure' | 'gemini';
export type VoiceGender = 'female' | 'male';
export type GeminiPrebuiltVoiceName = 'Kore' | 'Zephyr' | 'Puck' | 'Charon' | 'Fenrir';

export const VOICE_GENDERS: readonly VoiceGender[] = ['female', 'male'];

export function normalizeVoiceGender(raw: unknown): VoiceGender {
  if (typeof raw === 'string' && raw.trim().toLowerCase() === 'male') {
    return 'male';
  }
  return 'female';
}

export interface VoiceoverTtsLanguageConfig {
  lang: GameLanguage;
  languageNameEn: string;
  geminiVoiceName: GeminiPrebuiltVoiceName;
  geminiVoices: Record<VoiceGender, GeminiPrebuiltVoiceName>;
  geminiStylePrompt: string;
  azureVoiceName: string;
  azureVoices: Record<VoiceGender, string>;
  azureXmlLang: string;
}

export const VOICEOVER_TTS_PROFILES: Record<GameLanguage, VoiceoverTtsLanguageConfig> = {
  id: {
    lang: 'id',
    languageNameEn: 'Indonesian (Bahasa Indonesia)',
    geminiVoiceName: 'Kore',
    geminiVoices: {
      female: 'Kore',
      male: 'Fenrir',
    },
    geminiStylePrompt:
      'Clear, warm, natural native Indonesian game narrator speaking standard Bahasa Indonesia with friendly pacing.',
    azureVoiceName: 'id-ID-GadisNeural',
    azureVoices: {
      female: 'id-ID-GadisNeural',
      male: 'id-ID-ArdiNeural',
    },
    azureXmlLang: 'id-ID',
  },
  en: {
    lang: 'en',
    languageNameEn: 'English',
    geminiVoiceName: 'Zephyr',
    geminiVoices: {
      female: 'Zephyr',
      male: 'Puck',
    },
    geminiStylePrompt:
      'Clear, upbeat, natural English arcade game announcer with crisp articulation and warm tone.',
    azureVoiceName: 'en-US-JennyNeural',
    azureVoices: {
      female: 'en-US-JennyNeural',
      male: 'en-US-GuyNeural',
    },
    azureXmlLang: 'en-US',
  },
  jv: {
    lang: 'jv',
    languageNameEn: 'Javanese (Basa Jawa)',
    geminiVoiceName: 'Kore',
    geminiVoices: {
      female: 'Kore',
      male: 'Charon',
    },
    geminiStylePrompt:
      'Authentic, warm native Javanese (Basa Jawa) speaker from Central Java with natural Javanese pronunciation, soft vowel intonation, and respectful game narrator cadence.',
    azureVoiceName: 'jv-ID-SitiNeural',
    azureVoices: {
      female: 'jv-ID-SitiNeural',
      male: 'jv-ID-DimasNeural',
    },
    azureXmlLang: 'jv-ID',
  },
  su: {
    lang: 'su',
    languageNameEn: 'Sundanese (Basa Sunda)',
    geminiVoiceName: 'Kore',
    geminiVoices: {
      female: 'Kore',
      male: 'Puck',
    },
    geminiStylePrompt:
      'Authentic, friendly native Sundanese (Basa Sunda) speaker from West Java with natural Sundanese pronunciation, melodic Priangan intonation, and clear articulation.',
    azureVoiceName: 'su-ID-TutiNeural',
    azureVoices: {
      female: 'su-ID-TutiNeural',
      male: 'su-ID-JajangNeural',
    },
    azureXmlLang: 'su-ID',
  },
  ar: {
    lang: 'ar',
    languageNameEn: 'Modern Standard Arabic (العربية الفصحى)',
    geminiVoiceName: 'Kore',
    geminiVoices: {
      female: 'Kore',
      male: 'Charon',
    },
    geminiStylePrompt:
      'Fluent, articulate Modern Standard Arabic (Fusha) game narrator with warm, clear classical pronunciation.',
    azureVoiceName: 'ar-SA-ZariyahNeural',
    azureVoices: {
      female: 'ar-SA-ZariyahNeural',
      male: 'ar-SA-HamedNeural',
    },
    azureXmlLang: 'ar-SA',
  },
};

export function getAzureVoiceName(lang: GameLanguage, voiceGender: VoiceGender = 'female'): string {
  const profile = VOICEOVER_TTS_PROFILES[lang];
  return profile.azureVoices[normalizeVoiceGender(voiceGender)] || profile.azureVoiceName;
}

export function getGeminiVoiceName(
  lang: GameLanguage,
  voiceGender: VoiceGender = 'female'
): GeminiPrebuiltVoiceName {
  const profile = VOICEOVER_TTS_PROFILES[lang];
  return profile.geminiVoices[normalizeVoiceGender(voiceGender)] || profile.geminiVoiceName;
}

export interface ValidatedTtsRequest {
  ok: true;
  lang: GameLanguage;
  text: string;
  voiceGender: VoiceGender;
  cueId?: string;
}

export interface InvalidTtsRequest {
  ok: false;
  error: string;
}

export function sanitizeTtsText(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, TTS_MAX_TEXT_LENGTH);
}

export function isSupportedTtsLanguage(raw: unknown): raw is GameLanguage {
  return (
    typeof raw === 'string' &&
    (TTS_ALLOWED_LANGUAGES as readonly string[]).includes(raw.trim().toLowerCase())
  );
}

export function validateTtsRequest(payload: unknown): ValidatedTtsRequest | InvalidTtsRequest {
  if (!payload || typeof payload !== 'object') {
    return { ok: false, error: 'Invalid TTS request payload' };
  }
  const obj = payload as Record<string, unknown>;
  const rawLang = typeof obj.lang === 'string' ? obj.lang.trim().toLowerCase() : '';
  if (!isSupportedTtsLanguage(rawLang)) {
    return { ok: false, error: 'Unsupported voiceover language (must be id, en, jv, su, or ar)' };
  }

  const text = sanitizeTtsText(obj.text);
  if (!text) {
    return { ok: false, error: 'Voiceover text must not be empty' };
  }

  const voiceGender = normalizeVoiceGender(obj.voiceGender);

  const cueId =
    typeof obj.cueId === 'string' && /^[a-z0-9_-]{1,64}$/i.test(obj.cueId.trim())
      ? obj.cueId.trim()
      : undefined;

  return {
    ok: true,
    lang: rawLang,
    text,
    voiceGender,
    cueId,
  };
}

export function escapeSsmlXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildAzureSsml(
  text: string,
  lang: GameLanguage,
  voiceGender: VoiceGender = 'female'
): string {
  const profile = VOICEOVER_TTS_PROFILES[lang];
  const voiceName = getAzureVoiceName(lang, voiceGender);
  const safeText = escapeSsmlXml(sanitizeTtsText(text));
  return `<speak version="1.0" xml:lang="${profile.azureXmlLang}"><voice name="${voiceName}">${safeText}</voice></speak>`;
}

export function isUsableSecretValue(value?: string): boolean {
  const trimmed = (value || '').trim();
  if (!trimmed) return false;
  if (/^(MY_GEMINI_API_KEY|YOUR_|REPLACE_|CHANGEME|EXAMPLE)/i.test(trimmed)) return false;
  return true;
}

export function resolvePreferredTtsProvider(env: {
  azureKey?: string;
  azureRegion?: string;
  geminiKey?: string;
}): TtsProviderId {
  const hasAzure = Boolean(isUsableSecretValue(env.azureKey) && env.azureRegion?.trim() && isValidAzureRegion(env.azureRegion));
  if (hasAzure) return 'azure';
  if (isUsableSecretValue(env.geminiKey)) return 'gemini';
  return 'none';
}

export function getConfiguredTtsProviders(env: {
  azureKey?: string;
  azureRegion?: string;
  geminiKey?: string;
}): ActiveTtsProviderId[] {
  const list: ActiveTtsProviderId[] = [];
  const hasAzure = Boolean(
    isUsableSecretValue(env.azureKey) &&
      env.azureRegion?.trim() &&
      isValidAzureRegion(env.azureRegion)
  );
  if (hasAzure) list.push('azure');
  if (isUsableSecretValue(env.geminiKey)) list.push('gemini');
  return list;
}

export function isValidAzureRegion(region: string): boolean {
  return /^[a-z0-9-]{2,32}$/i.test(region.trim());
}

/**
 * Tracks temporary provider outages/rate-limits so bidirectional failover (Azure <-> Gemini)
 * routes immediately to the healthy provider during a 60-second cooldown, while still keeping
 * the cooling-down provider as a last-resort backup if both are needed.
 */
export class TtsProviderHealthTracker {
  private cooldownUntil = new Map<ActiveTtsProviderId, number>();
  private readonly cooldownMs: number;

  constructor(cooldownMs = 60_000) {
    this.cooldownMs = cooldownMs;
  }

  markFailure(provider: ActiveTtsProviderId, now = Date.now()): void {
    this.cooldownUntil.set(provider, now + this.cooldownMs);
  }

  markSuccess(provider: ActiveTtsProviderId): void {
    this.cooldownUntil.delete(provider);
  }

  isCoolingDown(provider: ActiveTtsProviderId, now = Date.now()): boolean {
    const until = this.cooldownUntil.get(provider);
    if (!until) return false;
    if (now >= until) {
      this.cooldownUntil.delete(provider);
      return false;
    }
    return true;
  }

  getOrderedProviders(
    configured: readonly ActiveTtsProviderId[],
    now = Date.now()
  ): ActiveTtsProviderId[] {
    const healthy: ActiveTtsProviderId[] = [];
    const cooling: ActiveTtsProviderId[] = [];
    for (const p of configured) {
      if (this.isCoolingDown(p, now)) {
        cooling.push(p);
      } else {
        healthy.push(p);
      }
    }
    return [...healthy, ...cooling];
  }
}

/**
 * Checks whether raw bytes start with a valid RIFF....WAVE header and contain audio payload.
 */
export function isValidWavBuffer(bytes: Uint8Array): boolean {
  if (!bytes || bytes.byteLength <= 44) return false;
  return (
    bytes[0] === 0x52 && // R
    bytes[1] === 0x49 && // I
    bytes[2] === 0x46 && // F
    bytes[3] === 0x46 && // F
    bytes[8] === 0x57 && // W
    bytes[9] === 0x41 && // A
    bytes[10] === 0x56 && // V
    bytes[11] === 0x45 // E
  );
}

/**
 * Wraps headerless 16-bit mono PCM (e.g., audio/L16;codec=pcm;rate=24000) into a standards-compliant
 * 44-byte RIFF WAV container. If the bytes already have a RIFF/WAVE header, returns them untouched.
 */
export function ensurePlayableWavBytes(rawBytes: Uint8Array, mimeType?: string): Uint8Array {
  if (isValidWavBuffer(rawBytes)) {
    return rawBytes;
  }
  if (!rawBytes || rawBytes.byteLength < 32) {
    return rawBytes;
  }
  // Parse sample rate from mimeType like "audio/L16;codec=pcm;rate=24000", defaulting to 24000 Hz
  let sampleRate = 24_000;
  if (mimeType) {
    const rateMatch = /rate=(\d{4,6})/i.exec(mimeType);
    if (rateMatch) {
      const parsed = Number(rateMatch[1]);
      if (Number.isFinite(parsed) && parsed >= 8_000 && parsed <= 96_000) {
        sampleRate = parsed;
      }
    }
  }
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
  const blockAlign = numChannels * (bitsPerSample / 8);
  const dataSize = rawBytes.byteLength;
  const wav = new Uint8Array(44 + dataSize);
  const view = new DataView(wav.buffer);

  // "RIFF"
  wav[0] = 0x52;
  wav[1] = 0x49;
  wav[2] = 0x46;
  wav[3] = 0x46;
  view.setUint32(4, 36 + dataSize, true);
  // "WAVE"
  wav[8] = 0x57;
  wav[9] = 0x41;
  wav[10] = 0x56;
  wav[11] = 0x45;
  // "fmt "
  wav[12] = 0x66;
  wav[13] = 0x6d;
  wav[14] = 0x74;
  wav[15] = 0x20;
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // AudioFormat = 1 (PCM)
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  // "data"
  wav[36] = 0x64;
  wav[37] = 0x61;
  wav[38] = 0x74;
  wav[39] = 0x61;
  view.setUint32(40, dataSize, true);
  wav.set(rawBytes, 44);
  return wav;
}

function hashCanonicalString(canonical: string): string {
  let h1 = 0xdeadbeef ^ canonical.length;
  let h2 = 0x41c6ce57 ^ canonical.length;
  for (let i = 0; i < canonical.length; i += 1) {
    const ch = canonical.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const hex1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const hex2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `${hex1}${hex2}`;
}

/**
 * Deterministic portable cache key (safe for filenames, R2 keys, and browser Cache API URLs).
 */
export function buildTtsCacheHash(provider: TtsProviderId, lang: GameLanguage, text: string): string {
  const profile = VOICEOVER_TTS_PROFILES[lang];
  const voiceTag = provider === 'azure' ? profile.azureVoiceName : profile.geminiVoiceName;
  const canonical = `v1|${provider}|${lang}|${voiceTag}|${sanitizeTtsText(text)}`;
  return `${provider}_${lang}_${hashCanonicalString(canonical)}`;
}

/**
 * Provider-agnostic shared cache key (retained for legacy reference/tests).
 */
export function buildSharedTtsCacheHash(lang: GameLanguage, text: string): string {
  const canonical = `v2|shared|${lang}|${sanitizeTtsText(text)}`;
  return `tts_${lang}_${hashCanonicalString(canonical)}`;
}

/**
 * Provider- and gender-isolated v3 cache key so Azure Neural audio and Gemini TTS failover audio
 * never overwrite or contaminate each other in R2 / disk cache.
 */
export function buildProviderTtsCacheHash(
  provider: ActiveTtsProviderId,
  lang: GameLanguage,
  text: string,
  voiceGender: VoiceGender = 'female'
): string {
  const safeGender = normalizeVoiceGender(voiceGender);
  const voiceTag =
    provider === 'azure'
      ? getAzureVoiceName(lang, safeGender)
      : getGeminiVoiceName(lang, safeGender);
  const canonical = `v3|${provider}|${safeGender}|${lang}|${voiceTag}|${sanitizeTtsText(text)}`;
  return `${provider}_v3_${safeGender}_${lang}_${hashCanonicalString(canonical)}`;
}

/**
 * Client-side v3 browser Cache API key scoped by language, voice gender, and text.
 */
export function buildClientTtsCacheKey(
  lang: GameLanguage,
  text: string,
  voiceGender: VoiceGender = 'female'
): string {
  const safeGender = normalizeVoiceGender(voiceGender);
  const canonical = `client_v3|${safeGender}|${lang}|${sanitizeTtsText(text)}`;
  return `client_v3_${safeGender}_${lang}_${hashCanonicalString(canonical)}`;
}

// ---------------------------------------------------------------------------
// Server-Cached In-Game Batch Translation Policy (POST /api/i18n/translate)
// ---------------------------------------------------------------------------

export interface ValidatedTranslateBatchRequest {
  ok: true;
  targetLang: GameLanguage;
  texts: string[];
}

export interface InvalidTranslateBatchRequest {
  ok: false;
  error: string;
}

export function sanitizeI18nText(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, I18N_MAX_ITEM_LENGTH);
}

export function validateTranslateBatchRequest(
  payload: unknown
): ValidatedTranslateBatchRequest | InvalidTranslateBatchRequest {
  if (!payload || typeof payload !== 'object') {
    return { ok: false, error: 'Invalid translation request payload' };
  }
  const obj = payload as Record<string, unknown>;
  const rawLang = typeof obj.targetLang === 'string' ? obj.targetLang.trim().toLowerCase() : '';
  if (!isSupportedTtsLanguage(rawLang)) {
    return { ok: false, error: 'Unsupported target language (must be id, en, jv, su, or ar)' };
  }
  if (!Array.isArray(obj.texts) || obj.texts.length === 0) {
    return { ok: false, error: 'texts must be a non-empty array of strings' };
  }

  const deduped: string[] = [];
  const seen = new Set<string>();
  let totalChars = 0;

  for (const item of obj.texts) {
    if (deduped.length >= I18N_MAX_BATCH_ITEMS) break;
    const clean = sanitizeI18nText(item);
    if (!clean || clean.length <= 1) continue;
    if (/^[\d\s.,:%+\-×÷=()/!?#]+$/.test(clean)) continue;
    if (seen.has(clean)) continue;
    if (totalChars + clean.length > I18N_MAX_TOTAL_CHARS) break;
    seen.add(clean);
    deduped.push(clean);
    totalChars += clean.length;
  }

  if (deduped.length === 0) {
    return { ok: false, error: 'No translatable text items provided' };
  }

  return {
    ok: true,
    targetLang: rawLang,
    texts: deduped,
  };
}

export function buildI18nCacheHash(targetLang: GameLanguage, text: string): string {
  const canonical = `i18n_v1|${targetLang}|${sanitizeI18nText(text)}`;
  return `tr_${targetLang}_${hashCanonicalString(canonical)}`;
}

export function sanitizeTranslatedOutput(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw
    .replace(/<[^>]*>/g, '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, I18N_MAX_ITEM_LENGTH + 40);
  return cleaned || fallback;
}

import type { GameLanguage } from '../types/games';

export const TTS_MODEL_NAME = 'gemini-3.8-flash-lite-tts';
export const TTS_MAX_TEXT_LENGTH = 280;
export const TTS_ALLOWED_LANGUAGES: readonly GameLanguage[] = ['id', 'en', 'jv', 'su', 'ar'];

export type TtsProviderId = 'azure' | 'gemini' | 'none';

export interface VoiceoverTtsLanguageConfig {
  lang: GameLanguage;
  geminiVoiceName: 'Kore' | 'Zephyr' | 'Puck' | 'Charon' | 'Fenrir';
  geminiStylePrompt: string;
  azureVoiceName: string;
  azureXmlLang: string;
}

export const VOICEOVER_TTS_PROFILES: Record<GameLanguage, VoiceoverTtsLanguageConfig> = {
  id: {
    lang: 'id',
    geminiVoiceName: 'Kore',
    geminiStylePrompt:
      'Clear, warm, natural native Indonesian game narrator speaking standard Bahasa Indonesia with friendly pacing.',
    azureVoiceName: 'id-ID-GadisNeural',
    azureXmlLang: 'id-ID',
  },
  en: {
    lang: 'en',
    geminiVoiceName: 'Zephyr',
    geminiStylePrompt:
      'Clear, upbeat, natural English arcade game announcer with crisp articulation and warm tone.',
    azureVoiceName: 'en-US-JennyNeural',
    azureXmlLang: 'en-US',
  },
  jv: {
    lang: 'jv',
    geminiVoiceName: 'Puck',
    geminiStylePrompt:
      'Authentic, warm native Javanese (Basa Jawa) speaker from Central Java with natural Javanese pronunciation, soft vowel intonation, and respectful game narrator cadence.',
    azureVoiceName: 'jv-ID-SitiNeural',
    azureXmlLang: 'jv-ID',
  },
  su: {
    lang: 'su',
    geminiVoiceName: 'Kore',
    geminiStylePrompt:
      'Authentic, friendly native Sundanese (Basa Sunda) speaker from West Java with natural Sundanese pronunciation, melodic Priangan intonation, and clear articulation.',
    azureVoiceName: 'su-ID-TutiNeural',
    azureXmlLang: 'su-ID',
  },
  ar: {
    lang: 'ar',
    geminiVoiceName: 'Charon',
    geminiStylePrompt:
      'Fluent, articulate Modern Standard Arabic (Fusha) game narrator with warm, clear classical pronunciation.',
    azureVoiceName: 'ar-SA-ZariyahNeural',
    azureXmlLang: 'ar-SA',
  },
};

export interface ValidatedTtsRequest {
  ok: true;
  lang: GameLanguage;
  text: string;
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

  const cueId =
    typeof obj.cueId === 'string' && /^[a-z0-9_-]{1,64}$/i.test(obj.cueId.trim())
      ? obj.cueId.trim()
      : undefined;

  return {
    ok: true,
    lang: rawLang,
    text,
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

export function buildAzureSsml(text: string, lang: GameLanguage): string {
  const profile = VOICEOVER_TTS_PROFILES[lang];
  const safeText = escapeSsmlXml(sanitizeTtsText(text));
  return `<speak version="1.0" xml:lang="${profile.azureXmlLang}"><voice name="${profile.azureVoiceName}">${safeText}</voice></speak>`;
}

function isUsableSecretValue(value?: string): boolean {
  const trimmed = (value || '').trim();
  if (!trimmed) return false;
  if (/^(MY_GEMINI_API_KEY|YOUR_|REPLACE_|CHANGEME)/i.test(trimmed)) return false;
  return true;
}

export function resolvePreferredTtsProvider(env: {
  azureKey?: string;
  azureRegion?: string;
  geminiKey?: string;
}): TtsProviderId {
  const hasAzure = Boolean(isUsableSecretValue(env.azureKey) && env.azureRegion?.trim());
  if (hasAzure) return 'azure';
  if (isUsableSecretValue(env.geminiKey)) return 'gemini';
  return 'none';
}

export function isValidAzureRegion(region: string): boolean {
  return /^[a-z0-9-]{2,32}$/i.test(region.trim());
}

/**
 * Deterministic portable cache key (safe for filenames, R2 keys, and browser Cache API URLs).
 */
export function buildTtsCacheHash(provider: TtsProviderId, lang: GameLanguage, text: string): string {
  const profile = VOICEOVER_TTS_PROFILES[lang];
  const voiceTag = provider === 'azure' ? profile.azureVoiceName : profile.geminiVoiceName;
  const canonical = `v1|${provider}|${lang}|${voiceTag}|${sanitizeTtsText(text)}`;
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
  return `${provider}_${lang}_${hex1}${hex2}`;
}

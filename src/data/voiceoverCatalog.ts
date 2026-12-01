/**
 * Localized 5-language Voiceover Catalog (id, en, jv, su, ar) for VZ Games.
 * Supports:
 * - Registered external/uploaded audio asset URLs (Tier 1)
 * - Web Speech API localized scripts & BCP-47 voice matching (Tier 2)
 * - Language-distinct melodic tonal fallback cadences (Tier 3)
 */
import type { GameLanguage } from '../types/games';

export type VoiceoverPriority = 'critical' | 'high' | 'normal' | 'low';
export type VoiceoverCategory = 'narration' | 'menu' | 'system';

export type VoiceoverCueId =
  | 'game_start'
  | 'your_turn'
  | 'correct_move'
  | 'combo_streak'
  | 'milestone'
  | 'victory'
  | 'game_over'
  | 'narrative_chapter'
  | 'language_switched'
  | 'score_saved_offline'
  | 'score_synced'
  | 'menu_hub'
  | 'menu_collections'
  | 'menu_studio'
  | 'menu_offline'
  | 'menu_routing'
  | 'menu_game_launch'
  | 'menu_filter_genre'
  | 'menu_audio_test'
  | 'menu_narration_enabled'
  | 'menu_daily_challenge';

export interface VoiceoverCueDefinition {
  cueId: VoiceoverCueId;
  category: VoiceoverCategory;
  priority: VoiceoverPriority;
  cooldownMs: number;
  text: Record<GameLanguage, string>;
  assets?: Partial<Record<GameLanguage, string>>;
}

export interface VoiceoverLanguageProfile {
  lang: GameLanguage;
  label: string;
  shortLabel: string;
  bcp47Primary: string;
  bcp47Fallbacks: string[];
  rate: number;
  pitch: number;
  /** Cultural melodic cadence intervals (Hz) for offline/headless tonal fallback */
  cadenceHz: number[];
  wave: OscillatorType;
}

export const VOICEOVER_LANGUAGES: GameLanguage[] = ['id', 'en', 'jv', 'su', 'ar'];

export const VOICEOVER_LANGUAGE_PROFILES: Record<GameLanguage, VoiceoverLanguageProfile> = {
  id: {
    lang: 'id',
    label: 'Indonesia',
    shortLabel: 'ID',
    bcp47Primary: 'id-ID',
    bcp47Fallbacks: ['id', 'ms-MY'],
    rate: 1.0,
    pitch: 1.02,
    cadenceHz: [392.0, 493.88, 587.33], // Warm G-major triad
    wave: 'sine',
  },
  en: {
    lang: 'en',
    label: 'English',
    shortLabel: 'EN',
    bcp47Primary: 'en-US',
    bcp47Fallbacks: ['en-GB', 'en'],
    rate: 1.02,
    pitch: 1.0,
    cadenceHz: [440.0, 554.37, 659.25], // Crisp A-major triad
    wave: 'triangle',
  },
  jv: {
    lang: 'jv',
    label: 'Jawa',
    shortLabel: 'JV',
    bcp47Primary: 'jv-ID',
    bcp47Fallbacks: ['jv', 'jw-ID', 'jw', 'id-ID', 'id'],
    rate: 0.94,
    pitch: 0.96,
    cadenceHz: [293.66, 329.63, 440.0, 523.25], // Slendro-inspired pentatonic cadence
    wave: 'sine',
  },
  su: {
    lang: 'su',
    label: 'Sunda',
    shortLabel: 'SU',
    bcp47Primary: 'su-ID',
    bcp47Fallbacks: ['su', 'id-ID', 'id'],
    rate: 0.96,
    pitch: 1.05,
    cadenceHz: [329.63, 392.0, 493.88, 523.25], // Degung-inspired pelog cadence
    wave: 'sine',
  },
  ar: {
    lang: 'ar',
    label: 'العربية',
    shortLabel: 'عربي',
    bcp47Primary: 'ar-SA',
    bcp47Fallbacks: ['ar-EG', 'ar-AE', 'ar'],
    rate: 0.95,
    pitch: 0.98,
    cadenceHz: [293.66, 311.13, 369.99, 440.0], // Hijaz-inspired modal cadence
    wave: 'triangle',
  },
};

export const VOICEOVER_CATALOG: Record<VoiceoverCueId, VoiceoverCueDefinition> = {
  game_start: {
    cueId: 'game_start',
    category: 'narration',
    priority: 'high',
    cooldownMs: 800,
    text: {
      id: 'Permainan dimulai. Selamat bermain!',
      en: 'Game started. Good luck!',
      jv: 'Dolanan kawiwitan. Sugeng main!',
      su: 'Kaulinan dimimitian. Wilujeng ulin!',
      ar: 'بدأت اللعبة. حظاً سعيداً!',
    },
  },
  your_turn: {
    cueId: 'your_turn',
    category: 'narration',
    priority: 'normal',
    cooldownMs: 650,
    text: {
      id: 'Giliran Anda melangkah.',
      en: 'It is your turn.',
      jv: 'Giliran panjenengan mlampah.',
      su: 'Giliran anjeun ngaléngkah.',
      ar: 'الآن دورك للعب.',
    },
  },
  correct_move: {
    cueId: 'correct_move',
    category: 'narration',
    priority: 'normal',
    cooldownMs: 500,
    text: {
      id: 'Langkah tepat!',
      en: 'Great move!',
      jv: 'Bener banget!',
      su: 'Leres pisan!',
      ar: 'خطوة رائعة!',
    },
  },
  combo_streak: {
    cueId: 'combo_streak',
    category: 'narration',
    priority: 'high',
    cooldownMs: 700,
    text: {
      id: 'Kombo beruntun luar biasa!',
      en: 'Awesome combo streak!',
      jv: 'Kombo mantep tenan!',
      su: 'Kombo saé pisan!',
      ar: 'سلسلة نقاط مذهلة!',
    },
  },
  milestone: {
    cueId: 'milestone',
    category: 'narration',
    priority: 'high',
    cooldownMs: 700,
    text: {
      id: 'Babak baru tercapai!',
      en: 'New milestone reached!',
      jv: 'Babak anyar wis kagayuh!',
      su: 'Babak anyar parantos kahontal!',
      ar: 'تم بلوغ مرحلة جديدة!',
    },
  },
  victory: {
    cueId: 'victory',
    category: 'narration',
    priority: 'critical',
    cooldownMs: 500,
    text: {
      id: 'Selamat! Anda memenangkan pertandingan.',
      en: 'Congratulations! You won the match.',
      jv: 'Sugeng! Panjenengan menang.',
      su: 'Wilujeng! Anjeun meunang.',
      ar: 'تهانينا! لقد فزت بالمباراة.',
    },
  },
  game_over: {
    cueId: 'game_over',
    category: 'narration',
    priority: 'critical',
    cooldownMs: 500,
    text: {
      id: 'Permainan selesai. Mari coba lagi.',
      en: 'Game over. Try again!',
      jv: 'Dolanan rampung. Ayo dicoba maneh.',
      su: 'Kaulinan réngsé. Hayu cobian deui.',
      ar: 'انتهت اللعبة. حاول مرة أخرى.',
    },
  },
  narrative_chapter: {
    cueId: 'narrative_chapter',
    category: 'narration',
    priority: 'high',
    cooldownMs: 500,
    text: {
      id: 'Babak kisah berikutnya terbuka.',
      en: 'The next story chapter unfolds.',
      jv: 'Babagan crita sabanjure kawiwitan.',
      su: 'Babak carita salajengna dibuka.',
      ar: 'ينفتح الفصل التالي من الحكاية.',
    },
  },
  language_switched: {
    cueId: 'language_switched',
    category: 'system',
    priority: 'high',
    cooldownMs: 250,
    text: {
      id: 'Bahasa Indonesia aktif.',
      en: 'English voiceover active.',
      jv: 'Basa Jawa wis aktif.',
      su: 'Basa Sunda parantos aktif.',
      ar: 'تم تفعيل الصوت باللغة العربية.',
    },
  },
  score_saved_offline: {
    cueId: 'score_saved_offline',
    category: 'system',
    priority: 'normal',
    cooldownMs: 1200,
    text: {
      id: 'Skor disimpan offline dan akan disinkronkan otomatis.',
      en: 'Score cached offline and queued for sync.',
      jv: 'Skor kasimpen offline lan bakal otomatis disinkronke.',
      su: 'Skor disimpen offline sarta baris otomatis disingkronkeun.',
      ar: 'تم حفظ النتيجة دون اتصال وستُزامن تلقائياً.',
    },
  },
  score_synced: {
    cueId: 'score_synced',
    category: 'system',
    priority: 'normal',
    cooldownMs: 1500,
    text: {
      id: 'Skor offline berhasil disinkronkan ke papan skor.',
      en: 'Offline scores synced to the leaderboard.',
      jv: 'Skor offline sampun kasinkronke menyang papan skor.',
      su: 'Skor offline parantos disingkronkeun kana papan skor.',
      ar: 'تمت مزامنة النتائج المحلية مع لوحة المتصدرين.',
    },
  },
  menu_hub: {
    cueId: 'menu_hub',
    category: 'menu',
    priority: 'low',
    cooldownMs: 900,
    text: {
      id: 'Katalog Jelajah Game.',
      en: 'Game Catalog Hub.',
      jv: 'Katalog Dolanan.',
      su: 'Katalog Kaulinan.',
      ar: 'دليل الألعاب.',
    },
  },
  menu_collections: {
    cueId: 'menu_collections',
    category: 'menu',
    priority: 'low',
    cooldownMs: 900,
    text: {
      id: 'Koleksi, favorit, dan riwayat bermain.',
      en: 'Collections, favorites, and play history.',
      jv: 'Koleksi, favorit, lan riwayat dolanan.',
      su: 'Koléksi, karesep, jeung riwayat ulin.',
      ar: 'المجموعات والمفضلة وسجل اللعب.',
    },
  },
  menu_studio: {
    cueId: 'menu_studio',
    category: 'menu',
    priority: 'low',
    cooldownMs: 900,
    text: {
      id: 'Studio Kreator.',
      en: 'Creator Studio.',
      jv: 'Studio Kreator.',
      su: 'Studio Kréator.',
      ar: 'استوديو المبدعين.',
    },
  },
  menu_offline: {
    cueId: 'menu_offline',
    category: 'menu',
    priority: 'low',
    cooldownMs: 900,
    text: {
      id: 'Manajer Offline untuk menyimpan game di perangkat.',
      en: 'Offline Manager for saving games on your device.',
      jv: 'Manajer Offline kanggo nyimpen dolanan ing piranti.',
      su: 'Manajer Offline pikeun nyimpen kaulinan dina alat.',
      ar: 'مدير اللعب دون اتصال لحفظ الألعاب على جهازك.',
    },
  },
  menu_routing: {
    cueId: 'menu_routing',
    category: 'menu',
    priority: 'low',
    cooldownMs: 900,
    text: {
      id: 'Peta Subdomain.',
      en: 'Subdomain Map.',
      jv: 'Peta Subdomain.',
      su: 'Peta Subdomain.',
      ar: 'خريطة النطاقات.',
    },
  },
  menu_game_launch: {
    cueId: 'menu_game_launch',
    category: 'menu',
    priority: 'low',
    cooldownMs: 650,
    text: {
      id: 'Membuka arena permainan.',
      en: 'Opening game arena.',
      jv: 'Mbukak arena dolanan.',
      su: 'Muka aréna kaulinan.',
      ar: 'جاري فتح ساحة اللعب.',
    },
  },
  menu_filter_genre: {
    cueId: 'menu_filter_genre',
    category: 'menu',
    priority: 'low',
    cooldownMs: 700,
    text: {
      id: 'Filter kategori diperbarui.',
      en: 'Category filter updated.',
      jv: 'Filter kategori wis dianyari.',
      su: 'Saringan kategori parantos diropéa.',
      ar: 'تم تحديث تصفية الفئة.',
    },
  },
  menu_audio_test: {
    cueId: 'menu_audio_test',
    category: 'system',
    priority: 'high',
    cooldownMs: 200,
    text: {
      id: 'Halo! Pengaturan suara narasi Bahasa Indonesia siap.',
      en: 'Hello! English voiceover narration is ready.',
      jv: 'Sugeng rawuh! Swara narasi Basa Jawa sampun siap.',
      su: 'Wilujeng sumping! Sora narasi Basa Sunda parantos siap.',
      ar: 'مرحباً! التعليق الصوتي باللغة العربية جاهز الآن.',
    },
  },
  menu_narration_enabled: {
    cueId: 'menu_narration_enabled',
    category: 'system',
    priority: 'high',
    cooldownMs: 300,
    text: {
      id: 'Narasi menu aktif.',
      en: 'Menu narration enabled.',
      jv: 'Narasi menu wis murub.',
      su: 'Narasi ménu parantos hurung.',
      ar: 'تم تفعيل السرد الصوتي للقائمة.',
    },
  },
  menu_daily_challenge: {
    cueId: 'menu_daily_challenge',
    category: 'menu',
    priority: 'low',
    cooldownMs: 800,
    text: {
      id: 'Memulai tantangan harian.',
      en: 'Starting daily challenge.',
      jv: 'Miwiti tantangan saben dina.',
      su: 'Ngamimitian tangtangan poéan.',
      ar: 'بدء التحدي اليومي.',
    },
  },
};

/**
 * Validates that a registered voiceover audio URL uses a safe scheme:
 * - Relative local path starting with `/` (not `//`)
 * - `https://` or `http://`
 * - `data:audio/...` (explicitly rejecting non-audio data URIs and `javascript:`)
 */
export function isSafeVoiceAssetUrl(rawUrl: string): boolean {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed || trimmed.length > 2_000_000) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return !/[\r\n\0]/.test(trimmed);
  }
  if (/^data:audio\/[a-z0-9.+-]+(?:;[a-z0-9=+-]+)*;base64,/i.test(trimmed)) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function normalizeGameLanguage(lang?: string | null): GameLanguage {
  if (lang === 'en' || lang === 'jv' || lang === 'su' || lang === 'ar') {
    return lang;
  }
  return 'id';
}

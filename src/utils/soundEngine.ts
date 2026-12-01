/**
 * Multi-Channel Web Audio Synthesizer, Backsound Sequencer & 5-Language Voiceover Engine.
 * Supports independent volume & selective mute/unmute per channel:
 * - master: Global output gain & mute
 * - ui:     Button clicks, tab switches, hover/focus ticks
 * - sfx:    Gameplay actions, animations, pickups, hits, victory fanfares
 * - bgm:    Genre-adaptive procedural Web Audio background music loops (with auto voice ducking)
 * - voice:  Localized 5-language (id, en, jv, su, ar) voiceover assets, TTS & tonal fallback
 */
import {
  VOICEOVER_CATALOG,
  VOICEOVER_LANGUAGE_PROFILES,
  isSafeVoiceAssetUrl,
  normalizeGameLanguage,
  type VoiceoverCategory,
  type VoiceoverCueId,
  type VoiceoverPriority,
} from '../data/voiceoverCatalog';
import type { GameLanguage } from '../types/games';
import {
  VoiceoverPriorityQueueManager,
  type EnqueueResult,
  type QueuedVoiceItem,
} from './voiceoverQueue';
import {
  buildClientTtsCacheKey,
  normalizeVoiceGender,
  sanitizeTtsText,
  type VoiceGender,
} from './voiceoverTtsPolicy';

export type AudioChannel = 'master' | 'ui' | 'sfx' | 'bgm' | 'voice';

export type BgmMood = 'arcade' | 'calm' | 'strategy' | 'action' | 'party' | 'studio';

export type VoiceLanguagePreference = 'auto' | GameLanguage;

export type VoicePlaybackSource =
  | 'asset'
  | 'azure-tts'
  | 'gemini-tts'
  | 'speech-synthesis'
  | 'tonal';

export interface AudioMixerState {
  volumes: Record<AudioChannel, number>;
  muted: Record<AudioChannel, boolean>;
  bgmPlaying: boolean;
  bgmMood: BgmMood;
  menuNarration: boolean;
  bgmDucking: boolean;
  voiceLang: VoiceLanguagePreference;
  voiceGender: VoiceGender;
  contextLang: GameLanguage;
  voiceSpeaking: boolean;
  activeVoiceLang: GameLanguage | null;
  activeVoiceText: string | null;
  activeVoiceSource: VoicePlaybackSource | null;
}

export interface SpeakVoiceOptions {
  lang?: GameLanguage;
  priority?: VoiceoverPriority;
  category?: VoiceoverCategory;
  overrideText?: string;
  assetUrl?: string;
  cooldownMs?: number;
  forceMenuNarration?: boolean;
}

const STORAGE_KEY = 'vz_games_audio_mixer_v1';
const BGM_DUCK_MULTIPLIER = 0.28;
const TTS_BROWSER_CACHE_NAME = 'vz-voiceover-tts-v3';
const LEGACY_TTS_BROWSER_CACHES = ['vz-voiceover-tts-v1', 'vz-voiceover-tts-v2'];

const DEFAULT_MIXER_STATE: AudioMixerState = {
  volumes: {
    master: 0.85,
    ui: 0.7,
    sfx: 0.85,
    bgm: 0.45,
    voice: 0.9,
  },
  muted: {
    master: false,
    ui: false,
    sfx: false,
    bgm: false,
    voice: false,
  },
  bgmPlaying: false,
  bgmMood: 'arcade',
  menuNarration: false,
  bgmDucking: true,
  voiceLang: 'auto',
  voiceGender: 'female',
  contextLang: 'id',
  voiceSpeaking: false,
  activeVoiceLang: null,
  activeVoiceText: null,
  activeVoiceSource: null,
};

export function clampVolume(v: number): number {
  if (!Number.isFinite(v)) return 0.5;
  return Math.max(0, Math.min(1, Math.round(v * 100) / 100));
}

export function computeEffectiveGain(
  state: Pick<AudioMixerState, 'volumes' | 'muted'> &
    Partial<Pick<AudioMixerState, 'voiceSpeaking' | 'bgmDucking'>>,
  channel: Exclude<AudioChannel, 'master'>
): number {
  if (state.muted.master || state.muted[channel]) return 0;
  let gain = state.volumes.master * state.volumes[channel];
  if (channel === 'bgm' && state.voiceSpeaking && state.bgmDucking !== false) {
    gain *= BGM_DUCK_MULTIPLIER;
  }
  return clampVolume(gain);
}

export function moodForGameCategory(category?: string): BgmMood {
  switch (category) {
    case 'action_shooter':
      return 'action';
    case 'strategy_board':
    case 'logic_puzzle':
    case 'memory_focus':
    case 'simulation_tycoon':
      return 'strategy';
    case 'casual_relax':
    case 'word_language':
    case 'narrative_interactive':
      return 'calm';
    case 'card_casino':
    case 'education_quiz':
      return 'party';
    default:
      return 'arcade';
  }
}

const BGM_PATTERNS: Record<
  BgmMood,
  { tempoMs: number; wave: OscillatorType; bassWave: OscillatorType; notes: number[]; bass: number[] }
> = {
  arcade: {
    tempoMs: 260,
    wave: 'triangle',
    bassWave: 'sine',
    notes: [523.25, 659.25, 783.99, 659.25, 587.33, 659.25, 523.25, 392.0],
    bass: [130.81, 130.81, 164.81, 164.81, 146.83, 146.83, 196.0, 196.0],
  },
  action: {
    tempoMs: 210,
    wave: 'sawtooth',
    bassWave: 'triangle',
    notes: [440, 440, 523.25, 587.33, 659.25, 587.33, 523.25, 392.0],
    bass: [110, 110, 130.81, 130.81, 146.83, 146.83, 130.81, 98.0],
  },
  strategy: {
    tempoMs: 420,
    wave: 'sine',
    bassWave: 'sine',
    notes: [329.63, 392.0, 440.0, 392.0, 349.23, 329.63, 293.66, 329.63],
    bass: [164.81, 164.81, 146.83, 146.83, 130.81, 130.81, 146.83, 164.81],
  },
  calm: {
    tempoMs: 520,
    wave: 'sine',
    bassWave: 'sine',
    notes: [261.63, 329.63, 392.0, 523.25, 440.0, 392.0, 329.63, 293.66],
    bass: [130.81, 130.81, 174.61, 174.61, 196.0, 196.0, 130.81, 130.81],
  },
  party: {
    tempoMs: 280,
    wave: 'triangle',
    bassWave: 'triangle',
    notes: [587.33, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33, 659.25],
    bass: [146.83, 146.83, 196.0, 196.0, 220.0, 220.0, 196.0, 146.83],
  },
  studio: {
    tempoMs: 460,
    wave: 'sine',
    bassWave: 'sine',
    notes: [392.0, 440.0, 523.25, 440.0, 329.63, 392.0, 440.0, 392.0],
    bass: [130.81, 130.81, 164.81, 164.81, 174.61, 174.61, 196.0, 196.0],
  },
};

type MixerListener = (state: AudioMixerState) => void;

class GameSoundEngine {
  private ctx: AudioContext | null = null;
  private state: AudioMixerState = this.loadInitialState();
  private listeners = new Set<MixerListener>();
  private bgmTimer: ReturnType<typeof setInterval> | null = null;
  private bgmStep = 0;
  private bgmWanted = false;
  private activeCustomBgmEl: HTMLAudioElement | null = null;

  // ---- Localized 5-Language Voiceover Subsystem ----
  private voiceQueue = new VoiceoverPriorityQueueManager(6);
  private voiceAssets = new Map<string, string>();
  private activeVoiceAudio: HTMLAudioElement | null = null;
  private activeVoiceSourceNode: AudioBufferSourceNode | null = null;
  private activeVoiceGainNode: GainNode | null = null;
  private activeVoiceTimer: ReturnType<typeof setTimeout> | null = null;
  private voicePlaybackToken = 0;
  private inGameArena = false;
  private ttsClipCache = new Map<
    string,
    { bytes: ArrayBuffer; blobUrl: string | null; source: 'azure-tts' | 'gemini-tts' }
  >();
  private serverTtsBackoffUntil = 0;
  private speechVoicesLoaded = false;

  constructor() {
    this.initSpeechVoicesListener();
    void this.purgeLegacyTtsCaches();
  }

  private async purgeLegacyTtsCaches(): Promise<void> {
    if (typeof window === 'undefined' || !('caches' in window)) return;
    try {
      for (const oldName of LEGACY_TTS_BROWSER_CACHES) {
        await window.caches.delete(oldName);
      }
    } catch {
      // ignore storage restrictions
    }
  }

  private initSpeechVoicesListener(): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      const voices = window.speechSynthesis.getVoices();
      if (voices && voices.length > 0) {
        this.speechVoicesLoaded = true;
      }
      if (typeof window.speechSynthesis.addEventListener === 'function') {
        window.speechSynthesis.addEventListener('voiceschanged', () => {
          this.speechVoicesLoaded = true;
        });
      }
    } catch {
      // ignore restricted environments
    }
  }

  private loadInitialState(): AudioMixerState {
    if (typeof window === 'undefined') {
      return {
        ...DEFAULT_MIXER_STATE,
        volumes: { ...DEFAULT_MIXER_STATE.volumes },
        muted: { ...DEFAULT_MIXER_STATE.muted },
      };
    }
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AudioMixerState>;
        const parsedVoiceLang: VoiceLanguagePreference =
          parsed.voiceLang === 'auto' ||
          parsed.voiceLang === 'id' ||
          parsed.voiceLang === 'en' ||
          parsed.voiceLang === 'jv' ||
          parsed.voiceLang === 'su' ||
          parsed.voiceLang === 'ar'
            ? parsed.voiceLang
            : DEFAULT_MIXER_STATE.voiceLang;

        return {
          volumes: {
            master: clampVolume(parsed.volumes?.master ?? DEFAULT_MIXER_STATE.volumes.master),
            ui: clampVolume(parsed.volumes?.ui ?? DEFAULT_MIXER_STATE.volumes.ui),
            sfx: clampVolume(parsed.volumes?.sfx ?? DEFAULT_MIXER_STATE.volumes.sfx),
            bgm: clampVolume(parsed.volumes?.bgm ?? DEFAULT_MIXER_STATE.volumes.bgm),
            voice: clampVolume(parsed.volumes?.voice ?? DEFAULT_MIXER_STATE.volumes.voice),
          },
          muted: {
            master: Boolean(parsed.muted?.master),
            ui: Boolean(parsed.muted?.ui),
            sfx: Boolean(parsed.muted?.sfx),
            bgm: Boolean(parsed.muted?.bgm),
            voice: Boolean(parsed.muted?.voice),
          },
          bgmPlaying: false,
          bgmMood: DEFAULT_MIXER_STATE.bgmMood,
          menuNarration: Boolean(parsed.menuNarration ?? DEFAULT_MIXER_STATE.menuNarration),
          bgmDucking: parsed.bgmDucking !== undefined ? Boolean(parsed.bgmDucking) : true,
          voiceLang: parsedVoiceLang,
          voiceGender: normalizeVoiceGender(parsed.voiceGender),
          contextLang: DEFAULT_MIXER_STATE.contextLang,
          voiceSpeaking: false,
          activeVoiceLang: null,
          activeVoiceText: null,
          activeVoiceSource: null,
        };
      }
    } catch {
      // ignore storage errors
    }
    return {
      ...DEFAULT_MIXER_STATE,
      volumes: { ...DEFAULT_MIXER_STATE.volumes },
      muted: { ...DEFAULT_MIXER_STATE.muted },
    };
  }

  private persist(): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          volumes: this.state.volumes,
          muted: this.state.muted,
          menuNarration: this.state.menuNarration,
          bgmDucking: this.state.bgmDucking,
          voiceLang: this.state.voiceLang,
          voiceGender: this.state.voiceGender,
        })
      );
    } catch {
      // ignore
    }
  }

  private emit(): void {
    const snapshot = this.getState();
    for (const listener of this.listeners) {
      listener(snapshot);
    }
    if (this.activeCustomBgmEl) {
      const gain = computeEffectiveGain(this.state, 'bgm');
      this.activeCustomBgmEl.volume = gain;
      this.activeCustomBgmEl.muted = gain <= 0;
    }
    const voiceGain = computeEffectiveGain(this.state, 'voice');
    if (this.activeVoiceAudio) {
      this.activeVoiceAudio.volume = voiceGain;
      this.activeVoiceAudio.muted = voiceGain <= 0;
    }
    if (this.activeVoiceGainNode) {
      try {
        this.activeVoiceGainNode.gain.value = voiceGain;
      } catch {
        // ignore
      }
    }
  }

  subscribe(listener: MixerListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  getState(): AudioMixerState {
    return {
      ...this.state,
      volumes: { ...this.state.volumes },
      muted: { ...this.state.muted },
    };
  }

  getEffectiveVolume(channel: Exclude<AudioChannel, 'master'>): number {
    return computeEffectiveGain(this.state, channel);
  }

  private getContext(): AudioContext | null {
    if (this.state.muted.master || typeof window === 'undefined') return null;
    const ua = (navigator as Navigator & { userActivation?: { hasBeenActive?: boolean } }).userActivation;
    if (!this.ctx && ua && ua.hasBeenActive === false) return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  unlock(): void {
    const ctx = this.getContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (!this.gamePaused && this.bgmWanted && !this.bgmTimer && computeEffectiveGain(this.state, 'bgm') > 0) {
      this.startBgmLoop();
    }
  }

  isMuted(channel: AudioChannel = 'master'): boolean {
    return this.state.muted[channel];
  }

  setMuted(next: boolean, channel: AudioChannel = 'master'): void {
    this.state = {
      ...this.state,
      muted: {
        ...this.state.muted,
        [channel]: next,
      },
    };
    if ((channel === 'master' || channel === 'bgm') && computeEffectiveGain(this.state, 'bgm') <= 0) {
      this.pauseBgmLoop(false);
    } else if (!this.gamePaused && this.bgmWanted && computeEffectiveGain(this.state, 'bgm') > 0 && !this.bgmTimer) {
      this.startBgmLoop();
    }
    if ((channel === 'master' || channel === 'voice') && computeEffectiveGain(this.state, 'voice') <= 0) {
      this.stopVoiceover();
    }
    this.persist();
    this.emit();
  }

  toggleMute(channel: AudioChannel = 'master'): boolean {
    const next = !this.state.muted[channel];
    this.setMuted(next, channel);
    return next;
  }

  setChannelVolume(channel: AudioChannel, volume: number): void {
    const clamped = clampVolume(volume);
    const shouldUnmute = clamped > 0 && this.state.muted[channel];
    this.state = {
      ...this.state,
      volumes: {
        ...this.state.volumes,
        [channel]: clamped,
      },
      muted: shouldUnmute
        ? { ...this.state.muted, [channel]: false }
        : this.state.muted,
    };
    if (!this.gamePaused && this.bgmWanted && computeEffectiveGain(this.state, 'bgm') > 0 && !this.bgmTimer) {
      this.startBgmLoop();
    } else if (computeEffectiveGain(this.state, 'bgm') <= 0) {
      this.pauseBgmLoop(false);
    }
    if ((channel === 'master' || channel === 'voice') && computeEffectiveGain(this.state, 'voice') <= 0) {
      this.stopVoiceover();
    }
    this.persist();
    this.emit();
  }

  resetMixer(): void {
    this.stopVoiceover();
    this.state = {
      ...this.state,
      volumes: { ...DEFAULT_MIXER_STATE.volumes },
      muted: { ...DEFAULT_MIXER_STATE.muted },
      menuNarration: DEFAULT_MIXER_STATE.menuNarration,
      bgmDucking: DEFAULT_MIXER_STATE.bgmDucking,
      voiceLang: DEFAULT_MIXER_STATE.voiceLang,
      voiceGender: DEFAULT_MIXER_STATE.voiceGender,
    };
    if (this.bgmWanted && !this.bgmTimer) {
      this.startBgmLoop();
    }
    this.persist();
    this.emit();
  }

  // ---- Localized Voiceover Controls & Asset Registry ----
  setMenuNarration(enabled: boolean): void {
    this.state = {
      ...this.state,
      menuNarration: Boolean(enabled),
    };
    this.persist();
    this.emit();
  }

  setBgmDucking(enabled: boolean): void {
    this.state = {
      ...this.state,
      bgmDucking: Boolean(enabled),
    };
    this.persist();
    this.emit();
  }

  setVoiceLanguage(pref: VoiceLanguagePreference): void {
    const nextPref: VoiceLanguagePreference =
      pref === 'auto' ? 'auto' : normalizeGameLanguage(pref);
    const resolved = nextPref === 'auto' ? this.state.contextLang : nextPref;
    const switched = this.voiceQueue.switchLanguage(resolved);
    if (switched.cancelledActive) {
      this.cancelActiveVoicePlaybackOnly();
    }
    this.serverTtsBackoffUntil = 0;
    this.state = {
      ...this.state,
      voiceLang: nextPref,
    };
    this.persist();
    this.emit();
  }

  setVoiceGender(gender: VoiceGender): void {
    const normalized = normalizeVoiceGender(gender);
    if (this.state.voiceGender === normalized) return;
    this.stopVoiceover();
    this.serverTtsBackoffUntil = 0;
    this.state = {
      ...this.state,
      voiceGender: normalized,
    };
    this.persist();
    this.emit();
  }

  async clearVoiceoverCache(): Promise<number> {
    this.stopVoiceover();
    this.serverTtsBackoffUntil = 0;
    let cleared = this.ttsClipCache.size;
    for (const entry of this.ttsClipCache.values()) {
      if (entry.blobUrl && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
        try {
          URL.revokeObjectURL(entry.blobUrl);
        } catch {
          // ignore
        }
      }
    }
    this.ttsClipCache.clear();

    if (typeof window !== 'undefined' && 'caches' in window) {
      try {
        for (const name of [...LEGACY_TTS_BROWSER_CACHES, TTS_BROWSER_CACHE_NAME]) {
          const deleted = await window.caches.delete(name);
          if (deleted) cleared += 1;
        }
      } catch {
        // ignore cache deletion restrictions
      }
    }
    return cleared;
  }

  setContextLanguage(lang: GameLanguage): void {
    const normalized = normalizeGameLanguage(lang);
    const prevResolved = this.getResolvedVoiceLanguage();
    this.state = {
      ...this.state,
      contextLang: normalized,
    };
    const nextResolved = this.getResolvedVoiceLanguage();
    if (prevResolved !== nextResolved) {
      const switched = this.voiceQueue.switchLanguage(nextResolved);
      if (switched.cancelledActive) {
        this.cancelActiveVoicePlaybackOnly();
      }
      this.emit();
    }
  }

  setInGameArena(active: boolean): void {
    this.inGameArena = Boolean(active);
  }

  getResolvedVoiceLanguage(explicit?: GameLanguage): GameLanguage {
    if (explicit) return normalizeGameLanguage(explicit);
    if (this.state.voiceLang !== 'auto') return this.state.voiceLang;
    return this.state.contextLang;
  }

  registerVoiceoverAsset(cueId: VoiceoverCueId, lang: GameLanguage, assetUrl: string): boolean {
    if (!isSafeVoiceAssetUrl(assetUrl)) return false;
    const normalizedLang = normalizeGameLanguage(lang);
    this.voiceAssets.set(`${normalizedLang}:${cueId}`, assetUrl.trim());
    return true;
  }

  registerVoiceoverPack(
    pack: Partial<Record<GameLanguage, Partial<Record<VoiceoverCueId, string>>>>
  ): number {
    let count = 0;
    for (const [lang, cues] of Object.entries(pack)) {
      if (!cues) continue;
      const normalizedLang = normalizeGameLanguage(lang);
      for (const [cueId, url] of Object.entries(cues)) {
        if (typeof url === 'string' && this.registerVoiceoverAsset(cueId as VoiceoverCueId, normalizedLang, url)) {
          count += 1;
        }
      }
    }
    return count;
  }

  getVoiceoverAsset(cueId: VoiceoverCueId, lang: GameLanguage): string | undefined {
    const normalizedLang = normalizeGameLanguage(lang);
    return (
      this.voiceAssets.get(`${normalizedLang}:${cueId}`) ||
      VOICEOVER_CATALOG[cueId]?.assets?.[normalizedLang]
    );
  }

  getVoiceQueueSnapshot(lang?: GameLanguage): QueuedVoiceItem[] {
    return this.voiceQueue.getQueueSnapshot(lang);
  }

  speakCue(cueId: VoiceoverCueId, opts: SpeakVoiceOptions = {}): EnqueueResult {
    const def = VOICEOVER_CATALOG[cueId];
    const lang = this.getResolvedVoiceLanguage(opts.lang);
    const category = opts.category ?? def.category;
    const priority = opts.priority ?? def.priority;

    if (category === 'menu' && !this.state.menuNarration && !opts.forceMenuNarration) {
      return {
        accepted: false,
        reason: 'empty',
        shouldPreemptActive: false,
        flushedOtherLanguages: [],
      };
    }

    if (computeEffectiveGain(this.state, 'voice') <= 0) {
      return {
        accepted: false,
        reason: 'empty',
        shouldPreemptActive: false,
        flushedOtherLanguages: [],
      };
    }

    const text = (opts.overrideText ?? def.text[lang] ?? def.text.id).trim();
    const candidateAsset = opts.assetUrl ?? this.getVoiceoverAsset(cueId, lang);
    const safeAsset = candidateAsset && isSafeVoiceAssetUrl(candidateAsset) ? candidateAsset : undefined;

    const result = this.voiceQueue.enqueue({
      cueId,
      lang,
      category,
      priority,
      text,
      assetUrl: safeAsset,
      cooldownMs: opts.cooldownMs ?? def.cooldownMs,
    });

    if (result.accepted) {
      if (result.shouldPreemptActive) {
        this.cancelActiveVoicePlaybackOnly();
      }
      if (!this.voiceQueue.getActiveItem()) {
        this.pumpVoiceQueue();
      }
    }

    return result;
  }

  speakGameCue(cueId: VoiceoverCueId, opts: SpeakVoiceOptions = {}): EnqueueResult {
    return this.speakCue(cueId, { ...opts, category: 'narration' });
  }

  speakMenuCue(cueId: VoiceoverCueId, opts: SpeakVoiceOptions = {}): EnqueueResult {
    return this.speakCue(cueId, { ...opts, category: 'menu', priority: opts.priority ?? 'low' });
  }

  speakCustomNarration(text: string, opts: SpeakVoiceOptions = {}): EnqueueResult {
    const lang = this.getResolvedVoiceLanguage(opts.lang);
    const category = opts.category ?? 'narration';
    if (category === 'menu' && !this.state.menuNarration && !opts.forceMenuNarration) {
      return {
        accepted: false,
        reason: 'empty',
        shouldPreemptActive: false,
        flushedOtherLanguages: [],
      };
    }
    if (computeEffectiveGain(this.state, 'voice') <= 0) {
      return {
        accepted: false,
        reason: 'empty',
        shouldPreemptActive: false,
        flushedOtherLanguages: [],
      };
    }
    const safeAsset = opts.assetUrl && isSafeVoiceAssetUrl(opts.assetUrl) ? opts.assetUrl : undefined;
    const result = this.voiceQueue.enqueue({
      cueId: 'custom',
      lang,
      category,
      priority: opts.priority ?? 'normal',
      text,
      assetUrl: safeAsset,
      cooldownMs: opts.cooldownMs ?? 350,
    });
    if (result.accepted) {
      if (result.shouldPreemptActive) {
        this.cancelActiveVoicePlaybackOnly();
      }
      if (!this.voiceQueue.getActiveItem()) {
        this.pumpVoiceQueue();
      }
    }
    return result;
  }

  speakStoryChapter(text: string, opts: SpeakVoiceOptions = {}): EnqueueResult {
    const clean = sanitizeTtsText(text);
    if (!clean) {
      return {
        accepted: false,
        reason: 'empty',
        shouldPreemptActive: false,
        flushedOtherLanguages: [],
      };
    }
    return this.speakCustomNarration(clean, {
      ...opts,
      category: 'narration',
      priority: opts.priority ?? 'high',
      cooldownMs: opts.cooldownMs ?? 500,
    });
  }

  /**
   * 1-click voice test for the Audio Mixer: clears any stale TTS backoff so a newly configured
   * Azure/Gemini key is tested immediately in the active language (including Arabic).
   */
  testVoiceover(explicitLang?: GameLanguage): EnqueueResult {
    this.unlock();
    this.serverTtsBackoffUntil = 0;
    return this.speakCue('menu_audio_test', {
      lang: explicitLang,
      priority: 'critical',
      forceMenuNarration: true,
      cooldownMs: 0,
    });
  }

  stopVoiceover(): void {
    this.voiceQueue.clearAll();
    this.cancelActiveVoicePlaybackOnly();
    if (
      this.state.voiceSpeaking ||
      this.state.activeVoiceLang !== null ||
      this.state.activeVoiceText !== null ||
      this.state.activeVoiceSource !== null
    ) {
      this.state = {
        ...this.state,
        voiceSpeaking: false,
        activeVoiceLang: null,
        activeVoiceText: null,
        activeVoiceSource: null,
      };
      this.emit();
    }
  }

  private cancelActiveVoicePlaybackOnly(): void {
    this.voicePlaybackToken += 1;
    if (this.activeVoiceTimer) {
      clearTimeout(this.activeVoiceTimer);
      this.activeVoiceTimer = null;
    }
    if (this.activeVoiceSourceNode) {
      try {
        this.activeVoiceSourceNode.onended = null;
        this.activeVoiceSourceNode.stop();
        this.activeVoiceSourceNode.disconnect();
      } catch {
        // ignore already stopped
      }
      this.activeVoiceSourceNode = null;
    }
    if (this.activeVoiceGainNode) {
      try {
        this.activeVoiceGainNode.disconnect();
      } catch {
        // ignore
      }
      this.activeVoiceGainNode = null;
    }
    if (this.activeVoiceAudio) {
      try {
        this.activeVoiceAudio.pause();
        this.activeVoiceAudio.src = '';
      } catch {
        // ignore
      }
      this.activeVoiceAudio = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }

  private pumpVoiceQueue(): void {
    const next = this.voiceQueue.dequeueNext();
    if (!next) {
      if (
        this.state.voiceSpeaking ||
        this.state.activeVoiceLang !== null ||
        this.state.activeVoiceText !== null ||
        this.state.activeVoiceSource !== null
      ) {
        this.state = {
          ...this.state,
          voiceSpeaking: false,
          activeVoiceLang: null,
          activeVoiceText: null,
          activeVoiceSource: null,
        };
        this.emit();
      }
      return;
    }

    const voiceGain = computeEffectiveGain(this.state, 'voice');
    if (voiceGain <= 0) {
      this.voiceQueue.markActiveFinished(next.id);
      this.stopVoiceover();
      return;
    }

    const token = ++this.voicePlaybackToken;
    this.state = {
      ...this.state,
      voiceSpeaking: true,
      activeVoiceLang: next.lang,
      activeVoiceText: next.text,
      activeVoiceSource: next.assetUrl ? 'asset' : null,
    };
    this.emit();

    const finishItem = () => {
      if (token !== this.voicePlaybackToken) return;
      if (this.activeVoiceTimer) {
        clearTimeout(this.activeVoiceTimer);
        this.activeVoiceTimer = null;
      }
      this.activeVoiceAudio = null;
      this.activeVoiceSourceNode = null;
      this.activeVoiceGainNode = null;
      this.voiceQueue.markActiveFinished(next.id);
      this.pumpVoiceQueue();
    };

    // Tier 1: Registered audio asset URL / Data URL
    if (next.assetUrl && typeof window !== 'undefined' && typeof Audio !== 'undefined') {
      try {
        const audio = new Audio(next.assetUrl);
        audio.volume = voiceGain;
        this.activeVoiceAudio = audio;
        audio.onended = finishItem;
        audio.onerror = () => {
          if (token !== this.voicePlaybackToken) return;
          this.activeVoiceAudio = null;
          void this.playServerTtsOrFallback(next, voiceGain, token, finishItem);
        };
        this.activeVoiceTimer = setTimeout(finishItem, 12_000);
        void audio.play().catch(() => {
          if (token !== this.voicePlaybackToken) return;
          this.activeVoiceAudio = null;
          void this.playServerTtsOrFallback(next, voiceGain, token, finishItem);
        });
        return;
      } catch {
        // fall through to Tier 2/3/4
      }
    }

    void this.playServerTtsOrFallback(next, voiceGain, token, finishItem);
  }

  private setActiveVoiceSource(source: VoicePlaybackSource, token: number): void {
    if (token !== this.voicePlaybackToken) return;
    if (this.state.activeVoiceSource !== source) {
      this.state = {
        ...this.state,
        activeVoiceSource: source,
      };
      this.emit();
    }
  }

  private async fetchServerTtsAudio(
    lang: GameLanguage,
    text: string,
    cueId?: string
  ): Promise<{ bytes: ArrayBuffer; blobUrl: string | null; source: 'azure-tts' | 'gemini-tts' } | null> {
    if (typeof window === 'undefined' || typeof fetch !== 'function') {
      return null;
    }
    const cleanText = sanitizeTtsText(text);
    if (!cleanText) return null;

    const voiceGender = normalizeVoiceGender(this.state.voiceGender);
    const memKey = buildClientTtsCacheKey(lang, cleanText, voiceGender);
    const cachedMem = this.ttsClipCache.get(memKey);
    if (cachedMem) return cachedMem;

    const cacheStorageUrl = `/_vz_tts_cache_v3/${memKey}.wav`;

    // Level 2: Persistent Browser Cache API (v3 isolated by gender + language + text)
    try {
      if ('caches' in window) {
        const cache = await window.caches.open(TTS_BROWSER_CACHE_NAME);
        const hit = await cache.match(cacheStorageUrl);
        if (hit && hit.ok) {
          const bytes = await hit.arrayBuffer();
          if (bytes.byteLength > 44) {
            const providerHeader = hit.headers.get('X-TTS-Provider');
            const source: 'azure-tts' | 'gemini-tts' =
              providerHeader === 'azure' ? 'azure-tts' : 'gemini-tts';
            const entry = { bytes, blobUrl: null, source };
            this.ttsClipCache.set(memKey, entry);
            return entry;
          }
        }
      }
    } catch {
      // ignore Cache API restrictions
    }

    // Respect short backoff (15s) if server TTS is temporarily unreachable
    if (Date.now() < this.serverTtsBackoffUntil) {
      return null;
    }

    try {
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timeoutId = controller ? setTimeout(() => controller.abort(), 11_000) : null;
      const res = await fetch('/api/voiceover/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lang, text: cleanText, voiceGender, cueId }),
        signal: controller?.signal,
      });
      if (timeoutId) clearTimeout(timeoutId);

      if (res.status === 503 || res.status === 404) {
        this.serverTtsBackoffUntil = Date.now() + 15_000;
        return null;
      }
      if (!res.ok) {
        return null;
      }

      const contentType = res.headers.get('Content-Type') || '';
      if (!contentType.toLowerCase().includes('audio/')) {
        if (res.headers.get('X-TTS-Fallback') === 'browser') {
          this.serverTtsBackoffUntil = Date.now() + 15_000;
        }
        return null;
      }

      const providerHeader = res.headers.get('X-TTS-Provider');
      const source: 'azure-tts' | 'gemini-tts' =
        providerHeader === 'azure' ? 'azure-tts' : 'gemini-tts';

      const clonedForCache = res.clone();
      const bytes = await res.arrayBuffer();
      if (bytes.byteLength <= 44) return null;

      try {
        if ('caches' in window) {
          const cache = await window.caches.open(TTS_BROWSER_CACHE_NAME);
          await cache.put(cacheStorageUrl, clonedForCache);
        }
      } catch {
        // ignore quota errors
      }

      const entry = { bytes, blobUrl: null, source };
      this.ttsClipCache.set(memKey, entry);
      return entry;
    } catch {
      this.serverTtsBackoffUntil = Date.now() + 15_000;
      return null;
    }
  }

  private async playWavViaWebAudio(
    bytes: ArrayBuffer,
    voiceGain: number,
    token: number,
    maxWaitMs: number,
    onDone: () => void
  ): Promise<boolean> {
    const ctx = this.getContext();
    if (!ctx || typeof ctx.decodeAudioData !== 'function') return false;
    try {
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      const decoded = await ctx.decodeAudioData(bytes.slice(0));
      if (token !== this.voicePlaybackToken) return true;

      const sourceNode = ctx.createBufferSource();
      const gainNode = ctx.createGain();
      sourceNode.buffer = decoded;
      gainNode.gain.value = computeEffectiveGain(this.state, 'voice') || voiceGain;
      sourceNode.connect(gainNode);
      gainNode.connect(ctx.destination);

      this.activeVoiceSourceNode = sourceNode;
      this.activeVoiceGainNode = gainNode;

      sourceNode.onended = () => {
        if (token !== this.voicePlaybackToken) return;
        onDone();
      };

      const durationMs = Math.ceil(decoded.duration * 1000) + 600;
      this.activeVoiceTimer = setTimeout(onDone, Math.max(2_500, Math.min(maxWaitMs, durationMs)));
      sourceNode.start(0);
      return true;
    } catch {
      return false;
    }
  }

  private async playServerTtsOrFallback(
    item: QueuedVoiceItem,
    voiceGain: number,
    token: number,
    onDone: () => void
  ): Promise<void> {
    // Tier 2: Neural Server TTS (Azure Speech Neural / Gemini TTS failover) + local v3 cache
    if (item.text && typeof window !== 'undefined') {
      const neural = await this.fetchServerTtsAudio(item.lang, item.text, item.cueId);
      if (token !== this.voicePlaybackToken) return;
      if (neural) {
        const maxWaitMs = Math.min(28_000, Math.max(8_000, item.text.length * 140));
        this.setActiveVoiceSource(neural.source, token);

        // Primary Android Chrome / PWA-safe path: decode via already-unlocked AudioContext
        const playedWebAudio = await this.playWavViaWebAudio(
          neural.bytes,
          voiceGain,
          token,
          maxWaitMs,
          onDone
        );
        if (playedWebAudio) return;
        if (token !== this.voicePlaybackToken) return;

        // Secondary path: HTMLAudioElement if Web Audio decoding is unavailable
        if (typeof Audio !== 'undefined' && typeof URL !== 'undefined') {
          try {
            if (!neural.blobUrl) {
              neural.blobUrl = URL.createObjectURL(new Blob([neural.bytes], { type: 'audio/wav' }));
            }
            const audio = new Audio(neural.blobUrl);
            audio.volume = computeEffectiveGain(this.state, 'voice') || voiceGain;
            this.activeVoiceAudio = audio;
            audio.onended = onDone;
            audio.onerror = () => {
              if (token !== this.voicePlaybackToken) return;
              this.activeVoiceAudio = null;
              this.playWebSpeechOrTonalFallback(item, voiceGain, token, onDone);
            };
            this.activeVoiceTimer = setTimeout(onDone, maxWaitMs);
            await audio.play();
            return;
          } catch {
            if (token !== this.voicePlaybackToken) return;
            this.activeVoiceAudio = null;
            // fall through to strict OS fallback / tonal cadence
          }
        }
      }
    }

    if (token !== this.voicePlaybackToken) return;
    this.playWebSpeechOrTonalFallback(item, voiceGain, token, onDone);
  }

  pickMatchingSpeechVoice(lang: GameLanguage): SpeechSynthesisVoice | null {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    try {
      const voices = window.speechSynthesis.getVoices();
      if (!voices || voices.length === 0) return null;
      this.speechVoicesLoaded = true;
      const profile = VOICEOVER_LANGUAGE_PROFILES[lang];
      const candidates = [profile.bcp47Primary, ...profile.bcp47Fallbacks].map((c) =>
        c.toLowerCase()
      );
      const isAllowedForTarget = (voice: SpeechSynthesisVoice): boolean => {
        const vLang = (voice.lang || '').toLowerCase();
        if (!vLang) return false;
        // Strictly block English OS voices from ever speaking Indonesian, Javanese, Sundanese, or Arabic
        if (lang !== 'en' && (vLang === 'en' || vLang.startsWith('en-'))) {
          return false;
        }
        return true;
      };
      for (const candidate of candidates) {
        const exact = voices.find(
          (v) => isAllowedForTarget(v) && v.lang.toLowerCase() === candidate
        );
        if (exact) return exact;
        const prefix = candidate.split('-')[0];
        const partial = voices.find(
          (v) =>
            isAllowedForTarget(v) &&
            (v.lang.toLowerCase() === prefix || v.lang.toLowerCase().startsWith(`${prefix}-`))
        );
        if (partial) return partial;
      }
    } catch {
      // ignore
    }
    return null;
  }

  private playWebSpeechOrTonalFallback(
    item: QueuedVoiceItem,
    voiceGain: number,
    token: number,
    onDone: () => void
  ): void {
    const profile = VOICEOVER_LANGUAGE_PROFILES[item.lang];

    // Tier 3: Strict Language-Matched Web Speech API fallback (offline/outage only).
    // NEVER allow an unmatched default English OS voice to speak Indonesian, Javanese, Sundanese,
    // or Arabic text — if no genuinely matching local OS voice exists, use clean tonal cadence.
    if (
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      typeof SpeechSynthesisUtterance !== 'undefined' &&
      item.text
    ) {
      const matchedVoice = this.pickMatchingSpeechVoice(item.lang);
      const canSpeakScript = Boolean(matchedVoice);

      if (canSpeakScript && matchedVoice) {
        try {
          const utterance = new SpeechSynthesisUtterance(item.text);
          utterance.voice = matchedVoice;
          utterance.lang = matchedVoice.lang || profile.bcp47Primary;
          utterance.volume = voiceGain;
          utterance.rate = profile.rate;
          utterance.pitch =
            item.priority === 'critical' ? Math.min(1.2, profile.pitch + 0.06) : profile.pitch;

          let started = false;
          let fallbackTriggered = false;
          const fallbackToTone = () => {
            if (fallbackTriggered || token !== this.voicePlaybackToken) return;
            fallbackTriggered = true;
            if (startWatchdog) clearTimeout(startWatchdog);
            try {
              window.speechSynthesis.cancel();
            } catch {
              // ignore
            }
            this.playVoiceTonalCadence(item, token, onDone);
          };

          const startWatchdog = setTimeout(() => {
            if (!started && token === this.voicePlaybackToken && !window.speechSynthesis.speaking) {
              fallbackToTone();
            }
          }, 1500);

          utterance.onstart = () => {
            started = true;
            clearTimeout(startWatchdog);
          };
          utterance.onend = () => {
            clearTimeout(startWatchdog);
            if (!fallbackTriggered) onDone();
          };
          utterance.onerror = fallbackToTone;

          this.setActiveVoiceSource('speech-synthesis', token);
          const maxWaitMs = Math.min(18_000, Math.max(6_500, item.text.length * 110));
          this.activeVoiceTimer = setTimeout(() => {
            clearTimeout(startWatchdog);
            onDone();
          }, maxWaitMs);
          window.speechSynthesis.speak(utterance);
          return;
        } catch {
          // fall through to Tier 4
        }
      }
    }

    // Tier 4: Language-distinct warm melodic tonal fallback cadence (guarantees audible feedback without wrong accent)
    this.playVoiceTonalCadence(item, token, onDone);
  }

  private playVoiceTonalCadence(item: QueuedVoiceItem, token: number, onDone: () => void): void {
    this.setActiveVoiceSource('tonal', token);
    const profile = VOICEOVER_LANGUAGE_PROFILES[item.lang];
    const notes =
      item.priority === 'critical'
        ? [...profile.cadenceHz, profile.cadenceHz[profile.cadenceHz.length - 1] * 1.25]
        : item.priority === 'low'
        ? profile.cadenceHz.slice(0, 2)
        : profile.cadenceHz.slice(0, 3);

    const stepMs = item.priority === 'low' ? 60 : 80;
    notes.forEach((freq, idx) => {
      setTimeout(() => {
        this.playTone(freq, 0.14, profile.wave, 0.065, 'voice');
      }, idx * stepMs);
    });

    const totalMs = Math.max(220, notes.length * stepMs + 160);
    this.activeVoiceTimer = setTimeout(onDone, totalMs);
  }

  playTone(
    freq: number,
    duration = 0.11,
    type: OscillatorType = 'sine',
    baseVolume = 0.08,
    channel: Exclude<AudioChannel, 'master'> = 'sfx'
  ): void {
    const channelGain = computeEffectiveGain(this.state, channel);
    if (channelGain <= 0) return;
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      const jitter = 1 + (Math.random() - 0.5) * 0.03;
      osc.frequency.setValueAtTime(freq * jitter, ctx.currentTime);
      const finalGain = Math.max(0.0002, Math.min(0.35, baseVolume * channelGain * 1.4));
      gain.gain.setValueAtTime(finalGain, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {
      // Ignore audio errors in restricted headless environments
    }
  }

  // ---- UI Channel Sounds ----
  playClick(): void {
    this.playTone(540, 0.055, 'triangle', 0.055, 'ui');
  }

  playSoftTick(): void {
    this.playTone(720, 0.035, 'sine', 0.035, 'ui');
  }

  playToggle(on: boolean): void {
    this.playTone(on ? 620 : 420, 0.06, 'triangle', 0.05, 'ui');
  }

  // ---- SFX & Animation Channel Sounds ----
  playWhoosh(): void {
    const gain = computeEffectiveGain(this.state, 'sfx');
    if (gain <= 0) return;
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(240, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(620, ctx.currentTime + 0.14);
      g.gain.setValueAtTime(Math.max(0.0002, 0.045 * gain), ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.15);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.16);
    } catch {
      // ignore
    }
  }

  playSuccess(): void {
    this.playTone(523.25, 0.09, 'sine', 0.075, 'sfx');
    setTimeout(() => this.playTone(659.25, 0.11, 'sine', 0.075, 'sfx'), 70);
    setTimeout(() => this.playTone(783.99, 0.16, 'sine', 0.085, 'sfx'), 140);
    if (this.inGameArena && !this.gamePaused) {
      this.speakGameCue('correct_move', { priority: 'low', cooldownMs: 3600 });
    }
  }

  playVictory(): void {
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, idx) => {
      setTimeout(() => this.playTone(f, 0.22, 'triangle', 0.08, 'sfx'), idx * 85);
    });
    if (this.inGameArena && !this.gamePaused) {
      this.speakGameCue('victory', { priority: 'critical', cooldownMs: 1500 });
    }
  }

  playHit(): void {
    this.playTone(170, 0.16, 'sawtooth', 0.075, 'sfx');
  }

  playGameOver(): void {
    this.playTone(340, 0.14, 'sawtooth', 0.07, 'sfx');
    setTimeout(() => this.playTone(255, 0.16, 'sawtooth', 0.07, 'sfx'), 130);
    setTimeout(() => this.playTone(185, 0.26, 'triangle', 0.08, 'sfx'), 260);
    if (this.inGameArena && !this.gamePaused) {
      this.speakGameCue('game_over', { priority: 'high', cooldownMs: 1500 });
    }
  }

  playPickup(): void {
    this.playTone(698.46, 0.08, 'triangle', 0.065, 'sfx');
    setTimeout(() => this.playTone(880, 0.09, 'triangle', 0.065, 'sfx'), 55);
  }

  playNoteIndex(index: number): void {
    const pentatonic = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];
    const freq = pentatonic[index % pentatonic.length];
    this.playTone(freq, 0.22, 'sine', 0.09, 'sfx');
  }

  /** Plays a validated user-uploaded audio Data URL on a specific mixer channel. */
  playDataUrl(dataUrl: string, channel: Exclude<AudioChannel, 'master'> = 'sfx'): void {
    if (typeof window === 'undefined' || !dataUrl.startsWith('data:audio/')) return;
    const gain = computeEffectiveGain(this.state, channel);
    if (gain <= 0) return;
    try {
      const audio = new Audio(dataUrl);
      audio.volume = gain;
      void audio.play().catch(() => {});
    } catch {
      // ignore playback restriction errors
    }
  }

  // ---- Procedural Backsound (BGM) Engine ----
  startBgm(mood: BgmMood = 'arcade'): void {
    this.bgmWanted = true;
    const changedMood = this.state.bgmMood !== mood;
    this.state = {
      ...this.state,
      bgmMood: mood,
    };
    if (changedMood && this.bgmTimer) {
      this.pauseBgmLoop(false);
    }
    if (computeEffectiveGain(this.state, 'bgm') > 0 && !this.bgmTimer) {
      this.startBgmLoop();
    } else {
      this.emit();
    }
  }

  private startBgmLoop(): void {
    if (typeof window === 'undefined') return;
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    const pattern = BGM_PATTERNS[this.state.bgmMood] || BGM_PATTERNS.arcade;
    this.state = { ...this.state, bgmPlaying: true };
    this.emit();

    const tick = () => {
      const gain = computeEffectiveGain(this.state, 'bgm');
      if (gain <= 0) return;
      const ctx = this.getContext();
      if (!ctx || ctx.state !== 'running') return;
      const idx = this.bgmStep % pattern.notes.length;
      const leadFreq = pattern.notes[idx];
      const bassFreq = pattern.bass[idx];
      this.bgmStep += 1;

      try {
        const now = ctx.currentTime;
        // Soft melody pulse
        const leadOsc = ctx.createOscillator();
        const leadGain = ctx.createGain();
        leadOsc.type = pattern.wave;
        leadOsc.frequency.setValueAtTime(leadFreq, now);
        leadGain.gain.setValueAtTime(Math.max(0.0002, 0.028 * gain), now);
        leadGain.gain.exponentialRampToValueAtTime(0.0001, now + pattern.tempoMs / 1000 * 0.85);
        leadOsc.connect(leadGain);
        leadGain.connect(ctx.destination);
        leadOsc.start(now);
        leadOsc.stop(now + pattern.tempoMs / 1000 * 0.9);

        // Warm bass pulse on even beats
        if (idx % 2 === 0) {
          const bassOsc = ctx.createOscillator();
          const bassGain = ctx.createGain();
          bassOsc.type = pattern.bassWave;
          bassOsc.frequency.setValueAtTime(bassFreq, now);
          bassGain.gain.setValueAtTime(Math.max(0.0002, 0.036 * gain), now);
          bassGain.gain.exponentialRampToValueAtTime(0.0001, now + (pattern.tempoMs / 1000) * 1.6);
          bassOsc.connect(bassGain);
          bassGain.connect(ctx.destination);
          bassOsc.start(now);
          bassOsc.stop(now + (pattern.tempoMs / 1000) * 1.65);
        }
      } catch {
        // ignore
      }
    };

    this.bgmTimer = setInterval(tick, pattern.tempoMs);
  }

  private pauseBgmLoop(clearWanted: boolean): void {
    if (clearWanted) this.bgmWanted = false;
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    if (this.state.bgmPlaying) {
      this.state = { ...this.state, bgmPlaying: false };
      this.emit();
    }
  }

  private gamePaused = false;

  setGamePaused(paused: boolean): void {
    if (this.gamePaused === paused) return;
    this.gamePaused = paused;
    if (paused) {
      this.pauseBgmLoop(false);
      this.cancelActiveVoicePlaybackOnly();
      if (this.activeCustomBgmEl && !this.activeCustomBgmEl.paused) {
        this.activeCustomBgmEl.pause();
      }
    } else {
      if (this.bgmWanted && computeEffectiveGain(this.state, 'bgm') > 0 && !this.bgmTimer) {
        this.startBgmLoop();
      }
      if (this.activeCustomBgmEl && this.activeCustomBgmEl.paused) {
        this.activeCustomBgmEl.play().catch(() => {});
      }
    }
  }

  stopBgm(): void {
    this.gamePaused = false;
    this.pauseBgmLoop(true);
    if (this.activeCustomBgmEl) {
      this.activeCustomBgmEl.pause();
      this.activeCustomBgmEl = null;
    }
  }
}

export const soundEngine = new GameSoundEngine();

/**
 * Multi-Channel Web Audio Synthesizer & Backsound Sequencer for VZ Games.
 * Supports independent volume & selective mute/unmute per channel:
 * - master: Global output gain & mute
 * - ui:     Button clicks, tab switches, hover/focus ticks
 * - sfx:    Gameplay actions, animations, pickups, hits, victory fanfares
 * - bgm:    Genre-adaptive procedural Web Audio background music loops
 */

export type AudioChannel = 'master' | 'ui' | 'sfx' | 'bgm';

export type BgmMood = 'arcade' | 'calm' | 'strategy' | 'action' | 'party' | 'studio';

export interface AudioMixerState {
  volumes: Record<AudioChannel, number>;
  muted: Record<AudioChannel, boolean>;
  bgmPlaying: boolean;
  bgmMood: BgmMood;
}

const STORAGE_KEY = 'vz_games_audio_mixer_v1';

const DEFAULT_MIXER_STATE: AudioMixerState = {
  volumes: {
    master: 0.85,
    ui: 0.7,
    sfx: 0.85,
    bgm: 0.45,
  },
  muted: {
    master: false,
    ui: false,
    sfx: false,
    bgm: false,
  },
  bgmPlaying: false,
  bgmMood: 'arcade',
};

export function clampVolume(v: number): number {
  if (!Number.isFinite(v)) return 0.5;
  return Math.max(0, Math.min(1, Math.round(v * 100) / 100));
}

export function computeEffectiveGain(
  state: Pick<AudioMixerState, 'volumes' | 'muted'>,
  channel: Exclude<AudioChannel, 'master'>
): number {
  if (state.muted.master || state.muted[channel]) return 0;
  return clampVolume(state.volumes.master * state.volumes[channel]);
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

  private loadInitialState(): AudioMixerState {
    if (typeof window === 'undefined') {
      return {
        volumes: { ...DEFAULT_MIXER_STATE.volumes },
        muted: { ...DEFAULT_MIXER_STATE.muted },
        bgmPlaying: false,
        bgmMood: 'arcade',
      };
    }
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AudioMixerState>;
        return {
          volumes: {
            master: clampVolume(parsed.volumes?.master ?? DEFAULT_MIXER_STATE.volumes.master),
            ui: clampVolume(parsed.volumes?.ui ?? DEFAULT_MIXER_STATE.volumes.ui),
            sfx: clampVolume(parsed.volumes?.sfx ?? DEFAULT_MIXER_STATE.volumes.sfx),
            bgm: clampVolume(parsed.volumes?.bgm ?? DEFAULT_MIXER_STATE.volumes.bgm),
          },
          muted: {
            master: Boolean(parsed.muted?.master),
            ui: Boolean(parsed.muted?.ui),
            sfx: Boolean(parsed.muted?.sfx),
            bgm: Boolean(parsed.muted?.bgm),
          },
          bgmPlaying: false,
          bgmMood: DEFAULT_MIXER_STATE.bgmMood,
        };
      }
    } catch {
      // ignore storage errors
    }
    return {
      volumes: { ...DEFAULT_MIXER_STATE.volumes },
      muted: { ...DEFAULT_MIXER_STATE.muted },
      bgmPlaying: false,
      bgmMood: 'arcade',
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
  }

  subscribe(listener: MixerListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  getState(): AudioMixerState {
    return {
      volumes: { ...this.state.volumes },
      muted: { ...this.state.muted },
      bgmPlaying: this.state.bgmPlaying,
      bgmMood: this.state.bgmMood,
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
    if (this.bgmWanted && !this.bgmTimer && computeEffectiveGain(this.state, 'bgm') > 0) {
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
    } else if (this.bgmWanted && computeEffectiveGain(this.state, 'bgm') > 0 && !this.bgmTimer) {
      this.startBgmLoop();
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
    if (this.bgmWanted && computeEffectiveGain(this.state, 'bgm') > 0 && !this.bgmTimer) {
      this.startBgmLoop();
    } else if (computeEffectiveGain(this.state, 'bgm') <= 0) {
      this.pauseBgmLoop(false);
    }
    this.persist();
    this.emit();
  }

  resetMixer(): void {
    this.state = {
      ...this.state,
      volumes: { ...DEFAULT_MIXER_STATE.volumes },
      muted: { ...DEFAULT_MIXER_STATE.muted },
    };
    if (this.bgmWanted && !this.bgmTimer) {
      this.startBgmLoop();
    }
    this.persist();
    this.emit();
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
  }

  playVictory(): void {
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, idx) => {
      setTimeout(() => this.playTone(f, 0.22, 'triangle', 0.08, 'sfx'), idx * 85);
    });
  }

  playHit(): void {
    this.playTone(170, 0.16, 'sawtooth', 0.075, 'sfx');
  }

  playGameOver(): void {
    this.playTone(340, 0.14, 'sawtooth', 0.07, 'sfx');
    setTimeout(() => this.playTone(255, 0.16, 'sawtooth', 0.07, 'sfx'), 130);
    setTimeout(() => this.playTone(185, 0.26, 'triangle', 0.08, 'sfx'), 260);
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

  stopBgm(): void {
    this.pauseBgmLoop(true);
    if (this.activeCustomBgmEl) {
      this.activeCustomBgmEl.pause();
      this.activeCustomBgmEl = null;
    }
  }
}

export const soundEngine = new GameSoundEngine();

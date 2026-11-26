/**
 * Lightweight Web Audio procedural SFX synthesizer for VZ Games.
 * Zero external audio assets needed; respects mute toggle gracefully.
 */
class GameSoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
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

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(next: boolean): void {
    this.muted = next;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  playTone(freq: number, duration = 0.11, type: OscillatorType = 'sine', volume = 0.08): void {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      const jitter = 1 + (Math.random() - 0.5) * 0.04;
      osc.frequency.setValueAtTime(freq * jitter, ctx.currentTime);
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {
      // Ignore audio errors in restricted headless environments
    }
  }

  playClick(): void {
    this.playTone(520, 0.06, 'triangle', 0.05);
  }

  playSuccess(): void {
    this.playTone(523.25, 0.09, 'sine', 0.07);
    setTimeout(() => this.playTone(659.25, 0.11, 'sine', 0.07), 70);
    setTimeout(() => this.playTone(783.99, 0.16, 'sine', 0.08), 140);
  }

  playHit(): void {
    this.playTone(170, 0.16, 'sawtooth', 0.07);
  }

  playPickup(): void {
    this.playTone(698.46, 0.08, 'triangle', 0.06);
    setTimeout(() => this.playTone(880, 0.09, 'triangle', 0.06), 55);
  }

  playNoteIndex(index: number): void {
    const pentatonic = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];
    const freq = pentatonic[index % pentatonic.length];
    this.playTone(freq, 0.22, 'sine', 0.09);
  }
}

export const soundEngine = new GameSoundEngine();

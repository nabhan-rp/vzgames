/**
 * Pure, deterministic language-isolated audio priority queue manager.
 * Maintains 5 independent priority queues (id, en, jv, su, ar) so switching
 * languages immediately isolates/flushes stale speech without cross-language overlap.
 */
import {
  VOICEOVER_LANGUAGES,
  type VoiceoverCategory,
  type VoiceoverCueId,
  type VoiceoverPriority,
} from '../data/voiceoverCatalog';
import type { GameLanguage } from '../types/games';

export const VOICEOVER_PRIORITY_WEIGHT: Record<VoiceoverPriority, number> = {
  critical: 4,
  high: 3,
  normal: 2,
  low: 1,
};

export interface QueuedVoiceItem {
  id: string;
  cueId: VoiceoverCueId | 'custom';
  lang: GameLanguage;
  category: VoiceoverCategory;
  priority: VoiceoverPriority;
  text: string;
  assetUrl?: string;
  enqueuedAt: number;
  seq: number;
}

export interface EnqueueVoiceInput {
  cueId: VoiceoverCueId | 'custom';
  lang: GameLanguage;
  category: VoiceoverCategory;
  priority: VoiceoverPriority;
  text: string;
  assetUrl?: string;
  cooldownMs?: number;
  now?: number;
}

export interface EnqueueResult {
  accepted: boolean;
  reason?: 'cooldown' | 'lower_than_active_low_menu' | 'empty';
  shouldPreemptActive: boolean;
  flushedOtherLanguages: GameLanguage[];
  item?: QueuedVoiceItem;
}

export class VoiceoverPriorityQueueManager {
  private queues: Record<GameLanguage, QueuedVoiceItem[]> = {
    id: [],
    en: [],
    jv: [],
    su: [],
    ar: [],
  };
  private activeItem: QueuedVoiceItem | null = null;
  private activeLang: GameLanguage = 'id';
  private lastPlayedAt = new Map<string, number>();
  private seqCounter = 0;
  private readonly maxPerLanguage: number;

  constructor(maxPerLanguage = 6) {
    this.maxPerLanguage = Math.max(2, maxPerLanguage);
  }

  getActiveLanguage(): GameLanguage {
    return this.activeLang;
  }

  getActiveItem(): QueuedVoiceItem | null {
    return this.activeItem ? { ...this.activeItem } : null;
  }

  getQueueSnapshot(lang?: GameLanguage): QueuedVoiceItem[] {
    const target = lang || this.activeLang;
    return this.queues[target].map((item) => ({ ...item }));
  }

  getAllQueueCounts(): Record<GameLanguage, number> {
    return {
      id: this.queues.id.length,
      en: this.queues.en.length,
      jv: this.queues.jv.length,
      su: this.queues.su.length,
      ar: this.queues.ar.length,
    };
  }

  /**
   * Switches the active language and flushes stale queued items from other languages.
   * Returns true if the currently playing item belonged to another language and must be cancelled.
   */
  switchLanguage(nextLang: GameLanguage): { cancelledActive: boolean; flushedLanguages: GameLanguage[] } {
    const flushedLanguages: GameLanguage[] = [];
    for (const l of VOICEOVER_LANGUAGES) {
      if (l !== nextLang && this.queues[l].length > 0) {
        this.queues[l] = [];
        flushedLanguages.push(l);
      }
    }
    this.activeLang = nextLang;
    const cancelledActive = Boolean(this.activeItem && this.activeItem.lang !== nextLang);
    if (cancelledActive) {
      this.activeItem = null;
    }
    return { cancelledActive, flushedLanguages };
  }

  /**
   * Enqueues a localized voiceover cue into its language-specific priority queue.
   * - Higher priority preempts lower priority (`critical` preempts < critical; `high` preempts `low`).
   * - `low` menu chatter drops cleanly when a higher-priority narration is already active.
   * - Switching languages flushes stale queues from previous languages.
   */
  enqueue(input: EnqueueVoiceInput): EnqueueResult {
    const text = String(input.text || '').trim();
    if (!text && !input.assetUrl) {
      return {
        accepted: false,
        reason: 'empty',
        shouldPreemptActive: false,
        flushedOtherLanguages: [],
      };
    }

    const now = input.now ?? Date.now();
    const cooldownMs = input.cooldownMs ?? (input.category === 'menu' ? 800 : 350);
    const dedupeKey = `${input.lang}:${input.cueId}:${text.slice(0, 48)}`;
    const prevTs = this.lastPlayedAt.get(dedupeKey);
    if (prevTs !== undefined && now - prevTs < cooldownMs) {
      return {
        accepted: false,
        reason: 'cooldown',
        shouldPreemptActive: false,
        flushedOtherLanguages: [],
      };
    }

    let flushedOtherLanguages: GameLanguage[] = [];
    let shouldPreemptActive = false;

    if (input.lang !== this.activeLang) {
      const switched = this.switchLanguage(input.lang);
      flushedOtherLanguages = switched.flushedLanguages;
      if (switched.cancelledActive) {
        shouldPreemptActive = true;
      }
    }

    const incomingWeight = VOICEOVER_PRIORITY_WEIGHT[input.priority];
    if (this.activeItem) {
      const activeWeight = VOICEOVER_PRIORITY_WEIGHT[this.activeItem.priority];
      // Low-priority menu narration should never pile up behind active narration
      if (input.priority === 'low' && activeWeight > incomingWeight) {
        return {
          accepted: false,
          reason: 'lower_than_active_low_menu',
          shouldPreemptActive: false,
          flushedOtherLanguages,
        };
      }
      // Preempt rules: critical interrupts any lower; high interrupts low menu speech
      if (
        (input.priority === 'critical' && activeWeight < incomingWeight) ||
        (input.priority === 'high' && this.activeItem.priority === 'low')
      ) {
        shouldPreemptActive = true;
        this.activeItem = null;
      }
    }

    this.seqCounter += 1;
    const item: QueuedVoiceItem = {
      id: `vo-${input.lang}-${this.seqCounter}`,
      cueId: input.cueId,
      lang: input.lang,
      category: input.category,
      priority: input.priority,
      text,
      assetUrl: input.assetUrl,
      enqueuedAt: now,
      seq: this.seqCounter,
    };

    this.lastPlayedAt.set(dedupeKey, now);
    // Keep dedupe cache bounded
    if (this.lastPlayedAt.size > 120) {
      const oldestKey = this.lastPlayedAt.keys().next().value;
      if (oldestKey) this.lastPlayedAt.delete(oldestKey);
    }

    const queue = this.queues[input.lang];
    // Replace any pending low-priority menu cue with the newest menu cue to keep UI snappy
    if (input.priority === 'low') {
      for (let i = queue.length - 1; i >= 0; i -= 1) {
        if (queue[i].priority === 'low') {
          queue.splice(i, 1);
        }
      }
    }

    queue.push(item);
    queue.sort((a, b) => {
      const diff = VOICEOVER_PRIORITY_WEIGHT[b.priority] - VOICEOVER_PRIORITY_WEIGHT[a.priority];
      if (diff !== 0) return diff;
      return a.seq - b.seq;
    });

    while (queue.length > this.maxPerLanguage) {
      queue.pop();
    }

    return {
      accepted: true,
      shouldPreemptActive,
      flushedOtherLanguages,
      item: { ...item },
    };
  }

  /** Pops the highest-priority item for the active language and marks it active. */
  dequeueNext(): QueuedVoiceItem | null {
    const queue = this.queues[this.activeLang];
    if (queue.length === 0) {
      this.activeItem = null;
      return null;
    }
    const next = queue.shift() || null;
    this.activeItem = next;
    return next ? { ...next } : null;
  }

  markActiveFinished(itemId?: string): void {
    if (!this.activeItem) return;
    if (!itemId || this.activeItem.id === itemId) {
      this.activeItem = null;
    }
  }

  clearLanguage(lang: GameLanguage): void {
    this.queues[lang] = [];
    if (this.activeItem?.lang === lang) {
      this.activeItem = null;
    }
  }

  clearAll(): void {
    for (const l of VOICEOVER_LANGUAGES) {
      this.queues[l] = [];
    }
    this.activeItem = null;
  }
}

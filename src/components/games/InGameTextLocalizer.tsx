import { useEffect, useRef, type ReactNode } from 'react';
import { GAME_LANGUAGE_META } from '../../data/culturalGamesI18n';
import {
  shouldRequestServerTranslation,
  translateInGameText,
} from '../../data/allGamesI18n';
import type { GameLanguage } from '../../types/games';

interface InGameTextLocalizerProps {
  lang: GameLanguage;
  enabled?: boolean;
  children: ReactNode;
}

const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'CODE', 'PRE', 'SVG']);
const STORAGE_PREFIX = 'vz_i18n_cache_v1_';
const MAX_LOCAL_CACHE_ENTRIES = 600;

// Module-level memory cache & cooldown shared across all 65 classic games
const memoryTranslationCache = new Map<GameLanguage, Map<string, string>>();
const inflightRequests = new Map<string, Promise<void>>();
let serverTranslateBackoffUntil = 0;

function getLangCache(lang: GameLanguage): Map<string, string> {
  let map = memoryTranslationCache.get(lang);
  if (map) return map;
  map = new Map<string, string>();
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${lang}`);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, unknown>;
        if (parsed && typeof parsed === 'object') {
          for (const [k, v] of Object.entries(parsed)) {
            if (typeof v === 'string' && v.trim()) {
              map.set(k, v);
            }
          }
        }
      }
    } catch {
      // ignore localStorage access/parse issues
    }
  }
  memoryTranslationCache.set(lang, map);
  return map;
}

function persistLangCache(lang: GameLanguage, map: Map<string, string>): void {
  if (typeof window === 'undefined') return;
  try {
    // Keep cache bounded
    if (map.size > MAX_LOCAL_CACHE_ENTRIES) {
      const excess = map.size - MAX_LOCAL_CACHE_ENTRIES;
      let removed = 0;
      for (const key of map.keys()) {
        map.delete(key);
        removed += 1;
        if (removed >= excess) break;
      }
    }
    const obj: Record<string, string> = {};
    for (const [k, v] of map.entries()) {
      obj[k] = v;
    }
    window.localStorage.setItem(`${STORAGE_PREFIX}${lang}`, JSON.stringify(obj));
  } catch {
    // ignore quota errors
  }
}

function applyWhitespacePreserved(rawSource: string, translatedTrimmed: string): string {
  const trimmed = rawSource.trim();
  if (!trimmed) return rawSource;
  const idx = rawSource.indexOf(trimmed);
  if (idx < 0) return translatedTrimmed;
  const leading = rawSource.slice(0, idx);
  const trailing = rawSource.slice(idx + trimmed.length);
  return `${leading}${translatedTrimmed}${trailing}`;
}

function shouldSkipNode(node: Text): boolean {
  let parent: HTMLElement | null = node.parentElement;
  while (parent) {
    if (SKIP_TAGS.has(parent.tagName)) return true;
    if (parent.dataset.noLocalize === 'true') return true;
    parent = parent.parentElement;
  }
  return false;
}

async function fetchBatchServerTranslations(
  targetLang: GameLanguage,
  texts: string[]
): Promise<boolean> {
  if (typeof fetch !== 'function' || texts.length === 0) return false;
  if (Date.now() < serverTranslateBackoffUntil) return false;

  const cache = getLangCache(targetLang);
  const needed = texts.filter((t) => !cache.has(t));
  if (needed.length === 0) return false;

  const batchKey = `${targetLang}:${needed.slice(0, 8).join('|')}:${needed.length}`;
  if (inflightRequests.has(batchKey)) {
    await inflightRequests.get(batchKey);
    return true;
  }

  let updatedAny = false;
  const task = (async () => {
    try {
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = controller ? setTimeout(() => controller.abort(), 10_000) : null;
      const res = await fetch('/api/i18n/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetLang, texts: needed.slice(0, 36) }),
        signal: controller?.signal,
      });
      if (timer) clearTimeout(timer);

      if (res.status === 429 || res.status >= 500 || res.status === 404) {
        serverTranslateBackoffUntil = Date.now() + 45_000;
        return;
      }
      if (!res.ok) return;

      const data = (await res.json()) as {
        ok?: boolean;
        configured?: boolean;
        translations?: Record<string, string>;
      };

      if (data.configured === false) {
        serverTranslateBackoffUntil = Date.now() + 120_000;
        return;
      }

      if (data.ok && data.translations && typeof data.translations === 'object') {
        for (const [src, translated] of Object.entries(data.translations)) {
          if (typeof translated === 'string' && translated.trim()) {
            cache.set(src, translated.trim());
            updatedAny = true;
          }
        }
        if (updatedAny) {
          persistLangCache(targetLang, cache);
        }
      }
    } catch {
      serverTranslateBackoffUntil = Date.now() + 30_000;
    } finally {
      inflightRequests.delete(batchKey);
    }
  })();

  inflightRequests.set(batchKey, task);
  await task;
  return updatedAny;
}

/**
 * 2-Tier Lossless In-Game Localizer for the 65 classic built-in games across all 5 languages
 * (ID, EN, JV, SU, AR + RTL):
 *  - Tier 1 (0ms): Curated static phrase dictionary + persistent browser cache.
 *  - Tier 2 (Server-Cached Gemini): Batches any remaining unrecognized UI sentences to
 *    POST /api/i18n/translate and applies translations safely via Text.nodeValue.
 */
export function InGameTextLocalizer({
  lang,
  enabled = true,
  children,
}: InGameTextLocalizerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const originalTextMapRef = useRef<WeakMap<Text, string>>(new WeakMap());
  const isMutatingRef = useRef(false);

  useEffect(() => {
    const root = containerRef.current;
    if (!root || !enabled) return;

    let cancelled = false;
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;
    const originals = originalTextMapRef.current;
    const langCache = getLangCache(lang);

    const applyToTree = () => {
      if (cancelled || isMutatingRef.current) return;
      isMutatingRef.current = true;
      const missingForServer = new Set<string>();

      try {
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        let current = walker.nextNode() as Text | null;
        while (current) {
          if (!shouldSkipNode(current)) {
            const currentVal = current.nodeValue ?? '';
            if (!originals.has(current)) {
              originals.set(current, currentVal);
            }
            const sourceText = originals.get(current) ?? currentVal;
            const trimmedSource = sourceText.trim();

            let nextVal = sourceText;
            if (lang !== 'id' && lang !== 'en') {
              const staticTranslated = translateInGameText(sourceText, lang);
              if (staticTranslated !== sourceText) {
                nextVal = staticTranslated;
              } else if (trimmedSource && langCache.has(trimmedSource)) {
                nextVal = applyWhitespacePreserved(
                  sourceText,
                  langCache.get(trimmedSource) || trimmedSource
                );
              } else if (trimmedSource && shouldRequestServerTranslation(trimmedSource, lang)) {
                missingForServer.add(trimmedSource);
              }
            }

            if (current.nodeValue !== nextVal) {
              current.nodeValue = nextVal;
            }
          }
          current = walker.nextNode() as Text | null;
        }
      } finally {
        isMutatingRef.current = false;
      }

      if (missingForServer.size > 0 && Date.now() >= serverTranslateBackoffUntil) {
        if (debounceTimer) clearTimeout(debounceTimer);
        const batchList = Array.from(missingForServer).slice(0, 36);
        debounceTimer = setTimeout(() => {
          if (cancelled) return;
          void fetchBatchServerTranslations(lang, batchList).then((updated) => {
            if (!cancelled && updated) {
              applyToTree();
            }
          });
        }, 160);
      }
    };

    applyToTree();

    const observer = new MutationObserver((mutations) => {
      if (isMutatingRef.current) return;
      for (const m of mutations) {
        if (m.type === 'characterData' && m.target.nodeType === Node.TEXT_NODE) {
          const tNode = m.target as Text;
          if (!shouldSkipNode(tNode)) {
            originals.set(tNode, tNode.nodeValue ?? '');
          }
        }
      }
      applyToTree();
    });

    observer.observe(root, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    return () => {
      cancelled = true;
      if (debounceTimer) clearTimeout(debounceTimer);
      observer.disconnect();
    };
  }, [enabled, lang]);

  const isRtl = GAME_LANGUAGE_META[lang].dir === 'rtl';

  return (
    <div
      ref={containerRef}
      dir={isRtl ? 'rtl' : 'ltr'}
      className={isRtl ? 'font-arabic' : undefined}
    >
      {children}
    </div>
  );
}

import { useEffect, useRef, type ReactNode } from 'react';
import { GAME_LANGUAGE_META } from '../../data/culturalGamesI18n';
import { translateInGameText } from '../../data/allGamesI18n';
import type { GameLanguage } from '../../types/games';

interface InGameTextLocalizerProps {
  lang: GameLanguage;
  enabled?: boolean;
  children: ReactNode;
}

const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'CODE', 'PRE', 'SVG']);

function shouldSkipNode(node: Text): boolean {
  let parent: HTMLElement | null = node.parentElement;
  while (parent) {
    if (SKIP_TAGS.has(parent.tagName)) return true;
    if (parent.dataset.noLocalize === 'true') return true;
    parent = parent.parentElement;
  }
  return false;
}

/**
 * Losslessly localizes common in-game HUD labels, buttons, and status text nodes across all 5 languages
 * (ID, EN, JV, SU, AR) for legacy built-in games while preserving single-letter puzzle tiles and numbers.
 * Original text is cached per Text node so switching languages repeatedly never corrupts text.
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

    const originals = originalTextMapRef.current;

    const applyToTree = () => {
      if (isMutatingRef.current) return;
      isMutatingRef.current = true;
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
            const nextVal =
              lang === 'id' || lang === 'en'
                ? sourceText
                : translateInGameText(sourceText, lang);
            if (current.nodeValue !== nextVal) {
              current.nodeValue = nextVal;
            }
          }
          current = walker.nextNode() as Text | null;
        }
      } finally {
        isMutatingRef.current = false;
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

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  detectPwaPlatform,
  isRunningInStandaloneDisplayMode,
} from '../utils/pwaPlatform';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(() =>
    isRunningInStandaloneDisplayMode()
  );
  const [justInstalled, setJustInstalled] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const syncStandalone = () => {
      setIsInstalled(isRunningInStandaloneDisplayMode());
    };
    syncStandalone();

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setJustInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    let standaloneMql: MediaQueryList | null = null;
    let wcoMql: MediaQueryList | null = null;
    try {
      standaloneMql = window.matchMedia('(display-mode: standalone)');
      wcoMql = window.matchMedia('(display-mode: window-controls-overlay)');
      standaloneMql.addEventListener('change', syncStandalone);
      wcoMql.addEventListener('change', syncStandalone);
    } catch {
      // Older Safari fallback
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      try {
        standaloneMql?.removeEventListener('change', syncStandalone);
        wcoMql?.removeEventListener('change', syncStandalone);
      } catch {
        // ignore
      }
    };
  }, []);

  const detection = useMemo(() => {
    const userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : '';
    const maxTouchPoints = typeof navigator !== 'undefined' ? navigator.maxTouchPoints : 0;
    return detectPwaPlatform({
      userAgent,
      maxTouchPoints,
      isStandalone: isInstalled,
      hasDeferredPrompt: Boolean(deferredPrompt),
    });
  }, [deferredPrompt, isInstalled]);

  const install = useCallback(async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setJustInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  }, [deferredPrompt]);

  return {
    isInstallable: Boolean(deferredPrompt),
    isInstalled,
    justInstalled,
    isIOS: detection.isAppleTouchDevice,
    isMacSafari: detection.isMacSafari,
    platform: detection.platform,
    defaultGuideTab: detection.defaultGuideTab,
    osLabelId: detection.osLabelId,
    osLabelEn: detection.osLabelEn,
    install,
  };
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';

export interface PwaUpdateState {
  needRefresh: boolean;
  offlineReady: boolean;
  applyUpdate: () => Promise<void>;
  dismiss: () => void;
}

/**
 * Registers the VitePWA service worker and exposes controlled refresh prompts
 * so players are never force-reloaded mid-game or during active online rooms.
 */
export function usePWAUpdate(): PwaUpdateState {
  const [needRefresh, setNeedRefresh] = useState(false);
  const [offlineReady, setOfflineReady] = useState(false);
  const updateSwRef = useRef<((reloadPage?: boolean) => Promise<void>) | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

    try {
      const updateSW = registerSW({
        immediate: true,
        onNeedRefresh() {
          setNeedRefresh(true);
        },
        onOfflineReady() {
          setOfflineReady(true);
        },
        onRegisterError() {
          // Silently ignore SW registration errors in restricted iframe/sandbox contexts
        },
      });
      updateSwRef.current = updateSW;
    } catch {
      // Ignore in unsupported environments
    }
  }, []);

  const applyUpdate = useCallback(async () => {
    setNeedRefresh(false);
    if (updateSwRef.current) {
      await updateSwRef.current(true);
    } else if (typeof window !== 'undefined') {
      window.location.reload();
    }
  }, []);

  const dismiss = useCallback(() => {
    setNeedRefresh(false);
    setOfflineReady(false);
  }, []);

  return {
    needRefresh,
    offlineReady,
    applyUpdate,
    dismiss,
  };
}

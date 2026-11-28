import { CheckCircle2, RefreshCw, X } from 'lucide-react';
import { useEffect } from 'react';
import { usePWAUpdate } from '../hooks/usePWAUpdate';
import type { Language } from '../types/games';

interface PWAUpdateToastProps {
  lang: Language;
  hasBottomNav: boolean;
}

export function PWAUpdateToast({ lang, hasBottomNav }: PWAUpdateToastProps) {
  const { needRefresh, offlineReady, applyUpdate, dismiss } = usePWAUpdate();

  // Auto-hide the one-time "Offline Ready" notice after 5 seconds
  useEffect(() => {
    if (!offlineReady || needRefresh) return;
    const timer = window.setTimeout(() => {
      dismiss();
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [offlineReady, needRefresh, dismiss]);

  if (!needRefresh && !offlineReady) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="pwa-update-toast"
      className={`fixed left-3 right-3 sm:left-auto sm:right-4 z-40 sm:max-w-sm rounded-xl border shadow-lg px-3.5 py-3 text-xs flex items-center justify-between gap-3 ${
        needRefresh
          ? 'bg-slate-900 dark:bg-[#171C28] text-white border-blue-500/60'
          : 'bg-emerald-950/95 text-emerald-100 border-emerald-700/70'
      } ${hasBottomNav ? 'bottom-[74px] md:bottom-4' : 'bottom-4'}`}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        {needRefresh ? (
          <RefreshCw className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
        ) : (
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
        )}
        <div className="min-w-0">
          <p className="font-semibold leading-snug">
            {needRefresh
              ? lang === 'id'
                ? 'Pembaruan VZ Games Tersedia'
                : 'VZ Games Update Ready'
              : lang === 'id'
              ? 'Siap Dimainkan Offline'
              : 'Ready for Offline Play'}
          </p>
          <p className="text-[11px] opacity-80 leading-snug mt-0.5">
            {needRefresh
              ? lang === 'id'
                ? 'Muat ulang saat jeda agar versi terbaru aktif.'
                : 'Reload when ready to apply the latest version.'
              : lang === 'id'
              ? '96 mini-game bawaan kini tersimpan di cache perangkat.'
              : 'All 96 built-in mini-games are now cached on this device.'}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {needRefresh && (
          <button
            type="button"
            onClick={() => {
              void applyUpdate();
            }}
            data-testid="pwa-apply-update-btn"
            className="min-h-[34px] px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold cursor-pointer whitespace-nowrap"
          >
            {lang === 'id' ? 'Perbarui' : 'Update'}
          </button>
        )}
        <button
          type="button"
          onClick={dismiss}
          aria-label={lang === 'id' ? 'Tutup notifikasi' : 'Dismiss notification'}
          className="min-w-[32px] min-h-[32px] inline-flex items-center justify-center rounded-lg hover:bg-white/10 text-current cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

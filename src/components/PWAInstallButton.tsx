import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { Language } from '../types/games';

interface PWAInstallButtonProps {
  lang: Language;
  variant?: 'toolbar' | 'drawer';
}

export function PWAInstallButton({ lang, variant = 'toolbar' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  // Automatically suppress once running in installed standalone PWA mode
  if (isInstalled) {
    return null;
  }

  const buttonClasses =
    variant === 'drawer'
      ? 'w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-blue-200 dark:border-blue-800/70 bg-blue-50 dark:bg-blue-950/35 text-blue-700 dark:text-blue-300 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap'
      : 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-200 dark:border-blue-800/70 bg-blue-50 dark:bg-blue-950/35 hover:bg-blue-100 dark:hover:bg-blue-900/40 text-blue-700 dark:text-blue-300 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0';

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => {
          void install();
        }}
        data-testid="pwa-install-btn"
        className={buttonClasses}
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>{lang === 'id' ? 'Pasang Aplikasi' : 'Install App'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          data-testid="pwa-ios-install-btn"
          className={buttonClasses}
        >
          <Share className="w-3.5 h-3.5 shrink-0" />
          <span>{lang === 'id' ? 'Pasang di iOS' : 'Install on iOS'}</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={lang === 'id' ? 'Panduan Pasang VZ Games di iOS' : 'Install VZ Games on iOS'}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 p-4"
          >
            <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] p-5 space-y-4 shadow-xl">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <img
                    src="/pwa-192x192.png"
                    alt=""
                    width={36}
                    height={36}
                    className="w-9 h-9 rounded-xl shrink-0"
                  />
                  <div>
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                      {lang === 'id' ? 'Pasang di iPhone / iPad' : 'Install on iPhone / iPad'}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      VZ Games · games.vz.gay
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label={lang === 'id' ? 'Tutup panduan' : 'Close guide'}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-[#1B202C] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <ol className="space-y-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed list-decimal list-inside">
                <li>
                  {lang === 'id' ? (
                    <>
                      Ketuk tombol <strong>Bagikan (Share)</strong> di bilah bawah Safari.
                    </>
                  ) : (
                    <>
                      Tap the <strong>Share</strong> button in the Safari toolbar.
                    </>
                  )}
                </li>
                <li>
                  {lang === 'id' ? (
                    <>
                      Gulir ke bawah lalu pilih <strong>Tambah ke Layar Utama</strong>.
                    </>
                  ) : (
                    <>
                      Scroll down and tap <strong>Add to Home Screen</strong>.
                    </>
                  )}
                </li>
                <li>
                  {lang === 'id'
                    ? 'Ketuk Tambah agar 21+ mini-game dapat dibuka langsung layaknya aplikasi.'
                    : 'Tap Add to launch all 21+ mini-games directly like a native app.'}
                </li>
              </ol>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-[44px] rounded-xl bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
              >
                {lang === 'id' ? 'Mengerti' : 'Got It'}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

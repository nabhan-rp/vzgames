import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Laptop,
  Monitor,
  Share,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { Language } from '../types/games';
import type { PwaGuideTab } from '../utils/pwaPlatform';

interface PWAInstallButtonProps {
  lang: Language;
  variant?: 'toolbar' | 'drawer';
}

interface GuideStep {
  id: string;
  en: string;
}

const GUIDE_TABS: Array<{
  id: PwaGuideTab;
  labelId: string;
  labelEn: string;
  icon: typeof Smartphone;
  browsersId: string;
  browsersEn: string;
  steps: GuideStep[];
}> = [
  {
    id: 'android',
    labelId: 'Android',
    labelEn: 'Android',
    icon: Smartphone,
    browsersId: 'Chrome, Edge, Brave, Samsung Internet',
    browsersEn: 'Chrome, Edge, Brave, Samsung Internet',
    steps: [
      {
        id: 'Buka games.vz.gay di Chrome, Edge, Brave, atau Samsung Internet.',
        en: 'Open games.vz.gay in Chrome, Edge, Brave, or Samsung Internet.',
      },
      {
        id: 'Ketuk menu titik tiga (⋮) di pojok kanan atas browser.',
        en: 'Tap the three-dot menu (⋮) in the browser top-right corner.',
      },
      {
        id: 'Pilih "Instal aplikasi" atau "Tambahkan ke layar utama", lalu konfirmasi.',
        en: 'Choose "Install app" or "Add to Home screen", then confirm.',
      },
    ],
  },
  {
    id: 'ios',
    labelId: 'iPhone & iPad',
    labelEn: 'iPhone & iPad',
    icon: Share,
    browsersId: 'Safari (iOS & iPadOS)',
    browsersEn: 'Safari (iOS & iPadOS)',
    steps: [
      {
        id: 'Buka games.vz.gay di Safari pada iPhone atau iPad.',
        en: 'Open games.vz.gay in Safari on your iPhone or iPad.',
      },
      {
        id: 'Ketuk tombol Bagikan (Share) di bilah navigasi Safari.',
        en: 'Tap the Share button in the Safari toolbar.',
      },
      {
        id: 'Gulir ke bawah lalu pilih "Tambah ke Layar Utama" (Add to Home Screen) dan ketuk Tambah.',
        en: 'Scroll down, tap "Add to Home Screen", and tap Add.',
      },
    ],
  },
  {
    id: 'macos',
    labelId: 'macOS',
    labelEn: 'macOS',
    icon: Laptop,
    browsersId: 'Safari 17+ (Add to Dock), Chrome, Edge',
    browsersEn: 'Safari 17+ (Add to Dock), Chrome, Edge',
    steps: [
      {
        id: 'Di Safari (macOS Sonoma+): klik menu File → "Tambahkan ke Dock" (Add to Dock), atau klik ikon Bagikan → Tambahkan ke Dock.',
        en: 'In Safari (macOS Sonoma+): choose File → "Add to Dock", or click Share → Add to Dock.',
      },
      {
        id: 'Di Chrome / Edge / Brave: klik ikon Instal di ujung kanan bilah alamat (atau menu Aplikasi → Instal VZ Games).',
        en: 'In Chrome / Edge / Brave: click the Install icon on the right side of the address bar (or Apps → Install VZ Games).',
      },
      {
        id: 'VZ Games akan muncul langsung di Dock & Launchpad sebagai aplikasi mandiri.',
        en: 'VZ Games will launch directly from your Dock & Launchpad as a standalone app.',
      },
    ],
  },
  {
    id: 'desktop',
    labelId: 'Windows & Linux',
    labelEn: 'Windows & Linux',
    icon: Monitor,
    browsersId: 'Chrome, Edge, Brave, Opera, ChromeOS',
    browsersEn: 'Chrome, Edge, Brave, Opera, ChromeOS',
    steps: [
      {
        id: 'Buka games.vz.gay menggunakan Chrome, Microsoft Edge, Brave, atau Opera.',
        en: 'Open games.vz.gay using Chrome, Microsoft Edge, Brave, or Opera.',
      },
      {
        id: 'Klik ikon Instal (komputer dengan panah bawah) di sisi kanan address bar, atau buka Menu → Aplikasi → "Instal situs ini sebagai aplikasi".',
        en: 'Click the Install icon in the right side of the address bar, or open Menu → Apps → "Install this site as an app".',
      },
      {
        id: 'Aplikasi akan terpasang di Start Menu / App Launcher tanpa jendela duplikat. (Catatan: Firefox desktop belum mendukung instalasi PWA bawaan—gunakan Chrome/Edge untuk ekspor jadi app).',
        en: 'The app installs into your Start Menu / App Launcher with single-window focus. (Note: Desktop Firefox does not natively install PWAs—use Chrome or Edge to install as an app).',
      },
    ],
  },
];

export function PWAInstallButton({ lang, variant = 'toolbar' }: PWAInstallButtonProps) {
  const {
    isInstallable,
    isInstalled,
    platform,
    defaultGuideTab,
    osLabelId,
    osLabelEn,
    install,
  } = usePWAInstall();
  const [guideOpen, setGuideOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<PwaGuideTab>(defaultGuideTab);

  useEffect(() => {
    setActiveTab(defaultGuideTab);
  }, [defaultGuideTab]);

  // Automatically suppress once already running as an installed standalone/WCO PWA
  if (isInstalled) {
    return null;
  }

  const buttonClasses =
    variant === 'drawer'
      ? 'w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-blue-200 dark:border-blue-800/70 bg-blue-50 dark:bg-blue-950/35 hover:bg-blue-100 dark:hover:bg-blue-900/40 text-blue-700 dark:text-blue-300 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap'
      : 'min-h-[38px] sm:min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-200 dark:border-blue-800/70 bg-blue-50 dark:bg-blue-950/35 hover:bg-blue-100 dark:hover:bg-blue-900/40 text-blue-700 dark:text-blue-300 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0';

  const handlePrimaryClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        setGuideOpen(true);
      }
      return;
    }
    setActiveTab(defaultGuideTab);
    setGuideOpen(true);
  };

  const currentGuide = GUIDE_TABS.find((t) => t.id === activeTab) || GUIDE_TABS[0];

  const buttonLabel = isInstallable
    ? lang === 'id'
      ? 'Pasang Aplikasi'
      : 'Install App'
    : platform === 'macos-safari'
    ? lang === 'id'
      ? 'Tambah ke Dock'
      : 'Add to Dock'
    : platform === 'ios-safari' || platform === 'ipados-safari'
    ? lang === 'id'
      ? 'Pasang di iOS'
      : 'Install on iOS'
    : lang === 'id'
    ? 'Pasang Aplikasi'
    : 'Install App';

  return (
    <>
      <button
        type="button"
        onClick={() => {
          void handlePrimaryClick();
        }}
        data-testid={variant === 'drawer' ? 'pwa-install-btn-drawer' : 'pwa-install-btn'}
        className={buttonClasses}
      >
        {platform === 'ios-safari' || platform === 'ipados-safari' ? (
          <Share className="w-3.5 h-3.5 shrink-0" />
        ) : (
          <Download className="w-3.5 h-3.5 shrink-0" />
        )}
        <span>{buttonLabel}</span>
      </button>

      {guideOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={
            lang === 'id' ? 'Pasang VZ Games sebagai Aplikasi Multi-OS' : 'Install VZ Games Multi-OS App'
          }
          data-testid="pwa-multi-os-modal"
          onClick={(e) => {
            if (e.target === e.currentTarget) setGuideOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 p-0 sm:p-4"
        >
          <div className="w-full sm:max-w-md max-h-[88dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] p-5 pb-safe space-y-4 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src="/pwa-192x192.png"
                  alt=""
                  width={40}
                  height={40}
                  className="w-10 h-10 rounded-xl shrink-0 border border-slate-200 dark:border-[#232732]"
                />
                <div className="min-w-0">
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white truncate">
                    {lang === 'id' ? 'Pasang VZ Games (Multi-OS)' : 'Install VZ Games (Multi-OS)'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {lang === 'id' ? `Terdeteksi: ${osLabelId}` : `Detected: ${osLabelEn}`} · PWA
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                aria-label={lang === 'id' ? 'Tutup panduan instalasi' : 'Close install guide'}
                className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-[#1B202C] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Readiness summary */}
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="flex items-center gap-2 rounded-lg border border-slate-200 dark:border-[#232732] bg-slate-50 dark:bg-[#181C26] px-2.5 py-2 text-slate-700 dark:text-slate-300">
                <WifiOff className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>{lang === 'id' ? '76+ Game Offline' : '76+ Offline Games'}</span>
              </div>
              <div className="flex items-center gap-2 rounded-lg border border-slate-200 dark:border-[#232732] bg-slate-50 dark:bg-[#181C26] px-2.5 py-2 text-slate-700 dark:text-slate-300">
                <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                <span>{lang === 'id' ? 'Jendela Aplikasi Mandiri' : 'Standalone App Window'}</span>
              </div>
            </div>

            {isInstallable && (
              <button
                type="button"
                onClick={() => {
                  void install().then((ok) => {
                    if (ok) setGuideOpen(false);
                  });
                }}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>
                  {lang === 'id' ? 'Pasang Otomatis Sekarang (1 Klik)' : 'Install Automatically Now (1-Click)'}
                </span>
              </button>
            )}

            {/* OS selector tabs */}
            <div
              role="tablist"
              aria-label={lang === 'id' ? 'Pilih sistem operasi' : 'Select operating system'}
              className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0B0D11] border border-slate-200/80 dark:border-[#232732]"
            >
              {GUIDE_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = tab.id === activeTab;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    data-testid={`pwa-guide-tab-${tab.id}`}
                    onClick={() => setActiveTab(tab.id)}
                    className={`min-h-[38px] inline-flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-white dark:bg-[#1E2433] text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{lang === 'id' ? tab.labelId : tab.labelEn}</span>
                  </button>
                );
              })}
            </div>

            {/* Steps for active OS */}
            <div className="rounded-xl border border-slate-200 dark:border-[#232732] bg-slate-50/70 dark:bg-[#171B24] p-3.5 space-y-2.5">
              <p className="text-[11px] font-mono text-blue-600 dark:text-blue-400">
                {lang === 'id' ? currentGuide.browsersId : currentGuide.browsersEn}
              </p>
              <ol className="space-y-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed list-decimal list-inside">
                {currentGuide.steps.map((step, idx) => (
                  <li key={idx}>{lang === 'id' ? step.id : step.en}</li>
                ))}
              </ol>
            </div>

            <button
              type="button"
              onClick={() => setGuideOpen(false)}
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

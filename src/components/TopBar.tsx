import { useState } from 'react';
import { HardDrive, Loader2, Menu, ShieldCheck, X } from 'lucide-react';
import { getCopy } from '../data/i18n';
import { useOfflineCache } from '../hooks/useOfflineCache';
import type { ActiveView, AuthUser, Language } from '../types/games';
import { PWAInstallButton } from './PWAInstallButton';

interface TopBarProps {
  lang: Language;
  activeView: ActiveView;
  user: AuthUser;
  isAdminOwner: boolean;
  onNavigate: (view: ActiveView) => void;
  onOpenOfflineDrawer: () => void;
  onOpenSso: () => void;
}

export function TopBar({
  lang,
  activeView,
  user,
  isAdminOwner,
  onNavigate,
  onOpenOfflineDrawer,
  onOpenSso,
}: TopBarProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const t = getCopy(lang);
  const offlineSnap = useOfflineCache();
  const pendingOffline = offlineSnap.queue.length + offlineSnap.activeSlugs.length;
  const isActivelySyncing =
    pendingOffline > 0 && !offlineSnap.isPausedManual && !offlineSnap.autoPauseReason;

  const navItems: { id: ActiveView; label: string }[] = [
    { id: 'hub', label: t.nav.explore },
    { id: 'collections', label: t.nav.collections },
    { id: 'studio', label: t.nav.studio },
    { id: 'offline_manager', label: t.nav.offlineManager },
    { id: 'routing_matrix', label: t.nav.routing },
    ...(isAdminOwner
      ? [
          { id: 'abuse_inbox' as ActiveView, label: t.nav.abuseInbox },
          { id: 'cloudflare_stack' as ActiveView, label: t.nav.cloudflare },
        ]
      : []),
  ];

  const isNavActive = (id: ActiveView) => {
    if (id === 'hub' && (activeView === 'hub' || activeView === 'play_mini' || activeView === 'standalone_host')) {
      return true;
    }
    if (id === 'collections' && (activeView === 'collections' || activeView === 'shared_collection')) {
      return true;
    }
    return activeView === id;
  };

  return (
    <>
      <header className="sticky top-0 z-30 w-full max-w-full bg-[#FAFAFA]/95 dark:bg-[#0B0D11]/95 backdrop-blur-md border-b border-slate-200 dark:border-[#232732] pt-safe px-safe">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-2 sm:gap-4 md:gap-8 min-w-0">
          {/* Zone 1: Single-line Brand Wordmark + Isometric Crystal Cube Emblem */}
          <button
            type="button"
            onClick={() => onNavigate('hub')}
            className="inline-flex items-center gap-2 sm:gap-2.5 font-display text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-md"
          >
            <img
              src="/favicon.svg?v=050"
              alt=""
              width={30}
              height={30}
              className="w-7 h-7 sm:w-7.5 sm:h-7.5 rounded-lg shrink-0 shadow-xs"
            />
            <span>VZ Games</span>
          </button>

          {/* Zone 2: Clean Single-Line Nav Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {navItems.map((item) => {
              const active = isNavActive(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`topbar-nav-${item.id}`}
                  onClick={() => onNavigate(item.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    active
                      ? 'text-slate-900 dark:text-white border-blue-600 dark:border-blue-400'
                      : 'text-slate-600 dark:text-slate-400 border-transparent hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Quick Offline Drawer Trigger + Primary SSO Action (+ Mobile Menu Button) */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 min-w-0">
            <button
              type="button"
              data-testid="topbar-offline-drawer-btn"
              onClick={onOpenOfflineDrawer}
              title={
                lang === 'id'
                  ? `Buka Drawer Manajer Offline (${offlineSnap.cachedTotalCount} tersimpan)`
                  : `Open Offline Manager Drawer (${offlineSnap.cachedTotalCount} cached)`
              }
              aria-label={
                lang === 'id'
                  ? `Manajer Offline (${offlineSnap.cachedTotalCount} game tersimpan)`
                  : `Offline Manager (${offlineSnap.cachedTotalCount} games cached)`
              }
              className="min-h-[40px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#13161C] hover:border-blue-500 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isActivelySyncing ? (
                <Loader2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 animate-spin shrink-0" />
              ) : (
                <HardDrive className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
              )}
              <span className="font-mono tabular-nums">
                {pendingOffline > 0
                  ? `${offlineSnap.cachedTotalCount} (+${pendingOffline})`
                  : offlineSnap.cachedTotalCount}
              </span>
            </button>

            <button
              type="button"
              data-testid="topbar-sso-btn"
              onClick={onOpenSso}
              className="min-h-[40px] inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-lg bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer max-w-[138px] sm:max-w-[180px]"
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {user.isAuthenticated ? user.name : t.nav.signIn}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="md:hidden min-w-[40px] min-h-[40px] inline-flex items-center justify-center p-2 rounded-lg border border-slate-200 dark:border-[#232732] text-slate-700 dark:text-slate-200 cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden bg-slate-950/60 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile menu"
        >
          <div className="w-72 max-w-[85vw] h-full bg-white dark:bg-[#13161C] border-l border-slate-200 dark:border-[#232732] p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-[#232732]">
                <span className="inline-flex items-center gap-2 font-display font-bold text-slate-900 dark:text-white">
                  <img
                    src="/favicon.svg?v=050"
                    alt=""
                    width={24}
                    height={24}
                    className="w-6 h-6 rounded-md shrink-0"
                  />
                  <span>VZ Games</span>
                </span>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-2 rounded-lg text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="mt-4 flex flex-col gap-1">
                {navItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onNavigate(item.id);
                      setDrawerOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                      isNavActive(item.id)
                        ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1C212D]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5 pb-safe">
              <PWAInstallButton lang={lang} variant="drawer" />
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  onOpenSso();
                }}
                className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
              >
                {user.isAuthenticated ? user.email || user.name : t.nav.signIn}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

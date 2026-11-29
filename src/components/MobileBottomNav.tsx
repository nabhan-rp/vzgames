import { Bookmark, Code2, Compass, HardDrive, ShieldAlert, UserCheck } from 'lucide-react';
import type { ActiveView, AuthUser, Language } from '../types/games';

interface MobileBottomNavProps {
  lang: Language;
  activeView: ActiveView;
  user: AuthUser;
  isAdminOwner: boolean;
  onNavigate: (view: ActiveView) => void;
  onOpenSso: () => void;
}

export function MobileBottomNav({
  lang,
  activeView,
  user,
  isAdminOwner,
  onNavigate,
  onOpenSso,
}: MobileBottomNavProps) {
  const isHubActive =
    activeView === 'hub' || activeView === 'play_mini' || activeView === 'standalone_host';
  const isCollectionsActive =
    activeView === 'collections' || activeView === 'shared_collection';

  const tabs: {
    id: string;
    label: string;
    icon: typeof Compass;
    active: boolean;
    onClick: () => void;
  }[] = [
    {
      id: 'hub',
      label: lang === 'id' ? 'Jelajah' : 'Explore',
      icon: Compass,
      active: isHubActive,
      onClick: () => onNavigate('hub'),
    },
    {
      id: 'collections',
      label: lang === 'id' ? 'Koleksi' : 'Library',
      icon: Bookmark,
      active: isCollectionsActive,
      onClick: () => onNavigate('collections'),
    },
    {
      id: 'studio',
      label: lang === 'id' ? 'Studio' : 'Studio',
      icon: Code2,
      active: activeView === 'studio',
      onClick: () => onNavigate('studio'),
    },
    {
      id: 'offline_manager',
      label: 'Offline',
      icon: HardDrive,
      active: activeView === 'offline_manager',
      onClick: () => onNavigate('offline_manager'),
    },
    ...(isAdminOwner
      ? [
          {
            id: 'moderation',
            label: lang === 'id' ? 'Moderasi' : 'Moderation',
            icon: ShieldAlert,
            active: activeView === 'abuse_inbox' || activeView === 'cloudflare_stack',
            onClick: () => onNavigate('abuse_inbox'),
          },
        ]
      : [
          {
            id: 'account',
            label: user.isAuthenticated
              ? lang === 'id'
                ? 'Akun'
                : 'Account'
              : lang === 'id'
              ? 'Masuk'
              : 'Sign In',
            icon: UserCheck,
            active: false,
            onClick: onOpenSso,
          },
        ]),
  ];

  return (
    <nav
      aria-label={lang === 'id' ? 'Navigasi seluler bawah' : 'Mobile bottom navigation'}
      data-testid="mobile-bottom-nav"
      className="fixed bottom-0 left-0 right-0 z-40 w-full max-w-[100vw] md:hidden bg-white/95 dark:bg-[#0B0D11]/95 backdrop-blur-md border-t border-slate-200 dark:border-[#232732] pb-safe px-safe"
    >
      <div
        className={`grid h-14 items-center px-1 ${
          tabs.length === 5 ? 'grid-cols-5' : 'grid-cols-4'
        }`}
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              data-testid={`mobile-nav-${tab.id}`}
              onClick={tab.onClick}
              aria-current={tab.active ? 'page' : undefined}
              className={`min-h-[44px] min-w-0 px-1 flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer active:scale-[0.96] ${
                tab.active
                  ? 'text-blue-600 dark:text-blue-400'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" strokeWidth={tab.active ? 2.25 : 1.85} />
              <span className="text-[10px] font-semibold tracking-tight whitespace-nowrap truncate max-w-full">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

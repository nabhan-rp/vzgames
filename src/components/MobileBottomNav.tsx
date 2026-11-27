import { Code2, Compass, Globe, ShieldAlert, UserCheck } from 'lucide-react';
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
      id: 'studio',
      label: lang === 'id' ? 'Studio' : 'Studio',
      icon: Code2,
      active: activeView === 'studio',
      onClick: () => onNavigate('studio'),
    },
    {
      id: 'routing',
      label: lang === 'id' ? 'Subdomain' : 'Domains',
      icon: Globe,
      active: activeView === 'routing_matrix',
      onClick: () => onNavigate('routing_matrix'),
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
      : []),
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
  ];

  return (
    <nav
      aria-label={lang === 'id' ? 'Navigasi seluler bawah' : 'Mobile bottom navigation'}
      data-testid="mobile-bottom-nav"
      className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-white/92 dark:bg-[#0B0D11]/92 backdrop-blur-md border-t border-slate-200 dark:border-[#232732] pb-safe"
    >
      <div
        className={`grid h-14 items-center px-safe ${
          tabs.length === 5 ? 'grid-cols-5' : 'grid-cols-4'
        }`}
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={tab.onClick}
              aria-current={tab.active ? 'page' : undefined}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer active:scale-[0.96] ${
                tab.active
                  ? 'text-blue-600 dark:text-blue-400'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" strokeWidth={tab.active ? 2.25 : 1.85} />
              <span className="text-[10px] font-semibold tracking-tight whitespace-nowrap truncate max-w-[72px]">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

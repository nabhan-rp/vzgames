import { ExternalLink } from 'lucide-react';
import { getCopy } from '../data/i18n';
import type { ActiveView, Language, LegalTab } from '../types/games';

interface BrandFooterProps {
  lang: Language;
  onOpenLegal: (tab: LegalTab) => void;
  onNavigate: (view: ActiveView) => void;
}

const ECOSYSTEM_LINKS = [
  { label: 'vz.gay', href: 'https://vz.gay' },
  { label: 'play.vz.gay', href: 'https://play.vz.gay' },
  { label: 'search.vz.gay', href: 'https://search.vz.gay' },
  { label: 'desk.vz.gay', href: 'https://desk.vz.gay' },
  { label: 'mail.vz.gay', href: 'https://mail.vz.gay' },
  { label: 'links.vz.gay', href: 'https://links.vz.gay' },
  { label: 'files.vz.gay', href: 'https://files.vz.gay' },
  { label: 'builder.vz.gay', href: 'https://builder.vz.gay' },
  { label: 'go-blog.vz.gay', href: 'https://go-blog.vz.gay' },
  { label: 'ai.vz.gay', href: 'https://ai.vz.gay' },
  { label: 'codeplace.vz.gay', href: 'https://codeplace.vz.gay' },
  { label: 'app.vz.gay', href: 'https://app.vz.gay' },
  { label: 'wonderplace.vz.gay', href: 'https://wonderplace.vz.gay' },
  { label: 'accounts.vz.gay', href: 'https://accounts.vz.gay' },
];

export function BrandFooter({
  lang,
  onOpenLegal,
  onNavigate,
}: BrandFooterProps) {
  const t = getCopy(lang);

  return (
    <footer className="mt-16 border-t border-slate-200 dark:border-[#232732] bg-white dark:bg-[#0E1117]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="space-y-2 min-w-0">
          <div className="inline-flex items-center gap-2 font-display font-bold text-base text-slate-900 dark:text-white">
            <img
              src="/favicon.svg?v=050"
              alt=""
              width={24}
              height={24}
              className="w-6 h-6 rounded-md shrink-0"
            />
            <span>VZ Games · games.vz.gay</span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            {t.footer.operator}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            {t.footer.sponsor}
          </p>
          <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400 pt-1 break-words">
            {t.footer.routingNote}
          </p>
        </div>

        <div className="space-y-2.5">
          <div className="text-xs font-semibold text-slate-900 dark:text-white">
            {t.footer.ecosystemTitle}
          </div>
          <ul className="grid grid-cols-2 gap-1.5 text-xs">
            {ECOSYSTEM_LINKS.map((link) => (
              <li key={link.label}>
                <a
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                >
                  <span className="font-mono">{link.label}</span>
                  <ExternalLink className="w-3 h-3 opacity-60" />
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-2.5">
          <div className="text-xs font-semibold text-slate-900 dark:text-white">
            {t.footer.legalTitle}
          </div>
          <div className="flex flex-col items-start gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => onOpenLegal('terms')}
              className="text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
            >
              {t.footer.terms}
            </button>
            <button
              type="button"
              onClick={() => onOpenLegal('privacy')}
              className="text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
            >
              {t.footer.privacy}
            </button>
            <button
              type="button"
              onClick={() => onOpenLegal('storage')}
              className="text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
            >
              {t.footer.storage}
            </button>
            <button
              type="button"
              onClick={() => onOpenLegal('abuse')}
              className="text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
            >
              {t.footer.abuse}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('changelog')}
              className="text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
            >
              {t.footer.changelog}
            </button>
            <div className="pt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-slate-500 dark:text-slate-400">
              <a
                href="/sitemap.xml"
                className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
              >
                sitemap.xml
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="/llms.txt"
                className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
              >
                llms.txt
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="/llms-full.txt"
                className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
              >
                llms-full.txt
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="/robots.txt"
                className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
              >
                robots.txt
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

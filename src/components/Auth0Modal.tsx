import { useState } from 'react';
import { LogOut, ShieldCheck, UserPlus, X } from 'lucide-react';
import { getCopy } from '../data/i18n';
import type { AuthUser, Language } from '../types/games';

interface Auth0ModalProps {
  isOpen: boolean;
  lang: Language;
  user: AuthUser;
  isAuth0Configured: boolean;
  isPreviewHost: boolean;
  auth0Domain: string;
  authError: string | null;
  onLoginAuth0: () => void;
  onSignupAuth0: () => void;
  onSignInPreview: (name: string, email: string) => Promise<void>;
  onSignOut: () => Promise<void>;
  onClose: () => void;
}

export function Auth0Modal({
  isOpen,
  lang,
  user,
  isAuth0Configured,
  isPreviewHost,
  auth0Domain,
  authError,
  onLoginAuth0,
  onSignupAuth0,
  onSignInPreview,
  onSignOut,
  onClose,
}: Auth0ModalProps) {
  const t = getCopy(lang);
  const [name, setName] = useState('Nabhan RP');
  const [email, setEmail] = useState('nabhan@vz.gay');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handlePreviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await onSignInPreview(name, email);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk sesi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/65 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.sso.title}
    >
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] p-6">
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-200 dark:border-[#232732]">
          <div>
            <p className="font-mono text-xs text-blue-600 dark:text-blue-400">
              {auth0Domain} · Tenant galbay
            </p>
            <h2 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-white">
              {t.sso.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="mt-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          {t.sso.subtitle}
        </p>

        {authError && (
          <p
            className="mt-3 px-3 py-2 rounded-lg bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-700 dark:text-rose-300"
            role="alert"
          >
            Auth0: {authError}
          </p>
        )}

        {user.isAuthenticated ? (
          <div className="mt-5 space-y-4">
            <div className="p-4 rounded-xl bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-200 dark:border-[#232732]">
              <div className="text-xs text-slate-500 dark:text-slate-400">{t.sso.signedInAs}</div>
              <div className="mt-1 font-display font-bold text-base text-slate-900 dark:text-white">
                {user.name}
              </div>
              <div className="font-mono text-xs text-slate-600 dark:text-slate-300">
                {user.email}
              </div>
              <div className="mt-2 font-mono text-[11px] text-blue-600 dark:text-blue-400">
                Provider:{' '}
                {user.provider === 'auth0'
                  ? `Auth0 OIDC (${auth0Domain})`
                  : 'Preview Session (In-Memory Bearer)'}
              </div>
            </div>

            <button
              type="button"
              onClick={async () => {
                await onSignOut();
                onClose();
              }}
              className="w-full py-2.5 px-4 rounded-xl border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>{t.sso.signOut}</span>
            </button>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {isAuth0Configured && (
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={onLoginAuth0}
                  className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>{t.sso.auth0Btn}</span>
                </button>
                <button
                  type="button"
                  onClick={onSignupAuth0}
                  className="w-full py-2.5 px-4 rounded-xl border border-slate-300 dark:border-[#2E3648] bg-white dark:bg-[#171B24] hover:border-blue-500 text-slate-800 dark:text-slate-100 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>
                    {lang === 'id' ? 'Daftar Akun Baru via Auth0' : 'Sign Up via Auth0'}
                  </span>
                </button>
              </div>
            )}

            {isPreviewHost && (
              <form
                onSubmit={handlePreviewSubmit}
                className="pt-4 border-t border-slate-200 dark:border-[#232732] space-y-3"
              >
                <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  {t.sso.previewLoginTitle}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {lang === 'id'
                    ? 'Khusus pengujian Studio Kreator di pratinjau lokal / iframe (tidak membuka tab khusus admin). Di games.vz.gay produksi, hanya tombol Auth0 di atas yang aktif.'
                    : 'Strictly for Creator Studio testing in local/iframe preview (never unlocks admin tabs). On production games.vz.gay, only Auth0 Universal Login is shown.'}
                </p>

                <div>
                  <label
                    htmlFor="sso-name"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    {t.sso.nameLabel}
                  </label>
                  <input
                    id="sso-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-300 dark:border-[#2A3040] text-sm text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="sso-email"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    {t.sso.emailLabel}
                  </label>
                  <input
                    id="sso-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-300 dark:border-[#2A3040] text-sm text-slate-900 dark:text-white"
                  />
                </div>

                {error && (
                  <p className="text-xs text-rose-600 dark:text-rose-400" role="alert">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 rounded-xl bg-slate-900 dark:bg-[#1E2433] hover:bg-slate-800 dark:hover:bg-[#272F42] text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
                >
                  {loading ? '...' : t.sso.submitBtn}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

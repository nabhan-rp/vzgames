import { useCallback, useMemo, useState } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import type { AuthUser } from '../types/games';
import {
  ADMIN_OWNER_EMAIL,
  GAMES_CANONICAL_ORIGIN,
  isVerifiedAdminOwner,
  resolveAuth0Config,
} from '../utils/authAccess';

const GUEST_USER: AuthUser = {
  isAuthenticated: false,
  sub: '',
  name: 'Pemain Tamu',
  email: '',
  role: 'guest',
  provider: 'local-preview',
};

/**
 * Unified Auth0 SSO + in-memory preview session hook.
 * Tokens are held strictly in React/JS memory (never localStorage).
 * Admin owner privileges follow nabhan-rp/vzmail: strictly Auth0 Universal Login
 * verified session matching ADMIN_OWNER_EMAIL (never granted to local preview sessions).
 */
export function useAuthSession() {
  const auth0 = useAuth0();
  const auth0Config = useMemo(() => resolveAuth0Config(), []);
  const [previewUser, setPreviewUser] = useState<AuthUser | null>(null);
  const [previewToken, setPreviewToken] = useState<string | null>(null);

  const isAuth0Configured = Boolean(auth0Config.domain && auth0Config.clientId);

  const user: AuthUser =
    isAuth0Configured && auth0.isAuthenticated && auth0.user
      ? {
          isAuthenticated: true,
          sub: auth0.user.sub || 'auth0|user',
          name: auth0.user.name || auth0.user.nickname || 'VZ Creator',
          email: auth0.user.email || '',
          role: 'creator',
          provider: 'auth0',
        }
      : previewUser || GUEST_USER;

  // Strict vzmail-pattern owner gate: Auth0 real session only, never local preview
  const isAdminOwner = useMemo(
    () =>
      isVerifiedAdminOwner({
        auth0Configured: isAuth0Configured,
        auth0Authenticated: Boolean(auth0.isAuthenticated),
        provider: user.provider,
        email: auth0.user?.email,
        emailVerified: auth0.user?.email_verified,
        allowedAdminEmail: ADMIN_OWNER_EMAIL,
      }),
    [
      isAuth0Configured,
      auth0.isAuthenticated,
      auth0.user?.email,
      auth0.user?.email_verified,
      user.provider,
    ]
  );

  const isAuthLoading = isAuth0Configured && auth0.isLoading;
  const authError = auth0.error?.message || null;

  const loginWithAuth0 = useCallback(() => {
    if (!isAuth0Configured) return;
    if (typeof window !== 'undefined' && auth0Config.isStandaloneGameHost) {
      window.location.assign(`${GAMES_CANONICAL_ORIGIN}/`);
      return;
    }
    void auth0.loginWithRedirect();
  }, [auth0, auth0Config.isStandaloneGameHost, isAuth0Configured]);

  const signupWithAuth0 = useCallback(() => {
    if (!isAuth0Configured) return;
    if (typeof window !== 'undefined' && auth0Config.isStandaloneGameHost) {
      window.location.assign(`${GAMES_CANONICAL_ORIGIN}/`);
      return;
    }
    void auth0.loginWithRedirect({
      authorizationParams: {
        screen_hint: 'signup',
      },
    });
  }, [auth0, auth0Config.isStandaloneGameHost, isAuth0Configured]);

  const signInPreview = useCallback(async (name: string, email: string) => {
    const res = await fetch('/api/auth/preview-session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Gagal memulai sesi kreator.');
    }
    setPreviewToken(data.token);
    setPreviewUser({
      isAuthenticated: true,
      sub: data.user.sub,
      name: data.user.name,
      email: data.user.email,
      role: 'creator',
      provider: 'local-preview',
    });
  }, []);

  const signOut = useCallback(async () => {
    if (isAuth0Configured && auth0.isAuthenticated) {
      void auth0.logout({
        logoutParams: {
          returnTo: auth0Config.logoutReturnTo,
        },
      });
      return;
    }
    if (previewToken) {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${previewToken}` },
      }).catch(() => {});
    }
    setPreviewToken(null);
    setPreviewUser(null);
  }, [auth0, auth0Config.logoutReturnTo, isAuth0Configured, previewToken]);

  const getAccessToken = useCallback(async (): Promise<string | null> => {
    if (isAuth0Configured && auth0.isAuthenticated) {
      try {
        return (await auth0.getAccessTokenSilently()) ?? null;
      } catch {
        return null;
      }
    }
    return previewToken;
  }, [auth0, isAuth0Configured, previewToken]);

  return {
    user,
    isAuthLoading,
    authError,
    isAdminOwner,
    isPreviewHost: auth0Config.isPreviewHost,
    isAuth0Configured,
    auth0Domain: auth0Config.domain,
    loginWithAuth0,
    signupWithAuth0,
    signInPreview,
    signOut,
    getAccessToken,
  };
}

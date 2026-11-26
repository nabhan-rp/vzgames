import { useCallback, useMemo, useState } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import type { AuthUser } from '../types/games';
import {
  ADMIN_OWNER_EMAIL,
  isPreviewOrIframeHost,
  isVerifiedAdminOwner,
} from '../utils/authAccess';

export const AUTH0_CONFIGURED = Boolean(
  import.meta.env.VITE_AUTH0_CLIENT_ID && String(import.meta.env.VITE_AUTH0_CLIENT_ID).trim()
);

export const AUTH0_DOMAIN_PUBLIC =
  (import.meta.env.VITE_AUTH0_DOMAIN as string | undefined) || 'accounts.vz.gay';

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
  const [previewUser, setPreviewUser] = useState<AuthUser | null>(null);
  const [previewToken, setPreviewToken] = useState<string | null>(null);
  const isPreviewHost = useMemo(() => isPreviewOrIframeHost(), []);

  const user: AuthUser =
    AUTH0_CONFIGURED && auth0.isAuthenticated && auth0.user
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
        auth0Configured: AUTH0_CONFIGURED,
        auth0Authenticated: Boolean(auth0.isAuthenticated),
        provider: user.provider,
        email: auth0.user?.email,
        emailVerified: auth0.user?.email_verified,
        allowedAdminEmail: ADMIN_OWNER_EMAIL,
      }),
    [auth0.isAuthenticated, auth0.user?.email, auth0.user?.email_verified, user.provider]
  );

  const isAuthLoading = AUTH0_CONFIGURED && auth0.isLoading;

  const loginWithAuth0 = useCallback(() => {
    if (AUTH0_CONFIGURED) {
      void auth0.loginWithRedirect();
    }
  }, [auth0]);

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
    if (AUTH0_CONFIGURED && auth0.isAuthenticated) {
      auth0.logout({ logoutParams: { returnTo: `${window.location.origin}/` } });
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
  }, [auth0, previewToken]);

  const getAccessToken = useCallback(async (): Promise<string | null> => {
    if (AUTH0_CONFIGURED && auth0.isAuthenticated) {
      try {
        return (await auth0.getAccessTokenSilently()) ?? null;
      } catch {
        return null;
      }
    }
    return previewToken;
  }, [auth0, previewToken]);

  return {
    user,
    isAuthLoading,
    isAdminOwner,
    isPreviewHost,
    isAuth0Configured: AUTH0_CONFIGURED,
    auth0Domain: AUTH0_DOMAIN_PUBLIC,
    loginWithAuth0,
    signInPreview,
    signOut,
    getAccessToken,
  };
}

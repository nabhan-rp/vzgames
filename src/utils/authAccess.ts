export const ADMIN_OWNER_EMAIL = 'nabhanraflipratama.id@gmail.com';
export const DEFAULT_AUTH0_DOMAIN = 'accounts.vz.gay';
export const DEFAULT_GAMES_CLIENT_ID = 'wiYoK9oMli0JtMDpRGiDmBWch0AY5rOz';
export const GAMES_CANONICAL_ORIGIN = 'https://games.vz.gay';

export interface Auth0ResolvedConfig {
  domain: string;
  clientId: string;
  redirectUri: string;
  logoutReturnTo: string;
  isPreviewHost: boolean;
  isStandaloneGameHost: boolean;
}

export interface AdminCheckInput {
  auth0Configured: boolean;
  auth0Authenticated: boolean;
  provider: 'auth0' | 'local-preview';
  email?: string | null;
  emailVerified?: boolean;
  allowedAdminEmail?: string;
}

/**
 * Pure admin-owner authorization predicate mirroring nabhan-rp/vzmail:
 * - Requires a real Auth0 Universal Login session (never local preview)
 * - Matches the owner email case-insensitively
 * - Rejects explicitly unverified email claims (email_verified === false)
 */
export function isVerifiedAdminOwner(input: AdminCheckInput): boolean {
  if (!input.auth0Configured) return false;
  if (!input.auth0Authenticated) return false;
  if (input.provider !== 'auth0') return false;
  if (input.emailVerified === false) return false;

  const email = (input.email || '').trim().toLowerCase();
  const target = (input.allowedAdminEmail || ADMIN_OWNER_EMAIL).trim().toLowerCase();
  if (!email || !target) return false;

  return email === target;
}

/**
 * Detects isolated standalone *.game.vz.gay hosts so Auth0 redirects always
 * use the canonical games.vz.gay callback URI (mirroring vzmail's *.imy.li rule).
 */
export function isStandaloneGameSubdomainHost(hostname?: string): boolean {
  const host = (
    hostname ?? (typeof window !== 'undefined' ? window.location.hostname : '')
  )
    .trim()
    .toLowerCase();
  return host.endsWith('.game.vz.gay') && host !== 'game.vz.gay';
}

/**
 * Detects local development or ephemeral AI Studio iframe preview hosts,
 * matching nabhan-rp/vzmail so Auth0Provider skips redirect callbacks safely in preview.
 */
export function isPreviewOrIframeHost(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  const isLocalOrEphemeral =
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.endsWith('.run.app') ||
    host.endsWith('.webcontainer.io') ||
    host.endsWith('.stackblitz.io');

  let isFramed = false;
  try {
    isFramed = window.self !== window.top;
  } catch {
    isFramed = true;
  }

  return isLocalOrEphemeral || isFramed;
}

/**
 * Resolves the public Auth0 SPA configuration for VZ Games (tenant galbay / accounts.vz.gay),
 * overridable via VITE_AUTH0_DOMAIN and VITE_AUTH0_CLIENT_ID at build time.
 */
export function resolveAuth0Config(env?: {
  VITE_AUTH0_DOMAIN?: string;
  VITE_AUTH0_CLIENT_ID?: string;
}): Auth0ResolvedConfig {
  const metaEnv =
    env ??
    (typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env as {
          VITE_AUTH0_DOMAIN?: string;
          VITE_AUTH0_CLIENT_ID?: string;
        })
      : {});

  const domain = metaEnv.VITE_AUTH0_DOMAIN?.trim() || DEFAULT_AUTH0_DOMAIN;
  const clientId = metaEnv.VITE_AUTH0_CLIENT_ID?.trim() || DEFAULT_GAMES_CLIENT_ID;
  const isPreviewHost = isPreviewOrIframeHost();
  const isStandaloneGameHost = isStandaloneGameSubdomainHost();

  let redirectUri = GAMES_CANONICAL_ORIGIN;
  if (typeof window !== 'undefined' && !isStandaloneGameHost) {
    redirectUri = window.location.origin;
  }

  return {
    domain,
    clientId,
    redirectUri,
    logoutReturnTo: redirectUri,
    isPreviewHost,
    isStandaloneGameHost,
  };
}

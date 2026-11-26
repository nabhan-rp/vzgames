export const ADMIN_OWNER_EMAIL = 'nabhanraflipratama.id@gmail.com';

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

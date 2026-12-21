import { createHash } from 'node:crypto';
import { cookies } from 'next/headers';
import { isSafeStripeUrl, type BillingItem } from './billing';

/**
 * Talks to the Atomvs server from the site's server side, so the session tokens live in
 * httpOnly cookies the browser's JavaScript can never read, and the API needs no CORS.
 *
 * Note: callWithAuth mutates cookies and must only be called from Route Handlers (or Server Actions),
 * never from Server Components.
 */

const API = (process.env.SYNKRO_API_URL || 'https://api.atomvs.com').replace(/\/+$/, '');
const SESSION_COOKIE = 'synkro_session';
const REFRESH_COOKIE = 'synkro_refresh';
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days
const REQUEST_TIMEOUT_MS = 15_000;

interface TokenPair {
  sessionToken: string;
  refreshToken?: string;
}

const inFlightRefreshes = new Map<string, Promise<TokenPair>>();

export interface Account {
  email: string;
  tier?: string;
  plan?: string;
  emailVerified?: boolean;
  monthlyCompletions?: number | null;
  completionsUsed?: number;
  completionsResetAt?: string;
  creditsRemaining?: number;
  monthlyCredits?: number;
  creditsUsedThisMonth?: number;
  creditsResetAt?: string;
  creditsGranted?: number;
  hasBillingCustomer?: boolean;
  billingStatus?: string;
  billingPeriodEnd?: string | null;
  cancelAtPeriodEnd?: boolean;
}

export class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly code?: string) {
    super(message);
  }
}

async function call<T = unknown>(path: string, init: RequestInit & { token?: string } = {}): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (init.token) headers.Authorization = `Bearer ${init.token}`;
  let res: Response;
  try {
    res = await fetch(`${API}${path}`, {
      ...init,
      headers,
      cache: 'no-store',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    throw new ApiError('The Atomvs server is not reachable right now. Try again in a moment.', 503);
  }
  const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const message = typeof body?.error === 'string' && body.error
      ? body.error
      : typeof body?.message === 'string' && body.message
        ? body.message
        : `Request failed (${res.status})`;
    const code = typeof body?.code === 'string' && body.code ? body.code : undefined;
    throw new ApiError(message, res.status, code);
  }
  return body as T;
}

function setSession(tokens: TokenPair) {
  const jar = cookies();
  const options = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge: MAX_AGE,
  };
  jar.set(SESSION_COOKIE, tokens.sessionToken, options);
  if (tokens.refreshToken) jar.set(REFRESH_COOKIE, tokens.refreshToken, options);
}

export function clearSession() {
  const jar = cookies();
  jar.delete(SESSION_COOKIE);
  jar.delete(REFRESH_COOKIE);
}

/**
 * Coalesces concurrent refreshes for the same refresh token so overlapping requests do not trigger
 * server-side refresh-token reuse detection and sign the user out everywhere.
 */
function refreshSessionCoalesced(refreshToken: string): Promise<TokenPair> {
  const key = createHash('sha256').update(refreshToken).digest('hex');
  const existing = inFlightRefreshes.get(key);
  if (existing) return existing;

  const promise = call<Partial<TokenPair>>('/v1/auth/refresh', {
    method: 'POST',
    body: JSON.stringify({ refreshToken }),
  })
    .then((refreshed) => {
      if (!refreshed?.sessionToken || typeof refreshed.sessionToken !== 'string') {
        throw new ApiError('The server did not return a session.', 502);
      }
      return {
        sessionToken: refreshed.sessionToken,
        ...(typeof refreshed.refreshToken === 'string' ? { refreshToken: refreshed.refreshToken } : {}),
      };
    })
    .finally(() => {
      inFlightRefreshes.delete(key);
    });

  inFlightRefreshes.set(key, promise);
  return promise;
}

async function callWithAuth<T = unknown>(path: string, init: RequestInit = {}): Promise<T> {
  const jar = cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    try {
      return await call<T>(path, { ...init, token });
    } catch (err) {
      if (!(err instanceof ApiError) || err.status !== 401) throw err;
    }
  }

  const refreshToken = jar.get(REFRESH_COOKIE)?.value;
  if (!refreshToken) {
    if (token) clearSession();
    throw new ApiError('Signed out', 401);
  }

  let refreshed: TokenPair;
  try {
    refreshed = await refreshSessionCoalesced(refreshToken);
  } catch {
    clearSession();
    throw new ApiError('Signed out', 401);
  }
  setSession(refreshed);
  return await call<T>(path, { ...init, token: refreshed.sessionToken });
}

export async function signIn(email: string, password: string, mode: 'signin' | 'signup') {
  const session = await call<Partial<TokenPair>>(mode === 'signin' ? '/v1/auth/signin' : '/v1/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  if (!session?.sessionToken || typeof session.sessionToken !== 'string') {
    throw new ApiError('The server did not return a session.', 502);
  }
  setSession({
    sessionToken: session.sessionToken,
    ...(typeof session.refreshToken === 'string' ? { refreshToken: session.refreshToken } : {}),
  });
}

export async function signOut() {
  const jar = cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    await call('/v1/auth/logout', {
      method: 'POST',
      token,
      body: JSON.stringify({ refreshToken: jar.get(REFRESH_COOKIE)?.value }),
    }).catch(() => undefined);
  }
  clearSession();
}

/** The signed-in account, refreshing an expired session once. Null when signed out. */
export async function getAccount(): Promise<Account | null> {
  try {
    return await callWithAuth<Account>('/v1/account/status');
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) return null;
    throw err;
  }
}

export async function createCheckoutSession(item: BillingItem): Promise<{ url: string }> {
  const data = await callWithAuth<{ url?: unknown }>('/v1/billing/checkout', {
    method: 'POST',
    body: JSON.stringify({ item }),
  });
  if (!isSafeStripeUrl(data?.url, 'checkout')) {
    throw new ApiError('Invalid checkout URL returned by server.', 502);
  }
  return { url: data.url };
}

export async function createPortalSession(): Promise<{ url: string }> {
  const data = await callWithAuth<{ url?: unknown }>('/v1/billing/portal', {
    method: 'POST',
    body: '{}',
  });
  if (!isSafeStripeUrl(data?.url, 'portal')) {
    throw new ApiError('Invalid billing portal URL returned by server.', 502);
  }
  return { url: data.url };
}

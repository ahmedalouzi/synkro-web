'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Account } from '@/lib/session';

/** Tells the header when somebody signed in or out on the page. */
export const SIGNED_IN_EVENT = 'atomvs:signed-in';

export type AccountState =
  | { status: 'loading' }
  | { status: 'signed-out' }
  | { status: 'error'; message: string }
  | { status: 'signed-in'; account: Account };

/** Loads the signed-in account through the site's own API (session cookies stay httpOnly). */
export function useAccount() {
  const [state, setState] = useState<AccountState>({ status: 'loading' });

  const reload = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      const res = await fetch('/api/account', { cache: 'no-store' });
      if (res.status === 401) return setState({ status: 'signed-out' });
      const body = await res.json();
      if (!res.ok) return setState({ status: 'error', message: body?.message || 'Could not load your account.' });
      setState({ status: 'signed-in', account: body });
    } catch {
      setState({ status: 'error', message: 'Could not reach Atomvs. Check your connection and try again.' });
    }
  }, []);

  /** Loads it again without the loading screen; what is shown stays when it fails. */
  const refresh = useCallback(async () => {
    const res = await fetch('/api/account', { cache: 'no-store' }).catch(() => null);
    const body = res?.ok ? await res.json().catch(() => null) : null;
    if (body) setState({ status: 'signed-in', account: body });
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    if (state.status === 'signed-in' || state.status === 'signed-out') window.dispatchEvent(new CustomEvent(SIGNED_IN_EVENT, { detail: state.status === 'signed-in' }));
  }, [state.status]);

  const signOut = useCallback(async () => {
    await fetch('/api/auth/signout', { method: 'POST' }).catch(() => undefined);
    setState({ status: 'signed-out' });
  }, []);

  return { state, reload, refresh, signOut };
}

export const planName = (account: Account) => {
  const plan = (account.tier || account.plan || 'free').toString();
  // "pro_plus", "pro-plus", "proplus" and "pro+" all display as Pro+.
  if (/^pro[\s_+-]*(plus|\+)$|^pro\+$/i.test(plan)) return 'Pro+';
  return plan.charAt(0).toUpperCase() + plan.slice(1);
};

export const isFree = (account: Account) => /^free( plan)?$/i.test((account.tier || account.plan || 'free').toString());

export const formatDate = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';

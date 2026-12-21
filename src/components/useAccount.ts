'use client';

import { useCallback, useEffect, useState } from 'react';
import { formatPlanName, formatShortDate, isFreePlan } from '@/lib/billing';
import type { Account } from '@/lib/session';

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
      if (res.status === 401) {
        setState({ status: 'signed-out' });
        return null;
      }
      const body = await res.json();
      if (!res.ok) {
        setState({ status: 'error', message: body?.message || 'Could not load your account.' });
        return null;
      }
      setState({ status: 'signed-in', account: body as Account });
      return body as Account;
    } catch {
      setState({ status: 'error', message: 'Could not reach Atomvs. Check your connection and try again.' });
      return null;
    }
  }, []);

  /** Silently refreshes account status in the background without flashing the loading state. */
  const refresh = useCallback(async (): Promise<Account | null> => {
    try {
      const res = await fetch('/api/account', { cache: 'no-store' });
      if (res.status === 401) {
        setState({ status: 'signed-out' });
        return null;
      }
      if (!res.ok) return null;
      const body = (await res.json()) as Account;
      setState({ status: 'signed-in', account: body });
      return body;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const signOut = useCallback(async () => {
    await fetch('/api/auth/signout', { method: 'POST' }).catch(() => undefined);
    setState({ status: 'signed-out' });
  }, []);

  return { state, reload, refresh, signOut };
}

export const planName = (account: Account) => formatPlanName(account);
export const isFree = (account: Account) => isFreePlan(account);
export const formatDate = (iso?: string | null) => formatShortDate(iso);

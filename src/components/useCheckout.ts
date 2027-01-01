'use client';

import { useCallback, useEffect, useState } from 'react';
import type { BillingItem } from '@/lib/billing';

const WANTED = 'atomvs_wanted_plan';

/** Remembers that the visitor was on the way to buy, over the sign-in (which ends on /account). */
export const rememberWanted = () => { try { sessionStorage.setItem(WANTED, '1'); } catch { /* private window */ } };
export function takeWanted(): boolean {
  try {
    const wanted = sessionStorage.getItem(WANTED) === '1';
    sessionStorage.removeItem(WANTED);
    return wanted;
  } catch {
    return false;
  }
}

/** Opens Stripe's pages in this tab. `busy` is the button that was pressed. */
export function useCheckout() {
  const [busy, setBusy] = useState<BillingItem | 'portal' | null>(null);
  const [error, setError] = useState('');

  // Back from Stripe with the browser's back button: the page comes as it was left, with the button still waiting.
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => { if (e.persisted) setBusy(null); };
    window.addEventListener('pageshow', onShow);
    return () => window.removeEventListener('pageshow', onShow);
  }, []);

  const open = useCallback(async (what: BillingItem | 'portal') => {
    setBusy(what);
    setError('');
    try {
      const res = await fetch(what === 'portal' ? '/api/billing/portal' : '/api/billing/checkout', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(what === 'portal' ? {} : { item: what }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.status === 401) {
        rememberWanted();
        window.location.assign('/login');
        return;
      }
      if (!res.ok || typeof body.url !== 'string') throw new Error(body.message || 'The payment page could not be opened. Try again.');
      window.location.assign(body.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The payment page could not be opened. Try again.');
      setBusy(null);
    }
  }, []);

  return { busy, error, open };
}

/** Whether this visitor can pay now; null until known. */
export function usePayments() {
  const [state, setState] = useState<{ open: boolean; plan: string | null } | null>(null);
  useEffect(() => {
    let on = true;
    fetch('/api/billing', { cache: 'no-store' }).then((r) => r.json()).then((b) => { if (on) setState({ open: b?.open === true, plan: b?.plan ?? null }); })
      .catch(() => { if (on) setState({ open: false, plan: null }); });
    return () => { on = false; };
  }, []);
  return state;
}

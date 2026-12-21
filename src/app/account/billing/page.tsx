'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { SignInForm } from '@/components/SignInForm';
import { useAccount } from '@/components/useAccount';
import {
  CHECKOUT_SNAPSHOT_KEY,
  creditMeterStats,
  formatBillingItemLabel,
  formatBillingStatus,
  formatPlanWithPrice,
  isAccountUpdatedSinceSnapshot,
  isBillingItem,
  isSafeStripeUrl,
  normalizePlanId,
  parseCheckoutSnapshot,
  type BillingItem,
  type CheckoutSnapshot,
} from '@/lib/billing';
import { creditPack } from '@/lib/config';
import type { Account } from '@/lib/session';

const POLL_INTERVAL_MS = 5_000;
const MAX_POLL_ATTEMPTS = 12;

function readSnapshot(): CheckoutSnapshot | null {
  try {
    return parseCheckoutSnapshot(window.sessionStorage.getItem(CHECKOUT_SNAPSHOT_KEY));
  } catch {
    return null;
  }
}

function clearSnapshot() {
  try {
    window.sessionStorage.removeItem(CHECKOUT_SNAPSHOT_KEY);
  } catch {
    // Ignore storage errors.
  }
}

function saveSnapshot(account: Account, item: BillingItem) {
  try {
    const snap: CheckoutSnapshot = {
      plan: normalizePlanId(account.tier || account.plan),
      creditsRemaining: typeof account.creditsRemaining === 'number' && Number.isFinite(account.creditsRemaining)
        ? account.creditsRemaining
        : null,
      item,
      ts: Date.now(),
    };
    window.sessionStorage.setItem(CHECKOUT_SNAPSHOT_KEY, JSON.stringify(snap));
  } catch {
    // Ignore storage errors.
  }
}

function BillingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { state, reload, refresh } = useAccount();

  const checkoutParam = searchParams.get('checkout');
  const rawBuy = searchParams.get('buy');
  const buyItem: BillingItem | null = isBillingItem(rawBuy) ? rawBuy : null;

  const [busyItem, setBusyItem] = useState<BillingItem | 'portal' | null>(null);
  const [error, setError] = useState<{ message: string; code?: string } | null>(null);
  const [checkoutStatus, setCheckoutStatus] = useState<'idle' | 'syncing' | 'updated' | 'timeout'>('idle');
  const [manualRefreshing, setManualRefreshing] = useState(false);

  const busyRef = useRef<BillingItem | 'portal' | null>(null);
  busyRef.current = busyItem;
  const accountRef = useRef<Account | null>(null);
  accountRef.current = state.status === 'signed-in' ? state.account : null;
  const pollDoneRef = useRef(false);
  const pollAttemptsRef = useRef(0);
  const baselineRef = useRef<CheckoutSnapshot | null>(null);

  // Reset button state and refresh account if the user returns via bfcache (Back from Stripe / Portal).
  useEffect(() => {
    const onPageShow = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      busyRef.current = null;
      setBusyItem(null);
      void refresh();
    };
    window.addEventListener('pageshow', onPageShow);
    return () => window.removeEventListener('pageshow', onPageShow);
  }, [refresh]);

  // Signed-in ?checkout=success handling: instant check against snapshot + sequential 5s polling.
  // Depend on state.status (not the full state object) so background refresh() calls do not cancel polling,
  // and use pollDoneRef + baselineRef so StrictMode / Fast Refresh remounts resume cleanly instead of freezing.
  useEffect(() => {
    if (checkoutParam !== 'success') {
      pollDoneRef.current = false;
      pollAttemptsRef.current = 0;
      baselineRef.current = null;
      return;
    }
    const currentAccount = accountRef.current;
    if (state.status !== 'signed-in' || !currentAccount || pollDoneRef.current) {
      return;
    }

    const saved = readSnapshot();
    if (saved && isAccountUpdatedSinceSnapshot(saved, currentAccount)) {
      pollDoneRef.current = true;
      setCheckoutStatus('updated');
      clearSnapshot();
      window.history.replaceState(null, '', '/account/billing');
      return;
    }

    if (!baselineRef.current) {
      baselineRef.current = saved && (saved.plan || saved.creditsRemaining !== null)
        ? saved
        : {
            plan: normalizePlanId(currentAccount.tier || currentAccount.plan),
            creditsRemaining: typeof currentAccount.creditsRemaining === 'number' && Number.isFinite(currentAccount.creditsRemaining)
              ? currentAccount.creditsRemaining
              : null,
            item: saved?.item ?? 'pro',
            ts: Date.now(),
          };
    }
    const baseline = baselineRef.current;

    // Re-check currentAccount against preserved baseline in case an update arrived across a remount.
    if (isAccountUpdatedSinceSnapshot(baseline, currentAccount)) {
      pollDoneRef.current = true;
      setCheckoutStatus('updated');
      clearSnapshot();
      window.history.replaceState(null, '', '/account/billing');
      return;
    }

    setCheckoutStatus((prev) => (prev === 'syncing' ? prev : 'syncing'));
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let checking = false;

    const clearPendingTimer = () => {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    };

    const scheduleNext = () => {
      if (cancelled || pollDoneRef.current || pollAttemptsRef.current >= MAX_POLL_ATTEMPTS) return;
      clearPendingTimer();
      timer = setTimeout(() => {
        timer = null;
        if (cancelled || pollDoneRef.current) return;
        if (document.hidden || busyRef.current !== null) {
          scheduleNext();
        } else {
          void runCheck();
        }
      }, POLL_INTERVAL_MS);
    };

    const runCheck = async () => {
      if (cancelled || pollDoneRef.current || checking) return;
      if (busyRef.current !== null) {
        scheduleNext();
        return;
      }
      clearPendingTimer();
      checking = true;
      pollAttemptsRef.current += 1;
      const latest = await refresh();
      checking = false;
      if (cancelled || pollDoneRef.current) return;

      if (latest && isAccountUpdatedSinceSnapshot(baseline, latest)) {
        pollDoneRef.current = true;
        setCheckoutStatus('updated');
        clearSnapshot();
        window.history.replaceState(null, '', '/account/billing');
        return;
      }

      if (pollAttemptsRef.current >= MAX_POLL_ATTEMPTS) {
        pollDoneRef.current = true;
        setCheckoutStatus('timeout');
        return;
      }

      scheduleNext();
    };

    const onFocus = () => {
      if (!cancelled && !pollDoneRef.current && pollAttemptsRef.current < MAX_POLL_ATTEMPTS && !checking) {
        clearPendingTimer();
        void runCheck();
      }
    };

    window.addEventListener('focus', onFocus);
    scheduleNext();

    return () => {
      cancelled = true;
      clearPendingTimer();
      window.removeEventListener('focus', onFocus);
    };
  }, [checkoutParam, checkoutStatus, refresh, state.status]);

  const startCheckout = useCallback(async (item: BillingItem, account: Account) => {
    if (busyRef.current !== null) return;
    busyRef.current = item;
    setBusyItem(item);
    setError(null);
    try {
      const res = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ item }),
      });
      if (res.status === 401) {
        busyRef.current = null;
        setBusyItem(null);
        await reload();
        return;
      }
      const body = (await res.json().catch(() => ({}))) as { url?: unknown; message?: unknown; code?: unknown };
      if (!res.ok) {
        setError({
          message: typeof body?.message === 'string' && body.message ? body.message : 'Could not start checkout. Please try again.',
          code: typeof body?.code === 'string' ? body.code : undefined,
        });
        busyRef.current = null;
        setBusyItem(null);
        return;
      }
      if (!isSafeStripeUrl(body?.url, 'checkout')) {
        setError({ message: 'Received an unexpected checkout address. Please try again.' });
        busyRef.current = null;
        setBusyItem(null);
        return;
      }
      saveSnapshot(account, item);
      window.location.assign(body.url);
    } catch {
      setError({ message: 'Could not reach Atomvs. Check your connection and try again.' });
      busyRef.current = null;
      setBusyItem(null);
    }
  }, [reload]);

  const openPortal = useCallback(async () => {
    if (busyRef.current !== null) return;
    busyRef.current = 'portal';
    setBusyItem('portal');
    setError(null);
    try {
      const res = await fetch('/api/billing/portal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      if (res.status === 401) {
        busyRef.current = null;
        setBusyItem(null);
        await reload();
        return;
      }
      const body = (await res.json().catch(() => ({}))) as { url?: unknown; message?: unknown; code?: unknown };
      if (!res.ok) {
        setError({
          message: typeof body?.message === 'string' && body.message ? body.message : 'Could not open billing portal. Please try again.',
          code: typeof body?.code === 'string' ? body.code : undefined,
        });
        busyRef.current = null;
        setBusyItem(null);
        return;
      }
      if (!isSafeStripeUrl(body?.url, 'portal')) {
        setError({ message: 'Received an unexpected billing portal address. Please try again.' });
        busyRef.current = null;
        setBusyItem(null);
        return;
      }
      window.location.assign(body.url);
    } catch {
      setError({ message: 'Could not reach Atomvs. Check your connection and try again.' });
      busyRef.current = null;
      setBusyItem(null);
    }
  }, [reload]);

  const handleManualRefresh = async () => {
    setManualRefreshing(true);
    const latest = await refresh();
    setManualRefreshing(false);
    if (latest && (checkoutStatus === 'syncing' || checkoutStatus === 'timeout')) {
      const baseline = baselineRef.current ?? readSnapshot();
      if (baseline && isAccountUpdatedSinceSnapshot(baseline, latest)) {
        pollDoneRef.current = true;
        setCheckoutStatus('updated');
        clearSnapshot();
        window.history.replaceState(null, '', '/account/billing');
      }
    }
  };

  if (state.status === 'loading') {
    return <div className="mx-auto max-w-content px-4 py-24 text-center text-muted sm:px-6">Loading billing…</div>;
  }

  if (state.status === 'signed-out') {
    return (
      <div className="mx-auto flex max-w-md flex-col gap-5 px-4 py-16 sm:px-6">
        {checkoutParam === 'success' && (
          <div role="status" className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-200">
            Payment received! Return to the Atomvs desktop app — your plan and credits will update automatically, or sign in below to manage billing.
          </div>
        )}
        {checkoutParam === 'cancel' && (
          <div role="status" className="rounded-xl border border-line-strong bg-panel px-4 py-3 text-sm text-muted">
            Checkout was cancelled. You were not charged.
          </div>
        )}
        {buyItem && (
          <div role="status" className="rounded-xl border border-accent/30 bg-accent/10 px-4 py-3 text-sm text-ink">
            Sign in to continue to checkout for <strong>{formatBillingItemLabel(buyItem)}</strong>.
          </div>
        )}
        <SignInForm onSignedIn={() => void reload()} />
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-24 text-center sm:px-6">
        <p className="text-muted">{state.message}</p>
        <button type="button" onClick={() => void reload()} className="rounded-lg border border-line-strong px-4 py-2 text-sm hover:bg-hover">Try again</button>
      </div>
    );
  }

  const a = state.account;
  const planId = normalizePlanId(a.tier || a.plan);
  const meter = creditMeterStats(a);
  const fmt = (n: number) => n.toLocaleString('en-US');

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-16 sm:px-6">
      <div className="flex flex-col gap-1">
        <Link href="/account" className="text-sm text-muted hover:text-ink">← Account</Link>
        <h1 className="h-section">Billing</h1>
      </div>

      {checkoutStatus === 'syncing' && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-200">
          <span>Payment received — syncing your plan and credits…</span>
          <button
            type="button"
            onClick={() => void handleManualRefresh()}
            disabled={manualRefreshing}
            className="rounded-lg border border-emerald-300/40 px-3 py-1 text-xs font-semibold hover:bg-emerald-400/10 disabled:opacity-60"
          >
            {manualRefreshing ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>
      )}

      {checkoutStatus === 'updated' && (
        <div role="status" className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-200">
          Your account is updated! Your new plan and credits are active.
        </div>
      )}

      {checkoutStatus === 'timeout' && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line-strong bg-panel px-4 py-3 text-sm text-muted">
          <span>Your payment is received and may take a moment longer to appear.</span>
          <button
            type="button"
            onClick={() => void handleManualRefresh()}
            disabled={manualRefreshing}
            className="rounded-lg border border-line-strong px-3 py-1 text-xs font-semibold text-ink hover:bg-hover disabled:opacity-60"
          >
            {manualRefreshing ? 'Refreshing…' : 'Refresh status'}
          </button>
        </div>
      )}

      {checkoutParam === 'cancel' && (
        <div role="status" className="rounded-xl border border-line-strong bg-panel px-4 py-3 text-sm text-muted">
          Checkout was cancelled. You were not charged.
        </div>
      )}

      {buyItem && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm">
          <span>
            Ready to continue to Stripe Checkout for <strong>{formatBillingItemLabel(buyItem)}</strong>?
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void startCheckout(buyItem, a)}
              disabled={busyItem !== null}
              className="rounded-lg bg-ink px-3.5 py-1.5 text-xs font-semibold text-base hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busyItem === buyItem ? 'Opening…' : 'Continue to Stripe Checkout'}
            </button>
            <button
              type="button"
              onClick={() => router.replace('/account/billing')}
              disabled={busyItem !== null}
              className="rounded-lg border border-line-strong px-3 py-1.5 text-xs text-muted hover:bg-hover hover:text-ink disabled:opacity-60"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {a.emailVerified === false && (
        <div role="note" className="rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-200">
          Please verify your email address in the Atomvs app before making a purchase.
        </div>
      )}

      {meter.isPastDue && (
        <div role="alert" className="rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-200">
          Your latest subscription payment needs attention. Please update your payment method in the Stripe billing portal.
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          <p>{error.message}</p>
          {error.code === 'EMAIL_NOT_VERIFIED' && (
            <p className="mt-1">Verify your email address in the Atomvs app, then try again.</p>
          )}
        </div>
      )}

      <section className="flex flex-col divide-y divide-line rounded-2xl border border-line-strong bg-panel">
        <div className="flex flex-col gap-4 p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex flex-col gap-1">
              <h2 className="font-medium">Subscription</h2>
              <p className="text-sm text-ink">{formatPlanWithPrice(a)}</p>
              <p className="text-sm text-muted">
                {planId === 'free'
                  ? 'No payment method is required on the Free plan.'
                  : meter.cancelLabel
                    ? `${meter.cancelLabel} · cancels at period end`
                    : `Status: ${formatBillingStatus(a.billingStatus)}`}
              </p>
              <p className="text-xs text-faint">
                Credits remaining: {fmt(meter.remaining)} / {fmt(meter.total)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {planId === 'free' && (
                <>
                  <button
                    type="button"
                    onClick={() => void startCheckout('pro', a)}
                    disabled={busyItem !== null}
                    className="rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-base hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {busyItem === 'pro' ? 'Opening…' : 'Upgrade to Pro ($25/mo)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void startCheckout('pro_plus', a)}
                    disabled={busyItem !== null}
                    className="rounded-lg border border-line-strong px-4 py-2 text-sm font-medium hover:bg-hover disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {busyItem === 'pro_plus' ? 'Opening…' : 'Upgrade to Pro+ ($50/mo)'}
                  </button>
                </>
              )}
              {planId === 'pro' && (
                <>
                  <div className="flex flex-col items-end gap-1">
                    <button
                      type="button"
                      onClick={() => void startCheckout('pro_plus', a)}
                      disabled={busyItem !== null}
                      className="rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-base hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {busyItem === 'pro_plus' ? 'Opening…' : 'Upgrade to Pro+ ($50/mo)'}
                    </button>
                    <span className="text-[11px] text-faint">Switches in Stripe Portal — prorated immediately</span>
                  </div>
                  {a.hasBillingCustomer && (
                    <button
                      type="button"
                      onClick={() => void openPortal()}
                      disabled={busyItem !== null}
                      className="rounded-lg border border-line-strong px-4 py-2 text-sm hover:bg-hover disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {busyItem === 'portal' ? 'Opening…' : 'Manage subscription'}
                    </button>
                  )}
                </>
              )}
              {planId === 'pro_plus' && a.hasBillingCustomer && (
                <button
                  type="button"
                  onClick={() => void openPortal()}
                  disabled={busyItem !== null}
                  className="rounded-lg border border-line-strong px-4 py-2 text-sm hover:bg-hover disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {busyItem === 'portal' ? 'Opening…' : 'Manage subscription'}
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <h2 className="font-medium">Credit pack</h2>
            <p className="text-sm text-muted">
              {fmt(creditPack.credits)} credits (${creditPack.price} one-time) · {creditPack.validity}. {creditPack.note}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void startCheckout('credits_500', a)}
            disabled={busyItem !== null}
            className="rounded-lg border border-line-strong px-4 py-2 text-sm font-medium hover:bg-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busyItem === 'credits_500' ? 'Opening…' : `Buy ${fmt(creditPack.credits)} credits`}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <h2 className="font-medium">Payment method and invoices</h2>
            <p className="text-sm text-muted">
              {a.hasBillingCustomer
                ? 'Update your card, switch plans, cancel, and download invoices in the Stripe billing portal.'
                : 'Card details and invoices will be available here after your first payment.'}
            </p>
          </div>
          {a.hasBillingCustomer && (
            <button
              type="button"
              onClick={() => void openPortal()}
              disabled={busyItem !== null}
              className="rounded-lg border border-line-strong px-4 py-2 text-sm hover:bg-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busyItem === 'portal' ? 'Opening…' : 'Open Stripe billing portal'}
            </button>
          )}
        </div>
      </section>

      <p className="text-xs text-faint">
        Prices are in USD and exclude applicable taxes (calculated at checkout by Stripe).
      </p>
    </div>
  );
}

export default function BillingPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-content px-4 py-24 text-center text-muted sm:px-6">Loading billing…</div>}>
      <BillingContent />
    </Suspense>
  );
}

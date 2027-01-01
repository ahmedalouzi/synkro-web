'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { SignInForm } from '@/components/SignInForm';
import { formatDate, isFree, planName, useAccount } from '@/components/useAccount';
import { useCheckout } from '@/components/useCheckout';

const button = 'rounded-lg border border-line-strong px-4 py-2 text-sm hover:bg-hover disabled:opacity-60';
const primary = 'rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-base hover:opacity-90 disabled:opacity-60';

/** Stripe tells our server about a payment a moment after the customer is back here. */
const CHECK_AGAIN_MS = [2000, 3000, 5000, 10000, 20000];

export default function BillingPage() {
  const { state, reload, refresh } = useAccount();
  const checkout = useCheckout();
  const [back, setBack] = useState<'success' | 'cancel' | null>(null);

  useEffect(() => {
    const how = new URLSearchParams(window.location.search).get('checkout');
    if (how !== 'success' && how !== 'cancel') return;
    setBack(how);
    window.history.replaceState(null, '', window.location.pathname);
    if (how !== 'success') return;
    let wait = 0;
    const timers = CHECK_AGAIN_MS.map((ms) => setTimeout(() => void refresh(), (wait += ms)));
    return () => timers.forEach(clearTimeout);
  }, [refresh]);

  if (state.status === 'loading') {
    return <div className="mx-auto max-w-content px-4 py-24 text-center text-muted sm:px-6">Loading billing…</div>;
  }
  if (state.status === 'signed-out') {
    return <div className="px-4 py-20 sm:px-6"><SignInForm onSignedIn={() => void reload()} /></div>;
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
  const free = isFree(a);
  const until = a.billingPeriodEnd ? formatDate(a.billingPeriodEnd) : '';
  const about = free ? 'You are on the Free plan. No payment method is needed.'
    : a.cancelAtPeriodEnd && until ? `You have ${planName(a)} until ${until}. Then your account goes back to Free.`
    : until ? `You are on ${planName(a)}. It renews on ${until}.`
    : `You are on ${planName(a)}.`;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-16 sm:px-6">
      <div className="flex flex-col gap-1">
        <Link href="/account" className="text-sm text-muted hover:text-ink">← Account</Link>
        <h1 className="h-section">Billing</h1>
      </div>

      {back === 'success' && (
        <p role="status" className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-200">
          Thank you, your payment went through. Your plan and credits appear here within a minute, and in the Atomvs app too.
        </p>
      )}
      {back === 'cancel' && <p role="status" className="rounded-xl border border-line-strong bg-panel px-4 py-3 text-sm text-muted">You left the payment page. You were not charged.</p>}
      {a.billingStatus === 'past_due' && (
        <p role="alert" className="rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-200">Your last payment failed. Update your card to keep your plan.</p>
      )}
      {checkout.error && <p role="alert" className="rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200">{checkout.error}</p>}

      <section className="flex flex-col divide-y divide-line rounded-2xl border border-line-strong bg-panel">
        <div className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <h2 className="font-medium">Subscription</h2>
            <p className="text-sm text-muted">{about}</p>
          </div>
          {free && (a.payments ? (
            <div className="flex flex-wrap gap-2">
              <button type="button" className={primary} disabled={checkout.busy !== null} onClick={() => void checkout.open('pro')}>{checkout.busy === 'pro' ? 'Opening…' : 'Get Pro, $25 a month'}</button>
              <button type="button" className={button} disabled={checkout.busy !== null} onClick={() => void checkout.open('pro_plus')}>{checkout.busy === 'pro_plus' ? 'Opening…' : 'Get Pro+, $50 a month'}</button>
            </div>
          ) : <Link href="/pricing" className={button}>See Pro</Link>)}
        </div>

        {a.payments && (
          <div className="flex flex-wrap items-center justify-between gap-4 p-5">
            <div>
              <h2 className="font-medium">Credits</h2>
              <p className="text-sm text-muted">{typeof a.creditsRemaining === 'number' ? `${a.creditsRemaining.toLocaleString('en-US')} left. ` : ''}Bought credits last 12 months.</p>
            </div>
            <button type="button" className={button} disabled={checkout.busy !== null} onClick={() => void checkout.open('credits_500')}>{checkout.busy === 'credits_500' ? 'Opening…' : 'Buy 500 credits, $5'}</button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <h2 className="font-medium">Payment method and invoices</h2>
            <p className="text-sm text-muted">{a.hasBillingCustomer ? 'Change your card or plan, cancel, and download invoices on Stripe’s page.' : 'Your card and invoices appear here after your first payment.'}</p>
          </div>
          {a.payments && a.hasBillingCustomer && (
            <button type="button" className={button} disabled={checkout.busy !== null} onClick={() => void checkout.open('portal')}>{checkout.busy === 'portal' ? 'Opening…' : 'Manage billing'}</button>
          )}
        </div>
      </section>
    </div>
  );
}

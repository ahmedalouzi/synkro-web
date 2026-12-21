'use client';

import Link from 'next/link';
import { SignInForm } from '@/components/SignInForm';
import { formatDate, isFree, planName, useAccount } from '@/components/useAccount';
import { creditMeterStats, formatPlanLabel } from '@/lib/billing';

function Meter({ remainingPct }: { remainingPct: number }) {
  const barColor = remainingPct < 10 ? 'bg-red-400' : remainingPct < 25 ? 'bg-amber-400' : 'bg-accent';
  return (
    <div
      className="h-1.5 w-full overflow-hidden rounded-full bg-hover"
      role="progressbar"
      aria-label="Credits remaining"
      aria-valuenow={remainingPct}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className={`h-full rounded-full ${barColor}`} style={{ width: `${remainingPct}%` }} />
    </div>
  );
}

export default function AccountPage() {
  const { state, reload, signOut } = useAccount();

  if (state.status === 'loading') {
    return <div className="mx-auto max-w-content px-4 py-24 text-center text-muted sm:px-6">Loading your account…</div>;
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
  const meter = creditMeterStats(a);
  const tabUnlimited = a.monthlyCompletions === null;
  const fmt = (n: number) => n.toLocaleString('en-US');

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-16 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="h-section">Account</h1>
          <p className="text-muted">{a.email}</p>
        </div>
        <button type="button" onClick={() => void signOut()} className="rounded-lg border border-line-strong px-3 py-1.5 text-sm text-muted hover:bg-hover hover:text-ink">Sign out</button>
      </div>

      {a.emailVerified === false && (
        <div role="note" className="rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-200">
          Your email address is not verified yet. Please verify your email in the Atomvs app to unlock welcome credits and purchasing.
        </div>
      )}

      {meter.isPastDue && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-200">
          <span>Your latest subscription payment needs attention. Update your payment method to avoid losing access.</span>
          <Link href="/account/billing" className="rounded-lg border border-amber-300/40 px-3 py-1 text-xs font-semibold hover:bg-amber-400/10">Update billing</Link>
        </div>
      )}

      <section className="flex flex-col divide-y divide-line rounded-2xl border border-line-strong bg-panel">
        <div className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <h2 className="font-medium">Plan</h2>
            <p className="text-sm text-muted">
              {meter.cancelLabel
                ? `${meter.cancelLabel} (cancels at end of billing period)`
                : `You are on the ${planName(a)} plan.`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-accent/15 px-2.5 py-0.5 text-xs font-semibold text-accent">{formatPlanLabel(a)}</span>
            <Link href={isFree(a) ? '/pricing' : '/account/billing'} className="rounded-lg border border-line-strong px-3 py-1.5 text-sm hover:bg-hover">
              {isFree(a) ? 'Upgrade' : 'Manage billing'}
            </Link>
          </div>
        </div>

        <div className="flex flex-col gap-3 p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="font-medium">Credits remaining</h2>
              <p className="text-sm text-muted">
                {meter.cancelLabel
                  ? `Active until ${formatDate(a.billingPeriodEnd)}`
                  : meter.resetLabel}
              </p>
            </div>
            <span className="font-mono text-sm tabular-nums">
              {fmt(meter.remaining)} / {fmt(meter.total)}
            </span>
          </div>
          <Meter remainingPct={meter.remainingPct} />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 p-5">
          <div>
            <h2 className="font-medium">Tab completions</h2>
            <p className="text-sm text-muted">{tabUnlimited ? 'Unlimited on your plan' : a.completionsResetAt ? `Resets ${formatDate(a.completionsResetAt)}` : 'This month'}</p>
          </div>
          <span className="font-mono text-sm tabular-nums">{tabUnlimited ? 'Unlimited' : `${a.completionsUsed ?? 0} / ${a.monthlyCompletions ?? '—'}`}</span>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
        <p>The same numbers appear in the app under Settings › Plan &amp; Usage.</p>
        <Link href="/account/billing" className="text-accent underline underline-offset-4 hover:text-ink">Billing &amp; credit packs</Link>
      </div>
    </div>
  );
}

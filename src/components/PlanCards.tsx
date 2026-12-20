'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { CHECKOUT_SNAPSHOT_KEY, isSafeStripeUrl, type BillingItem } from '@/lib/billing';
import { creditPack, plans, type Plan } from '@/lib/config';

const MAX_CREDITS = Math.max(...plans.map((p) => p.credits));
/** Log scale so 100 credits still shows as a visible sliver next to 12,000. */
const meter = (credits: number) => Math.log10(credits) / Math.log10(MAX_CREDITS);
const fmt = (n: number) => n.toLocaleString('en-US');

function Check({ on = true }: { on?: boolean }) {
  return on ? (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="plan-check">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  ) : (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="plan-dash">
      <path d="M6 12h12" />
    </svg>
  );
}

function Price({ plan }: { plan: Plan }) {
  const period = plan.monthly === 0 ? 'forever' : 'per month';
  return (
    <div className="plan-price">
      <span className="plan-amount">${fmt(plan.monthly)}</span>
      <span className="plan-period">{period}</span>
    </div>
  );
}

function Cta({
  plan,
  busyItem,
  onCheckout,
}: {
  plan: Plan;
  busyItem: BillingItem | null;
  onCheckout: (item: BillingItem) => void;
}) {
  if (plan.id === 'free') {
    return (
      <Link href="/download" className="plan-cta plan-cta--ghost press">
        Download for free
      </Link>
    );
  }
  const checkoutItem: BillingItem = plan.id;
  const isBusy = busyItem === checkoutItem;
  return (
    <button
      type="button"
      onClick={() => onCheckout(checkoutItem)}
      disabled={busyItem !== null}
      className="plan-cta press disabled:cursor-not-allowed disabled:opacity-60"
    >
      {isBusy ? 'Opening checkout…' : `Upgrade to ${plan.name}`}
    </button>
  );
}

const MAX_APK = Math.max(...plans.map((p) => p.apkPerDay));

const Icon = {
  models: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9z" />
      <path d="M19 15l.8 1.9 1.9.8-1.9.8L19 20.4l-.8-1.9-1.9-.8 1.9-.8z" />
    </svg>
  ),
  apk: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="6" y="2.5" width="12" height="19" rx="2.5" />
      <path d="M12 7v6m-2.5-2.5L12 13l2.5-2.5M10 18h4" />
    </svg>
  ),
  out: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5M12 7v5l3 2" />
    </svg>
  ),
  badge: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3l2.4 1.8 3-.2.9 2.9 2.4 1.8-1 2.8 1 2.8-2.4 1.8-.9 2.9-3-.2L12 21l-2.4-1.8-3 .2-.9-2.9-2.4-1.8 1-2.8-1-2.8 2.4-1.8.9-2.9 3 .2z" />
    </svg>
  ),
};

function Tile({ icon, label, children, wide = false }: { icon: JSX.Element; label: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className={`spec ${wide ? 'spec--wide' : ''}`}>
      <span className="spec-label">
        {icon}
        {label}
      </span>
      {children}
    </div>
  );
}

/** What each plan includes, as small visual tiles instead of a checklist. */
function PlanSpecs({ plan }: { plan: Plan }) {
  const dots = 10;
  const filled = Math.max(1, Math.round((plan.apkPerDay / MAX_APK) * dots));
  const paid = plan.monthly > 0;
  return (
    <div className="specs">
      <Tile icon={Icon.models} label="Models" wide>
        <div className="spec-chips">
          {plan.models.startsWith('Fast') ? (
            <span className="spec-chip">Fast model</span>
          ) : (
            <span className="spec-chip spec-chip--on">All models</span>
          )}
          {plan.models.includes('strongest') && <span className="spec-chip spec-chip--max">Strongest first</span>}
        </div>
      </Tile>

      <Tile icon={Icon.apk} label="Build APK" wide>
        <div className="spec-value">
          <strong>{plan.apkPerDay}</strong>
          <span>a day</span>
        </div>
        <span className="spec-dots" aria-hidden="true">
          {Array.from({ length: dots }, (_, i) => (
            <i key={i} className={i < filled ? 'on' : ''} />
          ))}
        </span>
      </Tile>

      <Tile icon={Icon.out} label="Credits run out">
        <span className={`spec-status ${paid ? 'spec-status--go' : 'spec-status--pause'}`}>
          <i aria-hidden="true" />
          {paid ? 'Keeps going' : 'Pauses'}
        </span>
        <span className="spec-note">{paid ? 'fast model (50/day)' : 'until next month'}</span>
      </Tile>

      <Tile icon={Icon.badge} label="Your apps">
        {plan.badge ? (
          <span className="spec-madewith">
            <i aria-hidden="true" />
            Made with Atomvs
          </span>
        ) : (
          <span className="spec-chip spec-chip--on">Clean, no badge</span>
        )}
        <span className="spec-note">{plan.badge ? 'badge shown' : 'your brand only'}</span>
      </Tile>
    </div>
  );
}

/** The three plans side by side, each wearing its planet, plus the one-time credit pack. */
export function PlanCards() {
  const [busyItem, setBusyItem] = useState<BillingItem | null>(null);
  const busyRef = useRef<BillingItem | null>(null);
  const [error, setError] = useState<{ message: string; code?: string } | null>(null);

  // Reset loading state if the browser restores this page via bfcache after Back from Stripe.
  useEffect(() => {
    const onPageShow = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      busyRef.current = null;
      setBusyItem(null);
    };
    window.addEventListener('pageshow', onPageShow);
    return () => window.removeEventListener('pageshow', onPageShow);
  }, []);

  const startCheckout = async (item: BillingItem) => {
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
        window.location.assign(`/account/billing?buy=${encodeURIComponent(item)}`);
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
      try {
        window.sessionStorage.setItem(
          CHECKOUT_SNAPSHOT_KEY,
          JSON.stringify({ plan: '', creditsRemaining: null, item, ts: Date.now() })
        );
      } catch {
        // Ignore storage errors (private browsing, quota).
      }
      window.location.assign(body.url);
    } catch {
      setError({ message: 'Could not reach Atomvs. Check your connection and try again.' });
      busyRef.current = null;
      setBusyItem(null);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {error && (
        <div role="alert" className="rounded-2xl border border-red-500/30 bg-red-500/10 px-5 py-3.5 text-sm text-red-200">
          <p>{error.message}</p>
          {error.code === 'EMAIL_NOT_VERIFIED' && (
            <p className="mt-1">
              Please verify your email address in the Atomvs app, then check your{' '}
              <Link href="/account" className="underline underline-offset-4 hover:text-white">account page</Link>.
            </p>
          )}
        </div>
      )}

      <div className="plan-grid motion-keep">
        {plans.map((plan, i) => (
          <div key={plan.id} data-reveal style={{ transitionDelay: `${i * 110}ms` }} className="plan-slot">
            <article className={`plan-card ${plan.highlight ? `plan-card--${plan.highlight}` : ''}`}>
              <div className="plan-inner glass">
                <span className={`plan-planet plan-planet--${plan.planet}`} aria-hidden="true" />
                <header className="flex flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <h3 className="plan-name">{plan.name}</h3>
                    {plan.highlight === 'popular' && <span className="plan-tag">Most popular</span>}
                    {plan.highlight === 'max' && <span className="plan-tag plan-tag--max">Max power</span>}
                  </div>
                  <p className="plan-tagline">{plan.tagline}</p>
                </header>

                <Price plan={plan} />

                <div className="plan-credits">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="plan-credits-num">{fmt(plan.credits)} credits</span>
                    <span className="plan-credits-apps">≈ {plan.apps} / month</span>
                  </div>
                  {plan.welcomeCredits ? (
                    <p className="text-xs text-muted">+ {fmt(plan.welcomeCredits)} welcome credits (valid 14 days)</p>
                  ) : null}
                  <span className="plan-meter" aria-hidden="true">
                    <span style={{ '--fill': meter(plan.credits) } as React.CSSProperties} />
                  </span>
                </div>

                <PlanSpecs plan={plan} />

                <div className="mt-auto flex flex-col gap-2">
                  <Cta plan={plan} busyItem={busyItem} onCheckout={(item) => void startCheckout(item)} />
                </div>
              </div>
            </article>
          </div>
        ))}
      </div>

      <section className="pack-row glass" data-reveal aria-labelledby="credit-pack-title">
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h3 id="credit-pack-title" className="font-display text-xl font-medium text-white">Need extra credits?</h3>
            <span className="spec-chip spec-chip--on">{fmt(creditPack.credits)} credits · ${creditPack.price} one-time</span>
          </div>
          <p className="text-sm text-muted">
            {creditPack.validity}. {creditPack.note} Unused pack credits are never reset by your monthly plan.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void startCheckout(creditPack.id)}
          disabled={busyItem !== null}
          className="plan-cta plan-cta--ghost press whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busyItem === creditPack.id ? 'Opening checkout…' : `Buy ${fmt(creditPack.credits)} credits`}
        </button>
      </section>

      <p className="text-xs text-faint">
        Prices are in USD and exclude applicable taxes (calculated at checkout). Monthly plan credits reset each billing cycle and do not roll over.
      </p>
    </div>
  );
}

/** Every detail, row by row. */
export function PlanCompare() {
  const rows: { label: string; cell: (p: Plan) => React.ReactNode }[] = [
    { label: 'Price', cell: (p) => (p.monthly === 0 ? '$0' : `$${p.monthly} / month`) },
    {
      label: 'Credits each month',
      cell: (p) => (p.welcomeCredits ? `${fmt(p.credits)} (+ ${fmt(p.welcomeCredits)} welcome)` : fmt(p.credits)),
    },
    { label: 'Roughly', cell: (p) => p.apps },
    { label: 'Tab completions', cell: (p) => p.tabCompletions },
    { label: 'Models', cell: (p) => p.models },
    { label: 'Build APK', cell: (p) => `${p.apkPerDay} a day` },
    { label: 'Credit packs', cell: () => `$${creditPack.price} / ${fmt(creditPack.credits)} credits` },
    { label: 'When credits run out', cell: (p) => p.whenOut },
    { label: '“Made with Atomvs” badge', cell: (p) => (p.badge ? 'Shown' : <span className="inline-flex"><Check on={false} /><span className="sr-only">Removed</span></span>) },
  ];
  return (
    <div className="compare glass">
      <table>
        <thead>
          <tr>
            <th scope="col"><span className="sr-only">Feature</span></th>
            {plans.map((p) => (
              <th key={p.id} scope="col" className={p.highlight === 'popular' ? 'is-popular' : ''}>
                <span className={`compare-planet plan-planet--${p.planet}`} aria-hidden="true" />
                {p.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label}>
              <th scope="row">{r.label}</th>
              {plans.map((p) => (
                <td key={p.id} className={p.highlight === 'popular' ? 'is-popular' : ''}>{r.cell(p)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

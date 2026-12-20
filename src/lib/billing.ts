export type BillingItem = 'pro' | 'pro_plus' | 'credits_500';
export type PlanId = 'free' | 'pro' | 'pro_plus';

export interface AccountBillingLike {
  tier?: string;
  plan?: string;
  creditsRemaining?: number;
  monthlyCredits?: number;
  creditsGranted?: number;
  creditsResetAt?: string;
  billingStatus?: string;
  billingPeriodEnd?: string | null;
  cancelAtPeriodEnd?: boolean;
}

export interface CreditMeterStats {
  remaining: number;
  total: number;
  remainingPct: number;
  usedPct: number;
  cancelLabel: string | null;
  resetLabel: string | null;
  isPastDue: boolean;
}

export interface CheckoutSnapshot {
  plan: string;
  creditsRemaining: number | null;
  item: BillingItem;
  ts: number;
}

export const CHECKOUT_SNAPSHOT_KEY = 'atomvs_checkout_snapshot';
export const CHECKOUT_SNAPSHOT_TTL_MS = 30 * 60 * 1000;
const MAX_STRIPE_URL_LENGTH = 2048;

const BILLING_ITEMS = new Set<string>(['pro', 'pro_plus', 'credits_500']);

export function isBillingItem(value: unknown): value is BillingItem {
  return typeof value === 'string' && BILLING_ITEMS.has(value);
}

/** Strict allowlist for hosted Stripe URLs returned by the backend. */
export function isSafeStripeUrl(url: unknown, kind: 'checkout' | 'portal'): url is string {
  if (typeof url !== 'string' || url.length === 0 || url.length > MAX_STRIPE_URL_LENGTH) {
    return false;
  }
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.port) {
    return false;
  }
  if (kind === 'portal') {
    return parsed.hostname === 'billing.stripe.com';
  }
  return parsed.hostname === 'checkout.stripe.com' || parsed.hostname === 'billing.stripe.com';
}

export interface RequestOriginHeaders {
  origin?: string | null;
  secFetchSite?: string | null;
  forwardedProto?: string | null;
  forwardedHost?: string | null;
  host?: string | null;
}

/**
 * Defense-in-depth CSRF check alongside httpOnly + SameSite=Lax cookies.
 * Compares Origin against proxy-forwarded host/proto so Vercel production, preview URLs, and localhost all work.
 */
export function isSameOriginRequest(headers: RequestOriginHeaders): boolean {
  const secFetchSite = headers.secFetchSite?.trim().toLowerCase();
  if (secFetchSite && secFetchSite !== 'same-origin' && secFetchSite !== 'none') {
    return false;
  }
  if (headers.origin === null || headers.origin === undefined) {
    return true;
  }
  const origin = headers.origin.trim();
  if (!origin || origin === 'null') {
    return false;
  }
  const effectiveHost = headers.forwardedHost?.split(',')[0]?.trim() || headers.host?.trim() || '';
  if (!effectiveHost) {
    return false;
  }
  const forwardedProto = headers.forwardedProto?.split(',')[0]?.trim().toLowerCase();
  let proto: string;
  if (forwardedProto === 'http' || forwardedProto === 'https') {
    proto = forwardedProto;
  } else if (forwardedProto) {
    return false;
  } else {
    proto = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(effectiveHost) ? 'http' : 'https';
  }
  return origin.toLowerCase() === `${proto}://${effectiveHost.toLowerCase()}`;
}

export function normalizePlanId(planOrTier?: string): PlanId {
  const value = (planOrTier || 'free').toString().trim();
  if (/^pro[\s_+-]*(plus|\+)$|^pro\+$/i.test(value)) return 'pro_plus';
  if (/^pro$/i.test(value)) return 'pro';
  return 'free';
}

export function formatPlanName(account: Pick<AccountBillingLike, 'tier' | 'plan'>): 'Free' | 'Pro' | 'Pro+' {
  const id = normalizePlanId(account.tier || account.plan);
  if (id === 'pro_plus') return 'Pro+';
  if (id === 'pro') return 'Pro';
  return 'Free';
}

export function formatPlanLabel(account: Pick<AccountBillingLike, 'tier' | 'plan'>): 'FREE' | 'PRO' | 'PRO+' {
  return formatPlanName(account).toUpperCase() as 'FREE' | 'PRO' | 'PRO+';
}

export function formatPlanWithPrice(account: Pick<AccountBillingLike, 'tier' | 'plan'>): string {
  const id = normalizePlanId(account.tier || account.plan);
  if (id === 'pro_plus') return 'Pro+ ($50/mo)';
  if (id === 'pro') return 'Pro ($25/mo)';
  return 'Free ($0/mo)';
}

export function isFreePlan(account: Pick<AccountBillingLike, 'tier' | 'plan'>): boolean {
  return normalizePlanId(account.tier || account.plan) === 'free';
}

export function formatShortDate(iso?: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatBillingItemLabel(item: BillingItem): string {
  if (item === 'pro') return 'Pro ($25/mo)';
  if (item === 'pro_plus') return 'Pro+ ($50/mo)';
  return '500 credits ($5 one-time)';
}

export function formatBillingStatus(status?: string): string {
  switch (status) {
    case 'active':
      return 'Active';
    case 'trialing':
      return 'Trialing';
    case 'past_due':
      return 'Past due';
    case 'unpaid':
      return 'Payment required';
    case 'paused':
      return 'Paused';
    case 'canceled':
      return 'Canceled';
    default:
      return 'Inactive';
  }
}

export function creditMeterStats(account: AccountBillingLike): CreditMeterStats {
  const remaining = Math.max(0, Math.round(typeof account.creditsRemaining === 'number' && Number.isFinite(account.creditsRemaining) ? account.creditsRemaining : 0));
  const granted = typeof account.creditsGranted === 'number' && Number.isFinite(account.creditsGranted) && account.creditsGranted > 0
    ? Math.round(account.creditsGranted)
    : 0;
  const monthly = typeof account.monthlyCredits === 'number' && Number.isFinite(account.monthlyCredits) && account.monthlyCredits > 0
    ? Math.round(account.monthlyCredits)
    : 0;
  const total = Math.max(remaining, granted || monthly || 100);
  const remainingPct = Math.min(100, Math.max(0, Math.round((remaining / total) * 100)));
  const usedPct = Math.min(100, Math.max(0, Math.round(((total - remaining) / total) * 100)));

  const periodEndFormatted = formatShortDate(account.billingPeriodEnd);
  const cancelLabel = account.cancelAtPeriodEnd && periodEndFormatted
    ? `${formatPlanName(account)} until ${periodEndFormatted}`
    : null;

  const resetFormatted = formatShortDate(account.creditsResetAt);
  const resetLabel = cancelLabel
    ? null
    : resetFormatted
      ? `Resets ${resetFormatted}`
      : 'Monthly credits';

  const isPastDue = account.billingStatus === 'past_due' || account.billingStatus === 'unpaid';

  return { remaining, total, remainingPct, usedPct, cancelLabel, resetLabel, isPastDue };
}

export function parseCheckoutSnapshot(raw: string | null, now = Date.now()): CheckoutSnapshot | null {
  if (!raw) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== 'object') return null;
  const obj = parsed as Record<string, unknown>;
  if (!isBillingItem(obj.item)) return null;
  if (typeof obj.plan !== 'string') return null;
  if (typeof obj.ts !== 'number' || !Number.isFinite(obj.ts)) return null;
  if (now < obj.ts || now - obj.ts > CHECKOUT_SNAPSHOT_TTL_MS) return null;
  const creditsRemaining = typeof obj.creditsRemaining === 'number' && Number.isFinite(obj.creditsRemaining)
    ? obj.creditsRemaining
    : null;
  return { plan: obj.plan, creditsRemaining, item: obj.item, ts: obj.ts };
}

export function isAccountUpdatedSinceSnapshot(
  snapshot: CheckoutSnapshot,
  account: Pick<AccountBillingLike, 'plan' | 'tier' | 'creditsRemaining'>
): boolean {
  if (snapshot.plan && normalizePlanId(account.tier || account.plan) !== normalizePlanId(snapshot.plan)) {
    return true;
  }
  if (snapshot.creditsRemaining !== null && typeof account.creditsRemaining === 'number' && Number.isFinite(account.creditsRemaining)) {
    if (Math.round(account.creditsRemaining) !== Math.round(snapshot.creditsRemaining)) {
      return true;
    }
  }
  return false;
}

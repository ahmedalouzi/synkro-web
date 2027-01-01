/** What can be bought. The same names as the server's (apps/server/src/billing-router.ts in the Synkro repo). */
export const BILLING_ITEMS = ['pro', 'pro_plus', 'credits_500'] as const;
export type BillingItem = (typeof BILLING_ITEMS)[number];

export const isBillingItem = (v: unknown): v is BillingItem => BILLING_ITEMS.includes(v as BillingItem);

/** Only Stripe's own pages: the address comes from our server, and this is the last look before the browser goes there. */
export function isStripePage(url: unknown): url is string {
  if (typeof url !== 'string') return false;
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && !u.username && !u.port && ['checkout.stripe.com', 'billing.stripe.com'].includes(u.hostname);
  } catch {
    return false;
  }
}

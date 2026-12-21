import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CHECKOUT_SNAPSHOT_TTL_MS,
  creditMeterStats,
  formatBillingStatus,
  formatPlanLabel,
  formatPlanName,
  formatPlanWithPrice,
  isAccountUpdatedSinceSnapshot,
  isBillingItem,
  isFreePlan,
  isSameOriginRequest,
  isSafeStripeUrl,
  normalizePlanId,
  parseCheckoutSnapshot,
} from './billing';
import { creditPack, plans } from './config';

test('isBillingItem accepts only the three server-defined items', () => {
  assert.equal(isBillingItem('pro'), true);
  assert.equal(isBillingItem('pro_plus'), true);
  assert.equal(isBillingItem('credits_500'), true);
  assert.equal(isBillingItem('free'), false);
  assert.equal(isBillingItem('price_123'), false);
  assert.equal(isBillingItem('PRO'), false);
  assert.equal(isBillingItem(null), false);
  assert.equal(isBillingItem(undefined), false);
  assert.equal(isBillingItem({ item: 'pro' }), false);
});

test('isSafeStripeUrl strictly allowlists hosted Stripe domains', () => {
  assert.equal(isSafeStripeUrl('https://checkout.stripe.com/c/pay/cs_test_123', 'checkout'), true);
  assert.equal(isSafeStripeUrl('https://billing.stripe.com/p/session/bps_123', 'checkout'), true);
  assert.equal(isSafeStripeUrl('https://billing.stripe.com/p/session/bps_123', 'portal'), true);

  // Portal must never accept checkout host.
  assert.equal(isSafeStripeUrl('https://checkout.stripe.com/c/pay/cs_test_123', 'portal'), false);

  // Spoofing, non-HTTPS, credentials, custom ports, and oversized URLs.
  assert.equal(isSafeStripeUrl('http://checkout.stripe.com/c/pay/cs_test_123', 'checkout'), false);
  assert.equal(isSafeStripeUrl('https://checkout.stripe.com.evil.com/pay', 'checkout'), false);
  assert.equal(isSafeStripeUrl('https://user:pass@checkout.stripe.com/pay', 'checkout'), false);
  assert.equal(isSafeStripeUrl('https://checkout.stripe.com:8443/pay', 'checkout'), false);
  assert.equal(isSafeStripeUrl('javascript:alert(1)', 'checkout'), false);
  assert.equal(isSafeStripeUrl('https://checkout.stripe.com/' + 'a'.repeat(2050), 'checkout'), false);
  assert.equal(isSafeStripeUrl('', 'checkout'), false);
  assert.equal(isSafeStripeUrl(123, 'checkout'), false);
});

test('isSameOriginRequest enforces CSRF defense-in-depth across prod, preview, and localhost', () => {
  assert.equal(
    isSameOriginRequest({ origin: 'https://www.atomvs.com', host: 'www.atomvs.com', forwardedProto: 'https', secFetchSite: 'same-origin' }),
    true
  );
  assert.equal(
    isSameOriginRequest({ origin: 'https://synkro-web-abc.vercel.app', forwardedHost: 'synkro-web-abc.vercel.app, internal', forwardedProto: 'https, http' }),
    true
  );
  assert.equal(
    isSameOriginRequest({ origin: 'http://localhost:3000', host: 'localhost:3000' }),
    true
  );
  assert.equal(
    isSameOriginRequest({ origin: 'http://[::1]:3000', host: '[::1]:3000' }),
    true
  );
  assert.equal(
    isSameOriginRequest({ origin: 'HTTPS://WWW.ATOMVS.COM', host: 'WWW.ATOMVS.COM', forwardedProto: 'HTTPS', secFetchSite: 'none' }),
    true
  );
  // Non-browser caller without Origin and without cross-site header.
  assert.equal(isSameOriginRequest({ host: 'www.atomvs.com' }), true);

  // Rejects cross-site, sibling-subdomain same-site, null origin, and mismatches.
  assert.equal(isSameOriginRequest({ secFetchSite: 'cross-site', origin: 'https://www.atomvs.com', host: 'www.atomvs.com' }), false);
  assert.equal(isSameOriginRequest({ secFetchSite: 'same-site', origin: 'https://www.atomvs.com', host: 'www.atomvs.com' }), false);
  assert.equal(isSameOriginRequest({ origin: 'null', host: 'www.atomvs.com' }), false);
  assert.equal(isSameOriginRequest({ origin: 'https://evil.example', host: 'www.atomvs.com', forwardedProto: 'https' }), false);
  assert.equal(isSameOriginRequest({ origin: 'http://www.atomvs.com', host: 'www.atomvs.com', forwardedProto: 'https' }), false);
  assert.equal(isSameOriginRequest({ origin: 'https://www.atomvs.com' }), false);
  assert.equal(isSameOriginRequest({ origin: 'https://www.atomvs.com', host: 'www.atomvs.com', forwardedProto: 'ftp' }), false);
});

test('plan formatting helpers handle all server plan strings cleanly', () => {
  assert.equal(normalizePlanId('pro_plus'), 'pro_plus');
  assert.equal(normalizePlanId('pro-plus'), 'pro_plus');
  assert.equal(normalizePlanId('PRO+'), 'pro_plus');
  assert.equal(normalizePlanId('pro'), 'pro');
  assert.equal(normalizePlanId('free'), 'free');
  assert.equal(normalizePlanId(undefined), 'free');

  assert.equal(formatPlanName({ tier: 'pro_plus' }), 'Pro+');
  assert.equal(formatPlanLabel({ tier: 'pro_plus' }), 'PRO+');
  assert.equal(formatPlanWithPrice({ tier: 'pro_plus' }), 'Pro+ ($50/mo)');
  assert.equal(formatPlanWithPrice({ plan: 'pro' }), 'Pro ($25/mo)');
  assert.equal(formatPlanWithPrice({ plan: 'free' }), 'Free ($0/mo)');
  assert.equal(isFreePlan({ plan: 'free' }), true);
  assert.equal(isFreePlan({ tier: 'pro' }), false);

  assert.equal(formatBillingStatus('active'), 'Active');
  assert.equal(formatBillingStatus('past_due'), 'Past due');
  assert.equal(formatBillingStatus('unpaid'), 'Payment required');
  assert.equal(formatBillingStatus('canceled'), 'Canceled');
  assert.equal(formatBillingStatus(undefined), 'Inactive');
});

test('creditMeterStats handles unverified 0/0, welcome credits, active Pro, and cancelAtPeriodEnd', () => {
  const unverified = creditMeterStats({ plan: 'free', creditsRemaining: 0, creditsGranted: 0, monthlyCredits: 0 });
  assert.equal(unverified.remaining, 0);
  assert.equal(unverified.total, 100);
  assert.equal(unverified.remainingPct, 0);
  assert.equal(Number.isNaN(unverified.remainingPct), false);
  assert.equal(unverified.cancelLabel, null);
  assert.equal(unverified.isPastDue, false);

  const welcomeFree = creditMeterStats({
    plan: 'free',
    creditsRemaining: 250,
    creditsGranted: 350,
    monthlyCredits: 100,
    creditsResetAt: '2027-01-01T00:00:00Z',
  });
  assert.equal(welcomeFree.remaining, 250);
  assert.equal(welcomeFree.total, 350);
  assert.equal(welcomeFree.remainingPct, 71);
  assert.equal(welcomeFree.resetLabel, 'Resets Jan 1, 2027');

  const cancelingProPlus = creditMeterStats({
    tier: 'pro_plus',
    creditsRemaining: 8000,
    creditsGranted: 12000,
    creditsResetAt: '2027-01-08T00:00:00Z',
    billingPeriodEnd: '2027-01-08T00:00:00Z',
    cancelAtPeriodEnd: true,
    billingStatus: 'active',
  });
  assert.equal(cancelingProPlus.cancelLabel, 'Pro+ until Jan 8, 2027');
  assert.equal(cancelingProPlus.resetLabel, null);

  const pastDue = creditMeterStats({ tier: 'pro', creditsRemaining: 100, creditsGranted: 5000, billingStatus: 'past_due' });
  assert.equal(pastDue.isPastDue, true);

  const unpaid = creditMeterStats({ tier: 'pro', creditsRemaining: 100, creditsGranted: 5000, billingStatus: 'unpaid' });
  assert.equal(unpaid.isPastDue, true);

  // Never displays remaining > total if creditsGranted is absent while pack/welcome credits exist.
  const overflow = creditMeterStats({ plan: 'free', creditsRemaining: 600, monthlyCredits: 100 });
  assert.equal(overflow.remaining, 600);
  assert.equal(overflow.total, 600);
  assert.equal(overflow.remainingPct, 100);
});

test('checkout snapshot parsing and change detection enforce TTL and ignore empty plan baselines', () => {
  const now = 1_700_000_000_000;
  const raw = JSON.stringify({ plan: 'free', creditsRemaining: 100, item: 'pro', ts: now - 5_000 });
  const snap = parseCheckoutSnapshot(raw, now);
  assert.ok(snap);
  assert.equal(isAccountUpdatedSinceSnapshot(snap, { plan: 'free', creditsRemaining: 100 }), false);
  assert.equal(isAccountUpdatedSinceSnapshot(snap, { plan: 'pro', creditsRemaining: 100 }), true);
  assert.equal(isAccountUpdatedSinceSnapshot(snap, { plan: 'free', creditsRemaining: 600 }), true);

  // Empty plan + null credits (e.g. from /pricing when account wasn't fetched) never false-positives.
  const emptySnap = parseCheckoutSnapshot(JSON.stringify({ plan: '', creditsRemaining: null, item: 'pro', ts: now }), now);
  assert.ok(emptySnap);
  assert.equal(isAccountUpdatedSinceSnapshot(emptySnap, { plan: 'free', creditsRemaining: 100 }), false);

  // Expired snapshot rejected.
  const expiredRaw = JSON.stringify({ plan: 'free', creditsRemaining: 100, item: 'pro', ts: now - CHECKOUT_SNAPSHOT_TTL_MS - 1 });
  assert.equal(parseCheckoutSnapshot(expiredRaw, now), null);
  assert.equal(parseCheckoutSnapshot('not json', now), null);
  assert.equal(parseCheckoutSnapshot(JSON.stringify({ plan: 'free', creditsRemaining: 100, item: 'invalid', ts: now }), now), null);
});

test('pricing config matches server PLAN_POLICIES and STRIPE.md', () => {
  const byId = Object.fromEntries(plans.map((p) => [p.id, p]));
  assert.equal(byId.free.monthly, 0);
  assert.equal(byId.free.credits, 100);
  assert.equal(byId.free.welcomeCredits, 250);
  assert.equal(byId.free.apkPerDay, 3);
  assert.equal(byId.pro.monthly, 25);
  assert.equal(byId.pro.credits, 5000);
  assert.equal(byId.pro.apkPerDay, 10);
  assert.equal(byId.pro_plus.monthly, 50);
  assert.equal(byId.pro_plus.credits, 12000);
  assert.equal(byId.pro_plus.apkPerDay, 20);
  assert.equal(creditPack.id, 'credits_500');
  assert.equal(creditPack.price, 5);
  assert.equal(creditPack.credits, 500);
});

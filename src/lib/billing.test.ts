import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isBillingItem, isStripePage } from './billing';

test('only what the server sells', () => {
  assert.ok(['pro', 'pro_plus', 'credits_500'].every(isBillingItem));
  assert.ok(![undefined, '', 'free', 'price_123', ['pro']].some(isBillingItem));
});

test('the browser only goes to Stripe', () => {
  assert.ok(isStripePage('https://checkout.stripe.com/c/pay/cs_test_1#x'));
  assert.ok(isStripePage('https://billing.stripe.com/p/session/1'));
  for (const url of ['http://checkout.stripe.com/x', 'https://checkout.stripe.com.evil.io/', 'https://a@checkout.stripe.com/', 'https://checkout.stripe.com:8443/', 'javascript:alert(1)', '', null])
    assert.ok(!isStripePage(url), String(url));
});

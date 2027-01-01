import { NextResponse } from 'next/server';
import { isBillingItem, isStripePage } from '@/lib/billing';
import { ApiError, callSignedIn } from '@/lib/session';

/** Opens Stripe's payment page for the signed-in account. Card details are only ever typed there. */
export async function POST(request: Request) {
  const item = (await request.json().catch(() => null))?.item;
  if (!isBillingItem(item)) return NextResponse.json({ message: 'Choose a plan.' }, { status: 400 });
  return stripePage(() => callSignedIn('/v1/billing/checkout', { method: 'POST', body: JSON.stringify({ item }) }));
}

async function stripePage(open: () => Promise<{ url?: unknown } | null>) {
  try {
    const answer = await open();
    if (!answer) return NextResponse.json({ message: 'Sign in first.' }, { status: 401 });
    if (!isStripePage(answer.url)) throw new Error('Not a Stripe page');
    return NextResponse.json({ url: answer.url });
  } catch (err) {
    const status = err instanceof ApiError ? err.status : 500;
    const message = status === 403 ? 'Confirm your email first: open Account and enter the code we sent you.'
      : status === 503 && err instanceof ApiError ? err.message
      : status === 429 ? 'Too many tries. Wait a minute and try again.'
      : 'The payment page could not be opened. You were not charged. Try again.';
    return NextResponse.json({ message }, { status });
  }
}

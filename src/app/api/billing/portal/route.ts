import { NextResponse } from 'next/server';
import { isStripePage } from '@/lib/billing';
import { callSignedIn } from '@/lib/session';

/** Opens Stripe's page where the signed-in customer changes the card, switches plan, cancels and gets invoices. */
export async function POST() {
  try {
    const answer = await callSignedIn('/v1/billing/portal', { method: 'POST' });
    if (!answer) return NextResponse.json({ message: 'Sign in first.' }, { status: 401 });
    if (!isStripePage(answer.url)) throw new Error('Not a Stripe page');
    return NextResponse.json({ url: answer.url });
  } catch {
    return NextResponse.json({ message: 'The billing page could not be opened. Try again.' }, { status: 502 });
  }
}

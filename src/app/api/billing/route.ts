import { NextResponse } from 'next/server';
import { call, getAccount } from '@/lib/session';

export const dynamic = 'force-dynamic';

/** Whether this visitor can pay, and what they have: everybody once payments are on, only the testers while Stripe is in test mode. */
export async function GET() {
  const account = await getAccount().catch(() => null);
  if (account) return NextResponse.json({ open: account.payments === true, plan: account.tier || account.plan || 'free' });
  const health = await call('/health').catch(() => null);
  return NextResponse.json({ open: health?.billing === 'on', plan: null });
}

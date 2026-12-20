import { NextResponse } from 'next/server';
import { isBillingItem, isSameOriginRequest } from '@/lib/billing';
import { ApiError, createCheckoutSession } from '@/lib/session';

export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store' };

export async function POST(request: Request) {
  const allowed = isSameOriginRequest({
    origin: request.headers.get('origin'),
    secFetchSite: request.headers.get('sec-fetch-site'),
    forwardedProto: request.headers.get('x-forwarded-proto'),
    forwardedHost: request.headers.get('x-forwarded-host'),
    host: request.headers.get('host'),
  });
  if (!allowed) {
    return NextResponse.json({ message: 'Cross-origin request rejected.' }, { status: 403, headers: NO_STORE });
  }

  let body: Record<string, unknown> | null = null;
  try {
    const parsed: unknown = await request.json();
    body = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null;
  } catch {
    return NextResponse.json({ message: 'Invalid request body.' }, { status: 400, headers: NO_STORE });
  }

  if (!isBillingItem(body?.item)) {
    return NextResponse.json({ message: 'Invalid billing item.' }, { status: 400, headers: NO_STORE });
  }

  try {
    const result = await createCheckoutSession(body.item);
    return NextResponse.json(result, { headers: NO_STORE });
  } catch (err) {
    const status = err instanceof ApiError ? err.status : 500;
    const message = err instanceof Error ? err.message : 'Could not start checkout.';
    const code = err instanceof ApiError ? err.code : undefined;
    return NextResponse.json({ message, ...(code ? { code } : {}) }, { status, headers: NO_STORE });
  }
}

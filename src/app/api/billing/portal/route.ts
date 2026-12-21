import { NextResponse } from 'next/server';
import { isSameOriginRequest } from '@/lib/billing';
import { ApiError, createPortalSession } from '@/lib/session';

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

  try {
    const result = await createPortalSession();
    return NextResponse.json(result, { headers: NO_STORE });
  } catch (err) {
    const status = err instanceof ApiError ? err.status : 500;
    const message = err instanceof Error ? err.message : 'Could not open billing portal.';
    const code = err instanceof ApiError ? err.code : undefined;
    return NextResponse.json({ message, ...(code ? { code } : {}) }, { status, headers: NO_STORE });
  }
}

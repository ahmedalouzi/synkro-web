import { NextResponse } from 'next/server';
import { hasSession } from '@/lib/session';

export const dynamic = 'force-dynamic';

/** Whether this browser is signed in, for the header. Only looks at the cookie: no call to the server on every page. */
export function GET() {
  return NextResponse.json({ signedIn: hasSession() }, { headers: { 'Cache-Control': 'no-store' } });
}

import { randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { readDesktopRequest } from '@/lib/desktop-login';
import { API } from '@/lib/session';

export const dynamic = 'force-dynamic';

/** Google or GitHub sign-in: remembers this browser (nonce) and the desktop app that waits, then goes to the provider. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const params = Object.fromEntries(url.searchParams);
  const provider = params.provider === 'github' ? 'github' : 'google';
  const nonce = randomBytes(24).toString('base64url');
  cookies().set('atomvs_login', JSON.stringify({ nonce, desktop: readDesktopRequest(params) }), {
    httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/api/auth', maxAge: 600,
  });
  const back = `${url.origin}/api/auth/callback?n=${nonce}`;
  return NextResponse.redirect(`${API}/v1/auth/oauth/${provider}/start?client_return_url=${encodeURIComponent(back)}`);
}

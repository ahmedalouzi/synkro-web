import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import type { DesktopRequest } from '@/lib/desktop-login';
import { signDesktopIn } from '@/lib/desktop-session';
import { call, setSession } from '@/lib/session';

export const dynamic = 'force-dynamic';

/** Back from Google or GitHub with a one-time code. Only the browser that started the sign-in (the nonce) may finish it. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const jar = cookies();
  let started: { nonce?: string; desktop?: DesktopRequest | null } = {};
  try {
    started = JSON.parse(jar.get('atomvs_login')?.value ?? '{}');
  } catch {
    // An unreadable cookie is the same as none.
  }
  jar.set('atomvs_login', '', { path: '/api/auth', maxAge: 0 });

  const { desktop } = started;
  const fail = (reason: 'expired' | 'provider') => {
    const back = new URLSearchParams(desktop ? { port: String(desktop.port), state: desktop.state, challenge: desktop.challenge } : {});
    back.set('failed', reason);
    return NextResponse.redirect(`${url.origin}/login?${back}`);
  };
  const code = url.searchParams.get('code');
  if (!started.nonce || started.nonce !== url.searchParams.get('n')) return fail('expired');
  if (!code) return fail('provider');
  try {
    const session = await call('/v1/auth/oauth/exchange', { method: 'POST', body: JSON.stringify({ code }) }) as { sessionToken?: string; refreshToken?: string };
    if (!session.sessionToken) return fail('expired');
    setSession({ sessionToken: session.sessionToken, refreshToken: session.refreshToken });
    return NextResponse.redirect(desktop ? await signDesktopIn(desktop) : `${url.origin}/account`);
  } catch {
    return fail('expired');
  }
}

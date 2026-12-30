import { NextResponse } from 'next/server';
import { readDesktopRequest } from '@/lib/desktop-login';
import { signDesktopIn } from '@/lib/desktop-session';
import { ApiError } from '@/lib/session';

/** "Continue" on /login: the address that opens the desktop app signed in. */
export async function POST(request: Request) {
  const desktop = readDesktopRequest((await request.json().catch(() => null)) ?? {});
  if (!desktop) return NextResponse.json({ message: 'Start again from the Atomvs app.' }, { status: 400 });
  try {
    return NextResponse.json({ url: await signDesktopIn(desktop) });
  } catch (err) {
    const known = err instanceof ApiError;
    return NextResponse.json({ message: known ? err.message : 'Sign-in failed.' }, { status: known ? err.status : 500 });
  }
}

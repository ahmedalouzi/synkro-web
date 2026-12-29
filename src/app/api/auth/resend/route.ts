import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { ApiError, call } from '@/lib/session';

/** Sends the sign-up email again (the server allows one a minute). */
export async function POST() {
  const token = cookies().get('synkro_session')?.value;
  if (!token) return NextResponse.json({ message: 'Sign in first.' }, { status: 401 });

  try {
    await call('/v1/auth/resend-verification', { method: 'POST', token, body: JSON.stringify({}) });
    return NextResponse.json({ ok: true });
  } catch (err) {
    const known = err instanceof ApiError;
    return NextResponse.json({ message: known ? err.message : 'Something went wrong. Try again.' }, { status: known ? err.status : 500 });
  }
}

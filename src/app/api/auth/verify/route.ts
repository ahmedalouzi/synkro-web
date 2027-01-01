import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { ApiError, call } from '@/lib/session';

/** The six digits from the sign-up email. */
export async function POST(request: Request) {
  const token = cookies().get('synkro_session')?.value;
  if (!token) return NextResponse.json({ message: 'Sign in first.' }, { status: 401 });
  const body = await request.json().catch(() => null);
  const code = typeof body?.code === 'string' ? body.code.trim() : '';
  if (!/^\d{6}$/.test(code)) return NextResponse.json({ message: 'Enter the 6 digits from the email.' }, { status: 400 });
  try {
    await call('/v1/auth/verify-email', { method: 'POST', token, body: JSON.stringify({ code }) });
    return NextResponse.json({ ok: true });
  } catch (err) {
    const known = err instanceof ApiError;
    return NextResponse.json({ message: known ? err.message : 'Something went wrong. Try again.' }, { status: known ? err.status : 500 });
  }
}

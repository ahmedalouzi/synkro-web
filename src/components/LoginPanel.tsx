'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { DesktopRequest } from '@/lib/desktop-login';
import { AuthCard, SignInForm, VerifyEmail, authButton, authPrimary, postAuth } from './SignInForm';
import { useAccount } from './useAccount';

/** /login: signs in on the website, and hands the sign-in to the desktop app when it opened this page. */
export function LoginPanel({ desktop, mode, notice }: { desktop: DesktopRequest | null; mode: 'signin' | 'signup'; notice?: string }) {
  const router = useRouter();
  const { state, reload, signOut } = useAccount();
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState(notice ?? '');

  const signedIn = state.status === 'signed-in' ? state.account : null;
  const unverified = signedIn?.emailVerified === false;
  useEffect(() => {
    if (signedIn && !unverified && !desktop) router.replace('/account');
  }, [signedIn, unverified, desktop, router]);

  const finish = async () => {
    if (!desktop) return router.replace('/account');
    setOpening(true);
    setError('');
    try {
      const { url } = await postAuth('/api/auth/desktop', desktop && { ...desktop, port: String(desktop.port) });
      window.location.assign(String(url));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
      setOpening(false);
      await reload();
    }
  };

  if (state.status === 'loading' || (signedIn && !desktop && !unverified)) return <p className="text-center text-sm text-muted">Loading…</p>;
  if (state.status === 'error') {
    return (
      <AuthCard title="Atomvs can't be reached" lead={state.message}>
        <button type="button" className={authButton} onClick={() => void reload()}>Try again</button>
      </AuthCard>
    );
  }
  if (signedIn && unverified) return <VerifyEmail email={signedIn.email} onVerified={() => void finish()} onOther={() => void signOut()} />;
  if (signedIn) {
    return (
      <AuthCard title="Open Atomvs on this computer" lead={<>You are signed in as <span className="text-ink">{signedIn.email}</span>.</>} error={error}>
        <div className="flex flex-col gap-3">
          <button type="button" className={authPrimary} disabled={opening} onClick={() => void finish()}>{opening ? 'Opening…' : 'Continue to the app'}</button>
          <button type="button" className={authButton} disabled={opening} onClick={() => void signOut()}>Use another account</button>
        </div>
        <p className="text-center text-xs leading-relaxed text-faint">Only continue if you just pressed Sign in in the Atomvs app.</p>
      </AuthCard>
    );
  }
  return <SignInForm desktop={desktop} initialMode={mode} notice={error} onSignedIn={() => void finish()} />;
}

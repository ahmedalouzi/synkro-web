'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { SIGNED_IN_EVENT } from './useAccount';

/** "Sign in", or "Account" for who is signed in. Follows a sign-in or sign-out on the page without a reload. */
export function useSignedIn(): boolean {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    let told = false;
    const onChange = (e: Event) => { told = true; setSignedIn((e as CustomEvent<boolean>).detail); };
    window.addEventListener(SIGNED_IN_EVENT, onChange);
    fetch('/api/auth/session', { cache: 'no-store' }).then((r) => r.json()).then((b) => { if (!told) setSignedIn(b?.signedIn === true); }).catch(() => undefined);
    return () => window.removeEventListener(SIGNED_IN_EVENT, onChange);
  }, []);
  return signedIn;
}

export function AccountLink({ className }: { className?: string }) {
  return <Link href="/account" className={className}>{useSignedIn() ? 'Account' : 'Sign in'}</Link>;
}

'use client';

import { useEffect, useState } from 'react';
import type { DesktopRequest } from '@/lib/desktop-login';
import { AtomvsLogo } from './Logos';

export const authButton = 'press flex h-11 w-full items-center justify-center gap-2.5 rounded-full border border-line-strong bg-white/[.03] px-5 text-sm font-medium text-ink transition-colors hover:bg-white/[.08] disabled:opacity-60';
export const authPrimary = 'press flex h-11 w-full items-center justify-center rounded-full bg-white px-5 text-sm font-semibold text-[#0b0b12] transition-opacity hover:opacity-90 disabled:opacity-60';
const field = 'h-11 w-full rounded-full border border-line-strong bg-white/[.03] px-5 text-sm text-ink outline-none placeholder:text-faint focus:border-accent';
const textLink = 'text-ink underline underline-offset-4';

/** Posts JSON to the site's own API; throws the message to show. */
export async function postAuth(path: string, body: unknown = {}): Promise<Record<string, unknown>> {
  const res = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    .catch(() => { throw new Error('Could not reach Atomvs. Check your connection and try again.'); });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.message || 'Something went wrong. Try again.');
  return data;
}

export function AuthCard({ title, lead, error, children }: { title: string; lead?: React.ReactNode; error?: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-[360px] flex-col gap-7">
      <div className="flex flex-col items-center gap-3 text-center">
        <AtomvsLogo size={44} />
        <h1 className="font-display text-[1.55rem] font-semibold leading-tight">{title}</h1>
        {lead && <p className="text-sm leading-relaxed text-muted">{lead}</p>}
      </div>
      {error && <p role="alert" className="text-center text-sm leading-relaxed text-red-300">{error}</p>}
      {children}
    </div>
  );
}

const GoogleIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#4285F4" d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.57-5.17 3.57-8.82Z" />
    <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.88-3c-1.08.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.95H1.27v3.1A12 12 0 0 0 12 24Z" />
    <path fill="#FBBC05" d="M5.27 14.29a7.2 7.2 0 0 1 0-4.58v-3.1H1.27a12 12 0 0 0 0 10.78l4-3.1Z" />
    <path fill="#EA4335" d="M12 4.76c1.76 0 3.35.61 4.6 1.8l3.44-3.44A11.97 11.97 0 0 0 12 0 12 12 0 0 0 1.27 6.61l4 3.1C6.22 6.87 8.87 4.76 12 4.76Z" />
  </svg>
);

const GitHubIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.11.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.7 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.43-2.7 5.4-5.26 5.69.41.36.78 1.06.78 2.14v3.17c0 .31.21.68.8.56A11.5 11.5 0 0 0 12 .5Z" />
  </svg>
);

const MailIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="m4 7 8 6 8-6" />
  </svg>
);

/** The code from the sign-up email. */
export function VerifyEmail({ email, onVerified, onOther }: { email: string; onVerified: () => void; onOther: () => void }) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [wait, setWait] = useState(60);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthCard title="Check your email" lead={<>Enter the 6-digit code we sent to <span className="text-ink">{email}</span>.</>} error={error}>
      <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); void run(async () => { await postAuth('/api/auth/verify', { code }); onVerified(); }); }}>
        <input id="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required autoFocus aria-label="6-digit code" placeholder="000000"
          value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} disabled={busy} className={`${field} text-center font-mono text-lg tracking-[.35em]`} />
        <button type="submit" className={authPrimary} disabled={busy || code.length !== 6}>{busy ? 'Please wait…' : 'Verify'}</button>
      </form>
      <div className="flex justify-center gap-6 text-sm text-muted">
        <button type="button" disabled={busy || wait > 0} className="disabled:no-underline underline underline-offset-4" onClick={() => void run(async () => { await postAuth('/api/auth/resend'); setWait(60); })}>
          {wait > 0 ? `Send again in ${wait}s` : 'Send again'}
        </button>
        <button type="button" className="underline underline-offset-4" onClick={onOther}>Use another email</button>
      </div>
    </AuthCard>
  );
}

/**
 * Sign in or create an account: the same account as the desktop app. `desktop`: the app that waits for this sign-in;
 * Google and GitHub leave the page, so it travels with them.
 */
export function SignInForm({ onSignedIn, desktop, initialMode = 'signin', notice }: {
  onSignedIn: () => void;
  desktop?: DesktopRequest | null;
  initialMode?: 'signin' | 'signup';
  notice?: string;
}) {
  const [mode, setMode] = useState(initialMode);
  const [withEmail, setWithEmail] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(notice ?? '');
  const signUp = mode === 'signup';
  const verb = signUp ? 'Sign up' : 'Log in';

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await postAuth('/api/auth/signin', { email, password, mode });
      setPassword('');
      const account = await fetch('/api/account', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null));
      if (account?.emailVerified === false) setVerifying(true);
      else onSignedIn();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setBusy(false);
    }
  };

  const providerHref = (provider: 'google' | 'github') =>
    `/api/auth/start?${new URLSearchParams({ provider, ...(desktop ? { port: String(desktop.port), state: desktop.state, challenge: desktop.challenge } : {}) })}`;

  if (verifying) return <VerifyEmail email={email} onVerified={onSignedIn} onOther={() => { setVerifying(false); setPassword(''); }} />;

  return (
    <AuthCard
      title={signUp ? 'Create your Atomvs account' : 'Log in to Atomvs'}
      lead={signUp ? <>By signing up, you agree to the <a href="/terms" className={textLink}>Terms</a> and <a href="/privacy" className={textLink}>Privacy Policy</a>.</> : undefined}
      error={error}
    >
      <div className="flex flex-col gap-3">
        <a href={providerHref('google')} className={authButton}><GoogleIcon />{verb} with Google</a>
        <a href={providerHref('github')} className={authButton}><GitHubIcon />{verb} with GitHub</a>
        {withEmail ? (
          <form onSubmit={submit} className="mt-3 flex flex-col gap-3 border-t border-line pt-6">
            <input id="email" type="email" required autoFocus autoComplete="email" aria-label="Email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} disabled={busy} className={field} />
            <input id="password" type="password" required minLength={8} autoComplete={signUp ? 'new-password' : 'current-password'} aria-label="Password" placeholder={signUp ? 'Password (8 or more characters)' : 'Password'} value={password} onChange={(e) => setPassword(e.target.value)} disabled={busy} className={field} />
            <button type="submit" disabled={busy} className={authPrimary}>{busy ? 'Please wait…' : verb}</button>
          </form>
        ) : (
          <button type="button" className={authButton} onClick={() => setWithEmail(true)}><MailIcon />{verb} with email</button>
        )}
      </div>
      <p className="text-center text-sm text-muted">
        {signUp ? 'Already have an account?' : "Don't have an account?"}{' '}
        <button type="button" className={textLink} onClick={() => { setMode(signUp ? 'signin' : 'signup'); setError(''); }}>{signUp ? 'Log in' : 'Sign up'}</button>
      </p>
    </AuthCard>
  );
}

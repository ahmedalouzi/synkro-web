import type { Metadata } from 'next';
import { LoginPanel } from '@/components/LoginPanel';
import { readDesktopRequest } from '@/lib/desktop-login';

export const metadata: Metadata = { title: 'Log in', robots: { index: false } };

const FAILED: Record<string, string> = {
  expired: 'That sign-in expired. Try again.',
  provider: 'The sign-in was not completed. Try again.',
};

export default function LoginPage({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }) {
  return (
    <div className="login-page grid min-h-[calc(100vh-4rem)] place-items-center px-5 py-12">
      <LoginPanel desktop={readDesktopRequest(searchParams)} mode={searchParams.mode === 'signup' ? 'signup' : 'signin'} notice={FAILED[String(searchParams.failed)]} />
    </div>
  );
}

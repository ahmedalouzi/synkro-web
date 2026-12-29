import type { Metadata } from 'next';
import { AuthCard } from '@/components/SignInForm';

export const metadata: Metadata = { title: 'Signed in', robots: { index: false } };

/** Where the desktop app sends the browser at the end of a sign-in. */
export default function LoginDonePage({ searchParams }: { searchParams: { failed?: string } }) {
  return (
    <div className="login-page grid min-h-[calc(100vh-4rem)] place-items-center px-5 py-12">
      {searchParams.failed
        ? <AuthCard title="The app could not sign in" lead="Go back to Atomvs and press Sign in again."><span /></AuthCard>
        : <AuthCard title="You're signed in" lead="Go back to the Atomvs app. You can close this tab."><span /></AuthCard>}
    </div>
  );
}

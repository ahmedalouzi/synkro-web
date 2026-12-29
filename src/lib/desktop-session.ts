import { cookies } from 'next/headers';
import { desktopReturnUrl, type DesktopRequest } from './desktop-login';
import { ApiError, call, getAccount } from './session';

/** The address that signs the waiting desktop app in as the user signed in here. Route Handlers only (refreshes cookies). */
export async function signDesktopIn(request: DesktopRequest): Promise<string> {
  const account = await getAccount(); // also refreshes an expired session
  const token = cookies().get('synkro_session')?.value;
  if (!account || !token) throw new ApiError('Sign in first.', 401);
  const { code } = await call('/v1/auth/oauth/desktop-code', {
    method: 'POST',
    token,
    body: JSON.stringify({ codeChallenge: request.challenge }),
  }) as { code?: unknown };
  if (typeof code !== 'string') throw new ApiError('The server did not return a sign-in code.', 502);
  return desktopReturnUrl(request, code);
}

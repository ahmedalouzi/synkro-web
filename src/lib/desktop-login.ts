/**
 * The desktop app's sign-in (apps/desktop/src/main/services/web-login-service.ts in the synkro repo): it opens
 * /login?mode&port&state&challenge and listens on 127.0.0.1:port. Once the user is signed in here, the site sends the
 * browser back there with a one-time code that only the app holding the secret behind `challenge` can use.
 */
export interface DesktopRequest {
  port: number;
  state: string;
  challenge: string;
}

type Params = Record<string, string | string[] | undefined>;

/** The app's request, or null when the page was opened as a normal page or something in it is off. */
export function readDesktopRequest(params: Params): DesktopRequest | null {
  const { port, state, challenge } = params;
  if (typeof port !== 'string' || !/^\d{4,5}$/.test(port) || Number(port) < 1024 || Number(port) > 65535) return null;
  if (typeof state !== 'string' || !/^[A-Za-z0-9_-]{16,128}$/.test(state)) return null;
  if (typeof challenge !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(challenge)) return null;
  return { port: Number(port), state, challenge };
}

/** Always this computer: the host is fixed, only the port comes from the request. */
export function desktopReturnUrl(request: DesktopRequest, code: string): string {
  return `http://127.0.0.1:${request.port}/callback?${new URLSearchParams({ code, state: request.state })}`;
}

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { desktopReturnUrl, readDesktopRequest } from './desktop-login';

const ok = { port: '54321', state: 's'.repeat(32), challenge: 'c'.repeat(43) };

test('reads the desktop request', () => {
  assert.deepEqual(readDesktopRequest(ok), { port: 54321, state: ok.state, challenge: ok.challenge });
});

test('a normal visit or a bad request is not a desktop sign-in', () => {
  assert.equal(readDesktopRequest({}), null);
  for (const bad of [{ port: '80' }, { port: '70000' }, { port: '54321@evil.com' }, { port: ['1', '2'] }, { state: 'short' }, { state: 'x&y'.repeat(9) }, { challenge: 'c' }]) {
    assert.equal(readDesktopRequest({ ...ok, ...bad }), null, JSON.stringify(bad));
  }
});

test('the code only ever goes to this computer', () => {
  const url = new URL(desktopReturnUrl(readDesktopRequest(ok)!, 'a&b=c'));
  assert.equal(url.origin, 'http://127.0.0.1:54321');
  assert.equal(url.pathname, '/callback');
  assert.equal(url.searchParams.get('code'), 'a&b=c');
  assert.equal(url.searchParams.get('state'), ok.state);
});

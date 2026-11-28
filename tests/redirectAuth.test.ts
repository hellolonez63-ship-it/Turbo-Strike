import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RedirectAuthSession, googleAuthErrorMessage, type RedirectAuthAdapter, type RedirectIdentity } from '../src/game/redirectAuth';

const tick = () => new Promise<void>((resolve) => setImmediate(resolve));
const user = { id: 'test-user' };
function fixture() {
  const callbacks = new Set<(u: typeof user | null) => void>();
  let marker = false, restores = 0, starts = 0, stops = 0;
  const writes: boolean[] = [];
  const adapter: RedirectAuthAdapter<typeof user> = {
    async restore() { restores++; return null; },
    async start() { starts++; },
    watch(callback) { callbacks.add(callback); callback(user); return () => { stops++; callbacks.delete(callback); }; },
    async signOut() { callbacks.forEach((fn) => fn(null)); },
    isEmbedded: () => false,
    readAttempt: () => marker,
    writeAttempt(pending) { marker = pending; writes.push(pending); },
  };
  const session = new RedirectAuthSession(adapter);
  const successes: Array<[typeof user, string]> = [], errors: unknown[] = [];
  let failures = 0;
  const subscribe = () => session.subscribe((u, token) => successes.push([u, token]), () => failures++, (error) => errors.push(error));
  return { adapter, session, successes, errors, writes, subscribe,
    get failures() { return failures; }, get restores() { return restores; },
    get starts() { return starts; }, get stops() { return stops; } };
}

test('persisted Firebase user without a Drive token stays disconnected', async () => {
  const f = fixture();
  const stop = f.subscribe();
  await tick();
  assert.equal(f.failures, 1);
  assert.equal(f.successes.length, 0);
  assert.equal(f.session.getAccessToken(), null);
  stop(); assert.equal(f.stops, 1);
});

test('redirect restores token before user observation, then logout clears it', async () => {
  const f = fixture();
  f.adapter.restore = async () => ({ user, accessToken: 'memory-only-token' });
  const stop = f.subscribe();
  await tick();
  assert.deepEqual(f.successes, [[user, 'memory-only-token']]);
  assert.equal(f.session.getAccessToken(), 'memory-only-token');
  assert.deepEqual(f.writes, [false]); // No token is handed to storage.
  await f.session.signOut();
  assert.equal(f.session.getAccessToken(), null);
  assert.equal(f.failures, 1);
  stop();
});

test('repeated subscriptions share one redirect result', async () => {
  const f = fixture();
  const a = f.subscribe(), b = f.subscribe();
  await tick();
  assert.equal(f.restores, 1);
  assert.equal(f.failures, 2);
  a(); b();
  assert.equal(f.stops, 2);
});

test('unmount before restoration cannot update UI or attach an auth listener', async () => {
  const f = fixture();
  let resolve!: (result: RedirectIdentity<typeof user>) => void;
  f.adapter.restore = () => new Promise((done) => { resolve = done; });
  const stop = f.subscribe(); stop();
  resolve({ user, accessToken: 'token' });
  await tick();
  assert.equal(f.successes.length, 0);
  assert.equal(f.failures, 0);
  assert.equal(f.errors.length, 0);
  assert.equal(f.stops, 0);
});

test('blocked cross-site return is reported instead of silently showing signed in', async () => {
  const f = fixture();
  f.adapter.writeAttempt(true);
  f.subscribe(); await tick();
  assert.equal(f.failures, 1);
  assert.equal(f.errors.length, 1);
  assert.match(String(f.errors[0]), /cross-site sign-in storage/);
  assert.equal(f.writes.at(-1), false);
});

test('missing OAuth credential and SDK errors are surfaced', async () => {
  for (const result of ['missing', 'sdk-error']) {
    const f = fixture();
    f.adapter.restore = async () => {
      if (result === 'sdk-error') throw Object.assign(new Error('unauthorized'), { code: 'auth/unauthorized-domain' });
      return { user, accessToken: '' };
    };
    f.subscribe(); await tick();
    assert.equal(f.errors.length, 1);
    assert.equal(f.successes.length, 0);
    assert.equal(f.session.getAccessToken(), null);
    assert.equal(f.writes.at(-1), false);
  }
});

test('sign-in uses same-tab adapter and stores only an attempt marker', async () => {
  const f = fixture();
  await f.session.signIn();
  assert.equal(f.starts, 1);
  assert.deepEqual(f.writes, [true]);
  assert.equal(f.session.getAccessToken(), null);
});

test('embedded preview offers standalone-tab guidance without starting Google', async () => {
  const f = fixture(); f.adapter.isEmbedded = () => true;
  await assert.rejects(f.session.signIn(), /Open the game in a new tab/);
  assert.equal(f.starts, 0);
  assert.deepEqual(f.writes, []);
});

test('failed redirect clears the marker and allows another attempt', async () => {
  const f = fixture();
  f.adapter.start = async () => { throw new Error('network blocked'); };
  await assert.rejects(f.session.signIn(), /network blocked/);
  assert.deepEqual(f.writes, [true, false]);
  f.adapter.start = async () => {};
  await f.session.signIn();
  assert.deepEqual(f.writes, [true, false, true]);
});

test('duplicate clicks do not start concurrent navigations', async () => {
  const f = fixture();
  let resolve!: () => void, starts = 0;
  f.adapter.start = () => { starts++; return new Promise((done) => { resolve = done; }); };
  const first = f.session.signIn();
  await f.session.signIn();
  assert.equal(starts, 1);
  resolve(); await first;
});

test('signing out during restoration prevents token resurrection', async () => {
  const f = fixture();
  let resolve!: (result: RedirectIdentity<typeof user>) => void;
  f.adapter.restore = () => new Promise((done) => { resolve = done; });
  const stop = f.subscribe();
  await f.session.signOut();
  resolve({ user, accessToken: 'stale-token' }); await tick();
  assert.equal(f.session.getAccessToken(), null);
  assert.equal(f.successes.length, 0);
  stop();
});

test('configuration and network errors are actionable', () => {
  assert.match(googleAuthErrorMessage({ code: 'auth/unauthorized-domain' }), /authorized domains/);
  assert.match(googleAuthErrorMessage({ code: 'auth/operation-not-allowed' }), /enable the Google sign-in provider/);
  assert.match(googleAuthErrorMessage({ code: 'auth/web-storage-unsupported' }), /site storage/);
  assert.match(googleAuthErrorMessage({ code: 'auth/network-request-failed' }), /network restrictions/);
  assert.equal(googleAuthErrorMessage(new Error('custom error')), 'custom error');
});

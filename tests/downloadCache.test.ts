import assert from 'node:assert/strict';
import test from 'node:test';
import { DownloadCache } from '../src/game/downloadCache';

const bytes = (n: number, value = 7) => new Uint8Array(n).fill(value).buffer;

test('downloads coalesce, cached bytes are isolated from consumers and the loader', async () => {
  const cache = new DownloadCache(12, 8);
  let calls = 0;
  const original = bytes(4);
  const load = async () => { calls++; return original; };
  const [a, b] = await Promise.all([cache.get('public:ball', load), cache.get('public:ball', load)]);
  assert.equal(calls, 1);
  assert.notEqual(a, b);
  new Uint8Array(a).fill(1);
  new Uint8Array(original).fill(2);
  assert.deepEqual([...new Uint8Array(b)], [7, 7, 7, 7]);
  assert.deepEqual([...new Uint8Array(await cache.get('public:ball', load))], [7, 7, 7, 7]);
  assert.equal(calls, 1);
});

test('LRU downloads stay under the byte budget and oversized files are not retained', async () => {
  const cache = new DownloadCache(8, 4);
  let a = 0, b = 0, big = 0;
  const loadA = async () => { a++; return bytes(4); };
  const loadB = async () => { b++; return bytes(4); };
  await cache.get('a', loadA);
  await cache.get('b', loadB);
  await cache.get('a', loadA); // b is now least recently used
  await cache.get('c', async () => bytes(4));
  assert.equal(cache.byteLength, 8);
  await cache.get('a', loadA);
  await cache.get('b', loadB);
  assert.equal(a, 1);
  assert.equal(b, 2);
  const loadBig = async () => { big++; return bytes(5); };
  await cache.get('big', loadBig);
  await cache.get('big', loadBig);
  assert.equal(big, 2);
  assert.ok(cache.byteLength <= 8);
});

test('cache expiration, auth scopes and failed-download retries remain independent', async () => {
  let now = 0, calls = 0;
  const cache = new DownloadCache(16, 4, 10, () => now);
  const load = async () => { calls++; return bytes(4); };
  await cache.get('public:ball', load);
  await cache.get('token-a:ball', load);
  await cache.get('token-b:ball', load);
  assert.equal(calls, 3);
  now = 11;
  await cache.get('public:ball', load);
  assert.equal(calls, 4);
  assert.equal(cache.byteLength, 4);
  await assert.rejects(cache.get('retry', async () => { throw new Error('offline'); }), /offline/);
  await cache.get('retry', load);
  assert.equal(calls, 5);
});

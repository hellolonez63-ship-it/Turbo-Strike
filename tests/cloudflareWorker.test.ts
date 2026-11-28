import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import worker, { type WorkerEnv } from '../server/cloudflareWorker';

const env: WorkerEnv = { ASSETS: { async fetch() { throw new Error('API must not fall through to static assets'); } } };
const folder = ({ request }: { request: Request }) => worker.fetch(request, env);
const file = folder;
const missing = () => worker.fetch(new Request('https://game.workers.dev/api/unknown'), env);
import { PublicDriveClient } from '../src/game/publicDriveClient';

const root = 'folder_fixture_12345', model = 'model_fixture_12345';
const req = (action: string, query = '', method = 'GET') => ({ request: new Request(`https://game.workers.dev/api/public-drive/${action}${query}`, { method }) });
const bytes = new Uint8Array([0x67, 0x6c, 0x54, 0x46, 0, 255, 10]);
async function mockFetch(run: () => Promise<void>, upstream: typeof fetch) {
  const original = globalThis.fetch;
  globalThis.fetch = upstream;
  try { await run(); } finally { globalThis.fetch = original; }
}

test('Worker folder/file entrypoints reject invalid requests locally without starting Express', async () => {
  await mockFetch(async () => {
    for (const handler of [folder, file]) {
      assert.equal((await handler(req('folder'))).status, 400);
      assert.equal((await handler(req('file', '?id=../../no'))).status, 400);
      const method = await handler(req('file', `?id=${model}`, 'POST'));
      assert.equal(method.status, 405); assert.equal(method.headers.get('allow'), 'GET');
    }
  }, async () => { throw new Error('Invalid requests must not call upstream'); });
});

test('Worker folder entrypoint lists public models and carries resource keys without API keys', async () => {
  await mockFetch(async () => {
    const response = await folder(req('folder', `?id=${root}&resourcekey=fixture-key`));
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { files: [{ id: model, name: 'Ball & Friends.glb', mimeType: 'model/gltf-binary' }] });
  }, async (input) => {
    const url = new URL(String(input)); assert.equal(url.hostname, 'drive.google.com');
    assert.equal(url.searchParams.get('resourcekey'), 'fixture-key'); assert.equal(url.searchParams.has('key'), false);
    return new Response(`<div class="flip-entry" id="entry-${model}"><a href="https://drive.google.com/file/d/${model}"><div class="flip-entry-title">Ball &amp; Friends.glb</div></a></div>`);
  });
});

test('Worker file entrypoint streams binary with security headers and no Netlify adapter cap', async () => {
  await mockFetch(async () => {
    const response = await file(req('file', `?id=${model}`));
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('content-type'), 'model/gltf-binary');
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.match(response.headers.get('content-security-policy')!, /sandbox/);
    // Synthetic length proves the old 19 MiB Netlify adapter is not in this path.
    assert.equal(response.headers.get('content-length'), String(21 * 1024 * 1024));
    assert.deepEqual(new Uint8Array(await response.arrayBuffer()), bytes);
  }, async () => new Response(bytes, { headers: { 'Content-Type': 'model/gltf-binary', 'Content-Length': String(21 * 1024 * 1024) } }));
});

test('Worker catch-all returns JSON 404 rather than a successful HTML game shell', async () => {
  const response = await missing(); assert.equal(response.status, 404);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.match(response.headers.get('content-type')!, /application\/json/);
  assert.equal((await response.json()).code, 'API_NOT_FOUND');
});

test('Worker errors preserve Google access failures instead of misreporting a missing function', async () => {
  await mockFetch(async () => {
    const response = await file(req('file', `?id=${model}`)); assert.equal(response.status, 403);
    assert.equal((await response.json()).code, 'DRIVE_ACCESS_REQUIRED');
  }, async () => new Response(null, { status: 403 }));
});

test('Worker routes invoke functions only for APIs, leaving game/assets on static hosting', async () => {
  const config = JSON.parse(await readFile(new URL('../wrangler.jsonc', import.meta.url), 'utf8'));
  assert.equal(config.pages_build_output_dir, undefined);
  assert.equal(config.name, 'turbo-strike');
  assert.equal(config.main, 'server/cloudflareWorker.ts');
  assert.equal(config.compatibility_date, '2026-11-28');
  assert.equal(config.assets.directory, './dist');
  assert.equal(config.assets.binding, 'ASSETS');
  assert.equal(config.assets.not_found_handling, 'single-page-application');
  assert.deepEqual(config.assets.run_worker_first, ['/api', '/api/*']);
  for (const path of ['../server/publicDrive.ts', '../server/publicDriveHandlers.ts']) {
    const source = await readFile(new URL(path, import.meta.url), 'utf8');
    assert.doesNotMatch(source, /\bBuffer\b|from ['"]node:/);
  }
});

test('browser client uses same-origin Worker URLs, and missing-backend guidance names Cloudflare', async () => {
  const urls: string[] = [];
  const client = new PublicDriveClient('', async (input) => {
    urls.push(String(input));
    return String(input).includes('/folder?')
      ? new Response('{"files":[]}', { headers: { 'Content-Type': 'application/json' } })
      : new Response(bytes);
  });
  await client.listFolder(root); await client.downloadFile(model);
  assert.ok(urls.every((url) => url.startsWith('/api/public-drive/')));
  const missingClient = new PublicDriveClient('', async () => new Response('<html>SPA</html>', { headers: { 'Content-Type': 'text/html' } }));
  await assert.rejects(missingClient.listFolder(root), /Cloudflare Worker backend/);
});

test('Cloudflare uses a synchronized npm lockfile, not a stale auto-detected Bun lockfile', async () => {
  const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
  const lock = JSON.parse(await readFile(new URL('../package-lock.json', import.meta.url), 'utf8'));
  assert.match(pkg.packageManager, /^npm@/);
  assert.equal(pkg.version, lock.version);
  for (const section of ['dependencies', 'devDependencies']) {
    assert.deepEqual(lock.packages[''][section], pkg[section]);
  }
  for (const name of ['bun.lock', 'bun.lockb', 'yarn.lock', 'pnpm-lock.yaml']) {
    await assert.rejects(readFile(new URL(`../${name}`, import.meta.url)), { code: 'ENOENT' });
  }
});

test('npm lockfile contains every declared optional dependency across platforms', async () => {
  const lock = JSON.parse(await readFile(new URL('../package-lock.json', import.meta.url), 'utf8'));
  const missing: string[] = [];
  for (const [parentPath, parent] of Object.entries(lock.packages) as Array<[string, any]>) {
    for (const [name, version] of Object.entries(parent.optionalDependencies ?? {}) as Array<[string, string]>) {
      let directory = parentPath;
      let found: any;
      while (true) {
        found = lock.packages[`${directory ? `${directory}/` : ''}node_modules/${name}`];
        if (found || !directory) break;
        const index = directory.lastIndexOf('/node_modules/');
        directory = index >= 0 ? directory.slice(0, index) : '';
      }
      if (!found) missing.push(`${parentPath}: ${name}@${version}`);
      else if (/^\d+\.\d+\.\d+(?:-.*)?$/.test(version)) assert.equal(found.version, version, `${parentPath}: ${name}`);
    }
  }
  assert.deepEqual(missing, [], 'Platform-specific optional packages must not be pruned from the lockfile');
});

test('Worker forwards only non-API requests to the ASSETS binding unchanged', async () => {
  const requests: Request[] = [];
  const assets: WorkerEnv = { ASSETS: { async fetch(request) {
    requests.push(request); return new Response('static game', { headers: { 'Content-Type': 'text/html' } });
  } } };
  for (const path of ['/', '/game/nested', '/assets/game.js', '/api-not-a-route']) {
    const request = new Request(`https://game.workers.dev${path}`);
    assert.equal(await (await worker.fetch(request, assets)).text(), 'static game');
    assert.equal(requests.at(-1), request);
  }
  for (const path of ['/api', '/api/unknown', '/api/public-drive/file/extra']) {
    const response = await worker.fetch(new Request(`https://game.workers.dev${path}`), assets);
    assert.equal(response.status, 404); assert.equal((await response.json()).code, 'API_NOT_FOUND');
  }
  assert.equal(requests.length, 4);
});

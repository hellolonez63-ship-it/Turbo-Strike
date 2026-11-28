import { Miniflare, convertV4MiniflareOptions } from 'miniflare';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const config = JSON.parse(readFileSync('wrangler.jsonc', 'utf8'));
const root = 'folder_fixture_12345', model = 'model_fixture_12345';
const calls = [];
const bytes = new Uint8Array([0x67, 0x6c, 0x54, 0x46, 0, 255, 10]);
const mf = new Miniflare(convertV4MiniflareOptions({ workers: [{
  name: config.name,
  modules: true,
  scriptPath: '.cache/cloudflare/cloudflareWorker.js',
  compatibilityDate: config.compatibility_date,
  assets: {
    routerConfig: { has_user_worker: true },
    directory: config.assets.directory,
    binding: config.assets.binding,
    run_worker_first: config.assets.run_worker_first,
    assetConfig: { not_found_handling: config.assets.not_found_handling },
  },
  outboundService: async (request) => {
    calls.push(request.url);
    const url = new URL(request.url);
    assert.ok(['drive.google.com', 'drive.usercontent.google.com'].includes(url.hostname));
    if (url.pathname.includes('folder')) return new Response(`<div class="flip-entry" id="entry-${model}"><a href="https://drive.google.com/file/d/${model}"><div class="flip-entry-title">Fixture.glb</div></a></div>`);
    return new Response(bytes, { headers: { 'Content-Type': 'model/gltf-binary', 'Content-Length': String(bytes.length) } });
  },
}] }));

try {
  const folder = await mf.dispatchFetch(`https://game.workers.dev/api/public-drive/folder?id=${root}`);
  assert.equal(folder.status, 200);
  assert.equal((await folder.json()).files[0].id, model);
  const file = await mf.dispatchFetch(`https://game.workers.dev/api/public-drive/file?id=${model}`);
  assert.equal(file.status, 200);
  assert.deepEqual(new Uint8Array(await file.arrayBuffer()), bytes);
  assert.equal(calls.length, 2);

  // Browser navigation requests must not turn API failures into SPA HTML.
  for (const pathname of ['/api', '/api/unknown']) {
    const unknown = await mf.dispatchFetch(`https://game.workers.dev${pathname}`, { headers: { 'Sec-Fetch-Mode': 'navigate' } });
    assert.equal(unknown.status, 404);
    assert.equal((await unknown.json()).code, 'API_NOT_FOUND');
  }
  for (const kind of ['file', 'folder']) {
    const invalid = await mf.dispatchFetch(`https://game.workers.dev/api/public-drive/${kind}`, { headers: { 'Sec-Fetch-Mode': 'navigate' } });
    assert.equal(invalid.status, 400);
    assert.equal((await invalid.json()).code, 'INVALID_ID');
  }
  const method = await mf.dispatchFetch(`https://game.workers.dev/api/public-drive/file?id=${model}`, { method: 'POST' });
  assert.equal(method.status, 405);

  for (const pathname of ['/', '/nested/game-route']) {
    const page = await mf.dispatchFetch(`https://game.workers.dev${pathname}`, { headers: { 'Sec-Fetch-Mode': 'navigate' } });
    assert.equal(page.status, 200);
    assert.match(await page.text(), /<div id="root">/);
  }
  const html = readFileSync('dist/index.html', 'utf8');
  const assetPath = html.match(/src="([^"]+\.js)"/)[1];
  const asset = await mf.dispatchFetch(`https://game.workers.dev${assetPath}`);
  assert.equal(asset.status, 200);
  assert.match(asset.headers.get('content-type'), /javascript/);
  assert.ok((await asset.arrayBuffer()).byteLength > 0);
  assert.equal(calls.length, 2, 'Static assets and invalid APIs must not contact Google');
  console.log('PASS: compiled Workers entrypoint, real asset binding/SPA routing, API-first JSON errors, folder parsing and binary streaming. Actual workerd, mocked Google; no Node compatibility flags.');
} finally {
  await mf.dispose();
}

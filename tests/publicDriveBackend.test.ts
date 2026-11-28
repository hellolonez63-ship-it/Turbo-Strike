import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { createPublicDriveHandlers } from '../server/publicDriveHandlers';
import { listPublicDriveFolder, openPublicDriveFile, parseDriveIvdHtml, parseEmbeddedFolderHtml } from '../server/publicDrive';
import netlifyFolder from '../netlify/functions/public-drive-folder';
import netlifyFile from '../netlify/functions/public-drive-file';
import netlifyMissing from '../netlify/functions/api-not-found';
import { PublicDriveClient } from '../src/game/publicDriveClient';

const root = '1f6b8UQS_PsVeE910exIAwy15oEmFJbP4';
const child = '1riaJm2j0k8eIQ_kOWzV45bn1g3k4nFZc';
const model = '1xSeuMRbL_wCMa8KcMDjUIxEZvAv-v6HY';
const folderMime = 'application/vnd.google-apps.folder';
const bytes = new Uint8Array([0x67, 0x6c, 0x54, 0x46, 1, 2, 3, 4]);
const req = (action: string, id = root, method = 'GET') => new Request(`https://game.example/api/public-drive/${action}?id=${id}`, { method });
const embedded = `<div class="flip-entry" id="entry-${child}"><a href="https://drive.google.com/drive/folders/${child}"><div class="flip-entry-title">16 Bit &amp; Friends</div></a></div>`;
const ivd = (id = child, name = '16 Bit', mime = folderMime) => `window['_DRIVE_ivd'] = '${JSON.stringify([[id, [], name, mime]])}';`;
const fixtureServices = () => ({
  listFolder: async () => [{ id: child, name: '16 Bit', mimeType: folderMime }],
  openFile: async () => new Response(bytes, { headers: { 'Content-Type': 'model/gltf-binary', 'Content-Length': String(bytes.length) } }),
});
async function mockFetch<T>(fn: typeof fetch, run: () => Promise<T>): Promise<T> {
  const original = globalThis.fetch;
  globalThis.fetch = fn;
  try { return await run(); } finally { globalThis.fetch = original; }
}

test('shared handlers serve JSON listings and streamed binary bytes without a web server', async () => {
  const handlers = createPublicDriveHandlers(fixtureServices());
  const folder = await handlers.folder(req('folder'));
  assert.equal(folder.status, 200);
  assert.deepEqual(await folder.json(), { files: [{ id: child, name: '16 Bit', mimeType: folderMime }] });
  const file = await handlers.file(req('file', model));
  assert.equal(file.status, 200);
  assert.equal(file.headers.get('content-type'), 'model/gltf-binary');
  assert.equal(file.headers.get('x-content-type-options'), 'nosniff');
  assert.deepEqual(new Uint8Array(await file.arrayBuffer()), bytes);
});

test('handlers reject invalid methods, IDs, and resource keys before calling Google', async () => {
  const handlers = createPublicDriveHandlers({
    listFolder: async () => { throw new Error('Unexpected request'); },
    openFile: async () => { throw new Error('Unexpected request'); },
  });
  for (const handler of [handlers.folder, handlers.file]) {
    assert.equal((await handler(req('folder', root, 'POST'))).status, 405);
    assert.equal((await handler(req('folder', '../bad'))).status, 400);
    assert.equal((await handler(new Request(`https://game.example/api?id=${root}&resourcekey=bad!`))).status, 400);
  }
});

test('backend distinguishes Google 404, permissions, limits, timeouts, and connectivity', async () => {
  for (const [code, status, expected] of [
    ['NOT_FOUND', 404, 'DRIVE_NOT_FOUND'], ['PRIVATE_FOLDER', 403, 'DRIVE_ACCESS_REQUIRED'],
    ['SIGN_IN_REQUIRED', 403, 'DRIVE_ACCESS_REQUIRED'], ['RATE_LIMITED', 429, 'DRIVE_RATE_LIMITED'],
    ['fetch failed', 502, 'DRIVE_UPSTREAM_FAILED'], ['FOLDER_PARSE_FAILED', 502, 'DRIVE_LISTING_UNREADABLE'],
  ] as const) {
    const handlers = createPublicDriveHandlers({ ...fixtureServices(), listFolder: async () => { throw new Error(code); } });
    const response = await handlers.folder(req('folder'));
    assert.equal(response.status, status);
    assert.equal((await response.json()).code, expected);
  }
  const handlers = createPublicDriveHandlers({ ...fixtureServices(), listFolder: async () => { throw new DOMException('timeout', 'TimeoutError'); } });
  assert.equal((await handlers.folder(req('folder'))).status, 504);
});

test('known oversized models return clear 413 JSON and cancel the upstream stream', async () => {
  let cancelled = false;
  const handlers = createPublicDriveHandlers({ ...fixtureServices(), openFile: async () => new Response(new ReadableStream({
    cancel() { cancelled = true; },
  }), { headers: { 'Content-Length': '100' } }) }, 10);
  const response = await handlers.file(req('file', model));
  assert.equal(response.status, 413);
  assert.equal((await response.json()).code, 'MODEL_TOO_LARGE');
  assert.equal(cancelled, true);
});

test('unknown-length model streams enforce the configured size cap too', async () => {
  const handlers = createPublicDriveHandlers({ ...fixtureServices(), openFile: async () => new Response(bytes) }, 4);
  const response = await handlers.file(req('file', model));
  await assert.rejects(response.arrayBuffer(), /streaming response limit/);
});

test('HTML parsers support ball folders and model entries without matching child CSS classes', () => {
  const result = parseEmbeddedFolderHtml(embedded + `<div class="flip-entry-info">ignored</div>`, root);
  assert.deepEqual(result, [{ id: child, name: '16 Bit & Friends', mimeType: folderMime }]);
  assert.deepEqual(parseDriveIvdHtml(ivd(model, '16 Bit.glb', 'model/gltf-binary'), child), [{ id: model, name: '16 Bit.glb', mimeType: 'model/gltf-binary' }]);
});

test('standard folder view is tried when embedded view returns 404; sign-in links alone do not mean private', async () => {
  const urls: string[] = [];
  await mockFetch(async (input, options) => {
    const url = String(input); urls.push(url);
    assert.equal(options?.redirect, 'manual');
    assert.equal(new URL(url).searchParams.get('resourcekey'), 'test-key');
    if (urls.length === 1) return new Response('unavailable', { status: 404 });
    return new Response(`<a href="https://accounts.google.com/ServiceLogin">Sign in</a><script>${ivd()}</script>`);
  }, async () => {
    assert.equal((await listPublicDriveFolder(root, 'test-key'))[0].name, '16 Bit');
    assert.equal(urls.length, 2);
  });
});

test('download streams preserve bytes and carry resource keys', async () => {
  await mockFetch(async (input) => {
    assert.equal(new URL(String(input)).searchParams.get('resourcekey'), 'file-key');
    return new Response(bytes, { headers: { 'Content-Type': 'model/gltf-binary' } });
  }, async () => {
    const response = await openPublicDriveFile(model, 'file-key');
    assert.deepEqual(new Uint8Array(await response.arrayBuffer()), bytes);
  });
});

test('Drive confirmation pages are never returned as model bytes', async () => {
  let calls = 0;
  await mockFetch(async (input) => {
    calls++;
    const url = new URL(String(input));
    if (url.searchParams.get('confirm') === 'approved') return new Response(bytes);
    return new Response(`<html><form action="https://drive.usercontent.google.com/download"><input name="id" value="${model}"><input name="confirm" value="approved"></form></html>`, { headers: { 'Content-Type': 'text/html' } });
  }, async () => {
    assert.deepEqual(new Uint8Array(await (await openPublicDriveFile(model)).arrayBuffer()), bytes);
    assert.equal(calls, 3);
  });
});

test('redirects to non-Google hosts are blocked before any request to that host', async () => {
  const urls: string[] = [];
  await mockFetch(async (input) => {
    const url = String(input); urls.push(url);
    return new Response(null, { status: 302, headers: { Location: 'https://not-google.example/private' } });
  }, async () => {
    await assert.rejects(openPublicDriveFile(model), /DISALLOWED_REDIRECT/);
    assert.ok(urls.every((url) => new URL(url).hostname.endsWith('.google.com')));
  });
});

test('Netlify function entry points work with native Request/Response and never boot Express', async () => {
  await mockFetch(async (input) => {
    const url = new URL(String(input));
    if (url.pathname === '/download') return new Response(bytes, { headers: { 'Content-Type': 'model/gltf-binary' } });
    return new Response(embedded);
  }, async () => {
    const folder = await netlifyFolder(req('folder'));
    assert.equal(folder.status, 200);
    assert.equal((await folder.json()).files[0].id, child);
    const file = await netlifyFile(req('file', model));
    assert.deepEqual(new Uint8Array(await file.arrayBuffer()), bytes);
    const missing = await netlifyMissing();
    assert.equal(missing.status, 404);
    assert.equal((await missing.json()).code, 'API_NOT_FOUND');
  });
});

test('Netlify rewrites put API/functions ahead of SPA routing', async () => {
  const config = await readFile(new URL('../netlify.toml', import.meta.url), 'utf8');
  const folder = config.indexOf('from = "/api/public-drive/folder"');
  const file = config.indexOf('from = "/api/public-drive/file"');
  const api = config.indexOf('from = "/api/*"');
  const spa = config.indexOf('from = "/*"');
  assert.ok(folder >= 0 && file > folder && api > file && spa > api);
  assert.match(config, /functions = "netlify\/functions"/);
});

test('client identifies a missing deployment for both a host 404 and an HTML SPA fallback', async () => {
  for (const status of [200, 404]) {
    const client = new PublicDriveClient('', async () => new Response('<html>Website</html>', { status, headers: { 'Content-Type': 'text/html' } }));
    await assert.rejects(client.listFolder(root), /backend is missing.*Cloudflare Pages Functions/);
    await assert.rejects(client.downloadFile(model), /backend is missing/);
  }
  const drive404 = new PublicDriveClient('', async () => new Response(JSON.stringify({ code: 'DRIVE_NOT_FOUND', error: 'Google Drive could not find this item.' }), { status: 404, headers: { 'Content-Type': 'application/json' } }));
  await assert.rejects(drive404.listFolder(root), /Google Drive could not find this item/);
});

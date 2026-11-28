import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PublicDriveClient } from '../src/game/publicDriveClient';
import { publicDriveClient } from '../src/game/publicDriveClient';
import { pickBallsFromPublicFolder, pickRandomBallFromInventory } from '../src/game/googleDriveBalls';

const root = '1f6b8UQS_PsVeE910exIAwy15oEmFJbP4';
const folder = '1riaJm2j0k8eIQ_kOWzV45bn1g3k4nFZc';
const model = '1xSeuMRbL_wCMa8KcMDjUIxEZvAv-v6HY';
const folderMime = 'application/vnd.google-apps.folder';
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { 'content-type': 'application/json' },
});
const request = (fn: (url: string, init?: RequestInit) => Promise<Response>): typeof fetch =>
  (input, init) => fn(String(input), init);

test('browser API lists all pages, deduplicates files, and preserves resource keys', async () => {
  let calls = 0;
  const client = new PublicDriveClient('test-key', request(async (raw, init) => {
    const url = new URL(raw);
    assert.equal(url.origin, 'https://www.googleapis.com');
    assert.equal(url.searchParams.get('q'), `'${root}' in parents and trashed = false`);
    assert.equal(url.searchParams.get('key'), 'test-key');
    assert.equal(url.searchParams.get('includeItemsFromAllDrives'), 'true');
    assert.equal(new Headers(init?.headers).get('X-Goog-Drive-Resource-Keys'), `${root}/root-key`);
    calls++;
    const file = { id: folder, name: '16 Bit', mimeType: folderMime, resourceKey: 'child-key' };
    return json(calls === 1 ? { files: [file], nextPageToken: 'page-two' } : { files: [file] });
  }));
  const result = await client.listFolder(root, 'root-key');
  assert.equal(result.length, 1);
  assert.equal(result[0].name, '16 Bit');
  assert.equal(result[0].resourceKey, 'child-key');
  assert.equal(calls, 2);
  assert.equal(await client.listFolder(root, 'root-key'), result);
  assert.equal(calls, 2);
});

test('concurrent folder reads are coalesced and failed reads can be retried', async () => {
  let calls = 0;
  const client = new PublicDriveClient('', request(async () => {
    calls++;
    return calls === 1 ? json({ error: 'Server cannot reach Google Drive' }, 502) : json({ files: [] });
  }));
  const a = client.listFolder(root), b = client.listFolder(root);
  assert.equal(a, b);
  await assert.rejects(a, /link may still be valid.*backend is deployed/);
  assert.deepEqual(await client.listFolder(root), []);
  assert.equal(calls, 2);
});

test('a working browser API path never calls the server proxy and downloads real bytes', async () => {
  const client = new PublicDriveClient('test-key', request(async (raw, init) => {
    assert.ok(raw.startsWith('https://www.googleapis.com/drive/v3/files'));
    const url = new URL(raw);
    if (url.searchParams.get('alt') === 'media') {
      assert.ok(url.pathname.endsWith(model));
      assert.equal(new Headers(init?.headers).get('X-Goog-Drive-Resource-Keys'), `${model}/model-key`);
      return new Response(new Uint8Array([0x67, 0x6c, 0x54, 0x46]));
    }
    return json({ files: [{ id: model, name: '16 Bit.glb', mimeType: 'model/gltf-binary', resourceKey: 'model-key' }] });
  }));
  await client.listFolder(folder);
  assert.deepEqual([...new Uint8Array(await client.downloadFile(model))], [0x67, 0x6c, 0x54, 0x46]);
});

test('API quota or configuration failures can fall back to the legacy reader', async () => {
  let calls = 0;
  const client = new PublicDriveClient('test-key', request(async (raw) => {
    calls++;
    if (raw.startsWith('https:')) return json({ error: { errors: [{ reason: 'dailyLimitExceeded' }] } }, 403);
    return json({ files: [{ id: folder, name: '16 Bit', mimeType: folderMime }] });
  }));
  assert.equal((await client.listFolder(root))[0].name, '16 Bit');
  assert.equal(calls, 2);
});

test('disabled Drive API explains configuration without exposing the key', async () => {
  const client = new PublicDriveClient('do-not-log-this-key', request(async (raw) => {
    return raw.startsWith('https:')
      ? json({ error: { errors: [{ reason: 'accessNotConfigured' }] } }, 403)
      : json({ error: 'Server could not reach Google Drive' }, 502);
  }));
  await assert.rejects(client.listFolder(root), (error: Error) => {
    assert.match(error.message, /Enable Google Drive API/);
    assert.match(error.message, /Server could not reach Google Drive/);
    assert.ok(!error.message.includes('do-not-log-this-key'));
    return true;
  });
});

test('downloads also fall back to the proxy when the browser API fails', async () => {
  const urls: string[] = [];
  const client = new PublicDriveClient('test-key', request(async (raw) => {
    urls.push(raw);
    return raw.startsWith('https:') ? json({}, 429) : new Response(new Uint8Array([1, 2, 3]));
  }));
  assert.deepEqual([...new Uint8Array(await client.downloadFile(model))], [1, 2, 3]);
  assert.equal(urls.length, 2);
  assert.ok(urls[1].startsWith('/api/public-drive/file?'));
});

test('repeated pagination tokens fail rather than returning an incomplete catalogue', async () => {
  let apiCalls = 0;
  const client = new PublicDriveClient('test-key', request(async (raw) => {
    if (raw.startsWith('https:')) { apiCalls++; return json({ files: [], nextPageToken: 'same-token' }); }
    return json({ error: 'proxy failed' }, 502);
  }));
  await assert.rejects(client.listFolder(root), /invalid pagination/);
  assert.equal(apiCalls, 2);
});

test('invalid IDs are rejected before any network requests', async () => {
  const client = new PublicDriveClient('test-key', request(async () => { throw new Error('Unexpected network request'); }));
  await assert.rejects(client.listFolder("bad' query"), /Invalid Google Drive folder ID/);
  await assert.rejects(client.downloadFile('../bad'), /Invalid Google Drive file ID/);
});

test('converted_glb / ball folder / GLB structure loads and resamples without OAuth', async () => {
  // Folder and model names/IDs match the structure observed through the Drive connector.
  const listings: Record<string, unknown[]> = {
    [root]: [{ id: folder, name: '16 Bit', mimeType: folderMime, parents: [root] }],
    [folder]: [{ id: model, name: '16 Bit.glb', mimeType: 'model/gltf-binary', parents: [folder] }],
  };
  const client = new PublicDriveClient('test-key', request(async (raw) => {
    const query = new URL(raw).searchParams.get('q')!;
    const parent = query.match(/^'([^']+)' in parents/)?.[1];
    assert.ok(parent && listings[parent]);
    return json({ files: listings[parent!] });
  }));
  const original = publicDriveClient.listFolder;
  publicDriveClient.listFolder = client.listFolder.bind(client);
  try {
    const result = await pickBallsFromPublicFolder(`https://drive.google.com/drive/folders/${root}`, undefined, 30);
    assert.equal(result.balls.length, 1);
    assert.equal(result.balls[0].id, model);
    assert.equal(result.balls[0].ext, 'glb');
    assert.equal(result.balls[0].folderName, '16 Bit');
    assert.equal((await pickRandomBallFromInventory(null, result.inventory))?.id, model);
  } finally { publicDriveClient.listFolder = original; }
});

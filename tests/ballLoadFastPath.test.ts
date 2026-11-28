import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { ArenaEngine } from '../src/game/arenaEngine';

test('complete textured GLBs need one download and no recursive folder scans', async (t) => {
  const map = new THREE.Texture({ width: 1, height: 1 });
  const root = new THREE.Group();
  root.add(new THREE.Mesh(new THREE.SphereGeometry(1), new THREE.MeshStandardMaterial({ map })));
  let parses = 0;
  t.mock.method(GLTFLoader.prototype, 'parseAsync', async () => {
    parses++;
    return { scene: root, scenes: [root] } as GLTF;
  });
  const requests: string[] = [];
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    requests.push(String(url));
    return new Response(new Uint8Array([1, 2, 3, 4]));
  });
  const engine = Object.create(ArenaEngine.prototype) as any;
  const picked = {
    id: 'fast_glb_model_12345', name: 'Ball.glb', folderName: 'Ball', ext: 'glb',
    folderId: 'ball_folder_123456', parentFolderId: 'collection_1234567',
  };
  const built = await engine.buildDriveBallModel(picked);
  assert.equal(built.root, root);
  assert.equal(built.label, 'Ball/Ball.glb');
  assert.equal(parses, 1);
  assert.equal(requests.length, 1);
  assert.ok(requests[0].startsWith('/api/public-drive/file?'));
  // A second build reuses bytes while still producing an independently parsed model.
  await engine.buildDriveBallModel(picked);
  assert.equal(parses, 2);
  assert.equal(requests.length, 1);
});

test('incomplete GLBs still discover textures and reuse the already-parsed scene', async (t) => {
  const root = new THREE.Group();
  const material = new THREE.MeshStandardMaterial();
  root.add(new THREE.Mesh(new THREE.SphereGeometry(1), material));
  let parses = 0;
  t.mock.method(GLTFLoader.prototype, 'parseAsync', async () => {
    parses++;
    return { scene: root, scenes: [root] } as GLTF;
  });
  const requests: string[] = [];
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    requests.push(String(url));
    return String(url).includes('/folder?')
      ? Response.json({ files: [] })
      : new Response(new Uint8Array([1, 2, 3, 4]));
  });
  const engine = Object.create(ArenaEngine.prototype) as any;
  const fallback = new THREE.Texture({ width: 1, height: 1 });
  engine.proBallTextures = { map: fallback };
  await engine.buildDriveBallModel({
    id: 'repair_glb_model_123', name: 'Repair.glb', folderName: 'Repair', ext: 'glb',
    folderId: 'repair_folder_12345', parentFolderId: 'repair_parent_12345',
  });
  assert.equal(parses, 1);
  assert.equal(material.map, fallback);
  assert.equal(requests.filter((url) => url.includes('/folder?')).length, 2);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { GocarBallModelPool, GOCAR_PROCEDURAL_BALL_COUNT } from '../src/game/gocar';
import { ArenaEngine } from '../src/game/arenaEngine';
import { TemplateCache } from '../src/game/templateCache';
import { GOCAR_BALL_R } from '../src/game/types';

// Only procedural canvas painting is mocked; scene graphs and GPU resource events are real Three objects.
Object.assign(globalThis, { document: { createElement: () => ({
  getContext: () => ({ fillRect() {}, beginPath() {}, arc() {}, fill() {},
    createRadialGradient: () => ({ addColorStop() {} }), }),
}) } });
const tick = () => new Promise<void>((resolve) => setImmediate(resolve));
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => { resolve = r; });
  return { promise, resolve };
}
function firstMesh(root: THREE.Object3D): THREE.Mesh {
  let result: THREE.Mesh | undefined;
  root.traverse((o) => { if (!result && (o as THREE.Mesh).isMesh) result = o as THREE.Mesh; });
  return result!;
}

// Exercise private lifecycle methods without starting WebGL, audio, a DOM, or the game loop.
function engineHarness(): any {
  const engine = Object.create(ArenaEngine.prototype);
  Object.assign(engine, {
    scene: new THREE.Scene(), gocarBallModels: new GocarBallModelPool(),
    gocarBallShadowGeometry: new THREE.RingGeometry(1, 2, 22),
    gocarBallShadowMaterials: new Map(), gocarContestants: [],
    gocarDriveTemplates: new TemplateCache(3, (tpl: any) => engine.disposeObject3D(tpl.root, true)),
    gocarDrivePool: [], gocarDriveInventory: [], gocarDriveSeq: 0,
    isSoftwareGl: false, disposed: false, isGocarMode: () => true,
    emitHudSnapshot() {}, callbacks: { onBallStatus() {} },
  });
  return engine;
}

test('all 24 variants recycle visuals and share resources without premature disposal', () => {
  const pool = new GocarBallModelPool();
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  for (let i = 0; i < GOCAR_PROCEDURAL_BALL_COUNT; i++) {
    const a = pool.acquire(i, 2.15, true, 4);
    const b = pool.acquire(i, 2.15, false, 4);
    assert.notEqual(a, b);
    assert.equal(firstMesh(a).geometry, firstMesh(b).geometry);
    assert.equal(firstMesh(a).material, firstMesh(b).material);
    a.traverse((o) => {
      assert.equal(o.userData.sharedTemplate, true);
      if (!(o as THREE.Mesh).isMesh) return;
      const mesh = o as THREE.Mesh;
      geometries.add(mesh.geometry);
      for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        materials.add(m);
        Object.values(m).forEach((v) => { if (v instanceof THREE.Texture) textures.add(v); });
      }
    });
    a.position.set(12, 7, 2); a.scale.setScalar(0); a.visible = false;
    pool.release(a);
    pool.release(a); // Double returns must not hand one instance to two live balls.
    const recycled = pool.acquire(i, 2.15, false, 4);
    assert.equal(recycled, a);
    assert.deepEqual(recycled.position.toArray(), [0, 0, 0]);
    assert.equal(recycled.scale.x, 1);
    assert.equal(recycled.visible, true);
    assert.equal(firstMesh(recycled).castShadow, false);
    assert.equal(firstMesh(b).castShadow, false);
    pool.release(b); pool.release(recycled);
  }
  let disposed = 0;
  for (const resource of [...geometries, ...materials, ...textures]) {
    resource.addEventListener('dispose', () => disposed++);
  }
  assert.equal(disposed, 0);
  pool.dispose();
  assert.equal(disposed, geometries.size + materials.size + textures.size);
  pool.dispose();
  assert.equal(disposed, geometries.size + materials.size + textures.size);
});

test('pool keys include radius and anisotropy, wrap variants, and cap idle retention', () => {
  const pool = new GocarBallModelPool(1);
  const a = pool.acquire(1, 1, true, 2);
  const b = pool.acquire(25, 1, true, 2);
  const c = pool.acquire(1, 2, true, 2);
  const d = pool.acquire(1, 1, true, 8);
  assert.equal(firstMesh(a).geometry, firstMesh(b).geometry);
  assert.notEqual(firstMesh(a).geometry, firstMesh(c).geometry);
  assert.notEqual(firstMesh(a).geometry, firstMesh(d).geometry);
  pool.release(a); pool.release(b);
  assert.equal(pool.acquire(1, 1, false, 2), a);
  assert.notEqual(pool.acquire(1, 1, false, 2), b);
  assert.equal(pool.release(new THREE.Group()), false);
  pool.dispose();
});

test('ball replacement preserves the physics root and never disposes a live sibling', () => {
  const e = engineHarness();
  const a = e.createGocarBallState(1, 0xff0000, true, 4);
  const b = e.createGocarBallState(1, 0xff0000, true, 4);
  const root = a.mesh;
  root.position.set(5, 6, 7);
  let disposed = 0;
  firstMesh(b.mesh).geometry.addEventListener('dispose', () => disposed++);
  assert.equal(a.shadowRing.geometry, b.shadowRing.geometry);
  assert.equal(a.shadowRing.material, b.shadowRing.material);
  e.replaceGocarBallVisual(a, e.gocarBallModels.acquire(2, GOCAR_BALL_R, true, 4), 'NEXT');
  assert.equal(a.mesh, root);
  assert.deepEqual(root.position.toArray(), [5, 6, 7]);
  e.disposeGocarBallState(a);
  assert.equal(disposed, 0);
  assert.equal(a.preloadSeq, 1);
  assert.equal(e.scene.children.length, 2);
  e.disposeGocarBallState(b);
  e.gocarBallModels.dispose();
  assert.equal(disposed, 1);
});

test('cache deduplicates pending loads and caps concurrent jobs', async () => {
  const cache = new TemplateCache<number>(3, () => {});
  let calls = 0, active = 0, peak = 0;
  const load = async () => {
    calls++; active++; peak = Math.max(peak, active);
    await tick(); active--; return calls;
  };
  const first = cache.getOrLoad('same', load);
  assert.equal(first, cache.getOrLoad('same', load));
  await Promise.all([first, ...Array.from({ length: 30 }, (_, i) => cache.getOrLoad(`${i}`, load))]);
  assert.equal(calls, 31);
  assert.equal(peak, 3);
  await cache.getOrLoad('same', load);
  assert.equal(calls, 31);
  cache.dispose();
});

test('cache retries failures and destroys late results without running queued loads after disposal', async () => {
  const destroyed: number[] = [];
  const cache = new TemplateCache<number>(1, (v) => destroyed.push(v));
  await assert.rejects(cache.getOrLoad('retry', async () => { throw new Error('bad model'); }));
  assert.equal(await cache.getOrLoad('retry', async () => 1), 1);
  const gate = deferred<number>();
  const late = cache.getOrLoad('late', () => gate.promise);
  await tick();
  let queuedRan = false;
  const queued = cache.getOrLoad('queued', async () => { queuedRan = true; return 3; });
  const results = Promise.allSettled([late, queued]);
  cache.dispose(); gate.resolve(2);
  assert.deepEqual((await results).map((r) => r.status), ['rejected', 'rejected']);
  assert.equal(queuedRan, false);
  assert.deepEqual(destroyed, [1, 2]);
  assert.equal(cache.size, 0);
});

test('Drive templates normalize once and fast clones preserve bounds', async () => {
  const e = engineHarness();
  let builds = 0;
  e.buildDriveBallModel = async () => {
    builds++;
    const root = new THREE.Group();
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(8, 4, 2), new THREE.MeshBasicMaterial());
    mesh.position.set(10, 20, -30); root.add(mesh);
    return { root };
  };
  const picked = { id: 'test', folderName: 'TEST' };
  const [a, b] = await Promise.all([e.getOrBuildDriveTemplate(picked), e.getOrBuildDriveTemplate(picked)]);
  assert.equal(builds, 1); assert.equal(a, b);
  const visual = e.cloneNormalizedModelForGocar(a.root, GOCAR_BALL_R * 2);
  const box = new THREE.Box3().setFromObject(visual);
  assert.ok(box.getCenter(new THREE.Vector3()).length() < 1e-6);
  assert.ok(Math.abs(box.getSize(new THREE.Vector3()).x - GOCAR_BALL_R * 2) < 1e-6);
  e.gocarDriveTemplates.dispose();
});

test('current-hole fallback finishes before starting next-hole preload', async () => {
  const e = engineHarness();
  const b = e.createGocarBallState(1, 0xff0000, true, 4);
  const gc = { balls: [b], car: { isPlayer: false }, holeIndex: 1, colorHex: 0xff0000 };
  e.gocarContestants = [gc]; e.gocarDrivePool = [{ id: 'drive' }];
  e.pickNextDriveBallCandidate = async () => ({ id: 'drive' });
  const gate = deferred<any>();
  e.getOrBuildDriveTemplate = () => gate.promise;
  let preloads = 0;
  e.preloadNextGocarDriveBall = async () => { preloads++; };
  e.assignNewBallsForContestantHole(gc, 1);
  await tick();
  assert.equal(preloads, 0);
  gate.resolve({ root: new THREE.Group(), label: 'DRIVE' });
  await tick();
  assert.equal(b.driveBallId, 'drive');
  assert.equal(b.modelLabel, 'DRIVE');
  assert.equal(preloads, 1);
  e.disposeGocarBallState(b); e.gocarBallModels.dispose();
});

test('late Drive loads cannot mutate removed balls or balls on a new hole', async () => {
  for (const removed of [false, true]) {
    const e = engineHarness();
    const b = e.createGocarBallState(1, 0xff0000, true, 4);
    const gc = { balls: [b], car: { isPlayer: false }, holeIndex: 1, colorHex: 0xff0000 };
    e.gocarContestants = [gc]; e.gocarDrivePool = [{ id: 'drive' }];
    e.pickNextDriveBallCandidate = async () => ({ id: 'drive' });
    const gate = deferred<any>();
    e.getOrBuildDriveTemplate = () => gate.promise;
    e.preloadNextGocarDriveBall = async () => {};
    e.assignNewBallsForContestantHole(gc, 1);
    await tick();
    if (removed) { gc.balls = []; e.disposeGocarBallState(b); }
    else gc.holeIndex++;
    gate.resolve({ root: new THREE.Group(), label: 'STALE' });
    await tick();
    assert.equal(b.driveBallId, null);
    assert.notEqual(b.modelLabel, 'STALE');
    if (!removed) e.disposeGocarBallState(b);
    e.gocarBallModels.dispose();
  }
});

test('20-contestant, 20-hole count changes keep visuals unique and resources alive', () => {
  const e = engineHarness();
  e.gocarContestants = Array.from({ length: 20 }, (_, i) => ({
    balls: [e.createGocarBallState(i, i, false, 4)],
    car: { isPlayer: false }, colorHex: i, holeIndex: 0,
  }));
  let prematureDisposals = 0;
  const observed = new Set<THREE.BufferGeometry>();
  for (let hole = 0; hole < 20; hole++) {
    const liveVisuals = new Set();
    for (let i = 0; i < e.gocarContestants.length; i++) {
      const gc = e.gocarContestants[i];
      gc.holeIndex = hole;
      const count = 1 + ((hole + i) % 3);
      e.setContestantBallCount(gc, count, hole);
      assert.equal(gc.balls.length, count);
      assert.equal(new Set(gc.balls.map((b: any) => b.proceduralVariant)).size, count);
      for (const b of gc.balls) {
        assert.equal(b.mesh.children.length, 1);
        const visual = b.mesh.children[0];
        assert.equal(liveVisuals.has(visual), false);
        liveVisuals.add(visual);
        const geometry = firstMesh(visual).geometry;
        if (!observed.has(geometry)) {
          observed.add(geometry);
          geometry.addEventListener('dispose', () => prematureDisposals++);
        }
      }
    }
    assert.equal(e.scene.children.length, liveVisuals.size * 2);
  }
  e.disposeGocarContestants();
  assert.equal(e.scene.children.length, 0);
  assert.equal(prematureDisposals, 0);
  e.gocarBallModels.dispose();
  assert.equal(prematureDisposals, observed.size);
});

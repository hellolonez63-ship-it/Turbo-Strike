import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CAR_CATALOG, createHeroCarVisual, getCarModelGeometries } from '../src/game/carModels';
import { GARAGE_SAVE_KEY, GOAL_EXPLOSIONS, LEGACY_GARAGE_SAVE_KEY, STARTER_CREDITS, WHEEL_STYLES, createStarterGarageSave, loadGarageSave } from '../src/game/garageCatalog';
import { purchaseGarageItem } from '../src/game/garageStore';

const ROCKET_LEAGUE_CAR_IDS = [
  'fennec', 'breakout', 'merc', 'scarab', 'takumi', 'aftershock', 'gizmo', 'xdevil',
  'paladin', 'venom', 'masamune', 'backfire', 'hotshot', 'road_hog', 'endo',
  'jager_619', 'mantis', 'twinzer', 'cyclone', 'dingo',
] as const;

test('garage offers 36 paid body designs, sixty-two wheel designs, and twenty-five goal effects', () => {
  assert.equal(CAR_CATALOG.length - 7, 36);
  assert.equal(ROCKET_LEAGUE_CAR_IDS.length, 20);
  assert.ok(ROCKET_LEAGUE_CAR_IDS.every((id) => CAR_CATALOG.some((body) => body.id === id)));
  const rosterPrice = ROCKET_LEAGUE_CAR_IDS.reduce((sum, id) => sum + (CAR_CATALOG.find((body) => body.id === id)?.shopPrice ?? 0), 0);
  assert.ok(rosterPrice <= STARTER_CREDITS, 'the starter balance should cover all 20 Rocket League cars');
  assert.equal(WHEEL_STYLES.length, 62);
  assert.equal(GOAL_EXPLOSIONS.length, 25);
  for (const catalog of [CAR_CATALOG, WHEEL_STYLES, GOAL_EXPLOSIONS]) {
    const ids = catalog.map((item) => item.id);
    assert.equal(new Set(ids).size, ids.length, 'catalog item ids should be unique');
    assert.ok(catalog.every((item) => item.name.trim().length > 2));
  }
  assert.ok(CAR_CATALOG.slice(7).every((body) => (body.shopPrice ?? 0) > 0));
});

test('all 36 shop bodies resolve to buildable 3D variants and custom wheels equip', () => {
  for (const body of CAR_CATALOG.slice(7)) {
    const geometry = getCarModelGeometries(body.id);
    assert.equal(geometry.id, body.id);
    assert.ok(geometry.bodyGeo.attributes.position.count > 0, `${body.name} should have a body mesh`);
    assert.ok(geometry.wheels.length >= 4, `${body.name} should have a complete wheel setup`);
    const positions = geometry.bodyGeo.attributes.position.array;
    assert.ok(Array.from(positions).every(Number.isFinite), `${body.name} should have finite geometry`);
  }
  const preview = createHeroCarVisual('stinger_x', 'blue', false, WHEEL_STYLES[12].id);
  assert.equal(preview.spinGroups.length, 4);
  preview.dispose();
});

test('Octane matches the supplied image and has its own playable 3D body', () => {
  const octane = CAR_CATALOG.find((body) => body.id === 'octane');
  assert.ok(octane);
  assert.equal(octane.name, 'OCTANE');
  assert.ok((octane.shopPrice ?? 0) > 0);
  const reference = readFileSync(new URL('../public/cars/octane.webp', import.meta.url));
  assert.equal(reference.toString('ascii', 8, 12), 'WEBP');
  const geometry = getCarModelGeometries('octane');
  assert.ok(geometry.bodyGeo.attributes.position.count > 0);
  assert.ok(geometry.wheels.length >= 4);
  assert.notEqual(geometry, getCarModelGeometries('octane_x'));
});

test('shop transactions debit authoritative prices and reject repeats, mismatches, and insufficient credits', () => {
  const starter = createStarterGarageSave();
  const body = CAR_CATALOG.find((item) => (item.shopPrice ?? 0) > 0)!;
  const purchased = purchaseGarageItem(starter, 'body', body.id, body.shopPrice);
  assert.ok(purchased);
  assert.equal(purchased.credits, starter.credits - body.shopPrice!);
  assert.ok(purchased.ownedBodies.includes(body.id));
  assert.equal(purchaseGarageItem(purchased, 'body', body.id), null);
  assert.equal(purchaseGarageItem(starter, 'body', body.id, 1), null);
  assert.equal(purchaseGarageItem({ ...starter, credits: 0 }, 'body', body.id), null);
});

test('legacy garage saves receive the new starter balance without losing inventory', () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const values = new Map<string, string>([[LEGACY_GARAGE_SAVE_KEY, JSON.stringify({
    ...createStarterGarageSave(), credits: 5000, ownedBodies: ['stinger_x'], equippedBody: 'stinger_x',
  })]]);
  const testStorage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
    clear: () => values.clear(),
    key: (index: number) => [...values.keys()][index] ?? null,
    get length() { return values.size; },
  } satisfies Storage;
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: testStorage });
  try {
    const migrated = loadGarageSave();
    assert.equal(migrated.credits, 1_000_000);
    assert.deepEqual(migrated.ownedBodies, ['stinger_x']);
    assert.equal(migrated.equippedBody, 'stinger_x');
    assert.equal(localStorage.getItem(GARAGE_SAVE_KEY), null);
  } finally {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor);
    else Reflect.deleteProperty(globalThis, 'localStorage');
  }
});

test('garage starts with one million credits and starter cosmetics', () => {
  const starter = createStarterGarageSave();
  assert.equal(starter.credits, 1_000_000);
  assert.equal(STARTER_CREDITS, 1_000_000);
  assert.ok(starter.ownedWheels.length > 0);
  assert.ok(starter.ownedExplosions.length > 0);
  assert.equal(starter.equippedBody, 'apex_gt');
  assert.equal(loadGarageSave().equippedBody, 'apex_gt');
});

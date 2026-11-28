import assert from 'node:assert/strict';
import test from 'node:test';
import { CAR_CATALOG, createHeroCarVisual, getCarModelGeometries } from '../src/game/carModels';
import { GOAL_EXPLOSIONS, WHEEL_STYLES, createStarterGarageSave, loadGarageSave } from '../src/game/garageCatalog';
import { purchaseGarageItem } from '../src/game/garageStore';

test('garage offers fifteen paid body designs, sixty-two wheel designs, and twenty-five goal effects', () => {
  assert.equal(CAR_CATALOG.length - 7, 15);
  assert.equal(WHEEL_STYLES.length, 62);
  assert.equal(GOAL_EXPLOSIONS.length, 25);
  for (const catalog of [CAR_CATALOG, WHEEL_STYLES, GOAL_EXPLOSIONS]) {
    const ids = catalog.map((item) => item.id);
    assert.equal(new Set(ids).size, ids.length, 'catalog item ids should be unique');
    assert.ok(catalog.every((item) => item.name.trim().length > 2));
  }
  assert.ok(CAR_CATALOG.slice(7).every((body) => (body.shopPrice ?? 0) > 0));
});

test('all fifteen shop bodies resolve to unique buildable 3D variants and custom wheels equip', () => {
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

test('garage starts with credits and starter cosmetics, and degrades safely without browser storage', () => {
  const starter = createStarterGarageSave();
  assert.equal(starter.credits, 5000);
  assert.ok(starter.ownedWheels.length > 0);
  assert.ok(starter.ownedExplosions.length > 0);
  assert.equal(starter.equippedBody, 'apex_gt');
  assert.equal(loadGarageSave().equippedBody, 'apex_gt');
});

import { performance } from 'node:perf_hooks';
import * as THREE from 'three';
import { GocarBallModelPool } from '../src/game/gocar';

Object.assign(globalThis, { document: { createElement: () => ({
  getContext: () => ({ fillRect() {}, beginPath() {}, arc() {}, fill() {},
    createRadialGradient: () => ({ addColorStop() {} }), }),
}) } });

// CPU-only warm-cache benchmark, not an FPS/GPU benchmark. Both paths use the
// same actual Three.js ball hierarchies; canvas painting is outside timed work.
const slots = 96;
const rounds = 200;
const pool = new GocarBallModelPool(slots);
const templates = Array.from({ length: 24 }, (_, i) => pool.acquire(i, 2.15, false, 4));
const legacy = () => {
  const batch = Array.from({ length: slots }, (_, i) => {
    const visual = templates[i % 24].clone(true);
    visual.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = false; });
    return visual;
  });
  return batch.length;
};
const pooled = () => {
  const batch = Array.from({ length: slots }, (_, i) => pool.acquire(i % 24, 2.15, false, 4));
  batch.forEach((v) => pool.release(v));
  return batch.length;
};
for (let i = 0; i < 20; i++) { legacy(); pooled(); }
const legacyTimes: number[] = [], pooledTimes: number[] = [];
function measure(fn: () => number) {
  const start = performance.now();
  for (let i = 0; i < rounds; i++) fn();
  return performance.now() - start;
}
for (let i = 0; i < 5; i++) {
  // Alternate order to reduce systematic warmup/GC bias.
  if (i % 2) { pooledTimes.push(measure(pooled)); legacyTimes.push(measure(legacy)); }
  else { legacyTimes.push(measure(legacy)); pooledTimes.push(measure(pooled)); }
}
const median = (a: number[]) => a.sort((a, b) => a - b)[Math.floor(a.length / 2)];
const before = median(legacyTimes), after = median(pooledTimes);
console.log(`${rounds * slots} warm-cache visual spawns, median of 5 runs`);
console.log(`Clone-per-spawn: ${before.toFixed(1)}ms`);
console.log(`Pooled visuals:  ${after.toFixed(1)}ms`);
console.log(`Speedup: ${(before / after).toFixed(2)}x (${((1 - after / before) * 100).toFixed(1)}% less CPU time)`);
pool.dispose();

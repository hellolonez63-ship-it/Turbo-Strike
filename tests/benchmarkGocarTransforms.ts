import { performance } from 'node:perf_hooks';
import { GocarWorld } from '../src/game/gocar';

// Mock canvas painting only. Actual Three.js scene graphs/matrices are measured.
const ctx = new Proxy({}, { get: (_, prop) => String(prop).startsWith('create')
  ? () => ({ addColorStop() {} }) : () => {} });
Object.assign(globalThis, { document: { createElement: () => ({ getContext: () => ctx }) } });
const world = new GocarWorld(20, false, 4, 42);
world.update(1 / 60, 8, 0);
world.group.updateMatrixWorld(true);
const times: number[] = [];
for (let run = 0; run < 7; run++) {
  const start = performance.now();
  for (let frame = 0; frame < 240; frame++) world.group.updateMatrixWorld(true);
  times.push(performance.now() - start);
}
times.sort((a, b) => a - b);
console.log(`240 GoCar course transform passes, 20 lanes, median of 7: ${times[3].toFixed(1)}ms`);
world.dispose();

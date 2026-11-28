import { performance } from 'node:perf_hooks';
import { GocarWorld, buildGocarCourseSpecs } from '../src/game/gocar';

// CPU-only route planning; no renderer, canvas, network, or FPS claims.
const world = Object.create(GocarWorld.prototype) as GocarWorld;
Object.assign(world, { holes: buildGocarCourseSpecs(42), carNavCache: new Map() });
const queries = world.holes.flatMap((hole, hi) => Array.from({ length: 19 }, (_, i) => ({
  hi, u: -18 + (i % 7) * 6, v: 20 + (i % 3) * 10,
  gu: hole.cupU, gv: hole.cupV,
})));
const run = () => {
  for (const q of queries) world.planCarRoute(q.hi, q.u, q.v, q.gu, q.gv);
};
run();
const times: number[] = [];
for (let r = 0; r < 7; r++) {
  const start = performance.now();
  run();
  times.push(performance.now() - start);
}
times.sort((a, b) => a - b);
console.log(`${queries.length} warm GoCar AI route queries across 20 holes, median of 7: ${times[3].toFixed(1)}ms`);

import { readFile } from 'node:fs/promises';

const wasmPath = process.argv[2];
if (!wasmPath) throw new Error('Pass the generated RocketSim WASM path.');
const bytes = await readFile(wasmPath);
const module = await WebAssembly.compile(bytes);
const exported = new Set(WebAssembly.Module.exports(module).map(({ name }) => name));
const required = [
  'memory', 'rs_alloc', 'rs_dealloc', 'rs_init', 'rs_add_car', 'rs_set_controls',
  'rs_step', 'rs_copy_snapshot', 'rs_snapshot_floats', 'rs_set_car_state',
  'rs_set_ball_state', 'rs_set_mutators', 'rs_max_cars',
];
const missing = required.filter((name) => !exported.has(name));
if (missing.length) throw new Error(`Missing RocketSim WASM exports: ${missing.join(', ')}`);

const { instance } = await WebAssembly.instantiate(module, {});
const api = instance.exports;
const alloc = (size) => api.rs_alloc(size);
const free = (ptr, size) => api.rs_dealloc(ptr, size);

// One runtime-created floor triangle in RocketSim's Unreal-unit coordinates.
// This smoke test proves the engine initializes from transient CMF bytes and
// advances multiple cars and the ball together without shipped collision data.
const triangle = new ArrayBuffer(8 + 3 * 4 + 9 * 4);
const view = new DataView(triangle);
view.setUint32(0, 1, true);
view.setUint32(4, 3, true);
[0, 1, 2].forEach((index, i) => view.setUint32(8 + i * 4, index, true));
[-10000, -10000, 0, 10000, -10000, 0, 0, 10000, 0]
  .forEach((value, i) => view.setFloat32(20 + i * 4, value, true));
const meshPtr = alloc(triangle.byteLength);
new Uint8Array(api.memory.buffer, meshPtr, triangle.byteLength).set(new Uint8Array(triangle));
if (api.rs_init(meshPtr, triangle.byteLength) !== 1) throw new Error('RocketSim rejected transient CMF geometry.');
free(meshPtr, triangle.byteLength);
if (api.rs_add_car(0, 0, 0) !== 0 || api.rs_add_car(1, 1, 0) !== 1) {
  throw new Error('RocketSim did not create both team car slots.');
}
const controlsPtr = alloc(8 * Float32Array.BYTES_PER_ELEMENT);
new Float32Array(api.memory.buffer, controlsPtr, 8).set([1, 0, 0, 0, 0, 0, 0, 0]);
if (api.rs_set_controls(0, controlsPtr) !== 1) throw new Error('RocketSim rejected player controls.');
free(controlsPtr, 8 * Float32Array.BYTES_PER_ELEMENT);
if (api.rs_step(2) !== 1) throw new Error('RocketSim failed to advance two fixed ticks.');
const snapshotCount = api.rs_snapshot_floats();
const snapshotPtr = alloc(snapshotCount * Float32Array.BYTES_PER_ELEMENT);
if (api.rs_copy_snapshot(snapshotPtr, snapshotCount) !== snapshotCount) throw new Error('RocketSim snapshot copy failed.');
const snapshot = new Float32Array(api.memory.buffer, snapshotPtr, snapshotCount);
if (snapshot[0] !== 2 || snapshot[211] !== 2 || !snapshot.every(Number.isFinite)) {
  throw new Error('RocketSim multi-car snapshot was invalid after stepping.');
}
free(snapshotPtr, snapshotCount * Float32Array.BYTES_PER_ELEMENT);
console.log(`RocketSim WASM runtime passed: ${bytes.byteLength.toLocaleString()} bytes, two cars, two ticks.`);

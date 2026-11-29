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
console.log(`Verified RocketSim WASM: ${bytes.byteLength} bytes, ${exported.size} exports.`);

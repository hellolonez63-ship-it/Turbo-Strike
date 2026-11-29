import { readFile } from 'node:fs/promises';

const path = process.argv[2];
if (!path) throw new Error('Pass the RocketSim WASM file path.');
const bytes = await readFile(path);
const module = await WebAssembly.compile(bytes);
const exports = new Set(WebAssembly.Module.exports(module).map(({ name }) => name));
const required = [
  'memory',
  '_malloc',
  '_free',
  '_physics_init',
  '_physics_createArena',
  '_physics_step',
  '_physics_getStatePtr',
  '_physics_getControlsPtr',
  '_physics_addCarAtSlot',
  '_physics_removeCar',
  '_physics_getMutatorConfig',
  '_physics_setMutatorConfig',
];
const missing = required.filter((name) => !exports.has(name));
if (missing.length) {
  throw new Error(`RocketSim WASM is missing required exports: ${missing.join(', ')}`);
}
console.log(`RocketSim WASM verified (${bytes.byteLength.toLocaleString()} bytes, ${exports.size} exports).`);

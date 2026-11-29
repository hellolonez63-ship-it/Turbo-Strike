# RocketSim WASM integration plan

## Runtime choice

Turbo Strike uses the Rust v3 RocketSim core behind a small C-ABI WebAssembly bridge. The pinned bridge is `ArchiveContainer/RLSimRust_EDIT` at commit `51973dc1ad86308bb65f40d476e5435446868819`; its physics core is based on `ZealanL/RocketSim` v0.3.5. The upstream core is used for authoritative car, ball, wheel-contact, and arena stepping. Turbo Strike remains responsible for visuals, input acquisition, AI decisions, scoring, replay presentation, and mode UI.

The engine source is fetched into a temporary build directory and is not checked into this repository. Only the generated `.wasm` runtime is intended to ship. No C++ source or prebuilt collision-mesh files are added. Arena collision triangles will be generated at runtime from the selected Turbo Strike arena and serialized in memory in RocketSim's documented CMF byte layout.

## Integration invariants

- One RocketSim world owns all eligible cars and the primary ball; never run both the legacy and RocketSim car/ball integrators for the same body in one tick.
- Every body advances on the shared 120 Hz fixed-step accumulator. Player and AI inputs are sampled independently and submitted before each world step.
- RocketSim coordinates (UU, +Z up, +Y along the field) are converted at the adapter boundary to Turbo Strike's Three.js coordinates (game units, +Y up, field along Z).
- The bridge currently has eight car slots. Core Rocket League rosters can use it; larger/unsupported rosters retain the legacy route until the bridge's capacity is extended and tested.
- Mode effects are applied through RocketSim mutators or explicit pre/post-step hooks. Effects that cannot be represented safely stay on their existing mode-specific simulation path rather than silently disappearing.
- Custom arenas are supplied as runtime-generated triangles. No external `.bin`/`.cmf` collision payload is shipped.

## Delivery stages

1. Build and verify the pinned WASM bridge in CI; produce a reproducible artifact.
2. Implement the TypeScript C-ABI client and coordinate/state conversion tests.
3. Generate the procedural Soccar collision mesh in memory and initialize a RocketSim world.
4. Route one-player and AI car/ball simulation through one world; retain the legacy route for unsupported modes.
5. Add explicit mode-effect mappings and regression tests before enabling each effect/mode combination.

The runtime is not enabled until the bridge artifact, mesh initialization, and state conversion tests pass. This keeps a failed or missing WASM load from corrupting a live match.

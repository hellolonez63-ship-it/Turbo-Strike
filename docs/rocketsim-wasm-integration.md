# RocketSim WASM integration plan

## Target runtime and current blocker

The target remains a multi-car RocketSim world behind a browser WASM boundary. Turbo Strike must stay responsible for visuals, input acquisition, AI decisions, scoring, replay presentation, and mode UI, while RocketSim owns authoritative car, ball, wheel-contact, and arena stepping.

A build spike against the Rust C-ABI bridge at `ArchiveContainer/RLSimRust_EDIT` commit `51973dc1ad86308bb65f40d476e5435446868819` failed in GitHub Actions: its RocketSim fork did not compile against the dependencies resolved by its manifest (43 Rust compiler errors, including incompatible `glam` APIs and collision-flag types). That bridge is **not** a viable runtime yet and no WASM binary has been enabled or shipped. The failing build workflow was removed rather than leaving a red, misleading CI check.

The repository constraints still rule out adding C++ source or prebuilt collision-mesh files. The viable next path is to validate a maintained RocketSim source baseline, compile it to WASM outside the repository, and supply procedural arena triangles at runtime. Only a verified WASM artifact and the TypeScript bridge should ship.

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

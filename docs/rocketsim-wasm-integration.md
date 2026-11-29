# RocketSim WASM integration plan

## Target runtime and current implementation stage

The selected target is the official Rust v3 RocketSim core at commit `0da06db6e91da1e5f7e08a0d4a5ab7b7638d00a1`, compiled to browser WebAssembly with a small Turbo Strike C-ABI bridge. The bridge exposes multiple car slots, player/AI controls, ball/car snapshots, and core mutator parameters. Turbo Strike remains responsible for visuals, AI decisions, scoring, replay presentation, and mode UI.

A previous attempt using a separate Rust bridge fork failed to compile and was removed. The current build path now starts from the official RocketSim source, applies a narrow source patch in a temporary build checkout to accept runtime-generated CMF geometry, and builds the bridge without adding engine source or collision files to this repository. CI commits the generated WASM only after compilation and export verification succeed.

The runtime is not yet connected to live matches. The remaining stages are: implement the runtime arena-mesh generator, add and test the TypeScript WASM adapter and coordinate transforms, route all eligible player/AI cars and the primary ball through one synchronized world, then map supported mode effects while retaining explicit fallbacks for unsupported modes.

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

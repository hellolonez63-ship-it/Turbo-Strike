# Browser-native RocketSim physics port

Turbo Strike does not bundle RocketSim's C++ code, run WebAssembly, or load Rocket League collision dumps. `src/game/rocketLeaguePhysics.ts` ports the core equations into TypeScript from the official `ZealanL/RocketSim` repository's `v3-rust` source at commit [`0da06db6e91da1e5f7e08a0d4a5ab7b7638d00a1`](https://github.com/ZealanL/RocketSim/tree/0da06db6e91da1e5f7e08a0d4a5ab7b7638d00a1/rocketsim/src/sim).

The port includes RocketSim's 120 Hz timing and 50 UU/game-unit conversion, engine-force speed curve, stock and powerslide steering curves, braking/coasting rules, boost force and consumption, air-control torque/damping coefficients, gravity, jump hold/second-jump/directional dodge timing and impulse scaling, ball drag/restitution/speed limits, and the post-contact directional ball impulse curve. The classic browser arena and Pinch Challenge use these equations; bespoke arcade modes and active physics mutations retain their intentional custom behavior.

## Deliberate browser adaptations

This is a math port, **not** a bit-for-bit RocketSim simulation. RocketSim's Bullet wheel suspension, rigid-body solver, contact manifolds, arena collision meshes, and exact body inertia are not in the browser build. Turbo Strike keeps its existing procedural arena/car collision code and applies the ported driving/contact equations to that runtime. The browser port approximates the vehicle inertia tensor and tire/brake response where the upstream implementation depends on the Bullet wheel solver. This keeps the feature self-contained and avoids external binary collision assets.

Source equations are attributed to the upstream RocketSim project; see its [license](https://github.com/ZealanL/RocketSim/blob/0da06db6e91da1e5f7e08a0d4a5ab7b7638d00a1/LICENSE).

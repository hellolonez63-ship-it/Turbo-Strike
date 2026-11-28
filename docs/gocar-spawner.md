# GoCar ball spawning

## Resource ownership

- The engine owns a `GocarBallModelPool`. Templates are lazy, keyed by variant/radius/anisotropy, and share immutable geometry, materials, and textures with their visual instances.
- Each physics ball has a stable root group. Replace/recycle only its visual child. Never dispose a procedural visual's shared GPU resources on a hole change or count reduction.
- The free list retains at most 96 visuals across all keys. Overflow visuals can be garbage-collected; their GPU assets still belong to the templates. Remove live balls before disposing the pool at engine shutdown.
- Shadow rings share one engine-owned geometry and one material per contestant color.
- Drive templates normalize once, deduplicate pending requests by file ID, and build at most three models concurrently. The cache retains completed templates until engine shutdown because active/preloaded clones reference their resources. Shutdown disposes textures as well as geometry/materials and discards late results safely.
- Hole changes, pool changes, roster teardown, and ball removal invalidate stale asynchronous assignments. Current-hole fallback loading completes before next-hole preloading starts, so preloading no longer cancels the visible replacement.

Ball counts, ball models, collision physics, and course rules are unchanged.

## Verification

```sh
npm test
npm run lint
npm run build
npm run bench:gocar-spawner
```

Tests use real Three.js scene graphs and resource-disposal events, with canvas painting and remote downloads mocked. Coverage includes all 24 procedural variants, bounded recycling, shared-resource lifetime, stable physics roots, imported-model normalization, concurrent loading, retries, shutdown, stale assignments, preload ordering, and a 20-contestant/20-hole spawn lifecycle.

The benchmark compares the previous clone-per-spawn approach against warmed pooled visuals using identical ball hierarchies. It measures 19,200 spawns per sample and reports the median of five samples. One sandbox run measured **631.8 ms vs 10.5 ms** (about **60× faster**, **98.3% less CPU time**) for this isolated warm-cache operation. This is not an FPS claim: first-time geometry creation, GPU rendering, physics, and live Drive network latency are outside the benchmark. Browser gameplay and authenticated Drive downloads still need manual validation.

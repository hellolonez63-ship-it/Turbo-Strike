# Ball loading and GoCar course optimization — v0.1.1

## Ball loading

Previously every imported model downloaded its file and then recursively scanned
its folder and (when no images were found) its parent before parsing. For an
embedded-texture GLB, those folder round trips were unnecessary; the parent may
be the entire ball collection.

GLBs now parse first. When every mesh material already has an albedo map with
image data, the scene is returned immediately without listing folders. If a map
is missing, the existing folder discovery/texture repair path still runs and
reuses the parsed scene. OBJ and external GLTF companion-file handling remain
unchanged. This does not alter model files or Drive permissions.

Repeated file requests share a small RAM-only download cache:

- Concurrent requests for the same file/access context share one download.
- At most 24 MiB of retained file bytes; files over 8 MiB are not retained.
- Five-minute expiry and least-recently-used eviction.
- Each consumer gets independent bytes, so mutation or transfer cannot corrupt
  another model load.
- Public and different authenticated access contexts use different keys.
- Failures are not cached. No localStorage, IndexedDB, or disk collection download.

This is separate from the existing GoCar template cache (three concurrent model
builds, normalized templates reused across balls). A first-time GLB still needs
its network download and parse. Google latency/quotas and GPU texture upload can
still dominate real loading time; no live network speedup is claimed.

## GoCar courses

- Hidden hole groups now skip Three.js transform traversal, rather than only
  being hidden at draw time. Visible holes resume traversal immediately.
- Static terrain, trees, rails, signs, and prop transforms are composed once.
  Moving gate meshes and windmill pivots remain dynamic; animated instance
  matrices, cup effects, collisions, terrain sampling and gameplay are unchanged.
- All racers share each hole's static car-navigation obstacle grids. There are
  at most two grids per hole (water avoided/allowed), built lazily. Per-query
  start/goal overrides operate on a copy, never on the shared grid.
- A stable binary priority queue replaces the A* open-list linear minimum scan
  and array splices. Equal-cost order is preserved for deterministic routes.

Course specs are immutable after world construction in the current engine.
If future gameplay edits static course walls/water/bridges, invalidate the
navigation grid cache when applying that edit. Hidden-hole matrix transforms
must not be used for physics: current physics uses the world/spec coordinates.
This patch does not defer initial course mesh generation or change course layout.

## Validation and measurements

```sh
npm test
npm run lint
npm run build
npm run bench:gocar-routes
npm run bench:gocar-transforms
```

One same-sandbox before/after run against commit `856e838` measured:

| Isolated CPU work | Before | After |
| --- | ---: | ---: |
| 380 warm AI route queries, all 20 holes, seed 42; median of seven | 122.4 ms | 92.3 ms |
| 240 scene transform passes, 20 lanes; median of seven | 14.0 ms | 1.7 ms |

These are approximately 25% less route CPU time and 88% less course-transform
CPU time, not frame-rate or whole-game loading improvements. Canvas painting is
mocked in the transform benchmark, with real Three.js scene graphs/matrices.
The routing benchmark excludes world/mesh creation. Results vary by machine/run.

All 380 comparison queries matched the pre-optimization routes. Sixty captured
regression cases cover all 20 holes in the test suite. Tests also cover hidden
hole restoration, moving props, version consistency, cache isolation/eviction/
expiry/retry, and complete versus repair-needed GLB loading. Drive responses and
GLTF decoding in the fast-path tests are mocked; live Drive loading and browser
GPU/gameplay testing remain necessary before claiming end-to-end improvements.

# Stadium menu / garage — v0.7.0

The old scrolling home form is now separated into a stadium home, six-tile Play screen, Extra Modes hub, Garage, Ball Collection, Options, and Match Setup. The menu uses original Turbo Strike artwork; it does not add online matchmaking, an item shop, accounts, or an invented progression system.

## Navigation

- **Play:** Soccar, GoCar, Car Sports, Mystery, Play Offline, Extra Modes.
- **Extra Modes:** all 20 non-standard arenas, with All Modes, Sports, Mutators, and Mystery filters. Every card opens the actual existing mode's setup.
- **Garage:** all seven existing cars; selection updates both the live showroom and the match car.
- **Match Setup:** existing roster formats and global AI difficulty. Tennis shows only its seven supported team sizes; Bowling/Volley use their sports formats; Baseball retains its fixed 11-contestant format; GoCar retains all six golf formats. All large Soccar rosters remain available.
- **Ball Collection:** existing public Drive folder input, sign-in flow, resampling, ball selection, URL and custom model loaders. No Drive API/backend changes.
- **Options:** existing font loader/reset and controls, plus fullscreen and the shared AI difficulty selector. Existing music queue/controls live in the bottom-right footer and expand upward.
- Back buttons and Escape return through Play/Home. Returning from gameplay opens Home; a finished match opens setup with the existing result/standings and Play Again.
- Version remains menu-only and is omitted from gameplay/results.

## Implementation boundaries

`src/components/MainMenu.tsx` owns presentation/navigation and accepts the existing settings as a child slot. `src/game/menuModes.ts` is the menu's arena catalog. Existing App handlers still drive `ArenaEngine`; the redesign does not change scoring, AI, physics, Google authentication, or Cloudflare routing.

`src/game/menuShowroom.ts` is a separate visual-only Three.js scene rendered **with the existing engine renderer** during `menu`/`over`. It uses the real selected car, a procedural turf stadium, instanced grass/seats, and a borrowed engine reflection environment. It never repositions a match car. Body smoothing uses owned geometry clones; disposal never destroys cached gameplay geometry or the borrowed environment. The showroom is lazy-created, reused, and disposed with the engine. Reduced-motion preferences disable its subtle car rotation.

Original AI-generated tile artwork is in `public/assets/menu/` (four JPEGs, approximately 1.3 MB combined). These are local assets shipped by Vite and the existing Worker asset binding, not third-party runtime image requests.

## Validation

- Node 24.12.0 / npm 10.9.2: **168 tests**, TypeScript, production build, Cloudflare Worker runtime smoke test passed.
- New unit tests cover six Play tiles, all 20 extra modes and filter partitioning, configuration/launch gating, asset existence, every showroom car/aspect, geometry ownership and idempotent cleanup.
- Production-browser smoke: desktop 1440×900, portrait 390×844, landscape 844×390; navigation, filters, Drive/options access, live garage switching, 5v5 tennis launch, all 20 extra-mode launches retaining the equipped car, and version gating passed with no page runtime errors.
- Browser Drive requests were mocked/offline. This is not a claim of a live Drive scan, live deployment, or maximum-roster FPS testing.

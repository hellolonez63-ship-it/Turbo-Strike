# Five Mystery Arenas — v0.4.0

Select **Mystery 1–5** in Arena Mode. The menu keeps the mechanics secret; the
in-game rules panel reveals the name, objective, event counter, and progress when
you play. These are five separate selectable modes, not a random existing mode.

## Formats and controls

All five use the existing balanced team roster and team-size controls: **1v1,
2v2, 3v3, 4v4, 5v5, 10v10**, and the remaining team presets through 35000v35000.
Mysteries do not force a GoCar/11-player-FFA format. Very large presets retain the
existing simulation/instancing optimizations but are hardware-dependent; no claim
is made that 70,000 cars will run smoothly on every device. These are local AI
matches, not network multiplayer.

- WASD: drive/steer; K: jump/flip; J: unlimited boost.
- C: ball camera; M: menu; R: restart the match.
- Three-minute matches, standard blue/orange team scores, goal celebrations and
  replays, and sudden-death overtime on a tie.
- Formation AI aims toward the current objective in the objective-based modes;
  the ordinary soccer AI remains available in the environmental modes.

## Balls and event-driven rotation

Every mystery uses the existing main `BallState`, not an image, replacement sphere,
or duplicate physics object. GLB, GLTF, OBJ, URL/file-imported models, and the
procedural fallback use the same stable spherical collision radius. A model's
visual shape or texture does not change scoring, portal triggers, or field forces.

With a loaded Drive inventory, ordinary scores **and each mode's special event**
request a new random ball from the complete inventory, excluding the current
selection when possible. Selection is not restricted to the 30 visible menu picks.
Rotation events are listed in the spoiler section below. The current ball remains
playable while downloads finish. A successful mid-play swap changes only its
visual, not position, velocity, owner, radius, or score. Goal/replay swaps wait for
kickoff. Concurrent rotation requests are coalesced while a previous selection/
download is active; failures retain the current model. A mode/reset epoch prevents
late background loads from attaching after you switch modes or restart.

A single manually imported model also works in every mode and stays selected if
there is no loaded inventory to rotate. This does not bundle/download the full
Drive collection or bypass missing files, texture dependencies, permissions,
network failures, or the existing download-size limits. Not every individual
model in the live collection has been validated.

<details>
<summary>Developer rules and rotation triggers — spoilers</summary>

### Mystery 1: Rift Runners

Two purple linked rifts teleport the ball, not cars. Swept sphere checks catch fast
passes. The receiving rift releases the same ball toward midfield with at least
22 units/s horizontal velocity; a 1.8-second cooldown prevents portal ping-pong.
Ownership is preserved. Normal goals score one point. **Rift travel** rotates balls.

### Mystery 2: Tempest Strike

A visible cyclone orbits the pitch. Within its 24-unit radius it swirls/pulls the
ball and adds lift; its 8-unit core launches the ball upward with a five-second
launch cooldown. Forces remain finite at the exact center and do not affect balls
outside the field. Normal goals score one point. **Cyclone launches** rotate balls.

### Mystery 3: Neon Circuit

Three ground beacons have one, two, and three glowing pips. Guide a low ball
through them in order; its last-touch team receives that beacon's charge. Each
team has independent progress. Ordinary goals score one, fully charged goals
score **three**. Kickoff clears both charge tracks. **Each charged beacon** rotates
balls, as do goals. HUD counters show both teams' charge.

### Mystery 4: Crown Control

A gold ground ring moves to a new location every 20 seconds. The ball's last-touch
team earns control time while it is low and inside the 13-unit ring. Accumulate
**five seconds** (not necessarily consecutive) to score one point; both meters
reset after a capture. Unowned, airborne, and out-of-ring balls cannot earn time.
Soccer goals are disabled and the ball rebounds at the goal ends. Grippy turf and
capped, low contact shots favor controlled possession over uncontrolled blasts.
AI guards a ball its team owns in the ring instead of repeatedly knocking it out.
**Crown captures** use the normal scoring/ball-rotation callback exactly once.

### Mystery 5: Gravity Tides

Every ten active-play seconds the ball environment cycles through lunar gravity
(5), normal gravity with an oscillating lateral crosswind (17.5), and heavy gravity
(28). Six animated arena indicators change color with the tide, and the HUD shows
the current phase and countdown. AI trajectory prediction uses the active gravity.
Goal kickoffs do not rewind the environment; restarting does. **Tide shifts**
rotate balls, alongside ordinary goals.

</details>

## Bowling personal pause

In 11-player Car Bowling, **M / Pause My Lane** freezes your car, ball, pins, shot
clock, and countdown/celebration timer only. Ten AI lanes keep playing and updating
the leaderboard, including during your ordinary countdowns. Resume preserves your
exact delivery; no racks or scorecards are rebuilt. **Exit Match** is separate and
abandons the match. **R** intentionally restarts all contestants. A suspended or
background-throttled browser tab can still throttle this local simulation.

## Validation

- `npm test`: **110 tests pass**, including the existing sports/Drive/performance
  regressions, five rule sets, swept triggers, independent ownership/progress,
  cooldowns, multi-point goals, tide transitions, visual ownership/disposal,
  mode-switch load epochs, team-format retention, HUD instructions, personal lane
  pause, and roster reconstruction before an in-play mode change.
- `npm run lint` (TypeScript) and `npm run build` pass. The existing nonfatal
  large-bundle warning remains.
- Local Chromium + actual WebGL/engine smoke checks exercised all five mechanics
  and real 1v1/2v2/3v3/5v5/10v10 rosters for each mode. Actual OBJ, embedded GLTF,
  and GLB decoders swapped representative models in every mode while preserving
  ball position/velocity/radius. Ten-second physical AI simulations remained
  finite. Crown capture and charged circuit goals awarded the expected points.
- In a 60-second directly advanced bowling pause check, the human car/ball/pins/
  clock stayed unchanged while all ten AIs completed additional rolls. Resume,
  explicit exit, and return to standard soccer were checked with zero browser
  runtime errors. Screenshots were reviewed after explicit scene rendering.

Network responses for browser model tests were mocked. These checks do **not**
verify live Drive/Netlify connectivity, a deployed v0.4.0, human balance, real-time
FPS, every model in the collection, or maximum-size rosters on real hardware.

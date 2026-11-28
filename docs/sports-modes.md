# Car Bowling and Volleycar — v0.5.0

For the new shared-court Tennis and eleven-field Baseball modes, see
[Car Tennis + Car Baseball](tennis-baseball.md). The format instructions below
apply to Bowling and Volleycar, not the new sports.

Select either mode in **Arena Mode**, choose **Sports Format**, then press **Play**.
Both default to **11-player free-for-all: you + 10 AI rivals**, with individual
scores and a shared live leaderboard. These are local AI matches, not online
multiplayer. Solo bowling and the original 1v1 Volleycar are still selectable.
The soccer team-size buttons remain disabled in sports; use Sports Format instead.
Leaving sports restores a valid format for soccer/GoCar.

## Drive 3D balls

Both sports retain the existing engine ball object and imported GLB/GLTF/OBJ
visual, with a stable spherical collision radius. Rack/rally resets preserve it.
The existing inventory-selection callback requests another Drive model after a
human bowling roll or non-final volley point. Downloads never block play.

In 11-player bowling, each AI has its own physical ball. When an existing Drive
pool/inventory is available, rivals asynchronously obtain normalized 3D model
instances from the shared download/template cache and rotate after their own
rolls. Clones share template resources rather than downloading/decoding a model
for each lane. Late downloads are guarded against resets and mode switches.
Procedural pooled balls remain playable while loading or when Drive is unavailable.

Existing public-folder configuration, optional authenticated access, download
cache, and Netlify limits still apply. This does not bypass permissions, missing
backend routes, or upstream outages, and does not bundle the Drive collection.

## Car Bowling

### 11-player championship

- Eleven separate wood lanes, eleven balls, and **110 pins**. You use the center
  lane; ten rivals bowl physical deliveries on independent racks. Their scores
  come from actual pin contacts, not random score generation.
- Every contestant plays ten frames. Each owns its gutter state, roll timer,
  pin rack, strike/spare bonuses, and tenth-frame fill balls.
- Standings show confirmed points plus each player's current frame/roll.
  Unresolved strike/spare bonuses are not guessed. Ties share first place.
- The match waits for **all eleven** scorecards to finish. If you finish first,
  rivals continue; final results show all eleven contestants, not team totals.
- Rival cars cannot enter another lane, and player resets do not reset AI racks.
  Rivals continue during your countdowns, celebrations, and personal pauses.
- **M / Pause My Lane** freezes only your car, ball, pins, shot clock, and current
  countdown/celebration timer. AI lanes keep running and standings keep updating.
  **M / Resume My Lane** continues your exact delivery without rebuilding racks.
  **Exit Match** explicitly abandons the championship and opens the menu; **R**
  restarts everyone. This is local simulation: a browser suspending a background
  tab can still throttle the whole game.

### Shared bowling rules (also used by Solo Bowling)

- **WASD** aims/drives; **J** boosts into the ball. Deliveries stay low rather than
  receiving soccer's lofted bumper shots. **K** still jumps if desired.
- Cars stop before the orange foul line and cannot drive through the pins.
- Pins knock other pins down. Fallen pins clear before the next roll; standing
  pins remain until the frame ends. Gutter balls cannot rebound into a score.
- Standard ten-frame scoring, spare/strike bonuses, earned tenth-frame fill balls;
  maximum **300**. The scorecard's dots indicate unresolved/unfinished frames.
- A roll ends on settling, passing the rack, clearing all pins, guttering, or a
  13-second moving-ball timeout. An unplayed attempt times out at 30 seconds.

## Volleycar

### 11-player free-for-all

- Eleven colored sectors around a neutral central hub, with radial nets and a
  net around the hub. You defend **cyan sector 1**. Cars stay in their own sector,
  including while airborne; the shared ball can cross nets when high enough.
- The **last player to touch the ball earns +1** when it lands in another
  contestant's sector. Landing in your own sector or the neutral hub, hitting
  out of bounds, or exhausting the 45-second rally clock is your fault:
  **−1 point, minimum zero**. Faults never reward their author.
- First individual to **11 points, win by two over second place**. Opponents'
  points are never pooled into an orange team. A scorer serves next; after a
  fault, service passes to the next contestant.
- Serves launch automatically after the countdown. **WASD** steers; aim the car
  toward a rival when returning. **K** jumps/double jumps; **J** supplies unlimited
  boost. Contact assistance gives a playable airborne return toward that sector.
- AI predicts landings with gravity/drag, steers/brakes, and physically jumps to
  return balls. Varied short/deep placements and bounded rival driving speeds
  avoid an endless sequence of automatic center-court returns.
- Live standings identify all eleven sectors/players. Final results identify the
  individual winner and every score, not a blue-vs-orange team result.

### Original 1v1 format

- Blue/orange rectangular court with a center net. You defend +Z; SKYLINE -Z.
- First to 11, win by two. Ground contact loses that side the point; winner serves.
- Cars stay on their own half even in the air. Low shots bounce off the swept net;
  high shots cross. Wall rebounds remain live; there is no three-touch limit.
- The 45-second rally safety clock awards a point against the last-touch side.

Both formats are arcade variants, not strict regulation volleyball. In Volleycar
and solo bowling, **M** opens the menu. In 11-player bowling, **M** toggles your
personal lane pause. **R** restarts the entire match; controls are in the scoreboard.

## Validation

`npm test`, `npm run lint`, and `npm run build` must pass. The regression suite includes:
standard bowling/fill-ball scoring; independent 11-lane racks, gutters and moving
pins; physical rival deliveries through ten frames; all eleven sector constraints;
swept radial/hub nets; FFA scoring, faults, service, deuce and duplicate-point
protection; waiting for all bowling contestants; format transitions; HUD rendering;
shared-resource cleanup and late-model-download cancellation.

A local headless Chromium smoke test used actual GLB decoding with mocked Drive
responses. It checked eleven cars/lanes and ten imported rival ball models, ran a
complete human 300-point bowling championship (AI scores 193–248), completed an
11-player Volleycar match with a 12–10 top-two finish and contacts from all eleven
cars, preserved the main imported model, and returned to standard two-car soccer
with the sports world removed. No browser runtime errors were observed.
Simulation was advanced directly, not benchmarked at real-time software-WebGL FPS.

Live Google Drive/Netlify connectivity and human playtesting/balance are **not**
verified by these mocked-network checks. Build warnings about existing large
chunks remain nonfatal.

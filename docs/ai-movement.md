# Active AI movement — v0.6.1

This fixes stationary/jump-only-looking behavior without adding a separate mode
or changing the difficulty selector. The improvements apply at every difficulty.

## What was happening

- Eleven-player Volleycar sent non-receiving bots back to exactly the same fixed
  home position. In a baseline ten-second simulation, several rivals recorded
  **zero horizontal travel** while others participated.
- Tennis support cars held fixed grid positions. Intercept selection waited for
  the ball to cross the net, and an idle human could be chosen instead of a
  moving AI teammate. Chasing a distant second-bounce landing also delayed returns.
- Sports steering reused ground throttle in midair, pitching the car instead of
  stabilizing it. Jump requests could begin before the bot reached the intercept.
- Baseball rivals originally changed their aiming rotation but had no actual
  batting-box locomotion.

## Changes

### Volleycar (1v1 and eleven-player)

Both formats share a ground/air pursuit controller. Cars drive to the predicted
intercept, reverse for nearby targets behind them, brake on arrival, and reserve
jumps for close contact. In the air, throttle levels the nose instead of repeatedly
pitching toward a ground target. Drift requires actual speed.

Eleven-player rivals reposition within their own sectors as the predicted play
changes. Their readiness radius and lateral coverage respond to the ball even
before it targets their sector. Existing per-difficulty speed caps, shot arcs,
sector boundaries and scoring rules remain intact; bots do not teleport to balls.

### Tennis (all seven formats on one shared court)

The receiving team is known from the last hit, so a chaser begins positioning
before the ball crosses the net. An idle, distant human does not reserve the only
chaser assignment; a human already near or actively pursuing can still take it.
After a legal bounce, the bot meets the ball's short upcoming path rather than
chasing its distant second landing. Support cars use staggered, ball-responsive
coverage positions instead of fixed spawn coordinates.

All AI receivers leave a corridor around the serve's first landing until it has
bounced. Grounded cars can also volley accidentally; merely suppressing jump is
not enough. The sideline-safe waiting targets preserve the mandatory serve-bounce
rule while allowing pursuit immediately afterward.

### Other modes

A shared, allocation-free-per-frame stall detector for non-GoCar AI watches for
sustained drive commands with very little horizontal movement. After 1.25 seconds
it performs a bounded 0.65-second reverse-and-turn maneuver. It never teleports or
adds engine power. Deliberate idle commands, humans, aerial attempts and normal
movement do not trigger it; a deliberate stop cancels pending recovery. Goalkeeper
waiting/guarding is not replaced by pointless constant patrol. Recovery state is
cleared at kickoffs and sports resets.

GoCar retains its existing route planner, gate/ball waits and reverse recovery
rather than layering a conflicting second recovery controller over them.

Baseball AI now accelerates into a batting stance, steps toward the pitch and
moves back through the follow-through, constrained to its own batting box and
private field. Human batting and driving are unchanged. Bowling still uses real
car launches on private lanes; recovery state is cleared for each delivery.

## Preserved behavior

- All four difficulty levels remain selectable; their profiles still apply.
- This is a common AI movement correction, so Normal uses the corrected movement
  baseline rather than preserving the old movement bugs.
- Human controls, scoring, team sizes, ball rotation and model resources unchanged.
- Tennis remains one court, including 10v10 and 11v11.
- Baseball remains eleven private fields; Bowling remains independent lanes.
- Bowling/Baseball personal pause still freezes the human while rivals continue.
- No bot is required to move when the correct action is to wait, hold a goalkeeper
  position, finish a turn, or respect a pause. Solo Bowling has no AI.

## Verification

- **163 tests passed** (11 new movement regressions), including actual engine car
  physics reaching targets in six directions at all four difficulties, moving
  target pursuit, airborne leveling, jump range, stalled/idle/human recovery,
  changing tennis coverage, serve-corridor safety, chaser selection, all ten
  Volleycar bots driving, and bounded Baseball footwork.
- Chromium real-engine audit: **84 cases** covering all 21 modes at all four
  difficulties. Measured horizontal path length, excluding large reset jumps,
  rather than merely checking finite transforms or nonzero inputs. Every case
  had real AI locomotion; every sports bot moved more than two world units in the
  short samples. Non-sports modes may legitimately contain waiting/guarding cars.
- Eight live-controller cross-court Volleycar drills (left/right at all levels)
  reached within 2.4 world units of the prescribed intercept.
- Full 11v11 Tennis finished **7–3**, with **167 legal returns**, one shared court,
  preserved imported GLB and exactly ten point events. All seven tennis formats
  built correctly. Full Baseball finished all 132 deliveries and twelve human
  model-rotation events, preserving eleven private fields/imported rival models.
- Full eleven-player Bowling and Volleycar games completed. Volleycar ended with
  the leader on 11 and runner-up on 5. Imported GLB survived and returning to
  standard soccer cleaned up the sports worlds/rivals.
- Personal-pause checks kept the human car and ball unchanged while a Bowling
  rival drove over 33 units and a Baseball rival moved over 8 units.
- Zero page runtime errors in these browser checks. Browser Drive responses were
  mocked; actual decoding and simulation ran. These are not live Drive/network,
  maximum-roster frame-rate, or comprehensive human balance guarantees.

TypeScript, production build and the Cloudflare Worker dry-run/workerd smoke are
also run before completing the change. Hosting remains the existing Worker;
no production deployment is performed automatically from the workspace.

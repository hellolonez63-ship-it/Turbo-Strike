# Car Tennis + Car Baseball — v0.5.0

Two new local-AI sports are available under **Arena Mode**. Existing soccer,
GoCar, Bowling, Volleycar and Mystery modes remain available. This is not online
multiplayer.

## Car Tennis: one shared court

Select **Car Tennis**, choose **1v1, 2v2, 3v3, 4v4, 5v5, 10v10 or 11v11**,
then Play. There is exactly **one court**: all blue cars share one half, all orange
cars the other. Cars cannot drive through the net into the opponents' half.
No private courts are created, even in 11v11.

- WASD drives; K jumps/flips; J boosts. Ram/jump into the ball to return it.
- Arcade tie-break scoring: first to **7 points, win by 2**.
- Opening serve is blue, then service alternates in blocks of two points.
- Serves launch automatically. The receiving team must let the serve bounce.
  Later returns can be volleys.
- A first bounce outside the white lines, a landing on the hitter's own side,
  a consecutive same-team touch, or a serve volley loses the point.
- Two bounces without a return wins the point for the hitter. After a legal
  first bounce, a later bounce outside the court is still an unreturned point,
  not a retroactive out.
- The swept net test blocks low shots; high shots can cross. A 35-second rally
  shot clock awards against the last hitter to prevent stuck-ball deadlocks.
- Team AI predicts landings, selects a chaser and covers the remaining court.
  Returns vary in angle/depth instead of repeating an exactly mirrored rally.
- M pauses the shared match/menu; R restarts.

## Car Baseball: eleven independent fields

Select **Car Baseball**, then Play. The format is fixed: **you + 10 AI rivals,
11 separate fields**, one runs leaderboard. This is a batting challenge, not a
nine-inning team baseball simulation. All contestants receive **12 pitches**.

- WASD steers/moves in your batting box. **K swings once at the incoming pitch**;
  time it near the plate. Early swings miss. Facing direction affects fair/foul
  placement; later contact changes launch power. J can boost into the ball.
- Pitches and hit flights are physically stepped; hit distance, fair territory
  and airborne fence clearance classify singles, doubles, triples and home runs.
- Hits advance existing runners by the hit's base count; a home run clears bases.
- Three strikes cause an out. Fouls count as strikes only below two strikes.
  Three outs clear the bases. Every delivery consumes one of the 12 pitches,
  including fouls. The challenge continues until all pitches have been used.
- Rivals use their own ball, pitch phase, swing timing, bases, scores and field.
  Their timing varies deterministically; leaderboard scores are not fabricated.
- Highest runs wins; ties share first place. Completion waits for all 11 players.
- **M / Pause My Field** freezes only your car, ball and pitching timer. All ten
  rivals keep batting, including during your paused opening countdown. Resume
  continues your field. **Exit Match** explicitly abandons the whole challenge.
- R restarts the entire championship, not just the current delivery.

## Existing Drive model integration

The existing human ball is retained, including OBJ/GLTF/GLB visuals and spherical
collision bounds. A single nonblocking rotation event is requested after each
completed tennis point and each human baseball play, including final plays.
AI baseball balls independently request models after their own plays, using the
shared cached templates and existing Drive pool/inventory. Fallbacks remain
playable if no pool exists or a download fails. Generation/play-version checks
prevent old downloads attaching after reset, mode change or disposal. No Drive
files are moved, deleted, republished or bundled by this update.

Existing Drive access, permissions, size limits, backend configuration and
network availability still apply; this is not a live-download availability fix.

## Verification

- `npm test`: **131 tests**, including 21 new rules, physics, formats, geometry,
  disposal, async model guard, personal-pause and scoreboard regressions.
- `npm run lint`: TypeScript check; `npm run build`: production Vite build.
- Chromium real-engine/UI smoke with mocked network responses and an actual
  decoded GLB: all seven tennis roster formats had exactly one court; full
  11v11 match ended 5–7 with 77 legal returns and 12 point events. Baseball
  constructed 11 fields with imported rival models, completed all 132 deliveries,
  emitted 12 human play events, and kept ten AIs advancing during personal pause.
  The human completed with 12 runs; rival scores varied. Exiting back to standard
  soccer cleaned up all private fields/rival balls. Zero page runtime errors.
- Browser traces/screenshots are local scratch artifacts, not committed game
  assets. These checks do not prove live Google Drive/Netlify download reliability,
  real-time performance on every device, mobile layout or human gameplay balance.

Version comes from package.json and remains visible only at the bottom of the
main menu, not during gameplay or on results.

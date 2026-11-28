# Car Bowling and Volleycar — v0.2.0

Select either mode in **Arena Mode**, then press **Play**. These modes have fixed
formats: solo bowling and 1v1 Volleycar against the SKYLINE AI. Team-size controls
are disabled while either is selected; choosing a GoCar format explicitly leaves
the sports mode. Existing soccer, hoops, pinball, and GoCar modes remain available.

## Drive 3D balls

Both sports use the existing engine ball object, not a separate hard-coded sphere
or image. A selected Drive GLB/GLTF/OBJ keeps its normalized 3D visual while the
normal spherical collision radius remains stable. Changing arena modes or
resetting a rack/rally does not dispose or replace that imported model.

The existing inventory-selection callback requests another Drive model after a
bowling roll or a non-final volley point, just as other arena modes rotate after
goals. Downloads are asynchronous; the current model remains playable while the
next model loads. Existing public-folder configuration, optional authenticated
access, download cache, and Netlify limits still apply. With no working Drive
inventory, the default ball is a playable fallback; a new mode cannot bypass
Google permissions, missing backend routes, or upstream outages.

## Car Bowling

- Dedicated wood lane, gutters, aiming arrows, foul line, spectator tiers, and a
  triangular ten-pin rack with lightweight moving/tipping pin impulses.
- **WASD** steers/drives; **J** boosts the car into the ball. Deliveries stay low
  instead of using soccer's lofted bumper shots. **K** still jumps if desired.
- Cars stop before the orange foul line so they cannot drive through the pins.
- Pins can knock down other pins. Fallen pins are removed before the next roll;
  remaining pins stay up until the frame ends. Once a ball enters a gutter it
  cannot score by rebounding into the rack.
- Ten frames, two attempts per open frame, automatic rack resets for strikes,
  spare/strike bonuses, and earned tenth-frame fill balls. Maximum score: **300**.
- The scorecard shows each frame's points; a dot means unresolved bonuses or an
  unfinished frame. The total is confirmed points, not a misleading raw pin sum.
- A delivery ends after settling/passing the rack, clearing all available pins,
  guttering, or a 13-second moving-ball safety timeout. An unplayed attempt times
  out at 30 seconds, so a ball stranded behind the car cannot lock the game.
- Menu/results show the final solo score rather than a blue/orange soccer result.

## Volleycar

- Split blue/orange court, batched mesh net, center barrier, court lines, and
  spectator tiers. Blue (you) defends +Z; orange (AI) defends -Z.
- First to **11**, **win by two**. Floor contact loses that side the rally; there
  is no match timer deciding the winner. A winner keeps service.
- Serves launch automatically after a countdown. **K** jumps/double jumps; **J**
  provides unlimited boost. Solid car-ball contacts get a controlled upward and
  forward assist, making genuine jump returns and spikes practical.
- Cars stay on their own half, even when airborne. Low shots bounce off the net;
  high shots cross. Swept net checks guard against fast-shot tunneling.
- Arcade rules: wall rebounds are live and there is no three-touch limit. A
  45-second rally safety clock awards a point against the last-touch team to
  prevent a stalled rally. This is not strict regulation volleyball.
- The AI predicts landings with drag, brakes before overshooting, and jumps to
  return descending balls. It uses the same physical ball contacts as the player.
- Points get a short celebration and fresh countdown instead of a soccer-goal
  explosion/replay. Menu/restart buttons are included in the compact scoreboard.

## Validation

`npm test`, `npm run lint`, and `npm run build` must pass. Automated tests cover
perfect/open/spare/mixed games, all fill-ball rack cases, invalid pin counts,
scorecard symbols, pin chains/gutters, net crossings, side/foul-line constraints,
deuce/single-point guards, model preservation, and resource disposal.

A local headless Chromium smoke check also exercised actual GLB decoding using a
mock Drive download, kept that imported model through both modes, simulated a
complete 300-point bowling game and an AI-won 0–11 volley match, then returned to
standard soccer. No browser runtime errors were observed. Simulation was advanced
directly for these checks rather than measured in real time on software WebGL.
Desktop screenshots were reviewed for court/lane visibility and HUD overlaps.

Live Google Drive/Netlify connectivity and human playtesting/balance are not
verified by these mocked-network checks. Neither mode is online multiplayer.

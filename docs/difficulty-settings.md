# AI difficulty — v0.6.0

For the common movement corrections applied at every level in v0.6.1, see
[Active AI movement](ai-movement.md). Normal now includes those corrections.

The main menu now has **AI Difficulty · Every Mode** with **Easy, Normal, Hard,
Expert**. One global selection applies to all local AI rivals **and teammates**,
including every soccer mutation, Hoops/Tower/Pinball, all five Mystery arenas,
GoCar, Bowling rivals, both Volleycar formats, Tennis and Baseball.

The selection defaults to Normal, persists in browser local storage under
`ts3d_ai_difficulty`, and appears in a small gameplay badge. Missing/corrupt values
fall back to Normal; blocked storage does not stop play. Mode/format switches,
match resets and replaying do not reset the selection. This is a local preference,
not a cloud/account setting. A changed engine setting does not reset scores or
rebuild the match.

## What changes

| Area | Easy | Normal | Hard / Expert |
| --- | --- | --- | --- |
| Shared AI driving | Gentler control response, limited boost/jump opportunity windows | Original controls | Sharper bounded steering/throttle response |
| Soccer, mutations, Mystery | Smooth deterministic ball-target error | Original prediction/targeting | More responsive driving with existing tactical roles |
| Tennis | Slower coverage and less accurate pursuit | Original shared-court AI | Faster coverage |
| Volleycar, 1v1 and 11-player | Slower coverage, prediction/target errors | Original AI | Faster coverage; stronger 1v1 anticipation |
| GoCar | Slower replanning, small route aim error, less willingness to boost | Original planning/skill | More frequent replanning and higher existing boost-skill probability |
| Bowling rivals | Wider actual starting car aim spread | Original spread | Narrower aim spread |
| Baseball rivals | Earlier, more variable swings and wider batting aim | Original AI timing/aim | Tighter contact timing and aim |

Normal preserves the original profile constants and behavior. Hard and Expert
are progressive tuning, not claims that bots are unbeatable. Independent rival
identities/timing differences remain. No score is generated or changed by the
setting; sports results still come from physical deliveries, collisions and the
existing scoring rules.

Human steering, acceleration, jumping, boost, ball physics, gravity, collision
bounds, scoring, match length, rosters, arena geometry and Drive-loading behavior
are not scaled by difficulty. Bots use the same physical car model: stronger
levels improve control decisions, not engine power or top-speed physics. The
sports steering controllers can request higher approach speeds within those
unchanged physics. Large-roster AI time-slicing remains in place. Controller
adjustments use a reusable input scratch object and do not mutate cached inputs.

**Solo Bowling has no AI**, so the selected setting has nothing to change there.
It does not add or remove rivals. Bowling and Baseball personal pause still leave
independent AI competitors playing; difficulty does not change that pause policy.

## Implementation

- `src/game/difficulty.ts`: typed profiles, validated selection, deterministic
  target error, bounded control tuning.
- `src/components/DifficultySelector.tsx`: accessible four-button selector,
  selected-state description, teammate/solo-play explanation.
- `ArenaEngine.setDifficulty/getDifficulty`: shared setting independent of arena
  and team format, profile propagation to physical Bowling rivals, planner cache
  invalidation, HUD snapshots, central AI-only driving adjustment.
- Existing controllers consume the profile for sport-specific behavior. Baseball
  accepts an optional profile only on its AI path, retaining Normal as default.

## Validation

- **152 tests passed**, including 11 new difficulty regressions: fallback values,
  ordered profiles, input bounds/determinism, Normal identity, cache invalidation,
  all-mode persistence, Bowling physical aim, complete Baseball pitches at every
  level, stronger aggregate Expert batting than Easy, identical human Baseball
  simulation, and accessible selector markup.
- Chromium real-engine/UI smoke: **92 simulations** (21 modes × 4 levels, plus
  Easy/Expert at 200v200 soccer, 11v11 Tennis, 20-player GoCar and 11-player Volleycar).
  All car transforms/velocities remained finite; zero page runtime errors. UI
  selection and storage survived reload. A controlled human-car comparison with
  boost-pad state isolated produced identical physics at every difficulty.
- These are short mode smoke simulations, not complete-match balance testing for
  every mode/level, maximum-roster performance guarantees, or human playtesting.
  Browser networking was mocked; no live Drive/Cloudflare availability claim.
- TypeScript, production Vite build and the existing Cloudflare Worker dry-run/
  workerd routing checks are part of the final validation. Hosting remains the
  existing Worker, not Pages. No deploy or repository publish happens implicitly.

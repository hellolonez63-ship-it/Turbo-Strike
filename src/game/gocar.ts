import * as THREE from 'three';
import { MinPriorityQueue } from './minPriorityQueue';
import { GOCAR_BALL_R, GOCAR_HOLES, type GocarChaosFamily, type GocarPowerId, type GocarPowerInfo } from './types';

export const GOCAR_LANE_HALF_W = 24;
export const GOCAR_LUCKY_BLOCKS_PER_HOLE = 18;
export const GOCAR_LANE_SPACING = 56;
export const GOCAR_TEE_CAR_V = 20;
export const GOCAR_TEE_BALL_V = 32;
export const GOCAR_HOLE1_BACK_EXT = 18;

export type GocarSurface = 'fairway' | 'rough' | 'green' | 'tee' | 'bunker' | 'water' | 'ice' | 'bridge';

export interface GocarHill {
  u: number;
  v: number;
  ru: number;
  rv: number;
  height: number;
  craterDepth?: number;
}

export interface GocarRamp {
  uMin: number;
  uMax: number;
  vMin: number;
  vMax: number;
  hStart: number;
  hEnd: number;
}

export interface GocarZone {
  u: number;
  v: number;
  ru: number;
  rv: number;
}

export interface GocarBridge {
  uMin: number;
  uMax: number;
  vMin: number;
  vMax: number;
  height: number;
  rails: boolean;
}

export interface GocarBoostPad {
  u: number;
  v: number;
  dirU: number;
  dirV: number; // +1 means toward -Z (down the hole!)
  radius: number;
}

export interface GocarWall {
  u: number;
  v: number;
  halfW: number;
  halfL: number;
  height: number;
  yaw: number;
}

export interface GocarPillar {
  u: number;
  v: number;
  radius: number;
  height: number;
}

export interface GocarBumper {
  u: number;
  v: number;
  radius: number;
  height: number;
}

export interface GocarMovingGate {
  uBase: number;
  v: number;
  halfW: number;
  halfL: number;
  height: number;
  ampU: number;
  speed: number;
  phase: number;
}

export interface GocarWindmill {
  u: number;
  v: number;
  hubY: number;
  bladeLen: number;
  bladeThick: number;
  speed: number;
  phase: number;
}

export interface GocarLuckyBlock {
  u: number;
  v: number;
}

export interface GocarCourseTheme {
  id: string;
  name: string;
  accentCss: string;
  skyHex: number;
  parkBedHex: number;
  outerHillHex: number;
  fairwayA: number;
  fairwayB: number;
  greenA: number;
  greenB: number;
  roughHex: number;
  teeHex: number;
  bunkerHex: number;
  iceHex: number;
  waterVertexHex: number;
  waterMatHex: number;
  waterEmissiveHex: number;
  bridgeHex: number;
  railHex: number;
  railEmissiveHex: number;
  wallCapHex: number;
  wallCapEmissiveHex: number;
  foliageRgb: [number, number, number];
}

export const GOCAR_COURSE_THEMES: GocarCourseTheme[] = [
  {
    id: 'emerald_links',
    name: 'EMERALD LINKS',
    accentCss: '#38bdf8',
    skyHex: 0x0d274d,
    parkBedHex: 0x0f3b24,
    outerHillHex: 0x134e2e,
    fairwayA: 0x2eb85c,
    fairwayB: 0x249c4b,
    greenA: 0x4ade80,
    greenB: 0x22c55e,
    roughHex: 0x14532d,
    teeHex: 0x38bdf8,
    bunkerHex: 0xfde68a,
    iceHex: 0xbae6fd,
    waterVertexHex: 0x0e7490,
    waterMatHex: 0x06b6d4,
    waterEmissiveHex: 0x0284c7,
    bridgeHex: 0x78350f,
    railHex: 0x0ea5e9,
    railEmissiveHex: 0x0284c7,
    wallCapHex: 0xf97316,
    wallCapEmissiveHex: 0xea580c,
    foliageRgb: [0.08, 0.44, 0.2],
  },
  {
    id: 'sunset_canyon',
    name: 'SUNSET CANYON',
    accentCss: '#fb923c',
    skyHex: 0x2c1629,
    parkBedHex: 0x4a2518,
    outerHillHex: 0x6b3521,
    fairwayA: 0x84a93c,
    fairwayB: 0x6e912e,
    greenA: 0xa3e635,
    greenB: 0x84cc16,
    roughHex: 0x7c4a1d,
    teeHex: 0xfb923c,
    bunkerHex: 0xfed7aa,
    iceHex: 0xbae6fd,
    waterVertexHex: 0x0f766e,
    waterMatHex: 0x14b8a6,
    waterEmissiveHex: 0x0d9488,
    bridgeHex: 0x7c2d12,
    railHex: 0xf97316,
    railEmissiveHex: 0xea580c,
    wallCapHex: 0xfacc15,
    wallCapEmissiveHex: 0xca8a04,
    foliageRgb: [0.42, 0.36, 0.12],
  },
  {
    id: 'frostfjord_alpine',
    name: 'FROSTFJORD ALPINE',
    accentCss: '#7dd3fc',
    skyHex: 0x081c36,
    parkBedHex: 0x1e3a5f,
    outerHillHex: 0x334155,
    fairwayA: 0x2dd4bf,
    fairwayB: 0x14b8a6,
    greenA: 0x5eead4,
    greenB: 0x2dd4bf,
    roughHex: 0xcbd5e1,
    teeHex: 0x38bdf8,
    bunkerHex: 0xe2e8f0,
    iceHex: 0xe0f2fe,
    waterVertexHex: 0x0369a1,
    waterMatHex: 0x38bdf8,
    waterEmissiveHex: 0x0284c7,
    bridgeHex: 0x475569,
    railHex: 0x38bdf8,
    railEmissiveHex: 0x0284c7,
    wallCapHex: 0x67e8f9,
    wallCapEmissiveHex: 0x06b6d4,
    foliageRgb: [0.16, 0.48, 0.45],
  },
  {
    id: 'neon_cyberpark',
    name: 'NEON CYBERPARK',
    accentCss: '#e879f9',
    skyHex: 0x0c0626,
    parkBedHex: 0x110c2e,
    outerHillHex: 0x1e1647,
    fairwayA: 0x10b981,
    fairwayB: 0x0d9488,
    greenA: 0x34d399,
    greenB: 0x10b981,
    roughHex: 0x312e81,
    teeHex: 0xe879f9,
    bunkerHex: 0xf5d0fe,
    iceHex: 0xa5f3fc,
    waterVertexHex: 0x4c1d95,
    waterMatHex: 0x22d3ee,
    waterEmissiveHex: 0x0891b2,
    bridgeHex: 0x3b0764,
    railHex: 0xe879f9,
    railEmissiveHex: 0xc026d3,
    wallCapHex: 0x22d3ee,
    wallCapEmissiveHex: 0x06b6d4,
    foliageRgb: [0.12, 0.42, 0.48],
  },
  {
    id: 'volcanic_highlands',
    name: 'VOLCANIC HIGHLANDS',
    accentCss: '#f43f5e',
    skyHex: 0x220a14,
    parkBedHex: 0x261215,
    outerHillHex: 0x3f1d20,
    fairwayA: 0x3f7d4e,
    fairwayB: 0x2f633c,
    greenA: 0x4ade80,
    greenB: 0x16a34a,
    roughHex: 0x334155,
    teeHex: 0xf43f5e,
    bunkerHex: 0xfca5a5,
    iceHex: 0x93c5fd,
    waterVertexHex: 0x991b1b,
    waterMatHex: 0xf97316,
    waterEmissiveHex: 0xdc2626,
    bridgeHex: 0x44403c,
    railHex: 0xf43f5e,
    railEmissiveHex: 0xe11d48,
    wallCapHex: 0xfbbf24,
    wallCapEmissiveHex: 0xd97706,
    foliageRgb: [0.35, 0.24, 0.14],
  },
  {
    id: 'sakura_royal',
    name: 'SAKURA ROYAL PARK',
    accentCss: '#f472b6',
    skyHex: 0x191233,
    parkBedHex: 0x18302b,
    outerHillHex: 0x243b37,
    fairwayA: 0x34d399,
    fairwayB: 0x10b981,
    greenA: 0x6ee7b7,
    greenB: 0x34d399,
    roughHex: 0x1e463a,
    teeHex: 0xf472b6,
    bunkerHex: 0xfef3c7,
    iceHex: 0xbae6fd,
    waterVertexHex: 0x0e7490,
    waterMatHex: 0x38bdf8,
    waterEmissiveHex: 0x0284c7,
    bridgeHex: 0x831843,
    railHex: 0xf472b6,
    railEmissiveHex: 0xdb2777,
    wallCapHex: 0xfde047,
    wallCapEmissiveHex: 0xeab308,
    foliageRgb: [0.85, 0.42, 0.62],
  },
];

export interface GocarHoleSpec {
  index: number; // 0..19
  holeNumber: number; // 1..20
  name: string;
  par: number;
  length: number;
  zStart: number; // larger Z (tee end)
  zEnd: number; // smaller Z (green end = zStart - length)
  teeU: number;
  teeCarV: number;
  teeBallV: number;
  cupU: number;
  cupV: number;
  cupRadius: number;
  greenRadiusU: number;
  greenRadiusV: number;
  bowlStrength: number;
  hills: GocarHill[];
  ramps: GocarRamp[];
  bunkers: GocarZone[];
  waters: GocarZone[];
  ices: GocarZone[];
  bridges: GocarBridge[];
  boostPads: GocarBoostPad[];
  walls: GocarWall[];
  pillars: GocarPillar[];
  bumpers: GocarBumper[];
  movingGates: GocarMovingGate[];
  windmills: GocarWindmill[];
  luckyBlocks: GocarLuckyBlock[];
  waypoints: Array<{ u: number; v: number }>;
}

export interface GocarTerrainSample {
  y: number;
  nx: number;
  ny: number;
  nz: number;
  surface: GocarSurface;
}

export interface GocarContestantProfile {
  name: string;
  colorHex: number;
  colorCss: string;
  ballModelLabel: string;
  skill: number;
}

export const GOCAR_PROFILES: GocarContestantProfile[] = [
  { name: 'YOU', colorHex: 0x38bdf8, colorCss: '#38bdf8', ballModelLabel: 'TOUR DIMPLED', skill: 1 },
  { name: 'ACE BOT', colorHex: 0xf59e0b, colorCss: '#f59e0b', ballModelLabel: 'SOLAR CHRONO', skill: 0.96 },
  { name: 'TURBO PRO', colorHex: 0x10b981, colorCss: '#10b981', ballModelLabel: 'VORTEX TURBINE', skill: 0.92 },
  { name: 'APEX RIVAL', colorHex: 0xe879f9, colorCss: '#e879f9', ballModelLabel: 'PRISM CRYSTAL', skill: 0.89 },
  { name: 'NOVA KING', colorHex: 0xf43f5e, colorCss: '#f43f5e', ballModelLabel: 'IMPERIAL METEOR', skill: 0.94 },
  { name: 'BLITZ ACE', colorHex: 0xfacc15, colorCss: '#facc15', ballModelLabel: 'CYBER HEX CORE', skill: 0.95 },
  { name: 'ORBIT TITAN', colorHex: 0x818cf8, colorCss: '#818cf8', ballModelLabel: 'MAGMA REACTOR', skill: 0.9 },
  { name: 'NITRO HAWK', colorHex: 0xfb7185, colorCss: '#fb7185', ballModelLabel: 'GLACIER FROST', skill: 0.93 },
  { name: 'COMET VIPER', colorHex: 0x2dd4bf, colorCss: '#2dd4bf', ballModelLabel: 'SATURN RING', skill: 0.91 },
  { name: 'SOLAR PHANTOM', colorHex: 0xfb923c, colorCss: '#fb923c', ballModelLabel: 'ATOMIC GYRO', skill: 0.94 },
  { name: 'DRIFT SPECTRE', colorHex: 0x22d3ee, colorCss: '#22d3ee', ballModelLabel: 'STEALTH CARBON', skill: 0.91 },
  { name: 'PULSE KNIGHT', colorHex: 0xa3e635, colorCss: '#a3e635', ballModelLabel: 'DISCO PRISM', skill: 0.93 },
  { name: 'QUASAR WOLF', colorHex: 0xc084fc, colorCss: '#c084fc', ballModelLabel: 'QUANTUM KNOT', skill: 0.88 },
  { name: 'IGNITE SHADOW', colorHex: 0xf97316, colorCss: '#f97316', ballModelLabel: 'BIO HAZMAT', skill: 0.95 },
  { name: 'COBALT FALCON', colorHex: 0x60a5fa, colorCss: '#60a5fa', ballModelLabel: 'ROYAL SAPPHIRE', skill: 0.9 },
  { name: 'INFERNO REX', colorHex: 0xef4444, colorCss: '#ef4444', ballModelLabel: 'INFERNO SPIKE', skill: 0.94 },
  { name: 'ARCTIC FLASH', colorHex: 0x7dd3fc, colorCss: '#7dd3fc', ballModelLabel: 'COBALT TURBO', skill: 0.89 },
  { name: 'AURORA LYNX', colorHex: 0x34d399, colorCss: '#34d399', ballModelLabel: 'AURORA GEM', skill: 0.92 },
  { name: 'CROWN TITAN', colorHex: 0xfde047, colorCss: '#fde047', ballModelLabel: 'GOLD TROPHY', skill: 0.97 },
  { name: 'OMEGA VIPER', colorHex: 0xf472b6, colorCss: '#f472b6', ballModelLabel: 'CRIMSON VIPER', skill: 0.96 },
];

const BASE_GOCAR_POWERS: GocarPowerInfo[] = [
  { id: 'crosswind', name: 'CROSSWIND GALE', desc: 'Gusts push balls sideways', color: '#38bdf8' },
  { id: 'tiny_cup', name: 'MICRO CUP', desc: 'Cup shrinks 35% + strict lip-outs', color: '#f59e0b' },
  { id: 'cup_repulsor', name: 'CUP REPULSOR', desc: 'Pulsing barrier repels fast shots', color: '#e879f9' },
  { id: 'black_ice', name: 'BLACK ICE', desc: 'Ultra-slick turf makes balls glide', color: '#7dd3fc' },
  { id: 'heavy_gravity', name: 'HEAVY GRAVITY', desc: '1.45x gravity & heavy drag', color: '#a855f7' },
  { id: 'moon_bounce', name: 'MOON BOUNCE', desc: 'Low gravity & hyper-bouncy walls', color: '#2dd4bf' },
  { id: 'green_guardian', name: 'GREEN GUARDIAN', desc: 'Orbiting blocker + 1.5x obstacles', color: '#f43f5e' },
  { id: 'quake_tremor', name: 'QUAKE TREMORS', desc: 'Seismic jolts nudge resting balls', color: '#fb923c' },
  { id: 'curve_spin', name: 'MAGNUS CURVE', desc: 'Strong spin bends shots mid-roll', color: '#facc15' },
  { id: 'ball_oil_slick', name: 'BALL OIL SLICK', desc: 'Ball surfaces turn slick and add extra roll distance', color: '#84cc16' },
  { id: 'cup_vacuum', name: 'CUP VACUUM', desc: 'Magnetic vortex pulls balls within 45u into cup', color: '#ec4899' },
  { id: 'mega_cup', name: 'TITAN CUP', desc: 'Cup expands 2.5x with massive entry zone', color: '#10b981' },
  { id: 'cup_funnel', name: 'GRAVITY FUNNEL', desc: 'Terrain slopes inward directly into the cup', color: '#06b6d4' },
  { id: 'wormhole_cup', name: 'WORMHOLE SINK', desc: 'Balls touching rim sink instantly without lip-out', color: '#8b5cf6' },
  { id: 'super_nitro', name: 'NITRO STRIKE', desc: 'Car hits launch balls with +65% kinetic drive', color: '#f97316' },
  { id: 'sonic_boom', name: 'SONIC SHOCKWAVE', desc: 'Hard strikes release explosive forward shockwave', color: '#0ea5e9' },
  { id: 'pinball_turbo', name: 'HYPER PINBALL', desc: 'Bumpers launch balls at 2x extreme speed', color: '#d946ef' },
  { id: 'boulder_smash', name: 'JUGGERNAUT BALL', desc: 'Heavy balls punch straight through moving gates', color: '#64748b' },
  { id: 'zero_drag', name: 'VACUUM FLIGHT', desc: 'Airborne balls maintain momentum with zero drag', color: '#38bdf8' },
  { id: 'afterburner', name: 'JET THRUSTER', desc: 'Balls ignite rocket afterburners after each hit', color: '#f43f5e' },
  { id: 'quantum_tunnel', name: 'PHASE SHIFT', desc: 'Balls phase through obstacles without rebound', color: '#a855f7' },
  { id: 'infinite_boost', name: 'PERPETUAL BOOST', desc: 'Car boost stays locked at 100% infinite power', color: '#22d3ee' },
  { id: 'ball_super_jump', name: 'BALLISTIC SUPER-JUMP', desc: 'Ball contacts trigger a huge vertical launch', color: '#4ade80' },
  { id: 'ball_terrain_roll', name: 'FAIRWAY ROLLER', desc: 'Balls keep momentum through rough and bunker terrain', color: '#eab308' },
  { id: 'ball_sticky_turf', name: 'BALL GRIP COATING', desc: 'Adds reliable traction and stabilizes ball roll', color: '#14b8a6' },
  { id: 'magnet_car', name: 'TRACTOR BEAM', desc: 'Car front draws nearby balls toward bumper', color: '#6366f1' },
  { id: 'phantom_dash', name: 'PHANTOM GHOST', desc: 'Car drives through windmills and moving gates', color: '#818cf8' },
  { id: 'turbo_draft', name: 'SLIPSTREAM DRAFT', desc: 'Car top speed boosted +40% on all turf', color: '#fbbf24' },
  { id: 'ball_low_gravity', name: 'LOW-GRAVITY BALL', desc: 'Balls float longer and carry further through the air', color: '#34d399' },
  { id: 'water_freeze', name: 'FROZEN LAGOON', desc: 'Water freezes solid into drivable glossy ice', color: '#67e8f9' },
  { id: 'trampoline_rough', name: 'TRAMPOLINE ROUGH', desc: 'Rough grass bounces balls into aerial launches', color: '#a3e635' },
  { id: 'golden_runway', name: 'HYPER SPEEDPADS', desc: 'Boost pads propel cars & balls at 3x speed', color: '#fbbf24' },
  { id: 'velvet_green', name: 'VELVET GREEN', desc: 'Putting greens have zero bump & true roll', color: '#22c55e' },
  { id: 'sticky_turf', name: 'VELCRO FAIRWAY', desc: 'High fairway friction prevents overshoot', color: '#15803d' },
  { id: 'neon_rebound', name: 'HYPER BARRIERS', desc: 'Lane boundary walls slingshot balls forward', color: '#f472b6' },
  { id: 'zero_gravity', name: 'ZERO GRAVITY', desc: 'Near-zero gravity causes floating orbit shots', color: '#c084fc' },
  { id: 'antigravity_zone', name: 'GREEN LEVITATION', desc: 'Low gravity over green drops shots into cup', color: '#93c5fd' },
  { id: 'cyclone_lift', name: 'CYCLONE FUNNEL', desc: 'Updrafts swirl rolling balls up and forward', color: '#38bdf8' },
  { id: 'solar_plasma', name: 'PLASMA SURGE', desc: 'Hits unleash blazing speed + plasma trails', color: '#f97316' },
  { id: 'lightning_bolt', name: 'ZEUS VOLT', desc: 'Electric bolt zips nearest ball 8u toward flag', color: '#fde047' },
  { id: 'cluster_strike', name: 'CLUSTER HARMONY', desc: 'Hitting one ball impulses all unsunk balls', color: '#ec4899' },
  { id: 'homing_glide', name: 'SEEKER CORE', desc: 'Airborne balls steer trajectory toward the cup', color: '#60a5fa' },
  { id: 'ghost_ball', name: 'PHANTOM SPHERE', desc: 'Balls pass cleanly through other golf balls', color: '#cbd5e1' },
  { id: 'billiards_split', name: 'TRICK SHOT', desc: 'Ball-to-ball collisions add +50% velocity', color: '#e879f9' },
  { id: 'auto_putt', name: 'PUTT ASSIST', desc: 'Putts within 15u lock trajectory onto hole', color: '#4ade80' },
  { id: 'stroke_refund', name: 'PAR FORGIVENESS', desc: 'Instantly deducts 2 strokes from scorecard', color: '#2dd4bf' },
  { id: 'free_hits', name: 'GHOST HITS', desc: 'Next 3 ball hits add 0 strokes to counter', color: '#38bdf8' },
  { id: 'lucky_clover', name: 'CLOVER LUCK', desc: '50% chance each shot counts as 0 strokes', color: '#10b981' },
  { id: 'hazard_shield', name: 'WATER IMMUNITY', desc: 'Water recovery adds ZERO penalty strokes', color: '#06b6d4' },
  { id: 'gate_freeze', name: 'GATE CHRONO LOCK', desc: 'All moving obstacle gates freeze in place', color: '#93c5fd' },
  { id: 'windmill_stall', name: 'WINDMILL BRAKE', desc: 'Windmill blade rotation slows down by 85%', color: '#facc15' },
  { id: 'bumper_storm', name: 'NEON FLIPPERS', desc: 'Pinball bumpers grant cars 100% full rocket boost', color: '#d946ef' },
  { id: 'aim_tracer', name: 'LASER TRAJECTORY', desc: 'Draws precision laser line directly to cup', color: '#22d3ee' },
  { id: 'gyro_lock', name: 'GYRO STABILIZER', desc: 'Balls roll in laser-straight line with zero wobble', color: '#a7f3d0' },
  { id: 'overdrive_kick', name: 'KINETIC HAMMER', desc: 'Strikes deliver maximum punch for long drives', color: '#f43f5e' },
  { id: 'canyon_funnel', name: 'CANYON CORRIDOR', desc: 'Banked walls funnel balls toward fairway center', color: '#e0e7ff' },
  { id: 'ball_glide', name: 'BALL GLIDER', desc: 'Airborne balls glide with greatly reduced gravity', color: '#38bdf8' },
  { id: 'magnet_cup', name: 'PULSE MAGNET', desc: 'Periodic magnetic pulse draws balls closer', color: '#f472b6' },
  { id: 'ball_ice_grip', name: 'ICE-GRIP BALL', desc: 'Balls gain extra traction and control on icy surfaces', color: '#67e8f9' },
  { id: 'super_rollout', name: 'DIAMOND COATING', desc: 'Quadruples fairway roll distance on drives', color: '#818cf8' },
  { id: 'crater_shield', name: 'CRATER RIM RAMP', desc: 'Volcano rim funnels rolling balls straight in', color: '#fb923c' },
  { id: 'tailwind_boost', name: 'TAILWIND SPRINT', desc: 'Steady wind continuously pushes balls forward', color: '#7dd3fc' },
  { id: 'drift_spark', name: 'DRIFT OVERDRIVE', desc: 'Drifting charges explosive speed on release', color: '#fbbf24' },
  { id: 'rebound_cannon', name: 'WALL CANNON', desc: 'Side barrier bounces accelerate balls forward', color: '#f43f5e' },
  { id: 'albatross_blessing', name: 'ALBATROSS GIFT', desc: 'Instantly deducts 3 strokes from scorecard', color: '#34d399' },
  { id: 'feather_touch', name: 'FEATHER PUTTER', desc: 'Putts under 18 kph sink with zero lip-out', color: '#c4b5fd' },
  { id: 'mega_bounce', name: 'SUPERBALL RUBBER', desc: 'Balls bounce 3x higher off turf and ramps', color: '#ec4899' },
  { id: 'speed_brake', name: 'AIR BRAKES', desc: 'Reversing brakes rolling ball to safe stop', color: '#94a3b8' },
  { id: 'phantom_cup', name: 'EXTENDED BEAM', desc: 'Cup beacon shines 160 units into the sky', color: '#38bdf8' },
  { id: 'gold_rush', name: 'MIDAS ACCEL', desc: 'Adds +15% permanent car acceleration', color: '#facc15' },
  { id: 'hydro_boost', name: 'WATER LAUNCHPAD', desc: 'Water bounces ball back onto fairway with speed', color: '#06b6d4' },
  { id: 'micro_boulders', name: 'COMPACT MASS', desc: 'Dense ball mass ignores wind deflections', color: '#64748b' },
  { id: 'sonic_drift', name: 'TURBO DRIFT', desc: 'Drifting refills full rocket boost instantly', color: '#a855f7' },
  { id: 'gravity_well', name: 'GREEN SINGULARITY', desc: 'Green creates gravitational vortex to cup', color: '#8b5cf6' },
  { id: 'ball_hyper_jump', name: 'ORBITAL BALL LAUNCH', desc: 'A powerful shot pulse sends balls into a high arc', color: '#22d3ee' },
  { id: 'precision_line', name: 'TRUE ROLL', desc: 'Tournament greens grant pure true-line roll', color: '#10b981' },
  { id: 'kinetic_fuse', name: 'KINETIC CONVERT', desc: 'Obstacle hits convert into forward ball speed', color: '#f97316' },
  { id: 'shield_pierce', name: 'BARRIER DRILL', desc: 'Ball punches through repulsors and guardians', color: '#ef4444' },
  { id: 'fairway_magnet', name: 'FAIRWAY TETHER', desc: 'Curving shots stay tethered to fairway center', color: '#84cc16' },
  { id: 'prism_spark', name: 'PRISM RAINBOW', desc: 'Vivid rainbow trails give +20% roll speed', color: '#e879f9' },
  { id: 'wind_calm', name: 'PERFECT CALM', desc: 'Eliminates crosswinds for laser-straight roll', color: '#93c5fd' },
  { id: 'spring_turf', name: 'SPRING TURF', desc: 'Low bounces spring forward like springboards', color: '#a3e635' },
  { id: 'rocket_ram', name: 'RAMMING PROW', desc: 'Car smashes obstacle gates without slowdown', color: '#dc2626' },
  { id: 'vortex_funnel', name: 'CUP VORTEX', desc: 'Continuous vortex pulls balls within 30 units', color: '#d946ef' },
  { id: 'eagle_eye', name: 'EAGLE VISION', desc: 'Expansive elevated camera angle on all shots', color: '#38bdf8' },
  { id: 'championship_crown', name: 'ROYAL FINISH', desc: 'Automatic -1 bonus stroke on hole completion', color: '#eab308' },
  { id: 'quantum_anchor', name: 'QUANTUM ANCHOR', desc: 'Balls brake instantly after entering the green', color: '#6366f1' },
  { id: 'hyperdrive_pulse', name: 'HYPERDRIVE CORE', desc: 'Neon speed trails grant +25% top velocity', color: '#06b6d4' },
];

const GOCAR_CHAOS_FAMILIES: Array<{ id: GocarChaosFamily; name: string; desc: string; color: string }> = [
  { id: 'ball_reverse_roll', name: 'BACKSPIN REVERSAL', desc: 'Timed pulses flip every ball’s velocity back along its path', color: '#ff4d6d' },
  { id: 'ball_steering_wobble', name: 'WOBBLE-ROLL JAM', desc: 'Oscillating side forces knock balls off their line', color: '#ff7a45' },
  { id: 'ball_speed_surge', name: 'BALL SPEED SURGE', desc: 'Periodic acceleration pulses send balls racing without warning', color: '#fbbf24' },
  { id: 'boost_drain', name: 'BOOST SIPHON', desc: 'Rocket boost drains to limit car speed', color: '#a855f7' },
  { id: 'ball_gravity_crush', name: 'GRAVITY CRUSH', desc: 'A crushing gravity field slams every ball toward the turf', color: '#6366f1' },
  { id: 'ball_crosswind', name: 'BALL-SNATCHING CROSSWIND', desc: 'Violent gusts shove rolling and airborne balls sideways', color: '#38bdf8' },
  { id: 'ball_spinout', name: 'SPINOUT SPIRAL', desc: 'Extreme spin curves every shot into a wild spiral', color: '#ec4899' },
  { id: 'ball_superbounce', name: 'SUPERBALL DETONATION', desc: 'Ground contact launches balls skyward with huge rebounds', color: '#34d399' },
  { id: 'ball_scale', name: 'SIZE-SHIFT SPHERE', desc: 'Balls pulse between tiny and oversized, changing their bounce', color: '#e879f9' },
  { id: 'ball_slip', name: 'SLICK BALL ROLL', desc: 'A slippery surface strips grip and sends balls skidding', color: '#94a3b8' },
  { id: 'ball_gravity', name: 'ORBITAL GRAVITY FLIP', desc: 'Golf balls gain crushing or moon-like gravity', color: '#8b5cf6' },
  { id: 'ball_turbo', name: 'BALLISTIC OVERDRIVE', desc: 'Every rolling ball accelerates toward absurd speed', color: '#f97316' },
  { id: 'ball_drag', name: 'MOLASSES FIELD', desc: 'Air and turf drag can kill a shot instantly', color: '#78350f' },
  { id: 'ball_sidewind', name: 'BALL-SNATCHING TORNADO', desc: 'A crosswind tears balls sideways off their line', color: '#06b6d4' },
  { id: 'ball_curve', name: 'CURVEBALL APOCALYPSE', desc: 'Shots bend violently in mid-flight', color: '#facc15' },
  { id: 'ball_bounce', name: 'SUPERBALL DETONATION', desc: 'Ground contact launches balls skyward', color: '#fb7185' },
  { id: 'ball_shuffle', name: 'SCRAMBLE SHOT', desc: 'Random bursts scatter active balls in all directions', color: '#d946ef' },
  { id: 'ball_magnet', name: 'RIVAL MAGNET', desc: 'Balls are yanked toward the nearest car', color: '#ef4444' },
  { id: 'ball_repulse', name: 'REPULSOR FIELD', desc: 'Balls are blasted away from every nearby car', color: '#22d3ee' },
  { id: 'cup_pull', name: 'SINGULARITY CUP', desc: 'An extreme vortex drags balls toward the cup', color: '#c084fc' },
  { id: 'cup_push', name: 'CUP REJECTION', desc: 'The cup violently ejects incoming balls', color: '#f43f5e' },
  { id: 'cup_speed', name: 'IMPOSSIBLE LIP SPEED', desc: 'Cup entry speed swings from crawl to rocket-fast', color: '#f59e0b' },
  { id: 'obstacle_rush', name: 'OBSTACLE OVERCLOCK', desc: 'Gates and bumpers accelerate and hit harder', color: '#dc2626' },
  { id: 'windmill_chaos', name: 'WINDMILL WHIRLWIND', desc: 'Windmills spin up and throw extra gusts', color: '#14b8a6' },
  { id: 'ball_terrain_tilt', name: 'FAIRWAY BALL TILT', desc: 'A hard sideways slope pulls shots away from their aim', color: '#84cc16' },
  { id: 'ball_random_chaos', name: 'TOTAL BALL CHAOS', desc: 'Random shocks scatter balls in every direction', color: '#ffffff' },
  { id: 'ball_brake_lock', name: 'BALL MOMENTUM LOCK', desc: 'A force field drains ball speed almost instantly', color: '#64748b' },
  { id: 'car_boost_surge', name: 'BOOST REACTOR LEAK', desc: 'Uncommanded rocket thrust fires every few seconds', color: '#f97316' },
  { id: 'ball_reverse_thrust', name: 'REVERSE ROLLOUT', desc: 'Thrust pulses reverse a ball’s travel direction', color: '#ef4444' },
  { id: 'ball_lane_rail', name: 'BALL LANE-RAIL MAGNET', desc: 'A magnetic rail yanks balls across the lane', color: '#06b6d4' },
  { id: 'car_rubberband', name: 'RUBBER-BAND RACE', desc: 'Course position triggers violent speed swings', color: '#f59e0b' },
  { id: 'ball_traction_flip', name: 'BALL TRACTION FLIP', desc: 'Ball grip reverses in pulses and wrecks shot control', color: '#a855f7' },
  { id: 'car_speed_cap', name: 'ENGINE GOVERNOR FAILURE', desc: 'A crushing speed governor limits every car', color: '#94a3b8' },
  { id: 'car_speed_burst', name: 'UNSTABLE AFTERBURNER', desc: 'Cars receive repeated uncontrolled speed surges', color: '#fb7185' },
  { id: 'ball_brake_pulse', name: 'PULSE-BRAKE BALL', desc: 'Rhythmic drag repeatedly kills a ball’s momentum', color: '#475569' },
  { id: 'ball_slalom', name: 'SLALOM SHOT', desc: 'Balls are forced into violent side-to-side sweeps', color: '#22c55e' },
  { id: 'ball_airlift', name: 'BALLISTIC AIRLIFT', desc: 'Timed lift pulses launch balls off the fairway', color: '#38bdf8' },
  { id: 'ball_repulsor_aura', name: 'BALL REPULSOR AURA', desc: 'Balls blast away from nearby cars', color: '#f43f5e' },
  { id: 'ball_suction_field', name: 'BALL SUCTION FIELD', desc: 'Balls are dragged toward nearby cars', color: '#c084fc' },
  { id: 'ball_shockwave', name: 'BALL SHOCKWAVE', desc: 'Close passes trigger explosive radial ball knockback', color: '#dc2626' },
  { id: 'ball_reverse_drive', name: 'BACKSPIN REVERSAL', desc: 'Shots are violently driven back toward their shooter', color: '#e11d48' },
  { id: 'ball_spiral', name: 'SPIRAL TRAJECTORY', desc: 'Balls corkscrew across the fairway in flight', color: '#7c3aed' },
  { id: 'ball_orbit', name: 'CAR-ORBIT GRAVITY', desc: 'Balls whip around nearby cars instead of rolling straight', color: '#8b5cf6' },
  { id: 'ball_stasis', name: 'MOMENTUM BLACKOUT', desc: 'Ball momentum is drained almost instantly', color: '#334155' },
  { id: 'ball_timewarp', name: 'TIME-SLIP ROLLOUT', desc: 'Ball speed surges and stalls in rapid time pulses', color: '#0ea5e9' },
  { id: 'ball_slingshot', name: 'SLINGSHOT FAIRWAY', desc: 'Periodic bursts launch every ball forward unpredictably', color: '#f97316' },
  { id: 'ball_homing', name: 'CUP-SEEKING WARHEAD', desc: 'Balls home aggressively toward the cup', color: '#a855f7' },
  { id: 'ball_lane_snap', name: 'BALL LANE-SNAP', desc: 'Shots are magnetically yanked toward lane edges', color: '#14b8a6' },
  { id: 'ball_rain', name: 'BALLISTIC RAINSTORM', desc: 'Vertical blasts repeatedly throw balls into the air', color: '#38bdf8' },
  { id: 'ball_wobble', name: 'WOBBLE-ROLL COLLAPSE', desc: 'A lateral oscillation wrecks every ball line', color: '#eab308' },
  { id: 'ball_gravity_flip', name: 'GRAVITY POLARITY FLIP', desc: 'Balls are pulled upward instead of down', color: '#6366f1' },
  { id: 'ball_speed_limit', name: 'ROLLING SPEED LIMIT', desc: 'A severe cap prevents balls from reaching targets', color: '#64748b' },
  { id: 'ball_speed_burst', name: 'KINETIC DETONATOR', desc: 'Rolling balls accelerate explosively over time', color: '#f43f5e' },
  { id: 'ball_spin', name: 'SPIN-CONTROL FAILURE', desc: 'Extreme spin bends and destabilizes every shot', color: '#facc15' },
  { id: 'ball_sticky', name: 'ADHESIVE FAIRWAY', desc: 'Course contact rapidly glues balls to the turf', color: '#78350f' },
  { id: 'ball_meteor', name: 'METEOR-STRIKE BOUNCE', desc: 'Timed impacts launch balls into high, wild arcs', color: '#fb7185' },
  { id: 'cup_sidewind', name: 'CUP-SIDEWAYS DRIFT', desc: 'A lateral force sweeps balls across the cup', color: '#06b6d4' },
  { id: 'cup_swirl', name: 'CUP-SWIRL VORTEX', desc: 'Balls spiral around the lip instead of dropping', color: '#d946ef' },
  { id: 'cup_vacuum', name: 'CUP VACUUM OVERLOAD', desc: 'An enormous suction field drags balls toward the hole', color: '#c084fc' },
  { id: 'cup_decoy', name: 'PHANTOM CUP DECOY', desc: 'A false-gravity field repels balls from the real cup', color: '#ef4444' },
  { id: 'cup_surge', name: 'CUP LIP TIME-SURGE', desc: 'Entry speed requirements swing wildly over time', color: '#f59e0b' },
];

const CHAOS_TIER_NAMES = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
export const GOCAR_CHAOS_POWER_COUNT = GOCAR_CHAOS_FAMILIES.length * CHAOS_TIER_NAMES.length;
export const GOCAR_CHAOS_POWERS: GocarPowerInfo[] = GOCAR_CHAOS_FAMILIES.flatMap((family, familyIndex) =>
  CHAOS_TIER_NAMES.map((tierName, tierIndex) => {
    const chaosTier = tierIndex + 1;
    const serial = familyIndex * CHAOS_TIER_NAMES.length + chaosTier;
    return {
      id: `chaos_${String(serial).padStart(3, '0')}` as GocarPowerId,
      name: `${family.name} ${tierName}`,
      desc: `${family.desc} · CHAOS TIER ${chaosTier}/10 · affects every racer`,
      color: family.color,
      chaosFamily: family.id,
      chaosTier,
    };
  }),
);
export const GOCAR_CHAOS_POWER_BY_ID = new Map(
  GOCAR_CHAOS_POWERS.map((power) => [power.id, power] as const),
);
export const GOCAR_POWERS: GocarPowerInfo[] = [...BASE_GOCAR_POWERS, ...GOCAR_CHAOS_POWERS];

export type GocarChaosModifiers = Record<GocarChaosFamily, number>;
export function createGocarChaosModifiers(): GocarChaosModifiers {
  return Object.fromEntries(GOCAR_CHAOS_FAMILIES.map(({ id }) => [id, 0])) as GocarChaosModifiers;
}
export function updateGocarChaosModifiers(
  activePowerIds: readonly GocarPowerId[],
  out: GocarChaosModifiers,
): void {
  for (const { id } of GOCAR_CHAOS_FAMILIES) out[id] = 0;
  for (const id of activePowerIds) {
    const power = GOCAR_CHAOS_POWER_BY_ID.get(id);
    if (!power?.chaosFamily || !power.chaosTier) continue;
    out[power.chaosFamily] = Math.max(out[power.chaosFamily], power.chaosTier / 10);
  }
}

export function rollGocarHolePowers(holeIdx: number): GocarPowerId[] {
  const count = holeIdx >= 12 ? 3 : holeIdx >= 5 && Math.random() < 0.65 ? 2 : 1;
  const pool = [...GOCAR_POWERS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  return pool.slice(0, count).map((p) => p.id);
}

export function scoreGocarAiBallTarget(input: {
  carDistance: number;
  cupDistance: number;
  ballSpeed: number;
  cupAlignment: number;
  alreadySinking: boolean;
  clearLineToCup: boolean;
}): number {
  const progress = input.ballSpeed > 2.5 ? input.cupAlignment : 0;
  const projectedCupDistance = Math.max(0, input.cupDistance - Math.max(0, progress) * Math.min(18, input.ballSpeed * 0.28));
  const runawayPenalty = progress < -0.15 ? Math.min(28, input.ballSpeed * 0.55) : 0;
  return input.carDistance + projectedCupDistance * 0.35 + runawayPenalty
    + (input.clearLineToCup ? 0 : 4.5) + (input.alreadySinking ? 260 : 0);
}

export function rollGocarBallCount(): number {
  return Math.floor(Math.random() * 15) + 1;
}

export function getGocarLaneCenterX(laneIdx: number, laneCount: number): number {
  return (laneIdx - (laneCount - 1) * 0.5) * GOCAR_LANE_SPACING;
}

function createSeededRng(seed: number): () => number {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function mirrorHoleSpecHorizontally(h: GocarHoleSpec): void {
  h.teeU = -h.teeU;
  h.cupU = -h.cupU;
  for (const hill of h.hills) hill.u = -hill.u;
  for (const r of h.ramps) {
    const oldMin = r.uMin;
    r.uMin = -r.uMax;
    r.uMax = -oldMin;
  }
  for (const b of h.bunkers) b.u = -b.u;
  for (const w of h.waters) w.u = -w.u;
  for (const ic of h.ices) ic.u = -ic.u;
  for (const br of h.bridges) {
    const oldMin = br.uMin;
    br.uMin = -br.uMax;
    br.uMax = -oldMin;
  }
  for (const bp of h.boostPads) {
    bp.u = -bp.u;
    bp.dirU = -bp.dirU;
  }
  for (const w of h.walls) {
    w.u = -w.u;
    w.yaw = -w.yaw;
  }
  for (const p of h.pillars) p.u = -p.u;
  for (const bm of h.bumpers) bm.u = -bm.u;
  for (const mg of h.movingGates) {
    mg.uBase = -mg.uBase;
    mg.phase += Math.PI;
  }
  for (const wm of h.windmills) {
    wm.u = -wm.u;
    wm.speed = -wm.speed;
  }
  for (const wp of h.waypoints) wp.u = -wp.u;
}

function isLuckySpotClear(h: GocarHoleSpec, u: number, v: number): boolean {
  if (u < -GOCAR_LANE_HALF_W + 3.8 || u > GOCAR_LANE_HALF_W - 3.8) return false;
  if (v < 42 || v > h.length - 14) return false;
  if (Math.hypot(u - h.cupU, v - h.cupV) < 10.5) return false;

  for (const w of h.walls) {
    const dx = u - w.u;
    const dz = w.v - v;
    const c = Math.cos(w.yaw);
    const s = Math.sin(w.yaw);
    const lx = dx * c - dz * s;
    const lz = dx * s + dz * c;
    if (Math.abs(lx) < w.halfW + 2.8 && Math.abs(lz) < w.halfL + 2.8) return false;
  }
  for (const p of h.pillars) {
    if (Math.hypot(u - p.u, v - p.v) < p.radius + 2.8) return false;
  }
  for (const b of h.bumpers) {
    if (Math.hypot(u - b.u, v - b.v) < b.radius + 2.8) return false;
  }
  for (const mg of h.movingGates) {
    if (Math.abs(v - mg.v) < mg.halfL + 3.0) return false;
  }
  for (const wm of h.windmills) {
    if (Math.abs(v - wm.v) < 4.5 && Math.abs(u - wm.u) < wm.bladeLen + 2) return false;
  }

  let onBridge = false;
  for (const br of h.bridges) {
    if (u >= br.uMin + 1.5 && u <= br.uMax - 1.5 && v >= br.vMin + 1 && v <= br.vMax - 1) {
      onBridge = true;
      break;
    }
    if (u >= br.uMin - 1.5 && u <= br.uMax + 1.5 && v >= br.vMin - 1.5 && v <= br.vMax + 1.5) {
      return false;
    }
  }
  if (!onBridge) {
    for (const wt of h.waters) {
      const eu = (u - wt.u) / Math.max(1, wt.ru + 2.4);
      const ev = (v - wt.v) / Math.max(1, wt.rv + 2.4);
      if (eu * eu + ev * ev <= 1) return false;
    }
  }
  return true;
}

export function buildGocarCourseSpecs(seed = 1): GocarHoleSpec[] {
  const specs: GocarHoleSpec[] = [];
  let cursorZ = 20;

  const pushHole = (
    idx: number,
    name: string,
    par: number,
    length: number,
    build: (h: GocarHoleSpec) => void,
  ) => {
    const cupR = Math.max(2.72, 3.48 - idx * 0.04);
    const greenR = Math.max(9.5, 12.6 - idx * 0.14);
    const hole: GocarHoleSpec = {
      index: idx,
      holeNumber: idx + 1,
      name,
      par,
      length,
      zStart: cursorZ,
      zEnd: cursorZ - length,
      teeU: 0,
      teeCarV: GOCAR_TEE_CAR_V,
      teeBallV: GOCAR_TEE_BALL_V,
      cupU: 0,
      cupV: length - 19,
      cupRadius: cupR,
      greenRadiusU: greenR,
      greenRadiusV: greenR + 0.5,
      bowlStrength: 0,
      hills: [],
      ramps: [],
      bunkers: [],
      waters: [],
      ices: [],
      bridges: [],
      boostPads: [],
      walls: [],
      pillars: [],
      bumpers: [],
      movingGates: [],
      windmills: [],
      luckyBlocks: [],
      waypoints: [],
    };
    build(hole);
    if (hole.waypoints.length === 0) {
      hole.waypoints.push({ u: hole.cupU, v: hole.cupV });
    }
    specs.push(hole);
    cursorZ -= length;
  };

  // Hole 1: Sloped Opener (requires real speed control on the elevated green)
  pushHole(0, 'WELCOME RIDGE', 3, 114, (h) => {
    h.hills.push({ u: 0, v: 94, ru: 16, rv: 16, height: 2.2 });
    h.bunkers.push({ u: -10, v: 86, ru: 6.5, rv: 8 }, { u: 10, v: 86, ru: 6.5, rv: 8 });
  });

  // Hole 2: Angled Bank & Guarded Green
  pushHole(1, 'CORNER BANK', 3, 126, (h) => {
    h.cupU = 10;
    h.walls.push({ u: -9, v: 70, halfW: 12, halfL: 2.2, height: 7.0, yaw: 0.44 });
    h.bunkers.push({ u: -10, v: 98, ru: 8.5, rv: 9 }, { u: 14, v: 112, ru: 5.5, rv: 7 });
    h.waypoints.push({ u: 8, v: 70 }, { u: 10, v: 107 });
  });

  // Hole 3: Twin Bunkers & Center Pillar Choke
  pushHole(2, 'TWIN BUNKERS', 3, 134, (h) => {
    h.bunkers.push(
      { u: -10.5, v: 76, ru: 8.5, rv: 13 },
      { u: 10.5, v: 76, ru: 8.5, rv: 13 },
      { u: 0, v: 100, ru: 6.5, rv: 5.5 },
    );
    h.pillars.push({ u: 0, v: 58, radius: 2.6, height: 7.5 });
    h.boostPads.push({ u: -7, v: 46, dirU: 0.1, dirV: 1, radius: 4.0 });
    h.waypoints.push({ u: -8, v: 58 }, { u: 8, v: 98 }, { u: 0, v: 115 });
  });

  // Hole 4: Skyline Ramp onto Crowned Green (overshoot rolls off!)
  pushHole(3, 'SKYLINE CROWN', 3, 140, (h) => {
    h.ramps.push({ uMin: -8.5, uMax: 8.5, vMin: 60, vMax: 80, hStart: 0, hEnd: 6.4 });
    h.hills.push({ u: 0, v: 116, ru: 19, rv: 21, height: 6.2 });
    h.bunkers.push({ u: -13, v: 118, ru: 6.5, rv: 11 }, { u: 13, v: 118, ru: 6.5, rv: 11 });
    h.cupV = 117;
  });

  // Hole 5: Tight Slalom Gauntlet
  pushHole(4, 'SLALOM POSTS', 3, 144, (h) => {
    h.cupU = -8;
    h.pillars.push(
      { u: 0, v: 56, radius: 3.1, height: 8 },
      { u: -9.5, v: 76, radius: 3.1, height: 8 },
      { u: 9.5, v: 76, radius: 3.1, height: 8 },
      { u: -3, v: 96, radius: 3.1, height: 8 },
      { u: 7, v: 102, radius: 3.0, height: 8 },
    );
    h.bunkers.push({ u: 8, v: 122, ru: 7, rv: 9 });
    h.waypoints.push({ u: 9, v: 56 }, { u: 1, v: 84 }, { u: -8, v: 125 });
  });

  // Hole 6: Narrow Lagoon Bridge
  pushHole(5, 'LAGOON BRIDGE', 4, 148, (h) => {
    h.waters.push({ u: 0, v: 80, ru: 23.5, rv: 22 });
    h.bridges.push({ uMin: -5.2, uMax: 5.2, vMin: 56, vMax: 104, height: 3.1, rails: true });
    h.ramps.push(
      { uMin: -5.2, uMax: 5.2, vMin: 47, vMax: 56, hStart: 0, hEnd: 3.1 },
      { uMin: -5.2, uMax: 5.2, vMin: 104, vMax: 113, hStart: 3.1, hEnd: 0 },
    );
    h.pillars.push({ u: 0, v: 120, radius: 2.3, height: 7 });
    h.waypoints.push({ u: 0, v: 52 }, { u: 0, v: 104 }, { u: 6, v: 122 }, { u: 0, v: 129 });
  });

  // Hole 7: Canyon Bowl & Pinball Gatekeepers
  pushHole(6, 'CANYON BOWL', 4, 152, (h) => {
    h.bowlStrength = 7.2;
    h.cupU = 0;
    h.bumpers.push(
      { u: -7, v: 68, radius: 3.4, height: 5.2 },
      { u: 7, v: 68, radius: 3.4, height: 5.2 },
      { u: 0, v: 92, radius: 3.6, height: 5.2 },
    );
    h.bunkers.push({ u: -11, v: 112, ru: 6.5, rv: 8 }, { u: 11, v: 112, ru: 6.5, rv: 8 });
    h.waypoints.push({ u: -12, v: 92 }, { u: 0, v: 133 });
  });

  // Hole 8: Windmill Cross & Guarded Ramp
  pushHole(7, 'WINDMILL CROSS', 4, 156, (h) => {
    h.ramps.push({ uMin: -10, uMax: 10, vMin: 98, vMax: 115, hStart: 0, hEnd: 4.4 });
    h.hills.push({ u: 0, v: 135, ru: 19, rv: 19, height: 4.4 });
    h.windmills.push({
      u: 0,
      v: 84,
      hubY: 5.2,
      bladeLen: 10.5,
      bladeThick: 1.65,
      speed: 2.15,
      phase: 0,
    });
    h.walls.push(
      { u: -16.5, v: 84, halfW: 7.0, halfL: 1.8, height: 8.5, yaw: 0 },
      { u: 16.5, v: 84, halfW: 7.0, halfL: 1.8, height: 8.5, yaw: 0 },
    );
    h.bunkers.push({ u: -12, v: 132, ru: 6, rv: 8 }, { u: 12, v: 132, ru: 6, rv: 8 });
    h.waypoints.push({ u: 0, v: 84 }, { u: 0, v: 137 });
  });

  // Hole 9: Turbo Zig Canyon
  pushHole(8, 'TURBO CANYON', 4, 166, (h) => {
    h.cupU = 11;
    h.boostPads.push(
      { u: -7, v: 48, dirU: 0.25, dirV: 1, radius: 4.3 },
      { u: 7, v: 88, dirU: 0.15, dirV: 1, radius: 4.3 },
    );
    h.walls.push(
      { u: 4, v: 66, halfW: 12, halfL: 2.0, height: 7.5, yaw: -0.35 },
      { u: -5, v: 106, halfW: 12, halfL: 2.0, height: 7.5, yaw: 0.35 },
    );
    h.bunkers.push({ u: -10, v: 138, ru: 9, rv: 10 });
    h.waypoints.push({ u: -12, v: 66 }, { u: 12, v: 106 }, { u: 11, v: 147 });
  });

  // Hole 10: Double Water Carry
  pushHole(9, 'DOUBLE LEAP', 4, 170, (h) => {
    h.waters.push(
      { u: 0, v: 72, ru: 23.5, rv: 13 },
      { u: 0, v: 122, ru: 23.5, rv: 13 },
    );
    h.ramps.push(
      { uMin: -10, uMax: 10, vMin: 48, vMax: 58, hStart: 0, hEnd: 5.0 },
      { uMin: -10, uMax: 10, vMin: 98, vMax: 108, hStart: 0, hEnd: 5.2 },
    );
    h.bridges.push(
      { uMin: -17, uMax: -11.5, vMin: 58, vMax: 86, height: 2.0, rails: true },
      { uMin: 11.5, uMax: 17, vMin: 108, vMax: 136, height: 2.0, rails: true },
    );
    h.boostPads.push(
      { u: 0, v: 44, dirU: 0, dirV: 1, radius: 4.2 },
      { u: 0, v: 92, dirU: 0, dirV: 1, radius: 4.2 },
    );
  });

  // Hole 11: Bumper Chaos Alley
  pushHole(10, 'PINBALL ALLEY', 4, 174, (h) => {
    h.bowlStrength = 4.8;
    h.bumpers.push(
      { u: 0, v: 58, radius: 3.6, height: 5.2 },
      { u: -10, v: 82, radius: 3.6, height: 5.2 },
      { u: 10, v: 82, radius: 3.6, height: 5.2 },
      { u: -5, v: 108, radius: 3.6, height: 5.2 },
      { u: 6, v: 112, radius: 3.6, height: 5.2 },
      { u: 0, v: 134, radius: 3.3, height: 5.2 },
    );
    h.bunkers.push({ u: -13, v: 150, ru: 6, rv: 7 }, { u: 13, v: 150, ru: 6, rv: 7 });
    h.waypoints.push({ u: -13, v: 82 }, { u: 13, v: 112 }, { u: 0, v: 155 });
  });

  // Hole 12: Tight Zig-Zag Labyrinth
  pushHole(11, 'ZIGZAG LABYRINTH', 4, 178, (h) => {
    h.cupU = -11;
    h.walls.push(
      { u: -5, v: 56, halfW: 17.5, halfL: 2.0, height: 8, yaw: 0.14 },
      { u: 5, v: 90, halfW: 17.5, halfL: 2.0, height: 8, yaw: -0.14 },
      { u: -5, v: 124, halfW: 17.5, halfL: 2.0, height: 8, yaw: 0.14 },
    );
    h.waters.push({ u: 12, v: 156, ru: 8.5, rv: 9 });
    h.waypoints.push(
      { u: 17, v: 56 },
      { u: -17, v: 90 },
      { u: 17, v: 124 },
      { u: -11, v: 159 },
    );
  });

  // Hole 13: Twin Sweeping Gates + Island Green
  pushHole(12, 'TWIN GATES', 4, 182, (h) => {
    h.movingGates.push(
      { uBase: 0, v: 70, halfW: 9.5, halfL: 2.0, height: 8, ampU: 13.5, speed: 2.05, phase: 0 },
      { uBase: 0, v: 120, halfW: 10.0, halfL: 2.0, height: 8, ampU: 13.5, speed: 2.45, phase: Math.PI },
    );
    h.waters.push(
      { u: -15, v: 96, ru: 7.5, rv: 10 },
      { u: 15, v: 96, ru: 7.5, rv: 10 },
    );
    h.bunkers.push({ u: 0, v: 142, ru: 9, rv: 5.5 });
  });

  // Hole 14: Volcano Rim Crater (must climb ramp & settle inside crater rim)
  pushHole(13, 'VOLCANO CRATER', 5, 186, (h) => {
    h.cupU = 0;
    h.cupV = 158;
    h.hills.push({
      u: 0,
      v: 158,
      ru: 21,
      rv: 21,
      height: 9.5,
      craterDepth: 3.4,
    });
    h.ramps.push({ uMin: -5.5, uMax: 5.5, vMin: 122, vMax: 142, hStart: 0, hEnd: 7.4 });
    h.bunkers.push(
      { u: -14, v: 126, ru: 7, rv: 10 },
      { u: 14, v: 126, ru: 7, rv: 10 },
    );
    h.pillars.push({ u: -8, v: 88, radius: 2.8, height: 7 }, { u: 8, v: 88, radius: 2.8, height: 7 });
    h.boostPads.push({ u: 0, v: 96, dirU: 0, dirV: 1, radius: 4.5 });
  });

  // Hole 15: Glacier Ice Curve (zero-grip ice around bumpers + water)
  pushHole(14, 'GLACIER RINK', 5, 192, (h) => {
    h.cupU = 9;
    h.ices.push(
      { u: 0, v: 86, ru: 22, rv: 40 },
      { u: 2, v: 146, ru: 19, rv: 25 },
    );
    h.bumpers.push(
      { u: -9, v: 74, radius: 3.5, height: 5.2 },
      { u: 9, v: 98, radius: 3.5, height: 5.2 },
      { u: -5, v: 128, radius: 3.5, height: 5.2 },
      { u: 5, v: 146, radius: 3.2, height: 5.2 },
    );
    h.waters.push({ u: -15, v: 162, ru: 7.5, rv: 10 });
    h.waypoints.push({ u: 4, v: 74 }, { u: -6, v: 104 }, { u: 9, v: 173 });
  });

  // Hole 16: Sky Bridge & Moving Sweeper
  pushHole(15, 'SKY BRIDGE', 5, 198, (h) => {
    h.waters.push({ u: 0, v: 106, ru: 23.5, rv: 52 });
    h.ramps.push({ uMin: -4.8, uMax: 4.8, vMin: 46, vMax: 58, hStart: 0, hEnd: 5.8 });
    h.bridges.push({ uMin: -4.8, uMax: 4.8, vMin: 58, vMax: 154, height: 5.8, rails: true });
    h.hills.push({ u: 0, v: 174, ru: 20, rv: 20, height: 5.2 });
    h.movingGates.push({
      uBase: 0,
      v: 108,
      halfW: 4.2,
      halfL: 1.8,
      height: 11.5,
      ampU: 7.5,
      speed: 2.35,
      phase: 0.7,
    });
    h.boostPads.push(
      { u: 0, v: 42, dirU: 0, dirV: 1, radius: 4.2 },
      { u: 0, v: 88, dirU: 0, dirV: 1, radius: 3.4 },
    );
  });

  // Hole 17: Triple Sweeper Gauntlet
  pushHole(16, 'SWEEPER GAUNTLET', 5, 204, (h) => {
    h.hills.push(
      { u: 0, v: 78, ru: 20, rv: 16, height: 4.2 },
      { u: 0, v: 132, ru: 20, rv: 16, height: 4.8 },
    );
    h.movingGates.push(
      { uBase: 0, v: 68, halfW: 9.2, halfL: 2.0, height: 9.5, ampU: 14, speed: 2.15, phase: 0 },
      { uBase: 0, v: 108, halfW: 9.2, halfL: 2.0, height: 9.5, ampU: 14, speed: 2.45, phase: 2.1 },
      { uBase: 0, v: 148, halfW: 9.2, halfL: 2.0, height: 9.5, ampU: 14, speed: 2.7, phase: 4.2 },
    );
    h.waters.push(
      { u: -15, v: 174, ru: 7, rv: 9 },
      { u: 15, v: 174, ru: 7, rv: 9 },
    );
  });

  // Hole 18: Fortress Maze + Windmill + Narrow Bridge
  pushHole(17, 'FORTRESS MAZE', 5, 210, (h) => {
    h.cupU = 11;
    h.walls.push(
      { u: -8, v: 58, halfW: 14.5, halfL: 2.2, height: 8.5, yaw: 0 },
      { u: 9, v: 92, halfW: 13.5, halfL: 2.2, height: 8.5, yaw: 0.2 },
      { u: -9, v: 126, halfW: 13.5, halfL: 2.2, height: 8.5, yaw: -0.2 },
    );
    h.waters.push({ u: -8, v: 160, ru: 14.5, rv: 13 });
    h.bridges.push({ uMin: 5, uMax: 15, vMin: 146, vMax: 174, height: 2.8, rails: true });
    h.ramps.push(
      { uMin: 5, uMax: 15, vMin: 139, vMax: 146, hStart: 0, hEnd: 2.8 },
      { uMin: 5, uMax: 15, vMin: 174, vMax: 181, hStart: 2.8, hEnd: 0 },
    );
    h.windmills.push({
      u: 0,
      v: 108,
      hubY: 5.6,
      bladeLen: 10.5,
      bladeThick: 1.65,
      speed: 2.45,
      phase: 0.4,
    });
    h.waypoints.push(
      { u: 15, v: 58 },
      { u: -14, v: 92 },
      { u: 14, v: 126 },
      { u: 10, v: 160 },
      { u: 11, v: 191 },
    );
  });

  // Hole 19: Hyper Alpine Ice + Water Leap + Volcano Green
  pushHole(18, 'HYPER ALPINE', 5, 218, (h) => {
    h.ices.push({ u: 0, v: 78, ru: 22, rv: 24 });
    h.waters.push({ u: 0, v: 122, ru: 23.5, rv: 16 });
    h.ramps.push(
      { uMin: -9, uMax: 9, vMin: 94, vMax: 106, hStart: 0, hEnd: 6.4 },
      { uMin: -7.5, uMax: 7.5, vMin: 160, vMax: 178, hStart: 0, hEnd: 6.8 },
    );
    h.hills.push({ u: 0, v: 196, ru: 20, rv: 22, height: 6.8, craterDepth: 2.5 });
    h.bumpers.push(
      { u: -10, v: 70, radius: 3.5, height: 5.2 },
      { u: 10, v: 82, radius: 3.5, height: 5.2 },
      { u: 0, v: 146, radius: 3.5, height: 5.2 },
    );
    h.movingGates.push({
      uBase: 0,
      v: 154,
      halfW: 8.2,
      halfL: 1.8,
      height: 11.5,
      ampU: 13.5,
      speed: 2.6,
      phase: 1.1,
    });
    h.boostPads.push(
      { u: 0, v: 42, dirU: 0, dirV: 1, radius: 4.5 },
      { u: 0, v: 90, dirU: 0, dirV: 1, radius: 4.5 },
      { u: 0, v: 140, dirU: 0, dirV: 1, radius: 4.4 },
    );
    h.cupV = 196;
  });

  // Hole 20: Grand Championship Finale
  pushHole(19, 'CHAMPIONSHIP FINALE', 6, 232, (h) => {
    h.bowlStrength = 5.2;
    h.boostPads.push(
      { u: 0, v: 42, dirU: 0, dirV: 1, radius: 4.5 },
      { u: 0, v: 106, dirU: 0, dirV: 1, radius: 4.4 },
      { u: 0, v: 164, dirU: 0, dirV: 1, radius: 4.4 },
    );
    h.bumpers.push(
      { u: -9, v: 64, radius: 3.6, height: 5.2 },
      { u: 9, v: 64, radius: 3.6, height: 5.2 },
      { u: 0, v: 84, radius: 3.8, height: 5.2 },
    );
    h.windmills.push({
      u: 0,
      v: 118,
      hubY: 5.8,
      bladeLen: 11.0,
      bladeThick: 1.7,
      speed: 2.65,
      phase: 0.2,
    });
    h.waters.push({ u: 0, v: 140, ru: 23.5, rv: 13 });
    h.bridges.push({ uMin: -5.5, uMax: 5.5, vMin: 126, vMax: 154, height: 3.4, rails: true });
    h.ramps.push(
      { uMin: -5.5, uMax: 5.5, vMin: 119, vMax: 126, hStart: 0, hEnd: 3.4 },
      { uMin: -5.5, uMax: 5.5, vMin: 154, vMax: 161, hStart: 3.4, hEnd: 0 },
      { uMin: -7.5, uMax: 7.5, vMin: 174, vMax: 192, hStart: 0, hEnd: 7.6 },
    );
    h.movingGates.push({
      uBase: 0,
      v: 168,
      halfW: 8.0,
      halfL: 1.8,
      height: 12,
      ampU: 13.8,
      speed: 2.75,
      phase: 0,
    });
    h.hills.push({
      u: 0,
      v: 210,
      ru: 20,
      rv: 21,
      height: 7.8,
      craterDepth: 3.0,
    });
    h.bunkers.push({ u: -13, v: 208, ru: 6, rv: 8 }, { u: 13, v: 208, ru: 6, rv: 8 });
    h.cupV = 210;
  });

  const rng = createSeededRng(seed);

  // When starting with a different match seed, shuffle holes within difficulty tiers & mirror/vary layouts
  if (seed !== 1) {
    const shuffleTier = (start: number, end: number) => {
      for (let i = end - 1; i > start; i--) {
        const j = start + Math.floor(rng() * (i - start + 1));
        const tmp = specs[i];
        specs[i] = specs[j];
        specs[j] = tmp;
      }
    };
    shuffleTier(0, 5);
    shuffleTier(5, 10);
    shuffleTier(10, 15);
    shuffleTier(15, 20);

    for (let i = 0; i < specs.length; i++) {
      const h = specs[i];
      if (rng() < 0.5) {
        mirrorHoleSpecHorizontally(h);
      }
      for (const mg of h.movingGates) {
        mg.phase += rng() * Math.PI * 2;
        mg.speed *= 0.9 + rng() * 0.25;
      }
      for (const wm of h.windmills) {
        wm.phase += rng() * Math.PI * 2;
        wm.speed *= rng() < 0.5 ? -1 : 1;
      }
    }
  }

  // Re-stitch Z coordinates & progressive cup sizes + spawn 3 clear Lucky Blocks per hole
  let stitchedZ = 20;
  const uOffsets = [0, -8, 8, -13, 13, -4, 4];
  for (let i = 0; i < specs.length; i++) {
    const h = specs[i];
    h.index = i;
    h.holeNumber = i + 1;
    h.zStart = stitchedZ;
    h.zEnd = stitchedZ - h.length;
    h.cupRadius = Math.max(2.72, 3.48 - i * 0.04);
    h.greenRadiusU = Math.max(9.5, 12.6 - i * 0.14);
    h.greenRadiusV = h.greenRadiusU + 0.5;
    stitchedZ -= h.length;

    const targetVs = [
      48 + Math.round(rng() * 10),
      Math.round(h.cupV * (0.48 + rng() * 0.1)),
      Math.max(66, h.cupV - 24 - Math.round(rng() * 8)),
    ];
    for (let bi = 0; bi < targetVs.length; bi++) {
      const baseV = targetVs[bi];
      const startOff = Math.floor(rng() * uOffsets.length);
      let placed = false;
      for (let dv of [0, -6, 6, -12, 12]) {
        for (let oi = 0; oi < uOffsets.length; oi++) {
          const cu = uOffsets[(startOff + oi) % uOffsets.length];
          const cv = baseV + dv;
          if (isLuckySpotClear(h, cu, cv) && !h.luckyBlocks.some((block) => Math.hypot(block.u - cu, block.v - cv) < 3.2)) {
            h.luckyBlocks.push({ u: cu, v: cv });
            placed = true;
            break;
          }
        }
        if (placed) break;
      }
    }

    // Add 15 more pickups per hole, spaced across the playable fairway and filtered away from hazards.
    const vMax = Math.max(50, Math.min(h.length - 14, h.cupV - 13));
    for (const minSpacing of [7.2, 5.1, 3.2]) {
      for (let attempt = 0; attempt < 1800 && h.luckyBlocks.length < GOCAR_LUCKY_BLOCKS_PER_HOLE; attempt++) {
        const band = attempt % 15;
        const baseV = 42 + ((band + 0.12 + rng() * 0.76) / 15) * Math.max(1, vMax - 42);
        const u = (rng() * 2 - 1) * (GOCAR_LANE_HALF_W - 4.8);
        const v = baseV + (rng() - 0.5) * 4.2;
        if (!isLuckySpotClear(h, u, v)) continue;
        if (h.luckyBlocks.some((block) => Math.hypot(block.u - u, block.v - v) < minSpacing)) continue;
        h.luckyBlocks.push({ u, v });
      }
    }
  }

  return specs;
}

function ellipseDistSq(du: number, dv: number, ru: number, rv: number): number {
  const eu = du / Math.max(0.5, ru);
  const ev = dv / Math.max(0.5, rv);
  return eu * eu + ev * ev;
}

export function findHoleForZ(holes: GocarHoleSpec[], z: number): GocarHoleSpec {
  for (let i = 0; i < holes.length; i++) {
    const h = holes[i];
    if (z <= h.zStart + 0.001 && z >= h.zEnd - 0.001) {
      return h;
    }
  }
  if (z > holes[0].zStart) return holes[0];
  return holes[holes.length - 1];
}

export function evaluateHoleHeightAndSurface(
  hole: GocarHoleSpec,
  u: number,
  v: number,
): { y: number; surface: GocarSurface } {
  let y = 0;
  let surface: GocarSurface = Math.abs(u) > 19.5 ? 'rough' : 'fairway';

  // Tee pad
  if (Math.abs(u - hole.teeU) <= 7.5 && v >= 12 && v <= 36) {
    surface = 'tee';
  }

  // Banked canyon bowl
  if (hole.bowlStrength > 0) {
    const normU = Math.min(1, Math.abs(u) / GOCAR_LANE_HALF_W);
    y += normU * normU * hole.bowlStrength;
  }

  // Gaussian hills & volcano craters
  for (let i = 0; i < hole.hills.length; i++) {
    const hill = hole.hills[i];
    const d2 = ellipseDistSq(u - hill.u, v - hill.v, hill.ru, hill.rv);
    if (d2 < 3.6) {
      let hVal = hill.height * Math.exp(-d2 * 1.35);
      if (hill.craterDepth && d2 < 0.75) {
        hVal -= hill.craterDepth * Math.exp(-d2 * 4.5);
      }
      y += hVal;
    }
  }

  // Sloped ramps
  for (let i = 0; i < hole.ramps.length; i++) {
    const r = hole.ramps[i];
    if (u >= r.uMin && u <= r.uMax && v >= r.vMin && v <= r.vMax) {
      const t = (v - r.vMin) / Math.max(0.01, r.vMax - r.vMin);
      const rampY = THREE.MathUtils.lerp(r.hStart, r.hEnd, t);
      if (rampY > y) y = rampY;
    }
  }

  // Water hazards (shallow bed so nothing falls endlessly)
  let onBridge = false;
  for (let i = 0; i < hole.bridges.length; i++) {
    const b = hole.bridges[i];
    if (u >= b.uMin && u <= b.uMax && v >= b.vMin && v <= b.vMax) {
      y = Math.max(y, b.height);
      surface = 'bridge';
      onBridge = true;
    }
  }

  if (!onBridge) {
    for (let i = 0; i < hole.waters.length; i++) {
      const w = hole.waters[i];
      const d2 = ellipseDistSq(u - w.u, v - w.v, w.ru, w.rv);
      if (d2 <= 1.0) {
        y = Math.min(y, -0.45);
        surface = 'water';
      }
    }
  }

  // Ice patches
  if (!onBridge && surface !== 'water') {
    for (let i = 0; i < hole.ices.length; i++) {
      const ic = hole.ices[i];
      if (ellipseDistSq(u - ic.u, v - ic.v, ic.ru, ic.rv) <= 1.0) {
        surface = 'ice';
      }
    }
  }

  // Sand bunkers (shallow recessed sand pit)
  if (!onBridge && surface !== 'water') {
    for (let i = 0; i < hole.bunkers.length; i++) {
      const bk = hole.bunkers[i];
      const d2 = ellipseDistSq(u - bk.u, v - bk.v, bk.ru, bk.rv);
      if (d2 <= 1.0) {
        y -= (1 - d2) * 0.65;
        surface = 'bunker';
      }
    }
  }

  // Putting green
  const gd2 = ellipseDistSq(u - hole.cupU, v - hole.cupV, hole.greenRadiusU, hole.greenRadiusV);
  if (gd2 <= 1.0 && surface !== 'water' && surface !== 'bridge') {
    surface = 'green';
  }

  // Cup bowl indent (physical recessed pocket inside the cup rim)
  const cu = u - hole.cupU;
  const cv = v - hole.cupV;
  const cupDistSq = cu * cu + cv * cv;
  if (cupDistSq < hole.cupRadius * hole.cupRadius) {
    const t = 1 - cupDistSq / (hole.cupRadius * hole.cupRadius);
    y -= 0.45 + t * 1.15;
  }

  return { y, surface };
}

export function sampleGocarTerrain(
  holes: GocarHoleSpec[],
  laneCenterX: number,
  worldX: number,
  worldZ: number,
  out: GocarTerrainSample,
): GocarTerrainSample {
  const hole = findHoleForZ(holes, worldZ);
  const u = worldX - laneCenterX;
  const v = hole.zStart - worldZ;
  const center = evaluateHoleHeightAndSurface(hole, u, v);
  const eps = 0.65;
  const hR = evaluateHoleHeightAndSurface(hole, u + eps, v).y;
  const hL = evaluateHoleHeightAndSurface(hole, u - eps, v).y;
  const hF = evaluateHoleHeightAndSurface(hole, u, v + eps).y; // -Z direction
  const hB = evaluateHoleHeightAndSurface(hole, u, v - eps).y; // +Z direction
  // dy/dx = (hR - hL)/(2*eps), dy/dz = (hB - hF)/(2*eps) since z decreases as v increases
  const dydx = (hR - hL) / (2 * eps);
  const dydz = (hB - hF) / (2 * eps);
  const nx = -dydx;
  const ny = 1;
  const nz = -dydz;
  const invLen = 1 / Math.hypot(nx, ny, nz);
  out.y = center.y;
  out.nx = nx * invLen;
  out.ny = ny * invLen;
  out.nz = nz * invLen;
  out.surface = center.surface;
  return out;
}

const luckyBlockTextureCache = new Map<string, THREE.CanvasTexture>();

function createGolfDimpleTexture(maxAniso: number, stripeHex: string): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, size, size);

  // Subtle hex dimple shading grid
  const cols = 22;
  const rows = 14;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = ((c + (r % 2) * 0.5) / cols) * size;
      const cy = ((r + 0.5) / rows) * size;
      const rad = (size / cols) * 0.34;
      const grad = ctx.createRadialGradient(cx - rad * 0.25, cy - rad * 0.25, rad * 0.1, cx, cy, rad);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.65, '#e2e8f0');
      grad.addColorStop(1, '#cbd5e1');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Tour Pro alignment stripe around equator
  ctx.fillStyle = stripeHex;
  ctx.fillRect(0, size * 0.46, size, size * 0.08);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, size * 0.452, size, size * 0.008);
  ctx.fillRect(0, size * 0.54, size, size * 0.008);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

function createGolfTurfTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#e6ece8';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 6000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const v = 215 + Math.floor(Math.random() * 40);
    ctx.fillStyle = `rgb(${v - 8},${v},${v - 8})`;
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 180);
  tex.anisotropy = maxAniso;
  return tex;
}

function createHoleArchSignTexture(
  holeNum: number,
  holeName: string,
  par: number,
  accentHex = '#38bdf8',
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 512, 128);
  grad.addColorStop(0, '#0b1733');
  grad.addColorStop(0.5, '#132a57');
  grad.addColorStop(1, '#0b1733');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 128);

  ctx.strokeStyle = holeNum >= 15 ? '#fbbf24' : accentHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 504, 120);

  ctx.fillStyle = accentHex;
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`HOLE ${holeNum}  ·  PAR ${par}`, 256, 54);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(holeName, 256, 98);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLuckyBlockTexture(maxAniso: number): THREE.CanvasTexture {
  const cacheKey = String(maxAniso);
  const cached = luckyBlockTextureCache.get(cacheKey);
  if (cached) return cached;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#fef08a');
  grad.addColorStop(0.5, '#f59e0b');
  grad.addColorStop(1, '#d97706');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 18;
  ctx.strokeRect(9, 9, size - 18, size - 18);

  ctx.strokeStyle = '#fef9c3';
  ctx.lineWidth = 6;
  ctx.strokeRect(22, 22, size - 44, size - 44);

  // Corner bolts
  const bolts = [
    [38, 38],
    [size - 38, 38],
    [38, size - 38],
    [size - 38, size - 38],
  ];
  ctx.fillStyle = '#78350f';
  for (const [bx, by] of bolts) {
    ctx.beginPath();
    ctx.arc(bx, by, 9, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 156px system-ui, sans-serif';
  ctx.fillStyle = '#78350f';
  ctx.fillText('?', size / 2 + 6, size / 2 + 12);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('?', size / 2, size / 2 + 4);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  luckyBlockTextureCache.set(cacheKey, tex);
  return tex;
}

export const GOCAR_PROCEDURAL_BALL_LABELS: string[] = [
  'TOUR DIMPLED',
  'SOLAR CHRONO',
  'VORTEX TURBINE',
  'PRISM CRYSTAL',
  'IMPERIAL METEOR',
  'CYBER HEX CORE',
  'MAGMA REACTOR',
  'GLACIER FROST',
  'SATURN RING',
  'ATOMIC GYRO',
  'STEALTH CARBON',
  'DISCO PRISM',
  'QUANTUM KNOT',
  'BIO HAZMAT',
  'ROYAL SAPPHIRE',
  'INFERNO SPIKE',
  'COBALT TURBO',
  'AURORA GEM',
  'GOLD TROPHY',
  'CRIMSON VIPER',
  'PLASMA CORE',
  'MECHA GEAR',
  'ARCTIC NOVA',
  'COSMIC ECLIPSE',
];

export const GOCAR_PROCEDURAL_BALL_COUNT = GOCAR_PROCEDURAL_BALL_LABELS.length;

export function getGocarProceduralBallLabel(variantIdx: number): string {
  const n = GOCAR_PROCEDURAL_BALL_LABELS.length;
  const idx = ((variantIdx % n) + n) % n;
  return GOCAR_PROCEDURAL_BALL_LABELS[idx];
}

/** Engine-owned templates and a bounded free list; live balls never own GPU resources. */
export class GocarBallModelPool {
  private templates = new Map<string, THREE.Group>();
  private idle = new Map<string, THREE.Group[]>();
  private owned = new WeakMap<THREE.Object3D, string>();
  private released = new WeakSet<THREE.Object3D>();
  private idleCount = 0;

  constructor(private readonly maxIdle = 96) {}

  acquire(variantIdx: number, radius: number, castShadow: boolean, maxAniso: number): THREE.Group {
    const idx = ((variantIdx % GOCAR_PROCEDURAL_BALL_COUNT) + GOCAR_PROCEDURAL_BALL_COUNT) % GOCAR_PROCEDURAL_BALL_COUNT;
    const key = `${idx}:${radius}:${maxAniso}`;
    let template = this.templates.get(key);
    if (!template) {
      template = buildMasterBallModel(idx, radius, maxAniso);
      // Three clones share geometry/materials. Only the pool may dispose them.
      template.traverse((o) => { o.userData.sharedTemplate = true; });
      this.templates.set(key, template);
    }
    const recycled = this.idle.get(key)?.pop();
    const visual = recycled ?? template.clone(true);
    if (recycled) this.idleCount--;
    this.owned.set(visual, key);
    this.released.delete(visual);
    visual.position.set(0, 0, 0);
    visual.quaternion.identity();
    visual.scale.setScalar(1);
    visual.visible = true;
    visual.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) mesh.castShadow = castShadow;
    });
    return visual;
  }

  /** Returns false for imported visuals, which have a different owner. */
  release(visual: THREE.Object3D): boolean {
    const key = this.owned.get(visual);
    if (!key) return false;
    if (this.released.has(visual)) return true;
    visual.removeFromParent();
    this.released.add(visual);
    if (this.idleCount < this.maxIdle) {
      let list = this.idle.get(key);
      if (!list) this.idle.set(key, list = []);
      list.push(visual as THREE.Group);
      this.idleCount++;
    }
    return true;
  }

  /** Call only after all live ball states have been removed. */
  dispose(): void {
    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();
    const textures = new Set<THREE.Texture>();
    for (const template of this.templates.values()) {
      template.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        geometries.add(mesh.geometry);
        for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
          materials.add(material);
          for (const value of Object.values(material)) {
            if (value instanceof THREE.Texture) textures.add(value);
          }
        }
      });
    }
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
    this.templates.clear();
    this.idle.clear();
    this.idleCount = 0;
    this.owned = new WeakMap();
    this.released = new WeakSet();
  }
}

function buildMasterBallModel(
  idx: number,
  radius: number,
  maxAniso: number,
  castShadow = true,
): THREE.Group {
  const g = new THREE.Group();

  if (idx === 0) {
    // Tour Pro Dimpled Golf Ball
    const tex = createGolfDimpleTexture(maxAniso, '#0ea5e9');
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 22, 16),
      new THREE.MeshPhysicalMaterial({
        map: tex,
        roughness: 0.32,
        metalness: 0.08,
        clearcoat: 0.85,
        clearcoatRoughness: 0.14,
      }),
    );
    core.castShadow = castShadow;
    g.add(core);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.99, radius * 0.045, 8, 22),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
    );
    ring.rotation.x = Math.PI / 2;
    g.add(ring);
    return g;
  }

  if (idx === 1) {
    // Solar Chrono Star-Ball
    const core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(radius * 0.94, 1),
      new THREE.MeshPhysicalMaterial({
        color: 0xfbbf24,
        metalness: 0.88,
        roughness: 0.18,
        clearcoat: 0.9,
      }),
    );
    core.castShadow = castShadow;
    g.add(core);

    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.94, radius * 0.12, 12, 32),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.75, roughness: 0.42 }),
    );
    g.add(collar);

    const orbRing = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 1.03, radius * 0.055, 10, 36),
      new THREE.MeshBasicMaterial({ color: 0xfff077 }),
    );
    orbRing.rotation.x = Math.PI / 3;
    orbRing.rotation.y = Math.PI / 5;
    g.add(orbRing);

    const studMat = new THREE.MeshStandardMaterial({
      color: 0xffedd5,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    });
    const studGeo = new THREE.OctahedronGeometry(radius * 0.2, 0);
    for (let s = 0; s < 6; s++) {
      const a = (s / 6) * Math.PI * 2;
      const stud = new THREE.Mesh(studGeo, studMat);
      stud.position.set(Math.cos(a) * radius * 0.94, Math.sin(a) * radius * 0.94, 0);
      g.add(stud);
    }
    return g;
  }

  if (idx === 2) {
    // Vortex Turbine Sphere
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.88, 28, 22),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.45, roughness: 0.68 }),
    );
    core.castShadow = castShadow;
    g.add(core);

    const finMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      metalness: 0.85,
      roughness: 0.16,
      emissive: 0x059669,
      emissiveIntensity: 0.45,
    });
    const finGeo = new THREE.BoxGeometry(radius * 0.22, radius * 1.52, radius * 0.44);
    for (let f = 0; f < 4; f++) {
      const fin = new THREE.Mesh(finGeo, finMat);
      fin.rotation.y = (f / 4) * Math.PI;
      fin.rotation.z = 0.28;
      g.add(fin);
    }

    const capMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.2 });
    const capGeo = new THREE.CylinderGeometry(radius * 0.42, radius * 0.52, radius * 0.26, 16);
    const capTop = new THREE.Mesh(capGeo, capMat);
    capTop.position.y = radius * 0.84;
    const capBot = new THREE.Mesh(capGeo, capMat);
    capBot.position.y = -radius * 0.84;
    capBot.rotation.x = Math.PI;
    g.add(capTop, capBot);

    const eqBand = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.96, radius * 0.06, 10, 32),
      new THREE.MeshBasicMaterial({ color: 0x34d399 }),
    );
    eqBand.rotation.x = Math.PI / 2;
    g.add(eqBand);
    return g;
  }

  if (idx === 3) {
    // Prism Crystal Geodesic
    const outer = new THREE.Mesh(
      new THREE.DodecahedronGeometry(radius * 0.96, 0),
      new THREE.MeshPhysicalMaterial({
        color: 0xd946ef,
        metalness: 0.25,
        roughness: 0.12,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.84,
      }),
    );
    outer.castShadow = castShadow;
    g.add(outer);

    const inner = new THREE.Mesh(
      new THREE.OctahedronGeometry(radius * 0.56, 0),
      new THREE.MeshBasicMaterial({ color: 0xfef08a }),
    );
    g.add(inner);

    const ringMat = new THREE.MeshBasicMaterial({ color: 0xf472b6 });
    const ringGeo = new THREE.TorusGeometry(radius * 1.02, radius * 0.045, 6, 6);
    for (let r = 0; r < 3; r++) {
      const hr = new THREE.Mesh(ringGeo, ringMat);
      hr.rotation.set(r * 1.05, r * 0.8, 0.4);
      g.add(hr);
    }
    return g;
  }

  if (idx === 4) {
    // Imperial Crown Meteor
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.86, 28, 22),
      new THREE.MeshPhysicalMaterial({
        color: 0xe2e8f0,
        metalness: 0.92,
        roughness: 0.16,
        clearcoat: 0.8,
      }),
    );
    core.castShadow = castShadow;
    g.add(core);

    const spikeMat = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      metalness: 0.6,
      roughness: 0.25,
      emissive: 0xbe123c,
      emissiveIntensity: 0.55,
    });
    const spikeGeo = new THREE.ConeGeometry(radius * 0.24, radius * 0.48, 8);
    const dirs: Array<[number, number, number]> = [
      [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1],
      [0.7, 0.7, 0], [-0.7, 0.7, 0], [0.7, -0.7, 0], [-0.7, -0.7, 0],
    ];
    const upVec = new THREE.Vector3(0, 1, 0);
    const dirVec = new THREE.Vector3();
    for (const [dx, dy, dz] of dirs) {
      dirVec.set(dx, dy, dz).normalize();
      const spike = new THREE.Mesh(spikeGeo, spikeMat);
      spike.position.copy(dirVec).multiplyScalar(radius * 0.84);
      spike.quaternion.setFromUnitVectors(upVec, dirVec);
      g.add(spike);
    }

    const belt = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.96, radius * 0.08, 10, 32),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.9, roughness: 0.2 }),
    );
    belt.rotation.y = Math.PI / 2;
    g.add(belt);
    return g;
  }

  if (idx === 5) {
    // Cyber Hex Core
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.74, 24, 18),
      new THREE.MeshStandardMaterial({
        color: 0x06b6d4,
        emissive: 0x0891b2,
        emissiveIntensity: 1.1,
        roughness: 0.2,
      }),
    );
    core.castShadow = castShadow;
    g.add(core);
    const cage = new THREE.Mesh(
      new THREE.IcosahedronGeometry(radius * 0.98, 1),
      new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        metalness: 0.85,
        roughness: 0.25,
        wireframe: true,
      }),
    );
    g.add(cage);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 1.0, radius * 0.055, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0x67e8f9 }),
    );
    ring.rotation.x = Math.PI / 4;
    g.add(ring);
    return g;
  }

  if (idx === 6) {
    // Magma Reactor
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.86, 24, 18),
      new THREE.MeshStandardMaterial({
        color: 0xff4500,
        emissive: 0xea580c,
        emissiveIntensity: 1.4,
        roughness: 0.3,
      }),
    );
    core.castShadow = castShadow;
    g.add(core);
    const plateMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.7, metalness: 0.4 });
    const plateGeo = new THREE.IcosahedronGeometry(radius * 0.94, 0);
    const shell = new THREE.Mesh(plateGeo, plateMat);
    shell.scale.set(0.95, 1.02, 0.95);
    g.add(shell);
    for (let r = 0; r < 2; r++) {
      const band = new THREE.Mesh(
        new THREE.TorusGeometry(radius * 0.98, radius * 0.07, 8, 28),
        new THREE.MeshBasicMaterial({ color: 0xfb923c }),
      );
      band.rotation.set(r * 1.2, r * 0.9, 0.4);
      g.add(band);
    }
    return g;
  }

  if (idx === 7) {
    // Glacier Frost
    const core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(radius * 0.92, 1),
      new THREE.MeshPhysicalMaterial({
        color: 0xbae6fd,
        metalness: 0.12,
        roughness: 0.14,
        clearcoat: 1.0,
      }),
    );
    core.castShadow = castShadow;
    g.add(core);
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.5,
      metalness: 0.35,
      roughness: 0.15,
    });
    const spikeGeo = new THREE.OctahedronGeometry(radius * 0.25, 0);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const m = new THREE.Mesh(spikeGeo, crystalMat);
      m.position.set(Math.cos(a) * radius * 0.86, (i % 2 === 0 ? 0.3 : -0.3) * radius, Math.sin(a) * radius * 0.86);
      g.add(m);
    }
    return g;
  }

  if (idx === 8) {
    // Saturn Ring
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.84, 28, 22),
      new THREE.MeshPhysicalMaterial({
        color: 0xfde68a,
        metalness: 0.25,
        roughness: 0.35,
        clearcoat: 0.6,
      }),
    );
    core.castShadow = castShadow;
    g.add(core);
    const ring1 = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 1.06, radius * 0.08, 8, 36),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.7, roughness: 0.25 }),
    );
    ring1.rotation.set(Math.PI / 2.6, 0.35, 0);
    ring1.scale.set(1, 1, 0.35);
    g.add(ring1);
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.18, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
    );
    moon.position.set(radius * 0.92, radius * 0.35, 0);
    g.add(moon);
    return g;
  }

  if (idx === 9) {
    // Atomic Gyro
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.54, 20, 16),
      new THREE.MeshStandardMaterial({
        color: 0x34d399,
        emissive: 0x10b981,
        emissiveIntensity: 1.2,
        roughness: 0.2,
      }),
    );
    core.castShadow = castShadow;
    g.add(core);
    const orbitColors = [0x38bdf8, 0xa78bfa, 0xfbbf24];
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(radius * 0.94, radius * 0.06, 10, 32),
        new THREE.MeshBasicMaterial({ color: orbitColors[i] }),
      );
      ring.rotation.set(i * 1.04, i * 0.75, 0.25);
      g.add(ring);
    }
    return g;
  }

  if (idx === 10) {
    // Stealth Carbon
    const core = new THREE.Mesh(
      new THREE.DodecahedronGeometry(radius * 0.94, 0),
      new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.72, roughness: 0.34 }),
    );
    core.castShadow = castShadow;
    g.add(core);
    const trim = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.96, radius * 0.065, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0xef4444 }),
    );
    trim.rotation.x = Math.PI / 2;
    g.add(trim);
    const trim2 = trim.clone();
    trim2.rotation.x = 0;
    trim2.rotation.y = Math.PI / 2;
    g.add(trim2);
    return g;
  }

  if (idx === 11) {
    // Disco Prism
    const core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(radius * 0.95, 1),
      new THREE.MeshPhysicalMaterial({
        color: 0xf8fafc,
        metalness: 0.95,
        roughness: 0.08,
        flatShading: true,
        clearcoat: 1.0,
      }),
    );
    core.castShadow = castShadow;
    g.add(core);
    const colors = [0xf43f5e, 0x38bdf8, 0xfacc15];
    for (let i = 0; i < 3; i++) {
      const band = new THREE.Mesh(
        new THREE.TorusGeometry(radius * 0.98, radius * 0.04, 8, 32),
        new THREE.MeshBasicMaterial({ color: colors[i] }),
      );
      band.rotation.set(i * 1.05, 0.3 * i, 0);
      g.add(band);
    }
    return g;
  }

  if (idx === 12) {
    // Quantum Knot
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.56, 20, 16),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee }),
    );
    g.add(core);
    const knot = new THREE.Mesh(
      new THREE.TorusKnotGeometry(radius * 0.62, radius * 0.14, 48, 8, 2, 3),
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        metalness: 0.85,
        roughness: 0.18,
      }),
    );
    knot.castShadow = castShadow;
    g.add(knot);
    return g;
  }

  if (idx === 13) {
    // Bio Hazmat
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.88, 26, 20),
      new THREE.MeshStandardMaterial({
        color: 0x84cc16,
        emissive: 0x4d7c0f,
        emissiveIntensity: 0.7,
        roughness: 0.25,
        metalness: 0.2,
      }),
    );
    core.castShadow = castShadow;
    g.add(core);
    const capGeo = new THREE.CylinderGeometry(radius * 0.22, radius * 0.22, radius * 1.88, 12);
    const capMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.3 });
    for (let i = 0; i < 3; i++) {
      const bar = new THREE.Mesh(capGeo, capMat);
      bar.rotation.z = (i / 3) * Math.PI;
      g.add(bar);
    }
    return g;
  }

  if (idx === 14) {
    // Royal Sapphire
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(radius * 0.96, 1),
      new THREE.MeshPhysicalMaterial({
        color: 0x2563eb,
        metalness: 0.35,
        roughness: 0.1,
        clearcoat: 1.0,
      }),
    );
    core.castShadow = castShadow;
    g.add(core);
    const crown = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.97, radius * 0.085, 8, 24),
      new THREE.MeshStandardMaterial({ color: 0xfde047, metalness: 0.92, roughness: 0.16 }),
    );
    crown.rotation.x = Math.PI / 2;
    g.add(crown);
    return g;
  }

  if (idx === 15) {
    // Inferno Spike
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.84, 24, 18),
      new THREE.MeshStandardMaterial({ color: 0x27272a, metalness: 0.65, roughness: 0.35 }),
    );
    core.castShadow = castShadow;
    g.add(core);
    const spikeMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xdc2626,
      emissiveIntensity: 0.85,
      roughness: 0.22,
    });
    const spikeGeo = new THREE.ConeGeometry(radius * 0.22, radius * 0.5, 6);
    const dirs: Array<[number, number, number]> = [
      [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1],
      [0, 0.7, 0.7], [0, -0.7, 0.7], [0, 0.7, -0.7], [0, -0.7, -0.7],
    ];
    const upVec = new THREE.Vector3(0, 1, 0);
    const dirVec = new THREE.Vector3();
    for (const [dx, dy, dz] of dirs) {
      dirVec.set(dx, dy, dz).normalize();
      const s = new THREE.Mesh(spikeGeo, spikeMat);
      s.position.copy(dirVec).multiplyScalar(radius * 0.82);
      s.quaternion.setFromUnitVectors(upVec, dirVec);
      g.add(s);
    }
    return g;
  }

  if (idx === 16) {
    // Cobalt Turbo
    const tex = createGolfDimpleTexture(maxAniso, '#2563eb');
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.95, 32, 24),
      new THREE.MeshPhysicalMaterial({
        map: tex,
        color: 0x93c5fd,
        roughness: 0.25,
        metalness: 0.2,
        clearcoat: 0.9,
      }),
    );
    core.castShadow = castShadow;
    g.add(core);
    const stripe = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.98, radius * 0.06, 10, 32),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
    );
    g.add(stripe);
    return g;
  }

  if (idx === 17) {
    // Aurora Gem
    const core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(radius * 0.88, 0),
      new THREE.MeshPhysicalMaterial({
        color: 0x2dd4bf,
        emissive: 0x0d9488,
        emissiveIntensity: 0.55,
        metalness: 0.4,
        roughness: 0.14,
        clearcoat: 1.0,
      }),
    );
    core.castShadow = castShadow;
    g.add(core);
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 1.01, radius * 0.055, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xc084fc }),
    );
    halo.rotation.set(0.8, 0.6, 0);
    g.add(halo);
    return g;
  }

  if (idx === 18) {
    // Gold Trophy
    const tex = createGolfDimpleTexture(maxAniso, '#10b981');
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.96, 32, 24),
      new THREE.MeshPhysicalMaterial({
        map: tex,
        color: 0xfacc15,
        metalness: 0.88,
        roughness: 0.16,
        clearcoat: 0.95,
      }),
    );
    core.castShadow = castShadow;
    g.add(core);
    const laurel = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.99, radius * 0.055, 10, 32),
      new THREE.MeshBasicMaterial({ color: 0x10b981 }),
    );
    laurel.rotation.x = Math.PI / 2;
    g.add(laurel);
    return g;
  }

  if (idx === 19) {
    // Crimson Viper
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.9, 28, 22),
      new THREE.MeshPhysicalMaterial({
        color: 0xbe123c,
        metalness: 0.55,
        roughness: 0.22,
        clearcoat: 0.9,
      }),
    );
    core.castShadow = castShadow;
    g.add(core);
    const hex = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.96, radius * 0.08, 6, 6),
      new THREE.MeshStandardMaterial({ color: 0x09090b, metalness: 0.8, roughness: 0.3 }),
    );
    hex.rotation.y = Math.PI / 4;
    g.add(hex);
    return g;
  }

  if (idx === 20) {
    // Plasma Core
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.72, 24, 18),
      new THREE.MeshBasicMaterial({ color: 0xe879f9 }),
    );
    g.add(core);
    const shell = new THREE.Mesh(
      new THREE.DodecahedronGeometry(radius * 0.97, 0),
      new THREE.MeshStandardMaterial({
        color: 0x334155,
        metalness: 0.85,
        roughness: 0.22,
        wireframe: true,
      }),
    );
    shell.castShadow = castShadow;
    g.add(shell);
    return g;
  }

  if (idx === 21) {
    // Mecha Gear
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.84, 24, 18),
      new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.82, roughness: 0.32 }),
    );
    core.castShadow = castShadow;
    g.add(core);
    const gearMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.9, roughness: 0.22 });
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.94, radius * 0.1, 6, 12), gearMat);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.94, radius * 0.1, 6, 12), gearMat);
    ring2.rotation.y = Math.PI / 2;
    g.add(ring1, ring2);
    return g;
  }

  if (idx === 22) {
    // Arctic Nova
    const tex = createGolfDimpleTexture(maxAniso, '#38bdf8');
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.94, 32, 24),
      new THREE.MeshPhysicalMaterial({
        map: tex,
        color: 0xf1f5f9,
        roughness: 0.2,
        metalness: 0.18,
        clearcoat: 1.0,
      }),
    );
    core.castShadow = castShadow;
    g.add(core);
    const poleMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const poleGeo = new THREE.CylinderGeometry(radius * 0.36, radius * 0.44, radius * 0.22, 16);
    const top = new THREE.Mesh(poleGeo, poleMat);
    top.position.y = radius * 0.9;
    const bot = new THREE.Mesh(poleGeo, poleMat);
    bot.position.y = -radius * 0.9;
    g.add(top, bot);
    return g;
  }

  // idx === 23: Cosmic Eclipse
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 0.88, 28, 22),
    new THREE.MeshStandardMaterial({ color: 0x050811, metalness: 0.75, roughness: 0.22 }),
  );
  core.castShadow = castShadow;
  g.add(core);
  const corona = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.99, radius * 0.075, 10, 36),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24 }),
  );
  corona.rotation.x = Math.PI / 3;
  g.add(corona);
  const starGeo = new THREE.OctahedronGeometry(radius * 0.15, 0);
  const starMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const st = new THREE.Mesh(starGeo, starMat);
    st.position.set(Math.cos(a) * radius * 0.92, 0, Math.sin(a) * radius * 0.92);
    g.add(st);
  }
  return g;
}

export interface GocarMovingGateRuntime {
  laneIdx: number;
  holeIndex: number;
  spec: GocarMovingGate;
  curU: number;
  worldX: number;
  worldZ: number;
  baseY: number;
  mesh: THREE.Mesh;
}

export interface GocarWindmillRuntime {
  laneIdx: number;
  holeIndex: number;
  spec: GocarWindmill;
  angle: number;
  worldX: number;
  worldZ: number;
  hubWorldY: number;
  bladeGroup: THREE.Group;
}

interface GocarFlagInstance {
  laneIdx: number;
  holeIndex: number;
  localIdx: number;
  x: number;
  y: number;
  z: number;
}

interface GocarBeaconInstance {
  laneIdx: number;
  holeIndex: number;
  localIdx: number;
  x: number;
  y: number;
  z: number;
}

interface GocarLuckyBlockRuntime {
  laneIdx: number;
  holeIndex: number;
  idx: number;
  localIdx: number;
  x: number;
  baseY: number;
  z: number;
  phase: number;
  active: boolean;
}

const NAV_U_MIN = -21;
const NAV_U_STEP = 1.5;
const NAV_COLS = 29; // -21 .. +21
const NAV_V_MIN = 8;
const NAV_V_STEP = 3.5;

interface HoleBallNavField {
  rows: number;
  cols: number;
  blocked: Uint8Array;
  nextIdx: Int32Array;
  jumpTargetU: Float32Array;
  jumpTargetV: Float32Array;
  isJumpCell: Uint8Array;
  distCost: Float32Array;
}

export interface GocarBallShotPlan {
  targetU: number;
  targetV: number;
  isFinalPutt: boolean;
  needLaunchPower: boolean;
  waitForGate: boolean;
}

export interface GocarCarRoutePlan {
  aimU: number;
  aimV: number;
  blockedDirect: boolean;
}

export interface GocarShotPathAnalysis {
  effectiveFriction: number;
  startY: number;
  endY: number;
  crestRise: number;
  maxSafeBallSpeed: number;
}

// Three normally updates transforms even for invisible objects. Hidden holes
// have no matrix-based physics; update them again as soon as they become visible.
class GocarHoleGroup extends THREE.Group {
  override updateMatrixWorld(force?: boolean): void {
    if (!this.visible) return;
    super.updateMatrixWorld(force);
  }
}

export class GocarWorld {
  readonly holes: GocarHoleSpec[];
  readonly laneCount: number;
  readonly courseSeed: number;
  readonly theme: GocarCourseTheme;
  readonly group = new THREE.Group();
  readonly movingGates: GocarMovingGateRuntime[] = [];
  readonly windmills: GocarWindmillRuntime[] = [];
  readonly activeCupBeam: THREE.Mesh;
  private holeGroups: THREE.Group[] = [];
  private lastCulledHoleIdx = -1;
  private movingGatesByHole: GocarMovingGateRuntime[][] = [];
  private movingGatesByLaneHole: GocarMovingGateRuntime[][] = [];
  private windmillsByHole: GocarWindmillRuntime[][] = [];
  private windmillsByLaneHole: GocarWindmillRuntime[][] = [];
  private flagInstByHole: Array<THREE.InstancedMesh | null> = [];
  private flagsByHole: GocarFlagInstance[][] = [];
  private beaconInstByHole: Array<THREE.InstancedMesh | null> = [];
  private beaconsByHole: GocarBeaconInstance[][] = [];
  private luckyBlockInstByHole: Array<THREE.InstancedMesh | null> = [];
  private luckyBlocksByHole: GocarLuckyBlockRuntime[][] = [];
  private luckyBlocks: GocarLuckyBlockRuntime[] = [];
  private luckyBlocksByLaneHole: number[][] = [];
  private wallCacheByHole: Array<Array<{ baseY: number; cos: number; sin: number }>> = [];
  private pillarBaseYByHole: number[][] = [];
  private bumperBaseYByHole: number[][] = [];
  private guardianInstanced: THREE.InstancedMesh | null = null;
  private cupShieldInstanced: THREE.InstancedMesh | null = null;
  private lastPlayerHoleIdx = -1;
  private lastActiveLaneIdx = -1;
  private playerEndWall: THREE.Mesh | null = null;
  private disposableTextures: THREE.Texture[] = [];
  private simTime = 0;
  private activePowersSet = new Set<GocarPowerId>();
  private readonly chaosModifiers = createGocarChaosModifiers();
  private readonly animDummy = new THREE.Object3D();
  private readonly ballNavCache: Array<HoleBallNavField | null> = [];
  // Course specs are fixed for this world. Share obstacle grids across all racers.
  private readonly carNavCache = new Map<number, Uint8Array>();

  constructor(
    laneCount: number,
    isSoftwareGl: boolean,
    maxAniso: number,
    courseSeed = 1,
    themeIdx = 0,
  ) {
    this.laneCount = laneCount;
    this.courseSeed = courseSeed;
    this.theme =
      GOCAR_COURSE_THEMES[
        ((themeIdx % GOCAR_COURSE_THEMES.length) + GOCAR_COURSE_THEMES.length) %
          GOCAR_COURSE_THEMES.length
      ];
    this.holes = buildGocarCourseSpecs(courseSeed);
    const holeCount = this.holes.length;
    const totalLength = this.holes[0].zStart - this.holes[holeCount - 1].zEnd;
    const minZ = this.holes[holeCount - 1].zEnd;
    const maxZ = this.holes[0].zStart;
    const midZ = (minZ + maxZ) * 0.5;
    const parkHalfW = laneCount * GOCAR_LANE_SPACING * 0.5 + 320;
    const totalHoleSlots = laneCount * holeCount;

    this.movingGatesByHole = Array.from({ length: holeCount }, () => []);
    this.movingGatesByLaneHole = Array.from({ length: totalHoleSlots }, () => []);
    this.windmillsByHole = Array.from({ length: holeCount }, () => []);
    this.windmillsByLaneHole = Array.from({ length: totalHoleSlots }, () => []);
    this.flagInstByHole = Array.from({ length: holeCount }, () => null);
    this.flagsByHole = Array.from({ length: holeCount }, () => []);
    this.beaconInstByHole = Array.from({ length: holeCount }, () => null);
    this.beaconsByHole = Array.from({ length: holeCount }, () => []);
    this.luckyBlockInstByHole = Array.from({ length: holeCount }, () => null);
    this.luckyBlocksByHole = Array.from({ length: holeCount }, () => []);
    this.luckyBlocksByLaneHole = Array.from({ length: totalHoleSlots }, () => []);

    // Precompute static obstacle baseY + cos/sin once so resolveObstacles runs in O(1)
    this.wallCacheByHole = this.holes.map((h) =>
      h.walls.map((w) => ({
        baseY: evaluateHoleHeightAndSurface(h, w.u, w.v).y,
        cos: Math.cos(w.yaw),
        sin: Math.sin(w.yaw),
      })),
    );
    this.pillarBaseYByHole = this.holes.map((h) =>
      h.pillars.map((p) => evaluateHoleHeightAndSurface(h, p.u, p.v).y),
    );
    this.bumperBaseYByHole = this.holes.map((h) =>
      h.bumpers.map((b) => evaluateHoleHeightAndSurface(h, b.u, b.v).y),
    );

    // 1. Continuous sprawling golf park ground surround (no shadow map sampling needed on deep backdrop)
    const parkBedGeo = new THREE.PlaneGeometry(parkHalfW * 2, totalLength + 700, 1, 1);
    parkBedGeo.rotateX(-Math.PI / 2);
    const parkBedMat = new THREE.MeshLambertMaterial({ color: this.theme.parkBedHex });
    const parkBed = new THREE.Mesh(parkBedGeo, parkBedMat);
    parkBed.position.set(0, -1.65, midZ);
    parkBed.receiveShadow = false;
    this.group.add(parkBed);

    // Rolling outer hills flanking the resort (InstancedMesh)
    const outerHillGeo = new THREE.SphereGeometry(1, 12, 8);
    const outerHillMat = new THREE.MeshLambertMaterial({ color: this.theme.outerHillHex });
    const hillInstances = 36;
    const outerHills = new THREE.InstancedMesh(outerHillGeo, outerHillMat, hillInstances);
    const dummy = new THREE.Object3D();
    const totalW = laneCount * GOCAR_LANE_SPACING;
    for (let i = 0; i < hillInstances; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const frac = i / hillInstances;
      const hz = maxZ - frac * totalLength;
      const hx = side * (totalW * 0.5 + 48 + (i % 5) * 28);
      dummy.position.set(hx, -4, hz);
      dummy.scale.set(54 + (i % 3) * 18, 16 + (i % 4) * 7, 68 + (i % 3) * 22);
      dummy.updateMatrix();
      outerHills.setMatrixAt(i, dummy.matrix);
    }
    outerHills.computeBoundingSphere();
    this.group.add(outerHills);

    // 2. Shared lightweight materials & textures
    const turfTex = createGolfTurfTexture(maxAniso);
    const lbTex = createLuckyBlockTexture(maxAniso);
    this.disposableTextures.push(turfTex, lbTex);

    const terrainMat = new THREE.MeshStandardMaterial({
      map: turfTex,
      vertexColors: true,
      roughness: 0.86,
      metalness: 0.03,
    });

    const postMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.65, roughness: 0.32 });
    const railMat = new THREE.MeshStandardMaterial({
      color: this.theme.railHex,
      emissive: this.theme.railEmissiveHex,
      emissiveIntensity: 0.25,
      metalness: 0.6,
      roughness: 0.3,
    });
    const glassBarrierMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.13,
      depthWrite: false,
    });
    const endCurbMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.65,
      roughness: 0.35,
    });
    const bridgeDeckMat = new THREE.MeshStandardMaterial({
      color: 0x92400e,
      roughness: 0.78,
      metalness: 0.1,
    });
    const bridgeRailMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      metalness: 0.65,
      roughness: 0.32,
    });
    const waterMat = new THREE.MeshStandardMaterial({
      color: this.theme.waterMatHex,
      emissive: this.theme.waterEmissiveHex,
      emissiveIntensity: 0.35,
      roughness: 0.16,
      metalness: 0.28,
    });
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.55,
      metalness: 0.18,
    });
    const wallCapMat = new THREE.MeshStandardMaterial({
      color: this.theme.wallCapHex,
      emissive: this.theme.wallCapEmissiveHex,
      emissiveIntensity: 0.3,
      roughness: 0.35,
      metalness: 0.4,
    });
    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      metalness: 0.6,
      roughness: 0.34,
    });
    const bumperBodyMat = new THREE.MeshStandardMaterial({
      color: 0xd946ef,
      emissive: 0xa21caf,
      emissiveIntensity: 0.62,
      metalness: 0.5,
      roughness: 0.24,
    });
    const bumperRingMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const boostMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    const gateMat = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xe11d48,
      emissiveIntensity: 0.4,
      metalness: 0.5,
      roughness: 0.25,
    });
    const windmillMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xca8a04,
      emissiveIntensity: 0.28,
      metalness: 0.45,
      roughness: 0.3,
    });
    const trunkMat = new THREE.MeshLambertMaterial({ color: 0x5c3a21 });
    const foliageMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const poleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.65, roughness: 0.25 });
    const flagSharedMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
      roughness: 0.48,
    });
    const beaconSharedMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const cupWellMat = new THREE.MeshBasicMaterial({ color: 0x03060c });
    const cupGlowMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
    const lbMat = new THREE.MeshStandardMaterial({
      map: lbTex,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.35,
      roughness: 0.28,
      metalness: 0.25,
    });

    // Shared unit & prop geometries across ALL 20 holes (zero per-hole/per-lane geometry duplication!)
    const unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
    const archBoardGeo = new THREE.BoxGeometry(18, 4.2, 0.8);
    const trunkGeo = new THREE.CylinderGeometry(0.45, 0.72, 4.2, 6);
    const foliageGeo = new THREE.ConeGeometry(2.8, 7.6, 7);
    const poleGeo = new THREE.CylinderGeometry(0.16, 0.16, 13, 6);
    const flagGeo = new THREE.PlaneGeometry(4.2, 2.3, 1, 1);
    flagGeo.translate(2.1, 0, 0);
    const beaconGeo = new THREE.CylinderGeometry(0.45, 1.35, 65, 8, 1, true);
    const lbGeo = new THREE.BoxGeometry(3.4, 3.4, 3.4);
    const cupWellGeo = new THREE.CylinderGeometry(0.96, 0.9, 1.8, 16);
    const cupGlowGeo = new THREE.RingGeometry(0.94, 1.18, 20);
    const waterGeo = new THREE.CylinderGeometry(1, 1, 0.3, 18);
    const boostGeo = new THREE.CircleGeometry(1, 14);
    const pillarGeo = new THREE.CylinderGeometry(1, 1, 1, 14);
    const pillarRingGeo = new THREE.TorusGeometry(1, 0.08, 6, 16);
    const bumperGeo = new THREE.CylinderGeometry(1, 1.08, 1, 16);
    const bumperRingGeo = new THREE.TorusGeometry(1, 0.1, 6, 18);
    const windmillTowerGeo = new THREE.CylinderGeometry(1.4, 2.2, 1, 10);

    const addBoxInstances = (
      targetGroup: THREE.Group,
      mat: THREE.Material,
      list: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number; yaw?: number }>,
      receiveShadow = false,
    ) => {
      if (list.length === 0) return;
      const inst = new THREE.InstancedMesh(unitBoxGeo, mat, list.length);
      inst.receiveShadow = receiveShadow;
      for (let i = 0; i < list.length; i++) {
        const item = list[i];
        dummy.position.set(item.x, item.y, item.z);
        dummy.rotation.set(0, item.yaw ?? 0, 0);
        dummy.scale.set(item.sx, item.sy, item.sz);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.computeBoundingSphere();
      targetGroup.add(inst);
    };

    const cTmp = new THREE.Color();
    const vColor = new THREE.Color();
    const [fR, fG, fB] = this.theme.foliageRgb;
    const segU = laneCount >= 12 ? 10 : 14;
    const vDiv = laneCount >= 12 ? 7.8 : 6.0;
    const treeStep = laneCount >= 12 ? 84 : 58;
    const laneCenterXList = Array.from({ length: laneCount }, (_, li) =>
      getGocarLaneCenterX(li, laneCount),
    );
    const dividerStart = laneCenterXList[0] - GOCAR_LANE_SPACING * 0.5;
    const enableTerrainShadows = !isSoftwareGl && laneCount <= 12;

    // 3. Build 20 independent holeGroups — only +-1 hole around the active hole stays visible!
    for (let hi = 0; hi < holeCount; hi++) {
      const h = this.holes[hi];
      const holeGroup = new GocarHoleGroup();
      holeGroup.visible = hi <= 1;
      this.holeGroups.push(holeGroup);
      this.group.add(holeGroup);

      // 3a. Shared per-hole terrain PlaneGeometry instanced across all lanes (1 geometry per hole!)
      const holeZMax = hi === 0 ? h.zStart + GOCAR_HOLE1_BACK_EXT : h.zStart + 0.12;
      const holeZMin = hi === holeCount - 1 ? h.zEnd - 6 : h.zEnd - 0.12;
      const holeSpanZ = holeZMax - holeZMin;
      const holeMidZ = (holeZMax + holeZMin) * 0.5;
      const segV = Math.max(18, Math.round(holeSpanZ / vDiv));

      const tGeo = new THREE.PlaneGeometry(GOCAR_LANE_HALF_W * 2, holeSpanZ, segU, segV);
      tGeo.rotateX(-Math.PI / 2);
      const posAttr = tGeo.attributes.position as THREE.BufferAttribute;
      const colArray = new Float32Array(posAttr.count * 3);

      for (let vi = 0; vi < posAttr.count; vi++) {
        const lx = posAttr.getX(vi);
        const lz = posAttr.getZ(vi);
        const worldZ = holeMidZ + lz;
        const v = h.zStart - worldZ;
        const sample = evaluateHoleHeightAndSurface(h, lx, v);
        posAttr.setY(vi, sample.y);

        const stripe = Math.floor(v / 14) % 2 === 0;
        if (sample.surface === 'green') {
          vColor.setHex(stripe ? this.theme.greenA : this.theme.greenB);
        } else if (sample.surface === 'tee') {
          vColor.setHex(this.theme.teeHex);
        } else if (sample.surface === 'bunker') {
          vColor.setHex(this.theme.bunkerHex);
        } else if (sample.surface === 'ice') {
          vColor.setHex(this.theme.iceHex);
        } else if (sample.surface === 'water') {
          vColor.setHex(this.theme.waterVertexHex);
        } else if (sample.surface === 'bridge') {
          vColor.setHex(this.theme.bridgeHex);
        } else if (sample.surface === 'rough') {
          vColor.setHex(this.theme.roughHex);
        } else {
          vColor.setHex(stripe ? this.theme.fairwayA : this.theme.fairwayB);
        }
        colArray[vi * 3] = vColor.r;
        colArray[vi * 3 + 1] = vColor.g;
        colArray[vi * 3 + 2] = vColor.b;
      }
      tGeo.setAttribute('color', new THREE.BufferAttribute(colArray, 3));
      tGeo.computeVertexNormals();

      const tInst = new THREE.InstancedMesh(tGeo, terrainMat, laneCount);
      tInst.receiveShadow = enableTerrainShadows;
      for (let li = 0; li < laneCount; li++) {
        dummy.position.set(laneCenterXList[li], 0, holeMidZ);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        tInst.setMatrixAt(li, dummy.matrix);
      }
      tInst.computeBoundingSphere();
      holeGroup.add(tInst);

      // 3b. Hole arch sign instanced across lanes inside holeGroup
      const signTex = createHoleArchSignTexture(h.holeNumber, h.name, h.par, this.theme.accentCss);
      this.disposableTextures.push(signTex);
      const signMat = new THREE.MeshBasicMaterial({ map: signTex });
      const signInst = new THREE.InstancedMesh(archBoardGeo, signMat, laneCount);
      const archZ = h.zStart - 1.5;
      for (let li = 0; li < laneCount; li++) {
        dummy.position.set(laneCenterXList[li], 14.8, archZ);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        signInst.setMatrixAt(li, dummy.matrix);
      }
      signInst.computeBoundingSphere();
      holeGroup.add(signInst);

      // 3c. Per-hole side rails, glass walls, posts & outer end barriers
      const topRails: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number }> = [];
      const lowRails: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number }> = [];
      const sideGlass: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number }> = [];
      const postBoxes: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number }> = [];
      const endCurbs: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number }> = [];
      const endGlass: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number }> = [];

      const postsPerSide = Math.max(2, Math.ceil(holeSpanZ / 32) + 1);
      for (let li = 0; li < laneCount; li++) {
        const cx = laneCenterXList[li];
        for (const side of [-1, 1] as const) {
          const bx = cx + side * GOCAR_LANE_HALF_W;
          topRails.push({ x: bx, y: 3.8, z: holeMidZ, sx: 0.6, sy: 0.75, sz: holeSpanZ });
          lowRails.push({ x: bx, y: 1.9, z: holeMidZ, sx: 0.6, sy: 0.75, sz: holeSpanZ });
          sideGlass.push({ x: bx, y: 6.8, z: holeMidZ, sx: 0.65, sy: 13.5, sz: holeSpanZ });
        }
        for (let p = 0; p < postsPerSide; p++) {
          const pz = holeZMax - Math.min(holeSpanZ, p * 32);
          for (const side of [-1, 1] as const) {
            postBoxes.push({ x: cx + side * GOCAR_LANE_HALF_W, y: 2.2, z: pz, sx: 0.75, sy: 4.6, sz: 0.75 });
          }
        }
        if (hi === 0) {
          endCurbs.push({
            x: cx,
            y: 1.0,
            z: maxZ + GOCAR_HOLE1_BACK_EXT,
            sx: GOCAR_LANE_HALF_W * 2 + 2,
            sy: 2.4,
            sz: 2.0,
          });
          endGlass.push({
            x: cx,
            y: 8.4,
            z: maxZ + GOCAR_HOLE1_BACK_EXT,
            sx: GOCAR_LANE_HALF_W * 2 + 2,
            sy: 12.5,
            sz: 0.7,
          });
        }
        if (hi === holeCount - 1) {
          endCurbs.push({
            x: cx,
            y: 1.0,
            z: minZ - 6,
            sx: GOCAR_LANE_HALF_W * 2 + 2,
            sy: 2.4,
            sz: 2.0,
          });
          endGlass.push({
            x: cx,
            y: 8.4,
            z: minZ - 6,
            sx: GOCAR_LANE_HALF_W * 2 + 2,
            sy: 12.5,
            sz: 0.7,
          });
        }
      }
      addBoxInstances(holeGroup, railMat, topRails);
      addBoxInstances(holeGroup, postMat, lowRails);
      addBoxInstances(holeGroup, glassBarrierMat, sideGlass);
      addBoxInstances(holeGroup, postMat, postBoxes);
      addBoxInstances(holeGroup, endCurbMat, endCurbs);
      addBoxInstances(holeGroup, glassBarrierMat, endGlass);

      // 3d. Per-hole divider trees (culled automatically with holeGroup)
      const treePositions: Array<{ x: number; z: number; s: number; tint: number }> = [];
      for (let li = 0; li <= laneCount; li++) {
        if (laneCount >= 12 && li > 0 && li < laneCount && li % 2 === 1) continue;
        const dividerX = dividerStart + li * GOCAR_LANE_SPACING;
        for (let z = holeZMax - 12; z >= holeZMin + 12; z -= treeStep) {
          treePositions.push({
            x: dividerX + Math.sin(z * 0.13 + li) * 0.9,
            z,
            s: 0.82 + Math.abs(Math.sin(z * 0.37 + li)) * 0.45,
            tint: 0.85 + Math.abs(Math.cos(z * 0.21)) * 0.3,
          });
        }
      }
      if (treePositions.length > 0) {
        const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
        const foliageInst = new THREE.InstancedMesh(foliageGeo, foliageMat, treePositions.length);
        const foliageTopInst = new THREE.InstancedMesh(foliageGeo, foliageMat, treePositions.length);
        for (let i = 0; i < treePositions.length; i++) {
          const tp = treePositions[i];
          dummy.position.set(tp.x, 1.5 * tp.s, tp.z);
          dummy.rotation.set(0, tp.z * 0.1, 0);
          dummy.scale.set(tp.s, tp.s, tp.s);
          dummy.updateMatrix();
          trunkInst.setMatrixAt(i, dummy.matrix);

          dummy.position.set(tp.x, 5.4 * tp.s, tp.z);
          dummy.scale.set(tp.s, tp.s, tp.s);
          dummy.updateMatrix();
          foliageInst.setMatrixAt(i, dummy.matrix);

          dummy.position.set(tp.x, 8.8 * tp.s, tp.z);
          dummy.scale.set(tp.s * 0.72, tp.s * 0.78, tp.s * 0.72);
          dummy.updateMatrix();
          foliageTopInst.setMatrixAt(i, dummy.matrix);

          cTmp.setRGB(fR * tp.tint, fG * tp.tint, fB * tp.tint);
          foliageInst.setColorAt(i, cTmp);
          foliageTopInst.setColorAt(i, cTmp);
        }
        trunkInst.computeBoundingSphere();
        foliageInst.computeBoundingSphere();
        foliageTopInst.computeBoundingSphere();
        if (foliageInst.instanceColor) foliageInst.instanceColor.needsUpdate = true;
        if (foliageTopInst.instanceColor) foliageTopInst.instanceColor.needsUpdate = true;
        holeGroup.add(trunkInst, foliageInst, foliageTopInst);
      }

      // 3e. Static & animated props belonging strictly to hole hi
      const cupBaseY = evaluateHoleHeightAndSurface(h, h.cupU + h.cupRadius + 0.5, h.cupV).y;
      const cupWorldZ = h.zStart - h.cupV;
      const flagY = cupBaseY + 11.4;
      const beaconY = cupBaseY + 32.5;

      const archCols: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number }> = [];
      const cupWells: Array<{ x: number; y: number; z: number; r: number }> = [];
      const cupGlows: Array<{ x: number; y: number; z: number; r: number; color: number }> = [];
      const poles: Array<{ x: number; y: number; z: number }> = [];
      const waterList: Array<{ x: number; y: number; z: number; ru: number; rv: number }> = [];
      const bridgeDecks: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number }> = [];
      const bridgeRails: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number }> = [];
      const boostPadList: Array<{ x: number; y: number; z: number; r: number }> = [];
      const staticWalls: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number; yaw: number }> = [];
      const staticWallCaps: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number; yaw: number }> = [];
      const pillarList: Array<{ x: number; y: number; z: number; r: number; h: number }> = [];
      const pillarRingList: Array<{ x: number; y: number; z: number; r: number }> = [];
      const bumperList: Array<{ x: number; y: number; z: number; r: number; h: number }> = [];
      const bumperRingList: Array<{ x: number; y: number; z: number; r: number }> = [];
      const windmillTowerList: Array<{ x: number; y: number; z: number; h: number }> = [];

      // Precompute single-hole Y values once across all lanes
      const bpYs = h.boostPads.map((bp) => evaluateHoleHeightAndSurface(h, bp.u, bp.v).y + 0.14);
      const wallMetas = this.wallCacheByHole[hi];
      const pillarYs = this.pillarBaseYByHole[hi];
      const bumperYs = this.bumperBaseYByHole[hi];
      const gateBaseYs = h.movingGates.map((mg) => evaluateHoleHeightAndSurface(h, mg.uBase, mg.v).y);
      const wmBaseYs = h.windmills.map((wm) => evaluateHoleHeightAndSurface(h, wm.u, wm.v).y);
      const lbBaseYs = h.luckyBlocks.map((lb) => evaluateHoleHeightAndSurface(h, lb.u, lb.v).y + 2.35);

      const flagInst = new THREE.InstancedMesh(flagGeo, flagSharedMat, laneCount);
      flagInst.frustumCulled = false;
      const beaconInst = new THREE.InstancedMesh(beaconGeo, beaconSharedMat, laneCount);
      const lbSlotTotal = laneCount * h.luckyBlocks.length;
      const lbInst = lbSlotTotal > 0 ? new THREE.InstancedMesh(lbGeo, lbMat, lbSlotTotal) : null;
      if (lbInst) lbInst.frustumCulled = false;
      let lbLocalIdx = 0;

      for (let li = 0; li < laneCount; li++) {
        const cx = laneCenterXList[li];
        const profile = GOCAR_PROFILES[li % GOCAR_PROFILES.length];
        const cupWorldX = cx + h.cupU;
        const laneHoleKey = li * holeCount + hi;

        archCols.push(
          { x: cx - 11.5, y: 8.2, z: archZ, sx: 1.1, sy: 16.5, sz: 1.1 },
          { x: cx + 11.5, y: 8.2, z: archZ, sx: 1.1, sy: 16.5, sz: 1.1 },
        );
        cupWells.push({ x: cupWorldX, y: cupBaseY - 0.85, z: cupWorldZ, r: h.cupRadius });
        cupGlows.push({ x: cupWorldX, y: cupBaseY + 0.14, z: cupWorldZ, r: h.cupRadius, color: profile.colorHex });
        poles.push({ x: cupWorldX, y: cupBaseY + 6.5, z: cupWorldZ });

        cTmp.setHex(profile.colorHex);
        dummy.position.set(cupWorldX, flagY, cupWorldZ);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        flagInst.setMatrixAt(li, dummy.matrix);
        flagInst.setColorAt(li, cTmp);
        this.flagsByHole[hi].push({ laneIdx: li, holeIndex: hi, localIdx: li, x: cupWorldX, y: flagY, z: cupWorldZ });

        dummy.position.set(cupWorldX, beaconY, cupWorldZ);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        beaconInst.setMatrixAt(li, dummy.matrix);
        beaconInst.setColorAt(li, cTmp);
        this.beaconsByHole[hi].push({
          laneIdx: li,
          holeIndex: hi,
          localIdx: li,
          x: cupWorldX,
          y: beaconY,
          z: cupWorldZ,
        });

        for (let wi = 0; wi < h.waters.length; wi++) {
          const w = h.waters[wi];
          waterList.push({ x: cx + w.u, y: -0.25, z: h.zStart - w.v, ru: w.ru, rv: w.rv });
        }
        for (let bi = 0; bi < h.bridges.length; bi++) {
          const b = h.bridges[bi];
          const bw = b.uMax - b.uMin;
          const bl = b.vMax - b.vMin;
          const midZBridge = h.zStart - (b.vMin + b.vMax) * 0.5;
          bridgeDecks.push({
            x: cx + (b.uMin + b.uMax) * 0.5,
            y: b.height - 0.35,
            z: midZBridge,
            sx: bw,
            sy: 0.7,
            sz: bl,
          });
          if (b.rails) {
            bridgeRails.push(
              { x: cx + b.uMin + 0.25, y: b.height + 1.1, z: midZBridge, sx: 0.55, sy: 2.2, sz: bl },
              { x: cx + b.uMax - 0.25, y: b.height + 1.1, z: midZBridge, sx: 0.55, sy: 2.2, sz: bl },
            );
          }
        }
        for (let bi = 0; bi < h.boostPads.length; bi++) {
          const bp = h.boostPads[bi];
          boostPadList.push({ x: cx + bp.u, y: bpYs[bi], z: h.zStart - bp.v, r: bp.radius });
        }
        for (let wi = 0; wi < h.walls.length; wi++) {
          const w = h.walls[wi];
          const wy = wallMetas[wi].baseY;
          staticWalls.push({
            x: cx + w.u,
            y: wy + w.height * 0.5,
            z: h.zStart - w.v,
            sx: w.halfW * 2,
            sy: w.height,
            sz: w.halfL * 2,
            yaw: w.yaw,
          });
          staticWallCaps.push({
            x: cx + w.u,
            y: wy + w.height + 0.25,
            z: h.zStart - w.v,
            sx: w.halfW * 2 + 0.3,
            sy: 0.65,
            sz: w.halfL * 2 + 0.3,
            yaw: w.yaw,
          });
        }
        for (let pi = 0; pi < h.pillars.length; pi++) {
          const p = h.pillars[pi];
          const py = pillarYs[pi];
          pillarList.push({ x: cx + p.u, y: py + p.height * 0.5, z: h.zStart - p.v, r: p.radius, h: p.height });
          pillarRingList.push({ x: cx + p.u, y: py + p.height * 0.65, z: h.zStart - p.v, r: p.radius * 1.03 });
        }
        for (let bi = 0; bi < h.bumpers.length; bi++) {
          const bm = h.bumpers[bi];
          const by = bumperYs[bi];
          bumperList.push({ x: cx + bm.u, y: by + bm.height * 0.5, z: h.zStart - bm.v, r: bm.radius, h: bm.height });
          bumperRingList.push({ x: cx + bm.u, y: by + bm.height * 0.8, z: h.zStart - bm.v, r: bm.radius * 1.05 });
        }
        for (let mi = 0; mi < h.movingGates.length; mi++) {
          const mg = h.movingGates[mi];
          const gy = gateBaseYs[mi];
          const mesh = new THREE.Mesh(unitBoxGeo, gateMat);
          const worldZ = h.zStart - mg.v;
          mesh.scale.set(mg.halfW * 2, mg.height, mg.halfL * 2);
          mesh.position.set(cx + mg.uBase, gy + mg.height * 0.5, worldZ);
          mesh.castShadow = !isSoftwareGl && laneCount <= 8;
          holeGroup.add(mesh);
          const rt: GocarMovingGateRuntime = {
            laneIdx: li,
            holeIndex: hi,
            spec: mg,
            curU: mg.uBase,
            worldX: cx + mg.uBase,
            worldZ,
            baseY: gy,
            mesh,
          };
          this.movingGates.push(rt);
          this.movingGatesByHole[hi].push(rt);
          this.movingGatesByLaneHole[laneHoleKey].push(rt);
        }
        for (let wi = 0; wi < h.windmills.length; wi++) {
          const wm = h.windmills[wi];
          const wy = wmBaseYs[wi];
          const wz = h.zStart - wm.v;
          const wx = cx + wm.u;
          windmillTowerList.push({ x: wx, y: wy + wm.hubY * 0.5, z: wz, h: wm.hubY });
          const bladeGroup = new THREE.Group();
          bladeGroup.position.set(wx, wy + wm.hubY, wz - 1.6);
          const blade1 = new THREE.Mesh(unitBoxGeo, windmillMat);
          blade1.scale.set(wm.bladeLen * 2, wm.bladeThick, 1.4);
          const blade2 = new THREE.Mesh(unitBoxGeo, windmillMat);
          blade2.scale.set(wm.bladeThick, wm.bladeLen * 2, 1.4);
          bladeGroup.add(blade1, blade2);
          holeGroup.add(bladeGroup);
          const wmRt: GocarWindmillRuntime = {
            laneIdx: li,
            holeIndex: hi,
            spec: wm,
            angle: wm.phase,
            worldX: wx,
            worldZ: wz - 1.6,
            hubWorldY: wy + wm.hubY,
            bladeGroup,
          };
          this.windmills.push(wmRt);
          this.windmillsByHole[hi].push(wmRt);
          this.windmillsByLaneHole[laneHoleKey].push(wmRt);
        }

        for (let bi = 0; bi < h.luckyBlocks.length; bi++) {
          const lb = h.luckyBlocks[bi];
          const lbX = cx + lb.u;
          const lbY = lbBaseYs[bi];
          const lbZ = h.zStart - lb.v;
          const phase = li * 0.7 + hi * 1.1 + bi * 2.1;
          const globalIdx = this.luckyBlocks.length;
          const rt: GocarLuckyBlockRuntime = {
            laneIdx: li,
            holeIndex: hi,
            idx: globalIdx,
            localIdx: lbLocalIdx,
            x: lbX,
            baseY: lbY,
            z: lbZ,
            phase,
            active: true,
          };
          this.luckyBlocks.push(rt);
          this.luckyBlocksByHole[hi].push(rt);
          this.luckyBlocksByLaneHole[laneHoleKey].push(globalIdx);
          if (lbInst) {
            dummy.position.set(lbX, lbY, lbZ);
            dummy.rotation.set(0, phase, 0);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            lbInst.setMatrixAt(lbLocalIdx, dummy.matrix);
          }
          lbLocalIdx++;
        }
      }

      if (flagInst.instanceColor) flagInst.instanceColor.needsUpdate = true;
      flagInst.computeBoundingSphere();
      if (beaconInst.instanceColor) beaconInst.instanceColor.needsUpdate = true;
      beaconInst.computeBoundingSphere();
      this.flagInstByHole[hi] = flagInst;
      this.beaconInstByHole[hi] = beaconInst;
      holeGroup.add(flagInst, beaconInst);

      if (lbInst) {
        lbInst.instanceMatrix.needsUpdate = true;
        this.luckyBlockInstByHole[hi] = lbInst;
        holeGroup.add(lbInst);
      }

      addBoxInstances(holeGroup, postMat, archCols);
      if (poles.length > 0) {
        const pInst = new THREE.InstancedMesh(poleGeo, poleMat, poles.length);
        for (let i = 0; i < poles.length; i++) {
          const p = poles[i];
          dummy.position.set(p.x, p.y, p.z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          pInst.setMatrixAt(i, dummy.matrix);
        }
        pInst.computeBoundingSphere();
        holeGroup.add(pInst);
      }

      if (cupWells.length > 0) {
        const cupWellInst = new THREE.InstancedMesh(cupWellGeo, cupWellMat, cupWells.length);
        const cupGlowInst = new THREE.InstancedMesh(cupGlowGeo, cupGlowMat, cupGlows.length);
        for (let i = 0; i < cupWells.length; i++) {
          const cw = cupWells[i];
          dummy.position.set(cw.x, cw.y, cw.z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(cw.r, 1, cw.r);
          dummy.updateMatrix();
          cupWellInst.setMatrixAt(i, dummy.matrix);

          const cg = cupGlows[i];
          dummy.position.set(cg.x, cg.y, cg.z);
          dummy.rotation.set(-Math.PI / 2, 0, 0);
          dummy.scale.set(cg.r, cg.r, 1);
          dummy.updateMatrix();
          cupGlowInst.setMatrixAt(i, dummy.matrix);
          cTmp.setHex(cg.color);
          cupGlowInst.setColorAt(i, cTmp);
        }
        cupWellInst.computeBoundingSphere();
        if (cupGlowInst.instanceColor) cupGlowInst.instanceColor.needsUpdate = true;
        cupGlowInst.computeBoundingSphere();
        holeGroup.add(cupWellInst, cupGlowInst);
      }

      if (waterList.length > 0) {
        const inst = new THREE.InstancedMesh(waterGeo, waterMat, waterList.length);
        for (let i = 0; i < waterList.length; i++) {
          const w = waterList[i];
          dummy.position.set(w.x, w.y, w.z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(w.ru, 1, w.rv);
          dummy.updateMatrix();
          inst.setMatrixAt(i, dummy.matrix);
        }
        inst.computeBoundingSphere();
        holeGroup.add(inst);
      }

      addBoxInstances(holeGroup, bridgeDeckMat, bridgeDecks, enableTerrainShadows);
      addBoxInstances(holeGroup, bridgeRailMat, bridgeRails);

      if (boostPadList.length > 0) {
        const inst = new THREE.InstancedMesh(boostGeo, boostMat, boostPadList.length);
        for (let i = 0; i < boostPadList.length; i++) {
          const bp = boostPadList[i];
          dummy.position.set(bp.x, bp.y, bp.z);
          dummy.rotation.set(-Math.PI / 2, 0, 0);
          dummy.scale.set(bp.r, bp.r, 1);
          dummy.updateMatrix();
          inst.setMatrixAt(i, dummy.matrix);
        }
        inst.computeBoundingSphere();
        holeGroup.add(inst);
      }

      addBoxInstances(holeGroup, wallMat, staticWalls, enableTerrainShadows);
      addBoxInstances(holeGroup, wallCapMat, staticWallCaps);

      if (pillarList.length > 0) {
        const pInst = new THREE.InstancedMesh(pillarGeo, pillarMat, pillarList.length);
        const rInst = new THREE.InstancedMesh(pillarRingGeo, wallCapMat, pillarRingList.length);
        for (let i = 0; i < pillarList.length; i++) {
          const p = pillarList[i];
          dummy.position.set(p.x, p.y, p.z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(p.r, p.h, p.r);
          dummy.updateMatrix();
          pInst.setMatrixAt(i, dummy.matrix);

          const r = pillarRingList[i];
          dummy.position.set(r.x, r.y, r.z);
          dummy.rotation.set(Math.PI / 2, 0, 0);
          dummy.scale.set(r.r, r.r, r.r);
          dummy.updateMatrix();
          rInst.setMatrixAt(i, dummy.matrix);
        }
        pInst.computeBoundingSphere();
        rInst.computeBoundingSphere();
        holeGroup.add(pInst, rInst);
      }

      if (bumperList.length > 0) {
        const bInst = new THREE.InstancedMesh(bumperGeo, bumperBodyMat, bumperList.length);
        const brInst = new THREE.InstancedMesh(bumperRingGeo, bumperRingMat, bumperRingList.length);
        for (let i = 0; i < bumperList.length; i++) {
          const bm = bumperList[i];
          dummy.position.set(bm.x, bm.y, bm.z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(bm.r, bm.h, bm.r);
          dummy.updateMatrix();
          bInst.setMatrixAt(i, dummy.matrix);

          const br = bumperRingList[i];
          dummy.position.set(br.x, br.y, br.z);
          dummy.rotation.set(Math.PI / 2, 0, 0);
          dummy.scale.set(br.r, br.r, br.r);
          dummy.updateMatrix();
          brInst.setMatrixAt(i, dummy.matrix);
        }
        bInst.computeBoundingSphere();
        brInst.computeBoundingSphere();
        holeGroup.add(bInst, brInst);
      }

      if (windmillTowerList.length > 0) {
        const tInst = new THREE.InstancedMesh(windmillTowerGeo, wallMat, windmillTowerList.length);
        for (let i = 0; i < windmillTowerList.length; i++) {
          const wt = windmillTowerList[i];
          dummy.position.set(wt.x, wt.y, wt.z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, wt.h, 1);
          dummy.updateMatrix();
          tInst.setMatrixAt(i, dummy.matrix);
        }
        tInst.computeBoundingSphere();
        holeGroup.add(tInst);
      }
    }

    // Pooled Hazard Power Visuals (1 orbiting guardian & 1 cup shield ring per lane)
    const guardianGeo = new THREE.CylinderGeometry(2.6, 2.8, 4.4, 14);
    const guardianMat = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xe11d48,
      emissiveIntensity: 0.9,
      metalness: 0.45,
      roughness: 0.25,
    });
    this.guardianInstanced = new THREE.InstancedMesh(guardianGeo, guardianMat, laneCount);
    this.guardianInstanced.visible = false;
    this.guardianInstanced.frustumCulled = false;
    this.group.add(this.guardianInstanced);

    const cupShieldGeo = new THREE.RingGeometry(1.0, 1.45, 24);
    const cupShieldMat = new THREE.MeshBasicMaterial({
      color: 0xe879f9,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.cupShieldInstanced = new THREE.InstancedMesh(cupShieldGeo, cupShieldMat, laneCount);
    this.cupShieldInstanced.visible = false;
    this.cupShieldInstanced.frustumCulled = false;
    this.group.add(this.cupShieldInstanced);

    // Player's active-hole bright skyward beam & back-of-green containment wall indicator
    this.activeCupBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.9, 2.4, 95, 14, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    this.group.add(this.activeCupBeam);

    const holeBoundMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.playerEndWall = new THREE.Mesh(
      new THREE.PlaneGeometry(GOCAR_LANE_HALF_W * 2, 14),
      holeBoundMat,
    );
    this.group.add(this.playerEndWall);

    // Rails, terrain, trees and prop transforms never change. Instance matrices
    // still animate independently; only gates and windmill pivots need local updates.
    const animated = new Set<THREE.Object3D>([
      ...this.movingGates.map((gate) => gate.mesh),
      ...this.windmills.map((mill) => mill.bladeGroup),
    ]);
    for (const holeGroup of this.holeGroups) {
      holeGroup.traverse((object) => {
        if (animated.has(object)) return;
        object.updateMatrix();
        object.matrixAutoUpdate = false;
      });
    }
  }

  getSimTime(): number {
    return this.simTime;
  }

  isRepulsorShieldActive(): boolean {
    if (!this.activePowersSet.has('cup_repulsor')) return false;
    return (this.simTime % 3.4) > 2.05;
  }

  getGuardianPos(laneIdx: number, holeIndex: number): { x: number; y: number; z: number; radius: number } {
    const hole = this.holes[Math.min(this.holes.length - 1, Math.max(0, holeIndex))];
    const cx = getGocarLaneCenterX(laneIdx, this.laneCount);
    const gU = hole.cupU + Math.sin(this.simTime * 2.35 + laneIdx * 0.45) * 9.8;
    const gV = Math.max(24, hole.cupV - 10.5);
    const gy = evaluateHoleHeightAndSurface(hole, gU, gV).y;
    return {
      x: cx + gU,
      y: gy + 2.2,
      z: hole.zStart - gV,
      radius: 2.75,
    };
  }

  update(
    dt: number,
    activeHoleIdx: number,
    activeLaneIdx = 0,
    activePowers: readonly GocarPowerId[] = [],
  ): void {
    this.activePowersSet.clear();
    for (let i = 0; i < activePowers.length; i++) {
      this.activePowersSet.add(activePowers[i]);
    }
    updateGocarChaosModifiers(activePowers, this.chaosModifiers);
    const hasGuardian = this.activePowersSet.has('green_guardian');
    const chaosSpeedScale = 1 + this.chaosModifiers.obstacle_rush * 3 + this.chaosModifiers.windmill_chaos * 2;
    const speedScale = (hasGuardian ? 1.55 : 1.0) * chaosSpeedScale;
    this.simTime += dt * speedScale;
    const dummy = this.animDummy;
    const clampedHoleIdx = Math.min(this.holes.length - 1, Math.max(0, activeHoleIdx));

    // Toggle hole-group visibility only when active hole changes (~85% of resort culled from GPU!)
    if (clampedHoleIdx !== this.lastCulledHoleIdx) {
      this.lastCulledHoleIdx = clampedHoleIdx;
      for (let hi = 0; hi < this.holeGroups.length; hi++) {
        this.holeGroups[hi].visible = Math.abs(hi - clampedHoleIdx) <= 1;
      }
    }

    const minVis = Math.max(0, clampedHoleIdx - 1);
    const maxVis = Math.min(this.holes.length - 1, clampedHoleIdx + 1);
    const hasGateFreeze = this.activePowersSet.has('gate_freeze');
    const hasWindmillStall = this.activePowersSet.has('windmill_stall');
    const wmSpeedMult = hasWindmillStall ? 0.15 : 1.0 + this.chaosModifiers.windmill_chaos * 5;

    for (let hi = minVis; hi <= maxVis; hi++) {
      const gates = this.movingGatesByHole[hi];
      for (let i = 0; i < gates.length; i++) {
        const mg = gates[i];
        const cx = getGocarLaneCenterX(mg.laneIdx, this.laneCount);
        const u = hasGateFreeze
          ? mg.spec.uBase
          : mg.spec.uBase + Math.sin(this.simTime * mg.spec.speed + mg.spec.phase) * mg.spec.ampU;
        mg.curU = u;
        mg.worldX = cx + u;
        mg.mesh.position.x = mg.worldX;
      }

      const wms = this.windmillsByHole[hi];
      for (let i = 0; i < wms.length; i++) {
        const wm = wms[i];
        wm.angle = wm.spec.phase + this.simTime * wm.spec.speed * wmSpeedMult;
        wm.bladeGroup.rotation.z = wm.angle;
      }

      const flagInst = this.flagInstByHole[hi];
      const flags = this.flagsByHole[hi];
      if (flagInst && flags.length > 0) {
        for (let i = 0; i < flags.length; i++) {
          const fl = flags[i];
          dummy.position.set(fl.x, fl.y, fl.z);
          dummy.rotation.set(0, Math.sin(this.simTime * 3.4 + fl.laneIdx + fl.holeIndex) * 0.22, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          flagInst.setMatrixAt(fl.localIdx, dummy.matrix);
        }
        flagInst.instanceMatrix.needsUpdate = true;
      }

      const lbInst = this.luckyBlockInstByHole[hi];
      const lbs = this.luckyBlocksByHole[hi];
      if (lbInst && lbs.length > 0) {
        let dirty = false;
        for (let i = 0; i < lbs.length; i++) {
          const lb = lbs[i];
          if (!lb.active) continue;
          dummy.position.set(lb.x, lb.baseY + Math.sin(this.simTime * 2.8 + lb.phase) * 0.48, lb.z);
          dummy.rotation.set(
            Math.sin(this.simTime * 1.5 + lb.phase) * 0.18,
            this.simTime * 1.95 + lb.phase,
            0,
          );
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          lbInst.setMatrixAt(lb.localIdx, dummy.matrix);
          dirty = true;
        }
        if (dirty) lbInst.instanceMatrix.needsUpdate = true;
      }
    }

    // O(1) beacon visibility update for active racer
    if (clampedHoleIdx !== this.lastPlayerHoleIdx || activeLaneIdx !== this.lastActiveLaneIdx) {
      if (this.lastPlayerHoleIdx >= 0 && this.lastActiveLaneIdx >= 0) {
        const prevInst = this.beaconInstByHole[this.lastPlayerHoleIdx];
        const prevList = this.beaconsByHole[this.lastPlayerHoleIdx];
        const prevBc = prevList?.[this.lastActiveLaneIdx];
        if (prevInst && prevBc) {
          dummy.position.set(prevBc.x, prevBc.y, prevBc.z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          prevInst.setMatrixAt(prevBc.localIdx, dummy.matrix);
          prevInst.instanceMatrix.needsUpdate = true;
        }
      }
      const nextInst = this.beaconInstByHole[clampedHoleIdx];
      const nextList = this.beaconsByHole[clampedHoleIdx];
      const nextBc = nextList?.[activeLaneIdx];
      if (nextInst && nextBc) {
        dummy.position.set(nextBc.x, nextBc.y, nextBc.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0, 0, 0);
        dummy.updateMatrix();
        nextInst.setMatrixAt(nextBc.localIdx, dummy.matrix);
        nextInst.instanceMatrix.needsUpdate = true;
      }
      this.lastPlayerHoleIdx = clampedHoleIdx;
      this.lastActiveLaneIdx = activeLaneIdx;
    }

    const ph = this.holes[clampedHoleIdx];
    const pCx = getGocarLaneCenterX(activeLaneIdx, this.laneCount);
    const cupY = evaluateHoleHeightAndSurface(ph, ph.cupU, ph.cupV).y;
    this.activeCupBeam.position.set(pCx + ph.cupU, cupY + 47.5, ph.zStart - ph.cupV);
    this.activeCupBeam.rotation.y = this.simTime * 0.8;

    if (this.playerEndWall) {
      this.playerEndWall.position.set(pCx, 7, ph.zEnd + 0.5);
    }

    if (this.guardianInstanced) {
      this.guardianInstanced.visible = hasGuardian;
      if (hasGuardian) {
        for (let li = 0; li < this.laneCount; li++) {
          const gp = this.getGuardianPos(li, ph.index);
          dummy.position.set(gp.x, gp.y, gp.z);
          dummy.rotation.set(0, this.simTime * 3.0 + li, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          this.guardianInstanced.setMatrixAt(li, dummy.matrix);
        }
        this.guardianInstanced.instanceMatrix.needsUpdate = true;
      }
    }

    if (this.cupShieldInstanced) {
      const hasRepulsor = this.activePowersSet.has('cup_repulsor');
      const hasTinyCup = this.activePowersSet.has('tiny_cup');
      const showShield = hasRepulsor || hasTinyCup;
      this.cupShieldInstanced.visible = showShield;
      if (showShield) {
        const repulseOn = this.isRepulsorShieldActive();
        const scaleR = hasRepulsor
          ? repulseOn
            ? ph.cupRadius * 1.9 + Math.sin(this.simTime * 14) * 0.25
            : ph.cupRadius * 1.15
          : ph.cupRadius * 0.65;
        const mat = this.cupShieldInstanced.material as THREE.MeshBasicMaterial;
        mat.color.setHex(hasRepulsor && repulseOn ? 0xe879f9 : hasTinyCup ? 0xf59e0b : 0x818cf8);
        mat.opacity = hasRepulsor ? (repulseOn ? 0.72 : 0.22) : 0.78;
        const shieldY = evaluateHoleHeightAndSurface(ph, ph.cupU + ph.cupRadius + 0.5, ph.cupV).y + 0.22;
        const shieldZ = ph.zStart - ph.cupV;
        for (let li = 0; li < this.laneCount; li++) {
          const lCx = getGocarLaneCenterX(li, this.laneCount);
          dummy.position.set(lCx + ph.cupU, shieldY, shieldZ);
          dummy.rotation.set(-Math.PI / 2, 0, 0);
          dummy.scale.set(scaleR, scaleR, 1);
          dummy.updateMatrix();
          this.cupShieldInstanced.setMatrixAt(li, dummy.matrix);
        }
        this.cupShieldInstanced.instanceMatrix.needsUpdate = true;
      }
    }
  }

  resetLuckyBlocksForHole(holeIndex?: number): void {
    const dummy = this.animDummy;
    const startH = holeIndex !== undefined ? holeIndex : 0;
    const endH = holeIndex !== undefined ? holeIndex : this.holes.length - 1;
    for (let hi = startH; hi <= endH; hi++) {
      const lbInst = this.luckyBlockInstByHole[hi];
      const lbs = this.luckyBlocksByHole[hi];
      if (!lbInst || !lbs || lbs.length === 0) continue;
      let dirty = false;
      for (let i = 0; i < lbs.length; i++) {
        const lb = lbs[i];
        if (!lb.active) {
          lb.active = true;
          dummy.position.set(lb.x, lb.baseY, lb.z);
          dummy.rotation.set(0, lb.phase, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          lbInst.setMatrixAt(lb.localIdx, dummy.matrix);
          dirty = true;
        }
      }
      if (dirty) lbInst.instanceMatrix.needsUpdate = true;
    }
  }

  checkLuckyBlockHit(
    laneIdx: number,
    holeIndex: number,
    pos: THREE.Vector3,
    hitRadius: number,
  ): { x: number; y: number; z: number } | null {
    const lbInst = this.luckyBlockInstByHole[holeIndex];
    if (!lbInst) return null;
    const key = laneIdx * this.holes.length + holeIndex;
    const indices = this.luckyBlocksByLaneHole[key];
    if (!indices || indices.length === 0) return null;

    const rSum = 2.15 + hitRadius;
    const rSumSq = rSum * rSum;
    for (let i = 0; i < indices.length; i++) {
      const lb = this.luckyBlocks[indices[i]];
      if (!lb || !lb.active) continue;
      const dx = pos.x - lb.x;
      const dz = pos.z - lb.z;
      if (dx * dx + dz * dz < rSumSq && Math.abs(pos.y - lb.baseY) < 3.6 + hitRadius) {
        lb.active = false;
        this.animDummy.position.set(lb.x, lb.baseY, lb.z);
        this.animDummy.rotation.set(0, 0, 0);
        this.animDummy.scale.set(0, 0, 0);
        this.animDummy.updateMatrix();
        lbInst.setMatrixAt(lb.localIdx, this.animDummy.matrix);
        lbInst.instanceMatrix.needsUpdate = true;
        return { x: lb.x, y: lb.baseY, z: lb.z };
      }
    }
    return null;
  }

  /**
   * Resolves lane barriers, active-hole containment walls, static walls/pillars/bumpers,
   * moving gates, and windmill blades for either a car or a golf ball.
   */
  resolveObstacles(
    laneIdx: number,
    holeIndex: number,
    pos: THREE.Vector3,
    vel: THREE.Vector3,
    radius: number,
    restitution: number,
    isBall: boolean,
  ): { hitBumper: boolean; hitWall: boolean } {
    const clampedHi = Math.min(this.holes.length - 1, Math.max(0, holeIndex));
    const hole = this.holes[clampedHi];
    const cx = getGocarLaneCenterX(laneIdx, this.laneCount);
    const laneHoleKey = laneIdx * this.holes.length + clampedHi;
    let hitBumper = false;
    let hitWall = false;

    // 1. Side lane containment barriers (guarantees you NEVER fall off left/right!)
    const maxOffset = GOCAR_LANE_HALF_W - radius - 0.5;
    if (pos.x < cx - maxOffset) {
      pos.x = cx - maxOffset;
      if (vel.x < 0) vel.x = -vel.x * restitution;
      hitWall = true;
    } else if (pos.x > cx + maxOffset) {
      pos.x = cx + maxOffset;
      if (vel.x > 0) vel.x = -vel.x * restitution;
      hitWall = true;
    }

    // 2. Active hole Z containment barriers (so neither car nor ball falls off front/back or goes into wrong hole)
    const zMax =
      clampedHi === 0
        ? hole.zStart + GOCAR_HOLE1_BACK_EXT - radius - 1.2
        : hole.zStart - radius - 0.6;
    const zMin = hole.zEnd + radius + 0.6;
    if (pos.z > zMax) {
      pos.z = zMax;
      if (vel.z > 0) vel.z = -vel.z * restitution;
      hitWall = true;
    } else if (pos.z < zMin) {
      pos.z = zMin;
      if (vel.z < 0) vel.z = -vel.z * restitution;
      hitWall = true;
    }

    // Sky ceiling barrier
    if (pos.y > 54 - radius) {
      pos.y = 54 - radius;
      if (vel.y > 0) vel.y = -vel.y * 0.4;
      hitWall = true;
    }

    // 3. Oriented static walls in this hole (O(1) cached baseY, cos, sin)
    const wallMeta = this.wallCacheByHole[clampedHi];
    for (let i = 0; i < hole.walls.length; i++) {
      const w = hole.walls[i];
      const meta = wallMeta[i];
      if (pos.y - radius > meta.baseY + w.height + 0.5) continue;

      const wx = cx + w.u;
      const wz = hole.zStart - w.v;
      const dx = pos.x - wx;
      const dz = pos.z - wz;
      const c = meta.cos;
      const s = meta.sin;
      const lx = dx * c - dz * s;
      const lz = dx * s + dz * c;
      const clampX = THREE.MathUtils.clamp(lx, -w.halfW, w.halfW);
      const clampZ = THREE.MathUtils.clamp(lz, -w.halfL, w.halfL);
      const ex = lx - clampX;
      const ez = lz - clampZ;
      const distSq = ex * ex + ez * ez;
      if (distSq < radius * radius) {
        let nlx = 0;
        let nlz = 0;
        let pen = 0;
        if (distSq > 1e-6) {
          const d = Math.sqrt(distSq);
          nlx = ex / d;
          nlz = ez / d;
          pen = radius - d;
        } else {
          const px = w.halfW - Math.abs(lx);
          const pz = w.halfL - Math.abs(lz);
          if (px < pz) {
            nlx = lx >= 0 ? 1 : -1;
            pen = px + radius;
          } else {
            nlz = lz >= 0 ? 1 : -1;
            pen = pz + radius;
          }
        }
        const wnx = nlx * c + nlz * s;
        const wnz = -nlx * s + nlz * c;
        pos.x += wnx * pen;
        pos.z += wnz * pen;
        const vn = vel.x * wnx + vel.z * wnz;
        if (vn < 0) {
          vel.x -= (1 + restitution) * vn * wnx;
          vel.z -= (1 + restitution) * vn * wnz;
        }
        hitWall = true;
      }
    }

    // 4. Static pillars (cached baseY)
    const pillarYs = this.pillarBaseYByHole[clampedHi];
    for (let i = 0; i < hole.pillars.length; i++) {
      const p = hole.pillars[i];
      if (pos.y - radius > pillarYs[i] + p.height) continue;
      const px = cx + p.u;
      const pz = hole.zStart - p.v;
      const dx = pos.x - px;
      const dz = pos.z - pz;
      const minR = p.radius + radius;
      const dSq = dx * dx + dz * dz;
      if (dSq < minR * minR) {
        const d = Math.sqrt(dSq) || 0.001;
        const nx = dx / d;
        const nz = dz / d;
        pos.x = px + nx * minR;
        pos.z = pz + nz * minR;
        const vn = vel.x * nx + vel.z * nz;
        if (vn < 0) {
          vel.x -= (1 + restitution) * vn * nx;
          vel.z -= (1 + restitution) * vn * nz;
        }
        hitWall = true;
      }
    }

    // 5. Bouncy pinball bumpers (cached baseY)
    const bumperYs = this.bumperBaseYByHole[clampedHi];
    for (let i = 0; i < hole.bumpers.length; i++) {
      const b = hole.bumpers[i];
      if (pos.y - radius > bumperYs[i] + b.height + 1.2) continue;
      const bx = cx + b.u;
      const bz = hole.zStart - b.v;
      const dx = pos.x - bx;
      const dz = pos.z - bz;
      const minR = b.radius + radius;
      const dSq = dx * dx + dz * dz;
      if (dSq < minR * minR) {
        const d = Math.sqrt(dSq) || 0.001;
        const nx = dx / d;
        const nz = dz / d;
        pos.x = bx + nx * minR;
        pos.z = bz + nz * minR;
        const launchSpd = isBall ? 46 : 34;
        const vn = vel.x * nx + vel.z * nz;
        if (vn < launchSpd) {
          vel.x += nx * (launchSpd - vn);
          vel.z += nz * (launchSpd - vn);
          if (isBall) vel.y = Math.max(vel.y, 4);
        }
        hitBumper = true;
      }
    }

    // 6. Bridge side rail safety guardrails
    for (let i = 0; i < hole.bridges.length; i++) {
      const br = hole.bridges[i];
      if (!br.rails) continue;
      const vPos = hole.zStart - pos.z;
      if (vPos >= br.vMin - 0.5 && vPos <= br.vMax + 0.5 && pos.y >= br.height - 1.5 && pos.y <= br.height + 4.5) {
        const minX = cx + br.uMin + radius + 0.5;
        const maxX = cx + br.uMax - radius - 0.5;
        if (pos.x >= cx + br.uMin - 1.5 && pos.x <= cx + br.uMax + 1.5) {
          if (pos.x < minX) {
            pos.x = minX;
            if (vel.x < 0) vel.x = -vel.x * restitution;
            hitWall = true;
          } else if (pos.x > maxX) {
            pos.x = maxX;
            if (vel.x > 0) vel.x = -vel.x * restitution;
            hitWall = true;
          }
        }
      }
    }

    const effRestitution =
      this.activePowersSet.has('neon_rebound') || this.activePowersSet.has('rebound_cannon')
        ? Math.max(restitution, 1.25)
        : restitution;

    // 7. Moving oscillating gates in this lane + hole (O(1) direct index lookup)
    const canPassGates =
      (!isBall &&
        (this.activePowersSet.has('phantom_dash') || this.activePowersSet.has('rocket_ram'))) ||
      (isBall &&
        (this.activePowersSet.has('boulder_smash') ||
          this.activePowersSet.has('shield_pierce') ||
          this.activePowersSet.has('quantum_tunnel')));
    if (!canPassGates) {
      const gates = this.movingGatesByLaneHole[laneHoleKey];
      if (gates && gates.length > 0) {
        for (let i = 0; i < gates.length; i++) {
          const mg = gates[i];
          if (pos.y - radius > mg.baseY + mg.spec.height) continue;
          const dx = pos.x - mg.worldX;
          const dz = pos.z - mg.worldZ;
          const cxClamp = THREE.MathUtils.clamp(dx, -mg.spec.halfW, mg.spec.halfW);
          const czClamp = THREE.MathUtils.clamp(dz, -mg.spec.halfL, mg.spec.halfL);
          const ex = dx - cxClamp;
          const ez = dz - czClamp;
          const dSq = ex * ex + ez * ez;
          if (dSq < radius * radius) {
            let nx = 0;
            let nz = 0;
            let pen = 0;
            if (dSq > 1e-6) {
              const d = Math.sqrt(dSq);
              nx = ex / d;
              nz = ez / d;
              pen = radius - d;
            } else {
              nz = dz >= 0 ? 1 : -1;
              pen = mg.spec.halfL - Math.abs(dz) + radius;
            }
            pos.x += nx * pen;
            pos.z += nz * pen;
            const vn = vel.x * nx + vel.z * nz;
            if (vn < 0) {
              vel.x -= (1 + effRestitution) * vn * nx;
              vel.z -= (1 + effRestitution) * vn * nz;
            }
            hitWall = true;
          }
        }
      }
    }

    // 8. Rotating windmill blades in this lane + hole (O(1) direct index lookup)
    const canPassWindmills =
      !isBall &&
      (this.activePowersSet.has('phantom_dash') || this.activePowersSet.has('rocket_ram'));
    if (!canPassWindmills) {
      const wms = this.windmillsByLaneHole[laneHoleKey];
      if (wms && wms.length > 0) {
        for (let i = 0; i < wms.length; i++) {
          const wm = wms[i];
          const dz = pos.z - wm.worldZ;
          if (Math.abs(dz) > 1.1 + radius) continue;
          const dx = pos.x - wm.worldX;
          const dy = pos.y - wm.hubWorldY;
          if (dx * dx + dy * dy > (wm.spec.bladeLen + radius) * (wm.spec.bladeLen + radius)) continue;

          const cos = Math.cos(-wm.angle);
          const sin = Math.sin(-wm.angle);
          const rx = dx * cos - dy * sin;
          const ry = dx * sin + dy * cos;
          const halfT = wm.spec.bladeThick * 0.5;
          for (let arm = 0; arm < 2; arm++) {
            const hw = arm === 0 ? wm.spec.bladeLen : halfT;
            const hh = arm === 0 ? halfT : wm.spec.bladeLen;
            const clx = THREE.MathUtils.clamp(rx, -hw, hw);
            const cly = THREE.MathUtils.clamp(ry, -hh, hh);
            const ex = rx - clx;
            const ey = ry - cly;
            if (ex * ex + ey * ey < radius * radius) {
              const pushZ = dz >= 0 ? 1 : -1;
              pos.z = wm.worldZ + pushZ * (1.1 + radius);
              if ((pushZ > 0 && vel.z < 0) || (pushZ < 0 && vel.z > 0)) {
                vel.z = -vel.z * effRestitution + pushZ * 8;
              }
              hitWall = true;
              break;
            }
          }
        }
      }
    }

    // 9. Green Guardian orbiting hazard blocker (when active)
    const canPierceGuardian = isBall && this.activePowersSet.has('shield_pierce');
    if (this.activePowersSet.has('green_guardian') && !canPierceGuardian) {
      const gp = this.getGuardianPos(laneIdx, clampedHi);
      const dx = pos.x - gp.x;
      const dz = pos.z - gp.z;
      const minR = gp.radius + radius;
      const dSq = dx * dx + dz * dz;
      if (dSq < minR * minR && pos.y - radius <= gp.y + 2.5) {
        const d = Math.sqrt(dSq) || 0.001;
        const nx = dx / d;
        const nz = dz / d;
        pos.x = gp.x + nx * minR;
        pos.z = gp.z + nz * minR;
        const launch = isBall ? 34 : 24;
        const vn = vel.x * nx + vel.z * nz;
        if (vn < launch) {
          vel.x += nx * (launch - vn);
          vel.z += nz * (launch - vn);
        }
        hitBumper = true;
      }
    }

    return { hitBumper, hitWall };
  }

  // =========================================================================
  // SMART COURSE-AWARE NAVIGATION & TACTICAL PLANNING FOR GOCAR AI
  // =========================================================================

  isPointClear(
    hole: GocarHoleSpec,
    u: number,
    v: number,
    margin: number,
    blockWater: boolean,
  ): boolean {
    if (u < -GOCAR_LANE_HALF_W + margin + 0.6 || u > GOCAR_LANE_HALF_W - margin - 0.6) {
      return false;
    }
    const vMin = hole.index === 0 ? -GOCAR_HOLE1_BACK_EXT + margin + 1.4 : margin + 0.8;
    if (v < vMin || v > hole.length - margin - 0.8) {
      return false;
    }

    for (let i = 0; i < hole.walls.length; i++) {
      const w = hole.walls[i];
      const dx = u - w.u;
      const dz = w.v - v;
      const c = Math.cos(w.yaw);
      const s = Math.sin(w.yaw);
      const lx = dx * c - dz * s;
      const lz = dx * s + dz * c;
      if (Math.abs(lx) < w.halfW + margin && Math.abs(lz) < w.halfL + margin) {
        return false;
      }
    }

    for (let i = 0; i < hole.pillars.length; i++) {
      const p = hole.pillars[i];
      const du = u - p.u;
      const dv = v - p.v;
      const r = p.radius + margin;
      if (du * du + dv * dv < r * r) return false;
    }

    for (let i = 0; i < hole.bumpers.length; i++) {
      const b = hole.bumpers[i];
      const du = u - b.u;
      const dv = v - b.v;
      const r = b.radius + margin;
      if (du * du + dv * dv < r * r) return false;
    }

    let onBridge = false;
    for (let i = 0; i < hole.bridges.length; i++) {
      const br = hole.bridges[i];
      if (u >= br.uMin && u <= br.uMax && v >= br.vMin && v <= br.vMax) {
        onBridge = true;
        if (br.rails) {
          const railMargin = Math.min(1.15, margin * 0.55);
          if (u < br.uMin + railMargin || u > br.uMax - railMargin) {
            return false;
          }
        }
        break;
      }
    }

    if (!onBridge && blockWater) {
      for (let i = 0; i < hole.waters.length; i++) {
        const wt = hole.waters[i];
        if (ellipseDistSq(u - wt.u, v - wt.v, wt.ru + 0.9, wt.rv + 0.9) <= 1.0) {
          return false;
        }
      }
    }

    return true;
  }

  hasClearSegment(
    hole: GocarHoleSpec,
    u0: number,
    v0: number,
    u1: number,
    v1: number,
    margin: number,
    blockWater: boolean,
  ): boolean {
    const dist = Math.hypot(u1 - u0, v1 - v0);
    const steps = Math.max(2, Math.ceil(dist / 1.4));
    for (let s = 1; s < steps; s++) {
      const t = s / steps;
      const u = u0 + (u1 - u0) * t;
      const v = v0 + (v1 - v0) * t;
      if (!this.isPointClear(hole, u, v, margin, blockWater)) {
        return false;
      }
    }
    return true;
  }

  private getBallNavField(holeIndex: number): HoleBallNavField {
    const cached = this.ballNavCache[holeIndex];
    if (cached) return cached;

    const hole = this.holes[holeIndex];
    const cols = NAV_COLS;
    const rows = Math.max(4, Math.floor((hole.length - 4 - NAV_V_MIN) / NAV_V_STEP) + 1);
    const total = cols * rows;
    const blocked = new Uint8Array(total);
    const nextIdx = new Int32Array(total).fill(-1);
    const jumpTargetU = new Float32Array(total);
    const jumpTargetV = new Float32Array(total);
    const isJumpCell = new Uint8Array(total);
    const distCost = new Float32Array(total).fill(1e9);

    const cellU = (c: number) => NAV_U_MIN + c * NAV_U_STEP;
    const cellV = (r: number) => NAV_V_MIN + r * NAV_V_STEP;

    const cellPenalty = new Float32Array(total);

    for (let r = 0; r < rows; r++) {
      const v = cellV(r);
      for (let c = 0; c < cols; c++) {
        const u = cellU(c);
        const idx = r * cols + c;
        if (!this.isPointClear(hole, u, v, 1.85, true)) {
          blocked[idx] = 1;
          continue;
        }
        const { surface } = evaluateHoleHeightAndSurface(hole, u, v);
        let pen = 1.0;
        if (surface === 'bunker') pen = 2.6;
        else if (surface === 'rough') pen = 1.35;
        else if (surface === 'ice') pen = 1.25;
        else if (surface === 'bridge') {
          // Prefer staying centered on narrow bridges
          for (let bi = 0; bi < hole.bridges.length; bi++) {
            const br = hole.bridges[bi];
            if (u >= br.uMin && u <= br.uMax && v >= br.vMin && v <= br.vMax) {
              const mid = (br.uMin + br.uMax) * 0.5;
              pen = 0.92 + Math.abs(u - mid) * 0.12;
              break;
            }
          }
        }
        // Slight preference for boost pads
        for (let bp = 0; bp < hole.boostPads.length; bp++) {
          const pad = hole.boostPads[bp];
          if (Math.hypot(u - pad.u, v - pad.v) <= pad.radius + 1.5) {
            pen = Math.min(pen, 0.72);
          }
        }
        cellPenalty[idx] = pen;
      }
    }

    // Identify launch ramps that jump across water
    interface RampJumpEdge {
      rampCells: number[];
      landIdx: number;
      landU: number;
      landV: number;
    }
    const rampJumps: RampJumpEdge[] = [];
    for (let ri = 0; ri < hole.ramps.length; ri++) {
      const rp = hole.ramps[ri];
      if (rp.hEnd - rp.hStart < 3.5) continue;
      const uMid = (rp.uMin + rp.uMax) * 0.5;
      // Find dry landing cell after ramp exit
      let landIdx = -1;
      let landU = uMid;
      let landV = rp.vMax + 14;
      for (let dv = 6; dv <= 44; dv += NAV_V_STEP) {
        const testV = rp.vMax + dv;
        if (testV > hole.length - 4) break;
        const lr = Math.max(0, Math.min(rows - 1, Math.round((testV - NAV_V_MIN) / NAV_V_STEP)));
        const lc = Math.max(0, Math.min(cols - 1, Math.round((uMid - NAV_U_MIN) / NAV_U_STEP)));
        const lIdx = lr * cols + lc;
        if (!blocked[lIdx]) {
          landIdx = lIdx;
          landU = cellU(lc);
          landV = cellV(lr);
          break;
        }
      }
      if (landIdx === -1) continue;

      const rampCells: number[] = [];
      for (let r = 0; r < rows; r++) {
        const v = cellV(r);
        if (v < rp.vMin - 2 || v > rp.vMax) continue;
        for (let c = 0; c < cols; c++) {
          const u = cellU(c);
          if (u < rp.uMin + 1.2 || u > rp.uMax - 1.2) continue;
          const idx = r * cols + c;
          if (!blocked[idx]) {
            rampCells.push(idx);
          }
        }
      }
      if (rampCells.length > 0) {
        rampJumps.push({
          rampCells,
          landIdx,
          landU,
          landV,
        });
      }
    }

    // Dijkstra backward from cup cell
    const cupC = Math.max(0, Math.min(cols - 1, Math.round((hole.cupU - NAV_U_MIN) / NAV_U_STEP)));
    const cupR = Math.max(0, Math.min(rows - 1, Math.round((hole.cupV - NAV_V_MIN) / NAV_V_STEP)));
    const cupIdx = cupR * cols + cupC;
    blocked[cupIdx] = 0;
    distCost[cupIdx] = 0;

    // Simple binary min-heap on indices
    const heapIdx = new Int32Array(total * 2);
    const heapCost = new Float32Array(total * 2);
    let heapLen = 0;
    const pushHeap = (idx: number, cost: number) => {
      let i = heapLen++;
      heapIdx[i] = idx;
      heapCost[i] = cost;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (heapCost[p] <= heapCost[i]) break;
        const ti = heapIdx[p];
        const tc = heapCost[p];
        heapIdx[p] = heapIdx[i];
        heapCost[p] = heapCost[i];
        heapIdx[i] = ti;
        heapCost[i] = tc;
        i = p;
      }
    };
    const popHeap = (): number => {
      const top = heapIdx[0];
      heapLen--;
      if (heapLen > 0) {
        heapIdx[0] = heapIdx[heapLen];
        heapCost[0] = heapCost[heapLen];
        let i = 0;
        while (true) {
          const l = i * 2 + 1;
          const r = l + 1;
          let best = i;
          if (l < heapLen && heapCost[l] < heapCost[best]) best = l;
          if (r < heapLen && heapCost[r] < heapCost[best]) best = r;
          if (best === i) break;
          const ti = heapIdx[i];
          const tc = heapCost[i];
          heapIdx[i] = heapIdx[best];
          heapCost[i] = heapCost[best];
          heapIdx[best] = ti;
          heapCost[best] = tc;
          i = best;
        }
      }
      return top;
    };

    pushHeap(cupIdx, 0);
    const drs = [-1, 1, 0, 0, -1, -1, 1, 1];
    const dcs = [0, 0, -1, 1, -1, 1, -1, 1];

    while (heapLen > 0) {
      const cur = popHeap();
      const curCost = distCost[cur];
      const cr = Math.floor(cur / cols);
      const cc = cur % cols;
      const cu = cellU(cc);
      const cv = cellV(cr);

      // Reverse jump portal edges landing on `cur`
      for (let j = 0; j < rampJumps.length; j++) {
        const rj = rampJumps[j];
        if (rj.landIdx !== cur) continue;
        for (let k = 0; k < rj.rampCells.length; k++) {
          const rc = rj.rampCells[k];
          const rRow = Math.floor(rc / cols);
          const rCol = rc % cols;
          const distToLand = Math.hypot(rj.landU - cellU(rCol), rj.landV - cellV(rRow));
          const newCost = curCost + distToLand + 6;
          if (newCost < distCost[rc]) {
            distCost[rc] = newCost;
            nextIdx[rc] = cur;
            isJumpCell[rc] = 1;
            jumpTargetU[rc] = rj.landU;
            jumpTargetV[rc] = rj.landV;
            pushHeap(rc, newCost);
          }
        }
      }

      for (let d = 0; d < 8; d++) {
        const nr = cr + drs[d];
        const nc = cc + dcs[d];
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
        const nIdx = nr * cols + nc;
        if (blocked[nIdx]) continue;
        // Prevent corner clipping on diagonal steps
        if (d >= 4 && (blocked[cr * cols + nc] || blocked[nr * cols + cc])) continue;

        const nu = cellU(nc);
        const nv = cellV(nr);
        const stepDist = Math.hypot(nu - cu, nv - cv);
        const avgPen = (cellPenalty[cur] + cellPenalty[nIdx]) * 0.5;
        const newCost = curCost + stepDist * avgPen;
        if (newCost < distCost[nIdx]) {
          distCost[nIdx] = newCost;
          nextIdx[nIdx] = cur;
          isJumpCell[nIdx] = 0;
          pushHeap(nIdx, newCost);
        }
      }
    }

    const field: HoleBallNavField = {
      rows,
      cols,
      blocked,
      nextIdx,
      jumpTargetU,
      jumpTargetV,
      isJumpCell,
      distCost,
    };
    this.ballNavCache[holeIndex] = field;
    return field;
  }

  private findNearestPassableCell(
    field: HoleBallNavField,
    u: number,
    v: number,
  ): { c: number; r: number; idx: number } {
    const baseC = Math.max(0, Math.min(field.cols - 1, Math.round((u - NAV_U_MIN) / NAV_U_STEP)));
    const baseR = Math.max(0, Math.min(field.rows - 1, Math.round((v - NAV_V_MIN) / NAV_V_STEP)));
    const startIdx = baseR * field.cols + baseC;
    if (!field.blocked[startIdx] && field.distCost[startIdx] < 1e8) {
      return { c: baseC, r: baseR, idx: startIdx };
    }
    let bestIdx = startIdx;
    let bestC = baseC;
    let bestR = baseR;
    let bestScore = 1e9;
    for (let dr = -4; dr <= 4; dr++) {
      const nr = baseR + dr;
      if (nr < 0 || nr >= field.rows) continue;
      for (let dc = -4; dc <= 4; dc++) {
        const nc = baseC + dc;
        if (nc < 0 || nc >= field.cols) continue;
        const idx = nr * field.cols + nc;
        if (!field.blocked[idx] && field.distCost[idx] < 1e8) {
          const nu = NAV_U_MIN + nc * NAV_U_STEP;
          const nv = NAV_V_MIN + nr * NAV_V_STEP;
          const d = Math.hypot(nu - u, nv - v);
          if (d < bestScore) {
            bestScore = d;
            bestIdx = idx;
            bestC = nc;
            bestR = nr;
          }
        }
      }
    }
    return { c: bestC, r: bestR, idx: bestIdx };
  }

  /**
   * Computes the optimal next shot target for the ball on `holeIndex`, including
   * string-pulled obstacle-free aiming, ramp water-jumps, and moving gate / windmill timing.
   */
  planBallShot(
    laneIdx: number,
    holeIndex: number,
    ballU: number,
    ballV: number,
  ): GocarBallShotPlan {
    const hole = this.holes[Math.min(this.holes.length - 1, Math.max(0, holeIndex))];
    const field = this.getBallNavField(hole.index);

    // Direct clear shot to cup?
    const directToCup = this.hasClearSegment(hole, ballU, ballV, hole.cupU, hole.cupV, 1.8, true);
    let targetU = hole.cupU;
    let targetV = hole.cupV;
    let needLaunchPower = false;

    if (!directToCup) {
      const start = this.findNearestPassableCell(field, ballU, ballV);
      let cur = start.idx;
      const pathU: number[] = [];
      const pathV: number[] = [];
      const pathJump: number[] = [];
      const maxSteps = 90;

      for (let step = 0; step < maxSteps && cur !== -1; step++) {
        const cr = Math.floor(cur / field.cols);
        const cc = cur % field.cols;
        pathU.push(NAV_U_MIN + cc * NAV_U_STEP);
        pathV.push(NAV_V_MIN + cr * NAV_V_STEP);
        pathJump.push(field.isJumpCell[cur]);
        if (field.nextIdx[cur] === -1) break;
        cur = field.nextIdx[cur];
      }

      if (pathU.length > 0) {
        // String-pull from ballU, ballV to the farthest visible node before any jump
        let chosenIdx = 0;
        for (let i = pathU.length - 1; i >= 0; i--) {
          if (pathJump[i]) continue;
          if (this.hasClearSegment(hole, ballU, ballV, pathU[i], pathV[i], 1.75, true)) {
            chosenIdx = i;
            break;
          }
        }
        if (pathJump[0]) {
          // Already on launch ramp: aim straight at landing zone with full launch power!
          targetU = field.jumpTargetU[start.idx];
          targetV = field.jumpTargetV[start.idx];
          needLaunchPower = true;
        } else {
          targetU = pathU[chosenIdx];
          targetV = pathV[chosenIdx];
          // Look ahead: if chosen node is right at/before a launch ramp, boost through the ramp
          if (chosenIdx + 1 < pathJump.length && pathJump[chosenIdx + 1]) {
            needLaunchPower = true;
          }
          // If last node on path is the cup area and we pulled all the way to it
          if (chosenIdx === pathU.length - 1) {
            targetU = hole.cupU;
            targetV = hole.cupV;
          }
        }
      }
    }

    // Dynamic Moving Gate avoidance / timing
    let waitForGate = false;
    const shotDist = Math.hypot(targetU - ballU, targetV - ballV) || 1;
    const dirU = (targetU - ballU) / shotDist;
    const dirV = (targetV - ballV) / shotDist;

    if (hole.movingGates.length > 0 && dirV > 0.25) {
      for (let i = 0; i < this.movingGates.length; i++) {
        const mg = this.movingGates[i];
        if (mg.laneIdx !== laneIdx || mg.holeIndex !== holeIndex) continue;
        const dvToGate = mg.spec.v - ballV;
        if (dvToGate <= 1.5 || dvToGate > Math.min(48, shotDist + 2)) continue;

        const uAtGate = ballU + dirU * (dvToGate / dirV);
        const estTravelT = dvToGate / 36;
        const predGateU =
          mg.spec.uBase +
          Math.sin((this.simTime + estTravelT) * mg.spec.speed + mg.spec.phase) * mg.spec.ampU;
        const blockHalf = mg.spec.halfW + GOCAR_BALL_R + 0.9;

        if (Math.abs(uAtGate - predGateU) < blockHalf || Math.abs(uAtGate - mg.curU) < blockHalf * 0.9) {
          // Check which side has more clearance
          const leftCenter = (-20.5 + (predGateU - mg.spec.halfW)) * 0.5;
          const rightCenter = (predGateU + mg.spec.halfW + 20.5) * 0.5;
          const leftWidth = predGateU - mg.spec.halfW - -20.5;
          const rightWidth = 20.5 - (predGateU + mg.spec.halfW);

          const bestSideU = leftWidth > rightWidth ? leftCenter : rightCenter;
          const bestWidth = Math.max(leftWidth, rightWidth);

          if (bestWidth >= 7.5 && this.isPointClear(hole, bestSideU, mg.spec.v, 2.0, true)) {
            targetU = bestSideU;
            targetV = mg.spec.v + 5;
          } else {
            waitForGate = true;
          }
        }
      }
    }

    // Dynamic Windmill blade timing when shooting right into a windmill
    if (!waitForGate && hole.windmills.length > 0 && dirV > 0.25) {
      for (let i = 0; i < this.windmills.length; i++) {
        const wm = this.windmills[i];
        if (wm.laneIdx !== laneIdx || wm.holeIndex !== holeIndex) continue;
        const dvToWm = wm.spec.v - ballV;
        if (dvToWm <= 1.5 || dvToWm > Math.min(42, shotDist + 2)) continue;
        const uAtWm = ballU + dirU * (dvToWm / dirV);
        if (Math.abs(uAtWm - wm.spec.u) < 3.6) {
          const estT = dvToWm / 36;
          const predAngle = wm.spec.phase + (this.simTime + estT) * wm.spec.speed;
          const modQuarter = ((predAngle % (Math.PI * 0.5)) + Math.PI * 0.5) % (Math.PI * 0.5);
          // Blades sweep near bottom at 0 or PI/2; PI/4 is wide open!
          if (Math.abs(modQuarter - Math.PI * 0.25) > 0.42) {
            waitForGate = true;
          }
        }
      }
    }

    const isFinalPutt =
      directToCup &&
      !needLaunchPower &&
      Math.hypot(hole.cupU - ballU, hole.cupV - ballV) < 40;

    return {
      targetU,
      targetV,
      isFinalPutt,
      needLaunchPower,
      waitForGate,
    };
  }

  /**
   * Evaluates surface rolling friction, elevation changes, and hazard overshoot limits past `(u1, v1)`
   * so AI knows when hitting too hard would overshoot into water, bunkers, walls, or lip-out of the cup.
   */
  analyzeShotPath(
    holeIndex: number,
    u0: number,
    v0: number,
    u1: number,
    v1: number,
  ): GocarShotPathAnalysis {
    const hole = this.holes[Math.min(this.holes.length - 1, Math.max(0, holeIndex))];
    const dist = Math.hypot(u1 - u0, v1 - v0);
    const dirU = dist > 0.01 ? (u1 - u0) / dist : 0;
    const dirV = dist > 0.01 ? (v1 - v0) / dist : 1;

    const surfFriction = (s: GocarSurface): number => {
      if (s === 'bunker') return 4.2;
      if (s === 'rough') return 1.55;
      if (s === 'ice') return 0.08;
      if (s === 'green') return 0.36;
      return 0.62;
    };

    const startSample = evaluateHoleHeightAndSurface(hole, u0, v0);
    const endSample = evaluateHoleHeightAndSurface(hole, u1, v1);
    let fricSum = 0;
    let maxMidY = Math.max(startSample.y, endSample.y);
    const segSamples = 5;
    for (let i = 0; i <= segSamples; i++) {
      const t = i / segSamples;
      const su = u0 + (u1 - u0) * t;
      const sv = v0 + (v1 - v0) * t;
      const sp = evaluateHoleHeightAndSurface(hole, su, sv);
      fricSum += surfFriction(sp.surface);
      if (sp.y > maxMidY) maxMidY = sp.y;
    }
    const effectiveFriction = fricSum / (segSamples + 1);
    const crestRise = Math.max(0, maxMidY - startSample.y);

    // Check past the target along the shot line for water, walls, bunkers, or lane edges
    let safeExtraRunout = 22;
    const checkOffsets = [3.5, 7, 11, 16, 22];
    for (let i = 0; i < checkOffsets.length; i++) {
      const extra = checkOffsets[i];
      const cu = u1 + dirU * extra;
      const cv = v1 + dirV * extra;
      if (!this.isPointClear(hole, cu, cv, 1.4, true)) {
        safeExtraRunout = Math.max(1.5, extra - 2.5);
        break;
      }
      const sp = evaluateHoleHeightAndSurface(hole, cu, cv);
      if (sp.surface === 'bunker') {
        safeExtraRunout = Math.max(2.0, extra - 2.0);
        break;
      }
    }

    // Approximate max ball speed that stops within (dist + safeExtraRunout)
    const endFric = surfFriction(endSample.surface);
    const maxSafeBallSpeed =
      dist * effectiveFriction + safeExtraRunout * Math.max(0.25, endFric) + 3.5;

    return {
      effectiveFriction,
      startY: startSample.y,
      endY: endSample.y,
      crestRise,
      maxSafeBallSpeed,
    };
  }

  /**
   * Finds a safe, obstacle-free car driving route from `(carU, carV)` to `(goalU, goalV)`.
   */
  planCarRoute(
    holeIndex: number,
    carU: number,
    carV: number,
    goalU: number,
    goalV: number,
  ): GocarCarRoutePlan {
    const hole = this.holes[Math.min(this.holes.length - 1, Math.max(0, holeIndex))];

    if (this.hasClearSegment(hole, carU, carV, goalU, goalV, 1.55, true)) {
      return { aimU: goalU, aimV: goalV, blockedDirect: false };
    }

    // Run lightweight A* on the hole grid (first avoiding water, fallback allowing water if needed)
    const runAstar = (avoidWater: boolean): { u: number; v: number } | null => {
      const cols = NAV_COLS;
      const rows = Math.max(4, Math.floor((hole.length - 4 - NAV_V_MIN) / NAV_V_STEP) + 1);
      const total = cols * rows;
      const toC = (u: number) => Math.max(0, Math.min(cols - 1, Math.round((u - NAV_U_MIN) / NAV_U_STEP)));
      const toR = (v: number) => Math.max(0, Math.min(rows - 1, Math.round((v - NAV_V_MIN) / NAV_V_STEP)));

      const sC = toC(carU);
      const sR = toR(carV);
      const gC = toC(goalU);
      const gR = toR(goalV);
      const startIdx = sR * cols + sC;
      const goalIdx = gR * cols + gC;

      const gScore = new Float32Array(total).fill(1e9);
      const parent = new Int32Array(total).fill(-1);
      const closed = new Uint8Array(total);
      const cacheKey = hole.index * 2 + (avoidWater ? 1 : 0);
      let baseGrid = this.carNavCache.get(cacheKey);
      if (!baseGrid) {
        baseGrid = new Uint8Array(total);
        for (let r = 0; r < rows; r++) {
          const v = NAV_V_MIN + r * NAV_V_STEP;
          for (let c = 0; c < cols; c++) {
            const u = NAV_U_MIN + c * NAV_U_STEP;
            baseGrid[r * cols + c] = this.isPointClear(hole, u, v, 1.55, avoidWater) ? 1 : 0;
          }
        }
        this.carNavCache.set(cacheKey, baseGrid);
      }
      // Start/goal overrides belong only to this query, never the shared grid.
      const passable = baseGrid.slice();
      passable[startIdx] = 1;
      passable[goalIdx] = 1;

      gScore[startIdx] = 0;
      const open = new MinPriorityQueue();
      open.push(startIdx, Math.hypot(goalU - carU, goalV - carV));
      const drs = [-1, 1, 0, 0, -1, -1, 1, 1];
      const dcs = [0, 0, -1, 1, -1, 1, -1, 1];

      let found = false;
      let iter = 0;
      while (open.size > 0 && iter < 1200) {
        iter++;
        const cur = open.pop()!;
        if (cur === goalIdx) {
          found = true;
          break;
        }
        if (closed[cur]) continue;
        closed[cur] = 1;

        const cr = Math.floor(cur / cols);
        const cc = cur % cols;
        const cu = NAV_U_MIN + cc * NAV_U_STEP;
        const cv = NAV_V_MIN + cr * NAV_V_STEP;

        for (let d = 0; d < 8; d++) {
          const nr = cr + drs[d];
          const nc = cc + dcs[d];
          if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
          const nIdx = nr * cols + nc;
          if (closed[nIdx] || !passable[nIdx]) continue;
          if (d >= 4 && (!passable[cr * cols + nc] || !passable[nr * cols + cc])) continue;

          const nu = NAV_U_MIN + nc * NAV_U_STEP;
          const nv = NAV_V_MIN + nr * NAV_V_STEP;
          const tentG = gScore[cur] + Math.hypot(nu - cu, nv - cv);
          if (tentG < gScore[nIdx]) {
            gScore[nIdx] = tentG;
            parent[nIdx] = cur;
            const hCost = Math.hypot(goalU - nu, goalV - nv);
            open.push(nIdx, tentG + hCost);
          }
        }
      }

      if (!found) return null;

      // Reconstruct forward path from start to goal
      const revU: number[] = [];
      const revV: number[] = [];
      let p = goalIdx;
      while (p !== -1 && p !== startIdx) {
        const pr = Math.floor(p / cols);
        const pc = p % cols;
        revU.push(NAV_U_MIN + pc * NAV_U_STEP);
        revV.push(NAV_V_MIN + pr * NAV_V_STEP);
        p = parent[p];
      }
      if (revU.length === 0) return { u: goalU, v: goalV };

      // revU[0] is goal, revU[len-1] is first step from start
      for (let i = 0; i < revU.length; i++) {
        if (this.hasClearSegment(hole, carU, carV, revU[i], revV[i], 1.45, avoidWater)) {
          return { u: revU[i], v: revV[i] };
        }
      }
      const last = revU.length - 1;
      return { u: revU[last], v: revV[last] };
    };

    const wp = runAstar(true) ?? runAstar(false);
    if (wp) {
      return { aimU: wp.u, aimV: wp.v, blockedDirect: true };
    }
    return { aimU: goalU, aimV: goalV, blockedDirect: true };
  }

  /**
   * Finds a safe staging point behind the ball that isn't inside a wall, pillar, or lane barrier.
   */
  findSafeStagingPoint(
    holeIndex: number,
    ballU: number,
    ballV: number,
    shotDirU: number,
    shotDirV: number,
    dist: number,
  ): { u: number; v: number } {
    const hole = this.holes[Math.min(this.holes.length - 1, Math.max(0, holeIndex))];
    const baseAngle = Math.atan2(-shotDirU, -shotDirV);
    const offsets = [0, 0.35, -0.35, 0.72, -0.72, 1.15, -1.15, 1.55, -1.55];
    const dists = [dist, dist * 0.72];

    for (let di = 0; di < dists.length; di++) {
      const d = dists[di];
      for (let oi = 0; oi < offsets.length; oi++) {
        const a = baseAngle + offsets[oi];
        const cu = ballU + Math.sin(a) * d;
        const cv = ballV + Math.cos(a) * d;
        if (this.isPointClear(hole, cu, cv, 1.5, true)) {
          return { u: cu, v: cv };
        }
      }
    }

    return {
      u: THREE.MathUtils.clamp(ballU - shotDirU * dist, -20.5, 20.5),
      v: THREE.MathUtils.clamp(ballV - shotDirV * dist, 5, hole.length - 3),
    };
  }

  dispose(): void {
    const geos = new Set<THREE.BufferGeometry>();
    const mats = new Set<THREE.Material>();
    this.group.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.geometry) geos.add(m.geometry);
      if (m.material) {
        (Array.isArray(m.material) ? m.material : [m.material]).forEach((mat) => mats.add(mat));
      }
    });
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    for (const t of this.disposableTextures) {
      t.dispose();
    }
    this.disposableTextures = [];
  }
}

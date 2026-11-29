import type * as THREE from 'three';

export type TeamSize =
  | '1v1'
  | '11p'
  | '1v1v1v1'
  | '1v1v1v1v1'
  | '1v1v1v1v1v1v1v1v1v1'
  | '15p'
  | '20p'
  | '2v2'
  | '3v3'
  | '4v4'
  | '5v5'
  | '10v10'
  | '11v11'
  | '20v20'
  | '30v30'
  | '40v40'
  | '50v50'
  | '100v100'
  | '200v200'
  | '300v300'
  | '400v400'
  | '500v500'
  | '1000v1000'
  | '1500v1500'
  | '2000v2000'
  | '5000v5000'
  | '10000v10000'
  | '20000v20000'
  | '35000v35000';
export type ArenaMode =
  | 'normal'
  | 'superfast'
  | 'closing'
  | 'giant'
  | 'supergiant'
  | 'tower'
  | 'hoops'
  | 'hoops_tower'
  | 'superfast_hoops'
  | 'quad_chaos'
  | 'hyper_pinball'
  | 'pinch_challenge'
  | 'car_bowling'
  | 'volleycar'
  | 'car_tennis'
  | 'car_baseball'
  | 'mystery_rift'
  | 'mystery_storm'
  | 'mystery_circuit'
  | 'mystery_crown'
  | 'mystery_tide'
  | 'gocar';
export type GamePhase = 'menu' | 'countdown' | 'play' | 'goal' | 'replay' | 'over';
export type TeamId = 'blue' | 'orange';
export type CarModelId =
  | 'apex_gt'
  | 'dominus_v8'
  | 'octane_x'
  | 'f1_nitro'
  | 'cyber_wedge'
  | 'drift_coupe'
  | 'titan_6x6'
  | 'stinger_x'
  | 'aurora_gt'
  | 'volt_coupe'
  | 'phantom_r'
  | 'dune_howler'
  | 'ion_sprinter'
  | 'vortex_rs'
  | 'thunderclap'
  | 'wraith_neo'
  | 'comet_rally'
  | 'titan_scout'
  | 'solaris_lm'
  | 'nightfall'
  | 'atlas_xr'
  | 'pulse_interceptor'
  | 'octane'
  | 'fennec'
  | 'breakout'
  | 'merc'
  | 'scarab'
  | 'takumi'
  | 'aftershock'
  | 'gizmo'
  | 'xdevil'
  | 'paladin'
  | 'venom'
  | 'masamune'
  | 'backfire'
  | 'hotshot'
  | 'road_hog'
  | 'endo'
  | 'jager_619'
  | 'mantis'
  | 'twinzer'
  | 'cyclone'
  | 'dingo';

export const BASE_BALL_R = 3.1;
export const GOCAR_HOLES = 20;
export const GOCAR_BALL_R = 2.15;
export const DEFAULT_BALL_DRIVE_URL =
  'https://drive.google.com/file/d/1bNPAigqaJk9IlYEkFFN9f4CUCC0V5cM6/view?usp=drive_link';
export const DEFAULT_BALL_DRIVE_FOLDER_URL =
  'https://drive.google.com/drive/folders/1f6b8UQS_PsVeE910exIAwy15oEmFJbP4';
export const MATCH_DURATION = 180;
export const REPLAY_MAX_SEC = 4.8;
export const BASE_BALL_MAX_SPEED = 115;
export const SUPERFAST_STEP = 1000 / 2.2;
export const TOWER_FLOORS = 50;
export const TOWER_GOAL_H = 24;
export const TOWER_GOAL_GAP = 6;
export const TOWER_TIER_STEP = TOWER_GOAL_H + TOWER_GOAL_GAP;
export const TOWER_BALL_MAX_SPEED = 900 / 2.2;
export const HOOP_RIM_R = 9.5;
export const HOOP_RIM_Y = 14.5;
export const HOOP_WALL_INSET = 12;
export const HOOP_TOWER_RIM_R = 11.5;
export const HOOP_TOWER_BASE_Y = 16;
export const HOOP_TOWER_WALL_INSET = 17;

export interface ArenaDimensions {
  HALF_W: number;
  HALF_L: number;
  HEIGHT: number;
  CORNER_R: number;
  RAMP_R: number;
  GOAL_HALF_W: number;
  GOAL_H: number;
  GOAL_DEPTH: number;
  BALL_R: number;
}

export interface CarInput {
  throttle: number;
  steer: number;
  boost: boolean;
  drift: boolean;
  jump: boolean;
}

export type AiRole =
  | 'keeper'
  | 'sweeper'
  | 'mid_left'
  | 'mid_center'
  | 'mid_right'
  | 'wing_left'
  | 'wing_right'
  | 'finisher'
  | 'striker';

export interface CarState {
  idx: number;
  id: string;
  name: string;
  team: TeamId;
  isPlayer: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  quat: THREE.Quaternion;
  boost: number;
  grounded: boolean;
  groundNormal: THREE.Vector3;
  jumpsLeft: number;
  airTime: number;
  flipTimer: number;
  flipAxis: THREE.Vector3;
  boostTick: number;
  hitCooldown: number;
  isBoosting: boolean;
  aiRole: AiRole;
  aiSlotIndex: number;
  aiRoleTotal: number;
  aiChallengeBall: boolean;
  aiInputReady: boolean;
  aiStallTime?: number;
  aiRecoveryTime?: number;
  aiRecoveryThrottle?: number;
  lastInput: CarInput;
  carModel: CarModelId;
  wheelSpin: number;
  steerVisual: number;
  /** Browser-native RocketSim port state; absent on legacy/synthetic fixtures. */
  rocketAngularVelocity?: THREE.Vector3;
  rocketHandbrake?: number;
  rocketJumpHeld?: boolean;
  rocketJumping?: boolean;
  rocketJumpTime?: number;
  rocketJumpHoldBroken?: boolean;
  rocketHasJumped?: boolean;
  rocketHasDoubleJumped?: boolean;
  rocketHasFlipped?: boolean;
  rocketAirSinceJump?: number;
  mesh?: THREE.Group;
}

export interface BallState {
  radius: number;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  angVel: THREE.Vector3;
  lastTouchTeam: TeamId | null;
  lastTouchName: string;
  mesh: THREE.Group;
  defaultMesh: THREE.Mesh<THREE.SphereGeometry, THREE.MeshStandardMaterial>;
  defaultTextureBackup: THREE.CanvasTexture;
  customModel: THREE.Group | null;
  shadowRing: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
}

export interface BoostPad {
  pos: THREE.Vector3;
  big: boolean;
  amount: number;
  cooldown: number;
  maxCooldown: number;
  orb: THREE.Mesh;
  base: THREE.Mesh;
}

export interface ParticleItem {
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  gravity: number;
  shrink: boolean;
  spin: number;
}

export interface ShockwaveItem {
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  life: number;
  maxLife: number;
  maxScale: number;
  type: 'sphere' | 'ring';
}

export interface BallReplayFrame {
  t: number;
  x: number;
  y: number;
  z: number;
  qx: number;
  qy: number;
  qz: number;
  qw: number;
}

export interface ReplaySoundEvent {
  t: number;
  kind: 'hit' | 'lucky' | 'jump' | 'pickup';
  val: number;
  flag?: boolean;
}

export interface ReplayFrame {
  t: number;
  cars?: Array<{
    p: [number, number, number];
    q: [number, number, number, number];
    b: boolean;
  }>;
  packedCars?: Float32Array;
  packedBoost?: Uint8Array;
}

export interface BannerState {
  visible: boolean;
  title: string;
  sub: string;
  color: string;
}

export interface LuckyToastState {
  visible: boolean;
  label: string;
  color: string;
  border: string;
  key: number;
}

export type GocarPowerId =
  | 'crosswind'
  | 'tiny_cup'
  | 'cup_repulsor'
  | 'black_ice'
  | 'heavy_gravity'
  | 'moon_bounce'
  | 'green_guardian'
  | 'quake_tremor'
  | 'curve_spin'
  | 'ball_oil_slick'
  | 'cup_vacuum'
  | 'mega_cup'
  | 'cup_funnel'
  | 'wormhole_cup'
  | 'super_nitro'
  | 'sonic_boom'
  | 'pinball_turbo'
  | 'boulder_smash'
  | 'zero_drag'
  | 'afterburner'
  | 'quantum_tunnel'
  | 'infinite_boost'
  | 'ball_super_jump'
  | 'ball_terrain_roll'
  | 'ball_sticky_turf'
  | 'magnet_car'
  | 'phantom_dash'
  | 'turbo_draft'
  | 'ball_low_gravity'
  | 'water_freeze'
  | 'trampoline_rough'
  | 'golden_runway'
  | 'velvet_green'
  | 'sticky_turf'
  | 'neon_rebound'
  | 'zero_gravity'
  | 'antigravity_zone'
  | 'cyclone_lift'
  | 'solar_plasma'
  | 'lightning_bolt'
  | 'cluster_strike'
  | 'homing_glide'
  | 'ghost_ball'
  | 'billiards_split'
  | 'auto_putt'
  | 'stroke_refund'
  | 'free_hits'
  | 'lucky_clover'
  | 'hazard_shield'
  | 'gate_freeze'
  | 'windmill_stall'
  | 'bumper_storm'
  | 'aim_tracer'
  | 'gyro_lock'
  | 'overdrive_kick'
  | 'canyon_funnel'
  | 'ball_glide'
  | 'magnet_cup'
  | 'ball_ice_grip'
  | 'super_rollout'
  | 'crater_shield'
  | 'tailwind_boost'
  | 'drift_spark'
  | 'rebound_cannon'
  | 'albatross_blessing'
  | 'feather_touch'
  | 'mega_bounce'
  | 'speed_brake'
  | 'phantom_cup'
  | 'gold_rush'
  | 'hydro_boost'
  | 'micro_boulders'
  | 'sonic_drift'
  | 'gravity_well'
  | 'ball_hyper_jump'
  | 'precision_line'
  | 'kinetic_fuse'
  | 'shield_pierce'
  | 'fairway_magnet'
  | 'prism_spark'
  | 'wind_calm'
  | 'spring_turf'
  | 'rocket_ram'
  | 'vortex_funnel'
  | 'eagle_eye'
  | 'championship_crown'
  | 'quantum_anchor'
  | 'hyperdrive_pulse'
  | `chaos_${number}`;

export type GocarChaosFamily =
  | 'ball_reverse_roll'
  | 'ball_steering_wobble'
  | 'ball_speed_surge'
  | 'boost_drain'
  | 'ball_gravity_crush'
  | 'ball_crosswind'
  | 'ball_spinout'
  | 'ball_superbounce'
  | 'ball_scale'
  | 'ball_slip'
  | 'ball_gravity'
  | 'ball_turbo'
  | 'ball_drag'
  | 'ball_sidewind'
  | 'ball_curve'
  | 'ball_bounce'
  | 'ball_shuffle'
  | 'ball_magnet'
  | 'ball_repulse'
  | 'cup_pull'
  | 'cup_push'
  | 'cup_speed'
  | 'obstacle_rush'
  | 'windmill_chaos'
  | 'ball_terrain_tilt'
  | 'ball_random_chaos'
  | 'ball_brake_lock'
  | 'car_boost_surge'
  | 'ball_reverse_thrust'
  | 'ball_lane_rail'
  | 'car_rubberband'
  | 'ball_traction_flip'
  | 'car_speed_cap'
  | 'car_speed_burst'
  | 'ball_brake_pulse'
  | 'ball_slalom'
  | 'ball_airlift'
  | 'ball_repulsor_aura'
  | 'ball_suction_field'
  | 'ball_shockwave'
  | 'ball_reverse_drive'
  | 'ball_spiral'
  | 'ball_orbit'
  | 'ball_stasis'
  | 'ball_timewarp'
  | 'ball_slingshot'
  | 'ball_homing'
  | 'ball_lane_snap'
  | 'ball_rain'
  | 'ball_wobble'
  | 'ball_gravity_flip'
  | 'ball_speed_limit'
  | 'ball_speed_burst'
  | 'ball_spin'
  | 'ball_sticky'
  | 'ball_meteor'
  | 'cup_sidewind'
  | 'cup_swirl'
  | 'cup_vacuum'
  | 'cup_decoy'
  | 'cup_surge';

export interface GocarPowerInfo {
  id: GocarPowerId;
  name: string;
  desc: string;
  color: string;
  chaosFamily?: GocarChaosFamily;
  chaosTier?: number;
}

export interface GocarPlayerHud {
  laneIdx: number;
  name: string;
  color: string;
  ballModelLabel: string;
  hole: number;
  strokes: number;
  parDiff: number;
  ballCount: number;
  ballsSunk: number;
  holeFinished: boolean;
  finished: boolean;
  isPlayer: boolean;
}

export interface GocarHudState {
  hole: number;
  totalHoles: number;
  holeName: string;
  courseName: string;
  courseThemeColor: string;
  par: number;
  holeStrokes: number;
  totalStrokes: number;
  parDiff: number;
  distanceToCup: number;
  playerBallCount: number;
  playerBallsSunk: number;
  activeBallIndex: number;
  activePowerCount: number;
  activePowers: GocarPowerInfo[];
  spectating: boolean;
  spectateTargetName: string | null;
  spectateTargetColor: string | null;
  spectateTargetBallLabel: string | null;
  spectateTargetHoleStrokes: number;
  spectateTargetDistanceToCup: number;
  spectateTargetBallCount: number;
  spectateTargetBallsSunk: number;
  holeFinishedCount: number;
  totalContestants: number;
  canSkipMajority: boolean;
  standings: GocarPlayerHud[];
}

export interface SportsStanding {
  id: number;
  name: string;
  score: number;
  progress: string;
  finished: boolean;
  isPlayer: boolean;
  color: string;
}

export interface SportsHud {
  mode: 'car_bowling' | 'volleycar';
  status: string;
  instruction: string;
  serving: TeamId;
  format?: '11-player-ffa';
  standings?: SportsStanding[];
  winnerIds?: number[];
  servingName?: string;
  playerPaused?: boolean;
  bowling?: {
    frame: number;
    roll: number;
    frames: number[][];
    scores: Array<number | null>;
    total: number;
    standing: number;
    secondsLeft: number;
  };
}

export interface BatSportsHud {
  mode: 'car_tennis' | 'car_baseball';
  status: string;
  instruction: string;
  playerPaused: boolean;
  serving?: TeamId;
  bounces?: number;
  perTeam?: number;
  baseball?: { pitches: number; totalPitches: number; runs: number; hits: number; strikes: number; outs: number; bases: boolean[]; distance: number };
  standings?: SportsStanding[];
  winnerIds?: number[];
}

export interface HudSnapshot {
  difficulty?: import('./difficulty').AiDifficulty;
  phase: GamePhase;
  matchRunning: boolean;
  scoreBlue: number;
  scoreOrange: number;
  timeLeft: number;
  overtime: boolean;
  boost: number;
  carKph: number;
  ballKph: number;
  ballReadout: string;
  ballCam: boolean;
  replayInfo: string;
  replayVisible: boolean;
  engineReady: boolean;
  webglError: string | null;
  gocar?: GocarHudState | null;
  sports?: SportsHud | null;
  batSports?: BatSportsHud | null;
  mystery?: import('./mysteryModes').MysteryHud | null;
  pinch?: {
    active: boolean;
    currentDistance: number;
    bestDistance: number;
    lastDistance: number;
    lastPeakKph: number;
    bestPeakKph: number;
  } | null;
}

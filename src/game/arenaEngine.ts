import { MenuShowroom } from './menuShowroom';
import { GOAL_EXPLOSIONS, WHEEL_STYLES } from './garageCatalog';
import { applyImpactAngularImpulse } from './ballPhysics';
import {
  applyRocketSimCarBallContact,
  resetRocketSimFlipOnLanding,
  ROCKETSIM_BALL_DRAG,
  ROCKETSIM_BALL_RESTITUTION,
  ROCKETSIM_GRAVITY,
  ROCKETSIM_MAX_BALL_SPEED,
  ROCKETSIM_FIXED_DT,
  consumeRocketSimFixedSteps,
  stepRocketSimCar,
} from './rocketLeaguePhysics';
import { avoidTennisServeLane, driveToTarget, predictAiIntercept, recoverAiMotion, tennisChaser, tennisCoverTarget } from './aiMovement';
import { difficultyProfile, difficultyAimError, parseDifficulty, tuneAiControls, type AiDifficulty } from './difficulty';
import * as THREE from 'three';
import { BaseballContestant, baseballFieldX, BASEBALL_PITCHES, isBatSport, opposite, TENNIS_FORMATS, TENNIS_NET_HEIGHT, TennisGame } from './batSports';
import { BatSportsWorld } from './batSportsWorld';
import { isMysteryMode, MYSTERY_MODES, MysteryMatch, MysteryWorld, type MysteryEvent } from './mysteryModes';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { DDSLoader } from 'three/examples/jsm/loaders/DDSLoader.js';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { TGALoader } from 'three/examples/jsm/loaders/TGALoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  BASE_BALL_MAX_SPEED,
  BASE_BALL_R,
  DEFAULT_BALL_DRIVE_URL,
  GOCAR_BALL_R,
  GOCAR_HOLES,
  HOOP_RIM_R,
  HOOP_RIM_Y,
  HOOP_TOWER_BASE_Y,
  HOOP_TOWER_RIM_R,
  HOOP_TOWER_WALL_INSET,
  HOOP_WALL_INSET,
  MATCH_DURATION,
  REPLAY_MAX_SEC,
  SUPERFAST_STEP,
  TOWER_BALL_MAX_SPEED,
  TOWER_FLOORS,
  TOWER_GOAL_GAP,
  TOWER_GOAL_H,
  TOWER_TIER_STEP,
  type AiRole,
  type ArenaDimensions,
  type ArenaMode,
  type BallReplayFrame,
  type BallState,
  type BannerState,
  type BoostPad,
  type CarInput,
  type CarModelId,
  type CarState,
  type GamePhase,
  type GocarHudState,
  type GocarPlayerHud,
  type GocarPowerId,
  type HudSnapshot,
  type LuckyToastState,
  type ParticleItem,
  type ReplayFrame,
  type ReplaySoundEvent,
  type ShockwaveItem,
  type SportsStanding,
  type TeamId,
  type TeamSize,
} from './types';
import {
  GOCAR_COURSE_THEMES,
  GOCAR_HOLE1_BACK_EXT,
  createGocarChaosModifiers,
  updateGocarChaosModifiers,
  GOCAR_LANE_HALF_W,
  GOCAR_POWERS,
  scoreGocarAiBallTarget,
  GOCAR_PROCEDURAL_BALL_COUNT,
  GOCAR_PROFILES,
  GocarWorld,
  GocarBallModelPool,
  evaluateHoleHeightAndSurface,
  getGocarLaneCenterX,
  getGocarProceduralBallLabel,
  rollGocarBallCount,
  sampleGocarTerrain,
  type GocarTerrainSample,
} from './gocar';
import {
  CAR_CATALOG,
  createHeroCarVisual,
  getCarModelGeometries,
  type HeroCarVisual,
} from './carModels';
import { GoalNet } from './goalNet';
import { TemplateCache } from './templateCache';
import { HoopsNetSystem } from './hoopsNet';
import { SoundEngine } from './sound';
import { getHoopScoreRadius, normalizePrivateMatchSettings, PRIVATE_MATCH_MAX_BALLS, type PrivateMatchSettings, type PrivateMutationId } from './privateMatch';
import { BowlingGame, VOLLEY_GRAVITY, VOLLEY_NET_HEIGHT, volleyGroundPoint, volleyWinner } from './sportsRules';
import { baseballLanding } from './batSports';
import { SportsWorld, isSportsMode } from './sportsWorld';
import {
  BowlingRival, bowlingLaneX, constrainVolleySector, driveSportsTarget, scoreVolleyFfa,
  sectorPosition, SPORTS_COLORS, SPORTS_FFA_COUNT, SPORTS_RIVALS, VOLLEY_INNER_RADIUS,
  VOLLEY_OUTER_RADIUS, volleyFfaWinner, volleyLanding, volleySector,
} from './sportsCompetition';
import { fetchAssetBufferViaRelays, sniffBuffer, type AssetBufferKind } from './assetLoader';
import {
  createMicroDetailMaps,
  createProBallTextures,
  repairPesNormalMap,
  type MicroDetailMapSet,
  type ProBallTextureSet,
} from './ballTextures';
import {
  downloadDriveFileBuffer,
  listDeepFolderAssets,
  pickRandomBallFromInventory,
  type DriveInventoryItem,
  type DrivePickedBall,
} from './googleDriveBalls';

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onBanner: (banner: BannerState) => void;
  onLuckyToast: (toast: LuckyToastState) => void;
  onBallStatus: (msg: string, color: string) => void;
  onMatchEnd: (scoreBlue: number, scoreOrange: number) => void;
  onMenuOpened: () => void;
  onGoalScored?: (team: TeamId) => void;
  onBallEvent?: (event: string) => void;
}

// Pre-allocated math helpers to keep the per-frame loop free of GC churn
const _v0 = new THREE.Vector3();
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _q0 = new THREE.Quaternion();
const _q1 = new THREE.Quaternion();
const _m0 = new THREE.Matrix4();
const _n = new THREE.Vector3();
const _diff = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _up = new THREE.Vector3();
const _rgt = new THREE.Vector3();
const _dDir = new THREE.Vector3();
const _c2b = new THREE.Vector3();
const _dPos = new THREE.Vector3();
const _dLook = new THREE.Vector3();
const _rollAxis = new THREE.Vector3();
const _spinTmp = new THREE.Vector3();
const _tanVel = new THREE.Vector3();
const _spinAxis = new THREE.Vector3();
const _blastDir = new THREE.Vector3();
const _pred = new THREE.Vector3();
const _aim = new THREE.Vector3();
const _toT = new THREE.Vector3();
const _bestSparkPos = new THREE.Vector3();
const _yAxis = new THREE.Vector3(0, 1, 0);
const _carMat4 = new THREE.Matrix4();
const _oneScale = new THREE.Vector3(1, 1, 1);
const _hitNormalOut = new THREE.Vector3();
const _ballVelBeforeHit = new THREE.Vector3();
const _blueBodyColor = new THREE.Color(0x0088ff);
const _orangeBodyColor = new THREE.Color(0xff6600);
const _blueGlowColor = new THREE.Color(0x55eeff);
const _orangeGlowColor = new THREE.Color(0xffcc33);
const IDLE_CAR_INPUT: CarInput = Object.freeze({
  throttle: 0,
  steer: 0,
  boost: false,
  drift: false,
  jump: false,
});

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

interface SharedCarAssets {
  bodyMat: THREE.MeshPhysicalMaterial;
  darkMat: THREE.MeshStandardMaterial;
  carGlassMat: THREE.MeshPhysicalMaterial;
  carRimMat: THREE.MeshStandardMaterial;
  glowMat: THREE.MeshBasicMaterial;
  headlightMat: THREE.MeshBasicMaterial;
  swarmGeo: THREE.BufferGeometry;
  swarmMat: THREE.MeshLambertMaterial;
  ultraGeo: THREE.BufferGeometry;
  ultraMat: THREE.MeshBasicMaterial;
  hyperGeo: THREE.BufferGeometry;
}

interface DetailCarBatch {
  modelId: CarModelId;
  carIndices: number[];
  body: THREE.InstancedMesh;
  dark: THREE.InstancedMesh;
  glass: THREE.InstancedMesh;
  rim: THREE.InstancedMesh;
  glow: THREE.InstancedMesh;
  headlight: THREE.InstancedMesh;
}

interface CarInstancedMeshes {
  mode: 'detail' | 'swarm';
  batches?: DetailCarBatch[];
  swarm?: THREE.InstancedMesh;
}

interface PrivateExtraBall {
  state: BallState;
  mesh: THREE.Group;
  defaultMesh: THREE.Mesh<THREE.SphereGeometry, THREE.MeshStandardMaterial>;
  shadowRing: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  modelId: string | null;
  loadingModel: boolean;
  modelVersion: number;
  pendingModel?: DrivePickedBall | null;
  scored: boolean;
  released: boolean;
  pinsKnocked: number;
  lastTouchTeam: TeamId | null;
  replayFrames: BallReplayFrame[];
  pos: THREE.Vector3;
  prevPos: THREE.Vector3;
  vel: THREE.Vector3;
  angVel: THREE.Vector3;
  radius: number;
  spinAxis: THREE.Vector3;
  spinSpeed: number;
}

interface GocarBallState {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  angVel: THREE.Vector3;
  lastSafePos: THREE.Vector3;
  mesh: THREE.Group;
  shadowRing: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  modelLabel: string;
  proceduralVariant: number;
  driveBallId: string | null;
  preloadedNextDriveBall: { id: string; root: THREE.Object3D; label: string } | null;
  preloadSeq: number;
  waterTimer: number;
  cupSettleTimer: number;
  sunk: boolean;
  sunkAnimTimer: number;
  asleep: boolean;
}

interface GocarContestantState {
  laneIdx: number;
  car: CarState;
  name: string;
  colorHex: number;
  colorCss: string;
  ballModelLabel: string;
  skill: number;
  holeIndex: number;
  strokes: number;
  holeStrokes: number;
  parCompleted: number;
  holeFinished: boolean;
  finished: boolean;
  balls: GocarBallState[];
  activeBallIdx: number;
  manualBallLock: boolean;
  strokeCooldown: number;
  celebrationTimer: number;
  aiStuckTimer: number;
  aiUnstuckTimer: number;
  aiUnstuckSteer: number;
  aiPlanTimer: number;
  aiCachedTargetBallIdx: number;
  aiCachedAimU: number;
  aiCachedAimV: number;
  aiCachedShotDirU: number;
  aiCachedShotDirV: number;
  aiCachedTargetCarSpd: number;
  aiCachedLinedUp: boolean;
  aiCachedWaitForGate: boolean;
  aiCachedNeedLaunch: boolean;
  aiCachedFinalPutt: boolean;
  aiCachedPredBallU: number;
  aiCachedPredBallV: number;
}

export class ArenaEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private sound = new SoundEngine();

  private arena: ArenaDimensions = {
    HALF_W: 52,
    HALF_L: 82,
    HEIGHT: 38,
    CORNER_R: 16,
    RAMP_R: 7,
    GOAL_HALF_W: 15,
    GOAL_H: 12,
    GOAL_DEPTH: 12,
    BALL_R: BASE_BALL_R,
  };

  private gameMode: TeamSize = '1v1';
  private arenaMode: ArenaMode = 'normal';
  private mysteryMatch: MysteryMatch | null = null;
  private mysteryWorld: MysteryWorld | null = null;
  private sportsPlayerPaused = false;
  private batSportsWorld: BatSportsWorld | null = null;
  private tennisGame = new TennisGame();
  private batSportsPause = 0;
  private batSportsTime = 0;
  private batSportsLaunched = false;
  private tennisContactLock = 0;
  private tennisContactCar = -1;
  private baseballContestants: BaseballContestant[] = [];
  private baseballGeneration = 0;
  private sportsWorld: SportsWorld | null = null;
  private bowlingGame = new BowlingGame();
  private sportsPause = 0;
  private sportsStatus = '';
  private sportsNewRack = true;
  private sportsServing: TeamId = 'blue';
  private sportsShotTime = 0;
  private sportsIdleTime = 0;
  private sportsSettleTime = 0;
  private sportsLastKnocked = 0;
  private sportsLaunched = false;
  private bowlingRivals: BowlingRival[] = [];
  private sportsFfaScores = new Array<number>(SPORTS_FFA_COUNT).fill(0);
  private sportsFfaServer = 0;
  private sportsLastTouch = 0;
  private sportsFfaRally = 0;
  private sportsFfaHits = 0;
  private sportsRivalGeneration = 0;
  private selectedCarModel: CarModelId = 'apex_gt';
  private showroomPreviewCarModel: CarModelId | null = null;
  private selectedWheelStyle = 'wheel-01';
  private selectedExplosionStyle = 'goal-01';
  private ballMaxSpeed = BASE_BALL_MAX_SPEED;

  private cars: CarState[] = [];
  private playerCar: CarState | null = null;
  private heroCarVisual: HeroCarVisual | null = null;
  private menuShowroom: MenuShowroom | null = null;
  private readonly menuReducedMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  private sharedCarAssets: SharedCarAssets | null = null;
  private carInstanced: CarInstancedMeshes | null = null;
  private aiPredBall = new THREE.Vector3();
  private aiPredVel = new THREE.Vector3();
  private aiIncomingGoalX: Record<TeamId, number | null> = { blue: null, orange: null };
  private aiIncomingGoalY: Record<TeamId, number> = { blue: 2, orange: 2 };
  private readonly gridCols = 48;
  private readonly gridRows = 64;
  private gridHead = new Int32Array(48 * 64);
  private gridNext = new Int32Array(0);
  private carGridInvCell = 1 / 12;
  private nearbyBallCars: CarState[] = [];
  private botsBuf: CarState[] = [];
  private rolePoolBuf: CarState[] = [];
  private assignedCarsBuf = new Set<CarState>();
  private tacticsFrameCounter = 0;
  private simFrameCounter = 0;
  private replayFrameCounter = 0;
  private boostPads: BoostPad[] = [];
  private particles: ParticleItem[] = [];
  private shockwaves: ShockwaveItem[] = [];
  private keys: Record<string, boolean> = {};

  private jumpBuffered = false;
  private ballCam = true;
  private scoreBlue = 0;
  private scoreOrange = 0;
  private timeLeft = MATCH_DURATION;
  private overtime = false;
  private pinchFirstHitCar = -1;
  private pinchFirstHitAt = -Infinity;
  private pinchFirstHitPos = new THREE.Vector3();
  private pinchLaunchOrigin = new THREE.Vector3();
  private pinchAttemptActive = false;
  private pinchAttemptElapsed = 0;
  private pinchQuietElapsed = 0;
  private pinchCurrentDistance = 0;
  private pinchAttemptPeakKph = 0;
  private pinchLastDistance = 0;
  private pinchLastPeakKph = 0;
  private pinchBestDistance = 0;
  private pinchBestPeakKph = 0;
  private pinchResetTimer = 0;
  private matchRunning = false;
  private phase: GamePhase = 'menu';
  private phaseTimer = 0;
  private lastCountdownInt = 4;
  private cameraShake = 0;

  private luckyToastTimer = 0;
  private luckyToastCounter = 0;
  private bannerTimeout: number | null = null;

  private replayFrames: ReplayFrame[] = [];
  private ballReplayFrames: BallReplayFrame[] = [];
  private replaySounds: ReplaySoundEvent[] = [];
  private carReplayPool: Array<{ cars: Float32Array; boost: Uint8Array }> = [];
  private ballReplayCursor = 0;
  private carReplayCursor = 0;
  private replaySoundCursor = 0;
  private lastReplayHitSoundT = -1;
  private lastLiveHitSoundT = -1;
  private carBallHitStamp = new Uint32Array(0);
  private replayStartTime = 0;
  private replayEndTime = 0;
  private ballHitCarThisFrame = false;
  private playElapsed = 0;
  private replayPlayTime = 0;
  private replayDuration = 0;
  private replayHoldTimer = 0;
  private replayExplosionTriggered = false;
  private replayGoalTeam: TeamId = 'blue';
  private replayScorer = 'STRIKER';
  private replayKph = 0;
  private goalExploded = false;
  private goalRollElapsed = 0;
  private replayExplosionAt: number | null = null;

  private goalCover: Record<TeamId, number> = { blue: 0, orange: 0 };
  private pendingCover: Record<TeamId, number> = { blue: 0, orange: 0 };
  private quadGrowthCount = 0;
  private pendingQuadGrowthCount = 0;
  private pendingBallRadius = BASE_BALL_R;
  private pendingKickoffModel: { root: THREE.Object3D; label: string } | null = null;
  private ballRotationEpoch = 0;
  private kickoffBallSeq = 0;

  private isSoftwareGl = false;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private renderer!: THREE.WebGLRenderer;
  private envRenderTarget: THREE.WebGLRenderTarget | null = null;
  private explosionLight!: THREE.PointLight;
  private blueNet: GoalNet | null = null;
  private orangeNet: GoalNet | null = null;
  private hoopsNet: HoopsNetSystem | null = null;
  private goalStaticGroup: THREE.Group | null = null;
  private arenaShellGroup: THREE.Group | null = null;
  private boostPadGroup: THREE.Group | null = null;
  private builtMapKind: 'standard' | 'tower' | 'hoops' | 'hoops_tower' | 'pinball' | 'pinch' | null = null;
  private pinballBumpers: Array<{
    pos: THREE.Vector3;
    radius: number;
    pulse: number;
    group: THREE.Group;
    ring: THREE.Mesh;
  }> = [];
  private gocarWorld: GocarWorld | null = null;
  private gocarContestants: GocarContestantState[] = [];
  private gocarSpectateLaneIdx: number | null = null;
  private gocarHolePowers: GocarPowerId[] = [];
  private readonly gocarActivePowerSet = new Set<GocarPowerId>();
  private readonly gocarChaosModifiers = createGocarChaosModifiers();
  private gocarQuakeTimer = 3.8;
  private gocarCourseSeed = 1;
  private gocarCourseThemeIdx = 0;
  private gocarCourseSeq = 0;
  private gocarMajorityAnnounced = false;
  private gocarTerrainSample: GocarTerrainSample = {
    y: 0,
    nx: 0,
    ny: 1,
    nz: 0,
    surface: 'fairway',
  };
  private gocarShadowYBuf = new Float64Array(32);
  private gocarDrivePool: DrivePickedBall[] = [];
  private gocarDriveInventory: DriveInventoryItem[] = [];
  private gocarDriveToken: string | null = null;
  private gocarActiveBallLabel = 'DRIVE BALL';
  private gocarBallModels = new GocarBallModelPool();
  private gocarBallShadowGeometry = new THREE.RingGeometry(GOCAR_BALL_R * 0.72, GOCAR_BALL_R * 1.12, 22);
  private gocarBallShadowMaterials = new Map<number, THREE.MeshBasicMaterial>();
  private gocarDriveTemplates = new TemplateCache<{ root: THREE.Object3D; label: string }>(
    6, (tpl) => this.disposeObject3D(tpl.root, true),
  );
  private gocarDriveSeq = 0;
  private prevSubstepBallPos = new THREE.Vector3();
  private towerRingInstanced: THREE.InstancedMesh | null = null;
  private towerRingSegCount = 0;
  private lastTowerScoredFloor = 0;
  private replayPoints = 1;
  private mainLight!: THREE.DirectionalLight;
  private blueGoalLight!: THREE.PointLight;
  private orangeGoalLight!: THREE.PointLight;
  private shutterSets: Record<
    TeamId,
    { left: THREE.Mesh; right: THREE.Mesh; top: THREE.Mesh; z: number } | null
  > = { blue: null, orange: null };

  private glassMat!: THREE.MeshPhysicalMaterial;
  private shardGeo!: THREE.OctahedronGeometry;
  private sparkGeo!: THREE.SphereGeometry;
  private proBallTextures: ProBallTextureSet | null = null;
  private microDetailMaps: MicroDetailMapSet | null = null;
  private ball!: BallState;
  private primaryBall: BallState | null = null;
  private activePrivateExtraBall: PrivateExtraBall | null = null;
  private goalBallForCelebration: BallState | null = null;
  private privateMatchSettings: PrivateMatchSettings = normalizePrivateMatchSettings({ enabled: false });
  private privateMutationSet = new Set<PrivateMutationId>();
  private privateExtraBallRotationPending = false;
  private primaryPrivateBallModelId: string | null = null;
  private primaryPrivateBallModelVersion = 0;
  private primaryPrivateBallLoadingModel = false;
  private primaryPrivateBallPendingModel: DrivePickedBall | null = null;
  private privateBallModelCycleUsedIds = new Set<string>();
  private privateExtraBalls: PrivateExtraBall[] = [];
  private privateBallInstances: THREE.Group[] | null = null;
  private privateBallShadowGeometry = new THREE.RingGeometry(BASE_BALL_R * 0.72, BASE_BALL_R * 1.05, 24);
  private goalCamFocus = new THREE.Vector3();
  private camPosCurrent = new THREE.Vector3(16, 8, 22);
  private camLookCurrent = new THREE.Vector3(0.5, 2.4, 2);

  private engineReady = false;
  private disposed = false;
  private contextLost = false;
  private webglError: string | null = null;
  private frameId = 0;
  private isTimeoutFrame = false;
  private lastTime = performance.now();
  private physicsAccumulator = 0;
  private lastHudEmit = 0;

  private onKeyDownBound: (e: KeyboardEvent) => void;
  private onKeyUpBound: (e: KeyboardEvent) => void;
  private onWindowBlurBound: () => void;
  private onResizeBound: () => void;
  private resizeObserver: ResizeObserver | null = null;
  private onContextLostBound: (e: Event) => void;
  private onContextRestoredBound: () => void;

  private onUiShortcut?: (action: 'hideUi' | 'fullscreen') => void;

  constructor(
    container: HTMLElement,
    callbacks: EngineCallbacks,
    onUiShortcut?: (action: 'hideUi' | 'fullscreen') => void,
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.onUiShortcut = onUiShortcut;

    this.onKeyDownBound = this.handleKeyDown.bind(this);
    this.onKeyUpBound = this.handleKeyUp.bind(this);
    this.onWindowBlurBound = () => {
      this.keys = {};
    };
    this.onResizeBound = this.handleResize.bind(this);
    this.onContextLostBound = (e: Event) => {
      e.preventDefault();
      this.contextLost = true;
      this.webglError = 'WebGL context lost. Please refresh the page.';
      this.sound.setBoost(false);
      this.emitHudSnapshot(true);
    };
    this.onContextRestoredBound = () => {
      this.contextLost = false;
      this.lastTime = performance.now();
      this.scheduleNextFrame();
    };

    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    window.addEventListener('blur', this.onWindowBlurBound);
    window.addEventListener('resize', this.onResizeBound);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    }

    this.init3D();
  }

  private handleKeyDown(e: KeyboardEvent): void {
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

    const code = e.code;
    if (!e.repeat) {
      if (this.phase === 'replay' && (code === 'KeyK' || code === 'Space') && this.replayPlayTime > 0.35) {
        this.finishReplay();
        e.preventDefault();
        return;
      }
      if (code === 'KeyK') this.jumpBuffered = true;
      if (code === 'KeyB' && this.isGocarMode() && this.phase === 'play') {
        this.resetGocarPlayerCarToBall();
      }
      if (code === 'KeyN' && this.isGocarMode() && this.phase === 'play') {
        this.continueGocarMajorityHole();
      }
      if (
        (code === 'Tab' || code === 'KeyE') &&
        this.isGocarMode() &&
        this.phase === 'play' &&
        !this.gocarContestants[0]?.holeFinished
      ) {
        e.preventDefault();
        this.cycleGocarPlayerBall();
        return;
      }
      if (
        this.isGocarMode() &&
        this.phase === 'play' &&
        this.gocarContestants[0]?.holeFinished &&
        !this.gocarContestants[0]?.finished
      ) {
        if (code === 'KeyA' || code === 'ArrowLeft' || code === 'KeyQ') {
          this.cycleGocarSpectate(-1);
        } else if (code === 'KeyD' || code === 'ArrowRight' || code === 'KeyE') {
          this.cycleGocarSpectate(1);
        }
      }
      if (code === 'KeyC') this.toggleBallCam();
      if (code === 'KeyH') this.onUiShortcut?.('hideUi');
      if (code === 'KeyM' && this.matchRunning) this.openMenu();
      if (code === 'KeyR' && this.engineReady && this.matchRunning) this.resetMatch();
      if (code === 'KeyF') {
        e.preventDefault();
        this.onUiShortcut?.('fullscreen');
        return;
      }
    }
    this.keys[code] = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }
    this.sound.init();
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keys[e.code] = false;
  }

  handleResize(): void {
    if (!this.camera || !this.renderer || this.disposed) return;
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  private aiMovementInput: CarInput = { throttle: 0, steer: 0, jump: false, boost: false, drift: false };
  private aiDifficulty: AiDifficulty = 'normal';
  private difficultyInput: CarInput = { throttle: 0, steer: 0, jump: false, boost: false, drift: false };

  getDifficulty(): AiDifficulty { return parseDifficulty(this.aiDifficulty); }

  setPrivateMatchSettings(settings: Partial<PrivateMatchSettings>): void {
    this.privateMatchSettings = normalizePrivateMatchSettings(settings, this.arenaMode);
    this.privateMutationSet = new Set(this.privateMatchSettings.mutations);
    if (this.privateMatchSettings?.enabled && this.arenaMode !== this.privateMatchSettings.mode) {
      this.setArenaMode(this.privateMatchSettings.mode, false);
    }
    if (this.engineReady) {
      this.ball.radius = this.privateBallRadius(this.pendingBallRadius);
      this.syncBallScale();
      if (this.isGocarMode() && this.gocarContestants.length > 0) {
        const target = this.privateMatchSettings?.enabled && this.privateMatchSettings.mode === 'gocar'
          ? this.privateMatchSettings.ballCount
          : this.getGocarBallCountForMatch();
        for (const contestant of this.gocarContestants) this.setContestantBallCount(contestant, target, contestant.holeIndex);
      } else if (this.privateMatchSettings?.enabled) {
        this.schedulePrivateBallModelChanges();
        this.preloadPrivateDriveBallModels();
      }
      this.resetPrivateExtraBalls();
      this.emitHudSnapshot(true);
    }
  }

  private hasPrivateMutation(id: PrivateMutationId): boolean {
    return this.privateMatchSettings?.enabled === true && this.privateMutationSet?.has(id) === true;
  }

  private getGocarBallCountForMatch(): number {
    return this.privateMatchSettings?.enabled && this.privateMatchSettings.mode === 'gocar'
      ? this.privateMatchSettings.ballCount
      : rollGocarBallCount();
  }

  private privateBallRadius(base = BASE_BALL_R): number {
    if (this.hasPrivateMutation('giant_ball')) return Math.max(base * 1.6, HOOP_TOWER_RIM_R + 1);
    return this.hasPrivateMutation('tiny_ball') ? base * 0.55 : base;
  }

  setDifficulty(value: AiDifficulty): void {
    this.aiDifficulty = parseDifficulty(value);
    const profile = difficultyProfile(this.aiDifficulty);
    for (const rival of this.bowlingRivals ?? []) rival.difficulty = profile;
    // Forget old controller/planner decisions; changing difficulty never resets scores or a match.
    for (const car of this.cars ?? []) if (!car.isPlayer) car.aiInputReady = false;
    for (const gc of this.gocarContestants ?? []) gc.aiPlanTimer = 0;
    if (this.engineReady) this.emitHudSnapshot(true);
  }

  setTeamSize(mode: TeamSize): void {
    if (this.arenaMode === 'pinch_challenge') mode = '1v1';
    if (this.arenaMode === 'car_baseball') mode = '11p';
    else if (this.arenaMode === 'car_tennis') mode = TENNIS_FORMATS.includes(mode) ? mode : '1v1';
    else if (isSportsMode(this.arenaMode)) mode = mode === '11p' ? '11p' : '1v1';
    else if (mode === '11p') mode = '1v1';
    this.gameMode = mode;
    const isGocarOnly =
      mode === '1v1v1v1' ||
      mode === '1v1v1v1v1' ||
      mode === '1v1v1v1v1v1v1v1v1v1' ||
      mode === '15p' ||
      mode === '20p';
    if (isGocarOnly && this.arenaMode !== 'gocar') {
      this.arenaMode = 'gocar';
    } else if (this.arenaMode === 'gocar' && mode !== '1v1' && !isGocarOnly) {
      this.gameMode = '1v1';
    }
    if (this.engineReady) {
      if (this.isGocarMode() || isSportsMode(this.arenaMode) || isBatSport(this.arenaMode)) {
        this.applyGoalDimensions(true);
      }
      if (this.phase === 'menu' || this.phase === 'over') {
        this.setupRoster(true);
      } else {
        this.setupRoster(false);
        this.resetMatch();
      }
    }
  }

  toggleTeamSize(): TeamSize {
    if (this.arenaMode === 'car_baseball') return '11p';
    if (this.arenaMode === 'car_tennis') { const next = TENNIS_FORMATS[(TENNIS_FORMATS.indexOf(this.gameMode) + 1) % TENNIS_FORMATS.length]; this.setTeamSize(next); return next; }
    if (isSportsMode(this.arenaMode)) {
      const next = this.gameMode === '11p' ? '1v1' : '11p';
      this.setTeamSize(next);
      return next;
    }
    if (this.isGocarMode()) {
      const gocarOrder: TeamSize[] = ['1v1', '1v1v1v1', '1v1v1v1v1', '1v1v1v1v1v1v1v1v1v1', '15p', '20p'];
      const curIdx = gocarOrder.indexOf(this.gameMode);
      this.gameMode = gocarOrder[(curIdx + 1) % gocarOrder.length];
      this.setTeamSize(this.gameMode);
      return this.gameMode;
    }
    const order: TeamSize[] = [
      '1v1',
      '2v2',
      '3v3',
      '4v4',
      '5v5',
      '10v10',
      '11v11',
      '20v20',
      '30v30',
      '40v40',
      '50v50',
      '100v100',
      '200v200',
      '300v300',
      '400v400',
      '500v500',
      '1000v1000',
      '1500v1500',
      '2000v2000',
      '5000v5000',
      '10000v10000',
      '20000v20000',
      '35000v35000',
    ];
    this.gameMode = order[(order.indexOf(this.gameMode) + 1) % order.length];
    this.setTeamSize(this.gameMode);
    return this.gameMode;
  }

  setArenaMode(mode: ArenaMode, resetIfPlaying = false): void {
    const wasSports = isSportsMode(this.arenaMode);
    this.arenaMode = mode;
    this.ballRotationEpoch++;
    this.sportsPlayerPaused = false;
    this.kickoffBallSeq++;
    this.clearPendingKickoffModel();
    if (mode === 'pinch_challenge') this.gameMode = '1v1';
    else if (mode === 'car_baseball') this.gameMode = '11p';
    else if (mode === 'car_tennis') this.gameMode = TENNIS_FORMATS.includes(this.gameMode) ? this.gameMode : '1v1';
    else if (isSportsMode(mode) && !wasSports) this.gameMode = '11p';
    else if (!isSportsMode(mode) && this.gameMode === '11p') this.gameMode = '1v1';
    if (mode === 'gocar') {
      if (
        this.gameMode !== '1v1' &&
        this.gameMode !== '1v1v1v1' &&
        this.gameMode !== '1v1v1v1v1' &&
        this.gameMode !== '1v1v1v1v1v1v1v1v1v1' &&
        this.gameMode !== '15p' &&
        this.gameMode !== '20p'
      ) {
        this.gameMode = '1v1';
      }
    } else if (
      this.gameMode === '1v1v1v1' ||
      this.gameMode === '1v1v1v1v1' ||
      this.gameMode === '1v1v1v1v1v1v1v1v1v1' ||
      this.gameMode === '15p' ||
      this.gameMode === '20p'
    ) {
      this.gameMode = '1v1';
    }
    this.quadGrowthCount = 0;
    this.pendingQuadGrowthCount = 0;
    this.ballMaxSpeed =
      mode === 'tower' || mode === 'hoops_tower' ? TOWER_BALL_MAX_SPEED : BASE_BALL_MAX_SPEED;
    if (this.engineReady) {
      this.applyGoalDimensions(true);
      if (resetIfPlaying) {
        this.setupRoster(false);
        this.resetMatch();
      } else {
        this.timeLeft = MATCH_DURATION;
        if (this.phase === 'menu' || this.phase === 'over') {
          this.setupRoster(true);
        }
        this.emitHudSnapshot(true);
      }
    }
  }

  cycleArenaMode(): ArenaMode {
    const order: ArenaMode[] = [
      'normal',
      'superfast',
      'closing',
      'giant',
      'supergiant',
      'tower',
      'hoops',
      'hoops_tower',
      'superfast_hoops',
      'quad_chaos',
      'hyper_pinball',
      'pinch_challenge',
      ...MYSTERY_MODES,
      'car_bowling',
      'volleycar',
      'car_tennis',
      'car_baseball',
      'gocar',
    ];
    const next = order[(order.indexOf(this.arenaMode) + 1) % order.length];
    this.setArenaMode(next, true);
    return next;
  }

  toggleBallCam(): boolean {
    this.ballCam = !this.ballCam;
    this.emitHudSnapshot(true);
    return this.ballCam;
  }

  getCarModel(): CarModelId {
    return this.selectedCarModel;
  }

  setCarModel(modelId: CarModelId): void {
    this.selectedCarModel = modelId;
    this.showroomPreviewCarModel = null;
    if (this.playerCar) this.playerCar.carModel = modelId;
    if (this.engineReady) this.rebuildHeroCarVisual();
  }

  setShowroomPreviewModel(modelId: CarModelId | null): void {
    this.showroomPreviewCarModel = modelId;
  }

  setGarageCosmetics(wheelStyleId: string, explosionStyleId: string): void {
    if (WHEEL_STYLES.some((style) => style.id === wheelStyleId)) this.selectedWheelStyle = wheelStyleId;
    if (GOAL_EXPLOSIONS.some((style) => style.id === explosionStyleId)) this.selectedExplosionStyle = explosionStyleId;
    if (this.engineReady) this.rebuildHeroCarVisual();
  }

  private rotateGocarCourse(): void {
    this.gocarCourseSeq += 1;
    const nextSeed =
      ((Date.now() ^ (this.gocarCourseSeq * 2654435761)) >>> 0) || this.gocarCourseSeq + 2;
    this.gocarCourseSeed = nextSeed === 1 ? 2 : nextSeed;
    const themeCount = GOCAR_COURSE_THEMES.length;
    const step = 1 + Math.floor(Math.random() * Math.max(1, themeCount - 1));
    this.gocarCourseThemeIdx = (this.gocarCourseThemeIdx + step) % themeCount;
  }

  startMatch(): void {
    this.sound.init();
    if (!this.engineReady) return;
    if (this.isGocarMode()) {
      this.rotateGocarCourse();
      this.quadGrowthCount = 0;
      this.pendingQuadGrowthCount = 0;
      this.scoreBlue = 0;
      this.scoreOrange = 0;
      this.timeLeft = MATCH_DURATION;
      this.overtime = false;
      this.applyGoalDimensions(true);
      this.setupRoster(false);
      this.matchRunning = true;
      this.emitHudSnapshot(true);
      return;
    }
    this.quadGrowthCount = 0;
    this.pendingQuadGrowthCount = 0;
    this.applyGoalDimensions(true);
    this.setupRoster(false);
    this.resetMatch();
  }

  resetMatch(): void {
    this.sound.init();
    if (!this.engineReady) return;
    this.sportsPlayerPaused = false;
    this.hideBanner();
    this.ballRotationEpoch++; this.kickoffBallSeq++; this.clearPendingKickoffModel();
    if (isMysteryMode(this.arenaMode)) this.mysteryMatch = new MysteryMatch(this.arenaMode);
    if (isBatSport(this.arenaMode)) {
      this.tennisGame = new TennisGame(); this.batSportsPause = this.batSportsTime = 0;
      this.scoreBlue = this.scoreOrange = 0; this.overtime = false;
      this.pendingBallRadius = BASE_BALL_R; this.matchRunning = true;
      if (this.arenaMode === 'car_baseball') this.initializeBaseballContestants();
      this.resetBatSportsRally(false); return;
    }
    if (isSportsMode(this.arenaMode)) {
      this.bowlingGame = new BowlingGame();
      this.sportsFfaScores.fill(0);
      this.sportsFfaServer = this.sportsLastTouch = this.sportsFfaRally = this.sportsFfaHits = 0;
      if (this.isSportsFfa()) this.initializeBowlingRivals();
      this.sportsWorld?.resetRack();
      this.sportsNewRack = true;
      this.sportsServing = 'blue';
      this.scoreBlue = this.scoreOrange = 0;
      this.overtime = false;
      this.pendingBallRadius = BASE_BALL_R;
      this.matchRunning = true;
      this.resetKickoff(false);
      return;
    }
    if (this.isGocarMode()) {
      this.rotateGocarCourse();
      this.scoreBlue = 0;
      this.scoreOrange = 0;
      this.timeLeft = MATCH_DURATION;
      this.overtime = false;
      this.applyGoalDimensions(true);
      this.setupRoster(false);
      this.matchRunning = true;
      this.emitHudSnapshot(true);
      return;
    }
    this.scoreBlue = 0;
    this.scoreOrange = 0;
    if (this.arenaMode === 'pinch_challenge') {
      this.pinchFirstHitCar = -1;
      this.pinchFirstHitAt = -Infinity;
      this.pinchAttemptActive = false;
      this.pinchAttemptElapsed = 0;
      this.pinchQuietElapsed = 0;
      this.pinchCurrentDistance = 0;
      this.pinchAttemptPeakKph = 0;
      this.pinchLastDistance = 0;
      this.pinchLastPeakKph = 0;
      this.pinchBestDistance = 0;
      this.pinchBestPeakKph = 0;
      this.pinchResetTimer = 0;
    }
    this.lastTowerScoredFloor = 0;
    this.timeLeft = MATCH_DURATION;
    this.overtime = false;
    this.ballMaxSpeed = this.isTowerLikeMode() ? TOWER_BALL_MAX_SPEED : BASE_BALL_MAX_SPEED;
    this.goalCover = { blue: 0, orange: 0 };
    this.pendingCover = { blue: 0, orange: 0 };
    const hadQuadGrowth = this.quadGrowthCount !== 0 || this.pendingQuadGrowthCount !== 0;
    this.quadGrowthCount = 0;
    this.pendingQuadGrowthCount = 0;
    if (hadQuadGrowth) {
      this.applyGoalDimensions(true);
    }
    this.pendingBallRadius = BASE_BALL_R;
    this.ball.radius = BASE_BALL_R;
    this.syncBallScale();
    this.updateTowerFloorVisuals();
    this.matchRunning = true;
    this.resetKickoff(false);
    this.emitHudSnapshot(true);
  }

  openMenu(forceExit = false): void {
    if (!forceExit && this.matchRunning && (this.arenaMode === 'car_bowling' && this.isSportsFfa() || this.arenaMode === 'car_baseball') && (this.phase === 'play' || this.phase === 'countdown')) {
      this.sportsPlayerPaused = !this.sportsPlayerPaused;
      this.keys = {}; this.jumpBuffered = false;
      this.sound.setBoost(false); this.hideBanner();
      this.emitHudSnapshot(true);
      return;
    }
    this.sportsPlayerPaused = false;
    this.showroomPreviewCarModel = null;
    this.ballRotationEpoch++; this.kickoffBallSeq++; this.clearPendingKickoffModel();
    this.matchRunning = false;
    this.phase = 'menu';
    this.lastTowerScoredFloor = 0;
    this.sound.setBoost(false);
    this.hideBanner();
    this.hideLuckyToast();
    if (this.engineReady) {
      this.goalCover = { blue: 0, orange: 0 };
      this.pendingCover = { blue: 0, orange: 0 };
      this.quadGrowthCount = 0;
      this.pendingQuadGrowthCount = 0;
      this.pendingBallRadius = BASE_BALL_R;
      this.applyGoalDimensions(true);
      this.setupRoster(true);
    }
    this.callbacks.onMenuOpened();
    this.emitHudSnapshot(true);
  }

  exitToMenu(): void { this.openMenu(true); }

  skipReplay(): void {
    if (this.phase === 'replay') {
      this.finishReplay();
    }
  }

  resetBallToDefault(): void {
    this.clearCustomBallModel();
    this.callbacks.onBallStatus('Ball: Standard Sphere', '#8ee5ff');
  }

  async loadBallFromUrl(rawUrl: string, isDefault = false): Promise<void> {
    if (!rawUrl || !rawUrl.trim()) return;
    if (!this.engineReady) return;
    try {
      const { buf, kind, via } = await fetchAssetBufferViaRelays(rawUrl, (msg) =>
        this.callbacks.onBallStatus(msg, '#8ee5ff'),
      );
      this.applyBallBuffer(buf, kind, isDefault ? `Default Ball (${via})` : `URL (${via})`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unavailable';
      this.callbacks.onBallStatus(
        isDefault
          ? `Default Drive ball unavailable (${message}); using standard ball`
          : `URL load failed (${message})`,
        '#ffaa55',
      );
    }
  }

  private async loadDriveTexture(
    accessToken: string | null | undefined,
    fileId: string,
    filename: string,
    isSrgb: boolean,
    isNormal = false,
  ): Promise<THREE.Texture> {
    const texBuf = await downloadDriveFileBuffer(accessToken, fileId);
    const texKind = sniffBuffer(texBuf);
    const lowerName = filename.toLowerCase();
    const isDds = texKind === 'image/dds' || lowerName.endsWith('.dds');
    const isTga = texKind === 'image/tga' || lowerName.endsWith('.tga');
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    const configureTex = (t: THREE.Texture, compressed = false): THREE.Texture => {
      t.colorSpace = isSrgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = maxAniso;
      if (!compressed) {
        t.minFilter = THREE.LinearMipmapLinearFilter;
        t.magFilter = THREE.LinearFilter;
      }
      t.needsUpdate = true;
      return t;
    };

    if (isDds) {
      const blobUrl = URL.createObjectURL(new Blob([texBuf], { type: 'application/octet-stream' }));
      return await new Promise<THREE.Texture>((resolve, reject) => {
        new DDSLoader().load(
          blobUrl,
          (t) => {
            URL.revokeObjectURL(blobUrl);
            resolve(configureTex(t, true));
          },
          undefined,
          (err) => {
            URL.revokeObjectURL(blobUrl);
            reject(err);
          },
        );
      });
    }

    if (isTga) {
      const blobUrl = URL.createObjectURL(new Blob([texBuf], { type: 'application/octet-stream' }));
      const tex = await new Promise<THREE.Texture>((resolve, reject) => {
        new TGALoader().load(
          blobUrl,
          (t) => {
            URL.revokeObjectURL(blobUrl);
            resolve(configureTex(t));
          },
          undefined,
          (err) => {
            URL.revokeObjectURL(blobUrl);
            reject(err);
          },
        );
      });
      return isNormal ? repairPesNormalMap(tex, maxAniso) : tex;
    }

    const mime = texKind.startsWith('image/') ? texKind : 'image/png';
    const blobUrl = URL.createObjectURL(new Blob([texBuf], { type: mime }));
    const tex = await new Promise<THREE.Texture>((resolve, reject) => {
      new THREE.TextureLoader().load(
        blobUrl,
        (t) => {
          URL.revokeObjectURL(blobUrl);
          resolve(configureTex(t));
        },
        undefined,
        (err) => {
          URL.revokeObjectURL(blobUrl);
          reject(err);
        },
      );
    });
    if (isNormal) {
      return repairPesNormalMap(tex, maxAniso);
    }
    return tex;
  }

  private ensureMeshNormalsAndUVs(geom: THREE.BufferGeometry): void {
    if (!geom.attributes.normal) {
      geom.computeVertexNormals();
    }
    const uvAttr = geom.attributes.uv;
    let needsSphericalUv = !uvAttr;
    if (uvAttr && uvAttr.count > 0) {
      let minU = Infinity;
      let maxU = -Infinity;
      let minV = Infinity;
      let maxV = -Infinity;
      for (let i = 0; i < uvAttr.count; i++) {
        const u = uvAttr.getX(i);
        const v = uvAttr.getY(i);
        if (u < minU) minU = u;
        if (u > maxU) maxU = u;
        if (v < minV) minV = v;
        if (v > maxV) maxV = v;
      }
      if (maxU - minU < 1e-3 && maxV - minV < 1e-3) {
        needsSphericalUv = true;
      }
    }

    if (needsSphericalUv && geom.attributes.position) {
      geom.computeBoundingBox();
      const box = geom.boundingBox;
      const center = new THREE.Vector3();
      if (box) box.getCenter(center);
      const pos = geom.attributes.position;
      const uvs = new Float32Array(pos.count * 2);
      for (let i = 0; i < pos.count; i++) {
        const dx = pos.getX(i) - center.x;
        const dy = pos.getY(i) - center.y;
        const dz = pos.getZ(i) - center.z;
        const len = Math.hypot(dx, dy, dz) || 1;
        const u = 0.5 + Math.atan2(dz / len, dx / len) / (2 * Math.PI);
        const v = 0.5 + Math.asin(Math.max(-1, Math.min(1, dy / len))) / Math.PI;
        uvs[i * 2] = u;
        uvs[i * 2 + 1] = v;
      }
      geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    }
  }

  private buildFallbackObjMaterial(): THREE.MeshStandardMaterial {
    if (this.proBallTextures) {
      return new THREE.MeshStandardMaterial({
        map: this.proBallTextures.map,
        bumpMap: this.proBallTextures.bumpMap,
        bumpScale: 0.055,
        roughnessMap: this.proBallTextures.roughnessMap,
        roughness: 0.9,
        metalnessMap: this.proBallTextures.metalnessMap,
        metalness: 0.8,
        envMapIntensity: 1.25,
        side: THREE.DoubleSide,
      });
    }
    return new THREE.MeshStandardMaterial({
      color: 0xdce6f2,
      roughness: 0.32,
      metalness: 0.45,
      side: THREE.DoubleSide,
    });
  }

  private parseMtlDefinitions(mtlText: string): Map<
    string,
    {
      kd: [number, number, number];
      roughness: number;
      metalness: number;
      opacity: number;
      mapKd?: string;
      mapBump?: string;
      mapRough?: string;
      mapMetal?: string;
      mapEmissive?: string;
    }
  > {
    const defs = new Map<
      string,
      {
        kd: [number, number, number];
        roughness: number;
        metalness: number;
        opacity: number;
        mapKd?: string;
        mapBump?: string;
        mapRough?: string;
        mapMetal?: string;
        mapEmissive?: string;
      }
    >();
    let curName = 'default';
    let cur: {
      kd: [number, number, number];
      roughness: number;
      metalness: number;
      opacity: number;
      mapKd?: string;
      mapBump?: string;
      mapRough?: string;
      mapMetal?: string;
      mapEmissive?: string;
    } = {
      kd: [1, 1, 1],
      roughness: 0.36,
      metalness: 0.08,
      opacity: 1,
    };

    const extractTexFile = (rest: string): string => {
      const cleaned = rest.trim().replace(/\\/g, '/');
      const parts = cleaned.split(/\s+/);
      for (let i = parts.length - 1; i >= 0; i--) {
        if (/\.(png|jpe?g|webp|bmp|tga|dds)$/i.test(parts[i])) {
          const segs = parts[i].split('/');
          return segs[segs.length - 1];
        }
      }
      const segs = parts[parts.length - 1].split('/');
      return segs[segs.length - 1];
    };

    for (const rawLine of mtlText.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const sp = line.search(/\s/);
      const key = (sp === -1 ? line : line.slice(0, sp)).toLowerCase();
      const val = sp === -1 ? '' : line.slice(sp + 1).trim();

      if (key === 'newmtl') {
        if (defs.size > 0 || cur.mapKd || cur.mapBump) defs.set(curName, cur);
        curName = val || 'default';
        cur = { kd: [1, 1, 1], roughness: 0.36, metalness: 0.08, opacity: 1 };
        defs.set(curName, cur);
      } else if (key === 'kd') {
        const nums = val.split(/\s+/).map(Number);
        if (nums.length >= 3 && nums.every((n) => !Number.isNaN(n))) {
          cur.kd = [nums[0], nums[1], nums[2]];
        }
      } else if (key === 'ns') {
        const ns = Number(val);
        if (!Number.isNaN(ns)) {
          cur.roughness = THREE.MathUtils.clamp(1 - Math.sqrt(Math.max(0, ns) / 1000) * 0.75, 0.18, 0.72);
        }
      } else if (key === 'pr') {
        const pr = Number(val);
        if (!Number.isNaN(pr)) cur.roughness = THREE.MathUtils.clamp(pr, 0.08, 1);
      } else if (key === 'pm') {
        const pm = Number(val);
        if (!Number.isNaN(pm)) cur.metalness = THREE.MathUtils.clamp(pm, 0, 1);
      } else if (key === 'd') {
        const dVal = Number(val);
        if (!Number.isNaN(dVal)) cur.opacity = dVal <= 0.02 ? 1 : THREE.MathUtils.clamp(dVal, 0, 1);
      } else if (key === 'tr') {
        const trVal = Number(val);
        if (!Number.isNaN(trVal)) {
          const op = 1 - trVal;
          cur.opacity = op <= 0.02 ? 1 : THREE.MathUtils.clamp(op, 0, 1);
        }
      } else if (key === 'map_kd' || (key === 'map_ka' && !cur.mapKd)) {
        cur.mapKd = extractTexFile(val);
      } else if (key === 'map_bump' || key === 'bump' || key === 'norm') {
        cur.mapBump = extractTexFile(val);
      } else if (key === 'map_pr' || key === 'map_ns' || key === 'map_ks') {
        cur.mapRough = extractTexFile(val);
      } else if (key === 'map_pm') {
        cur.mapMetal = extractTexFile(val);
      } else if (key === 'map_ke') {
        cur.mapEmissive = extractTexFile(val);
      }
    }
    defs.set(curName, cur);
    return defs;
  }

  private disposeObject3D(root: THREE.Object3D, forceDisposeShared = false): void {
    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();
    const textures = new Set<THREE.Texture>();
    root.traverse((o) => {
      if (!forceDisposeShared && o.userData?.sharedTemplate) return;
      const mesh = o as THREE.Mesh;
      if (mesh.geometry) geometries.add(mesh.geometry);
      if (mesh.material) {
        for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
          materials.add(material);
          if (forceDisposeShared) {
            for (const value of Object.values(material)) {
              if (value instanceof THREE.Texture) textures.add(value);
            }
          }
        }
      }
    });
    geometries.forEach((geometry) => geometry.dispose());
    materials.forEach((material) => material.dispose());
    textures.forEach((texture) => texture.dispose());
  }

  private clearPendingKickoffModel(): void {
    if (this.pendingKickoffModel) {
      this.disposeObject3D(this.pendingKickoffModel.root);
      this.pendingKickoffModel = null;
    }
  }

  setGocarDrivePool(
    balls: DrivePickedBall[],
    inventory: DriveInventoryItem[],
    accessToken: string | null,
  ): void {
    for (const gc of this.gocarContestants) {
      for (const b of gc.balls) {
        b.preloadSeq++;
        b.preloadedNextDriveBall = null;
      }
    }
    this.gocarDrivePool = [...balls];
    this.gocarDriveInventory = [...inventory];
    this.privateBallModelCycleUsedIds.clear();
    this.primaryPrivateBallPendingModel = null;
    for (const ball of this.privateExtraBalls ?? []) {
      ball.modelVersion++;
      ball.pendingModel = null;
    }
    this.primaryPrivateBallModelVersion++;
    this.gocarDriveToken = accessToken;
    if (this.isGocarMode() && this.gocarContestants.length > 0) {
      void this.assignGocarDriveBalls();
    }
    for (const rival of this.bowlingRivals ?? []) void this.assignBowlingRivalModel(rival);
    if (this.privateMatchSettings?.enabled && !this.isGocarMode()) {
      this.schedulePrivateBallModelChanges();
      this.preloadPrivateDriveBallModels();
    }
    for (const rival of this.baseballContestants ?? []) if (rival.index) void this.assignBaseballModel(rival);
  }

  private cloneNormalizedModelForGocar(
    source: THREE.Object3D,
    alreadyNormalizedDiameter?: number,
  ): THREE.Group {
    const cloned = source.clone(true);
    cloned.traverse((o) => {
      o.userData.sharedTemplate = true;
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = !this.isSoftwareGl;
        mesh.receiveShadow = false;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) {
          const phys = m as THREE.MeshPhysicalMaterial;
          if (phys && typeof phys.transmission === 'number' && phys.transmission > 0) {
            phys.transmission = 0;
            phys.needsUpdate = true;
          }
        }
      }
    });
    if (alreadyNormalizedDiameter && alreadyNormalizedDiameter > 0) {
      const wrap = new THREE.Group();
      wrap.userData.sharedTemplate = true;
      const ratio = (GOCAR_BALL_R * 2) / alreadyNormalizedDiameter;
      wrap.add(cloned);
      wrap.scale.setScalar(ratio);
      return wrap;
    }
    const probe = new THREE.Group();
    probe.add(cloned);
    probe.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(probe);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    const maxDim = Math.max(size.x, size.y, size.z, 1e-4);
    const s = (GOCAR_BALL_R * 2) / maxDim;
    const norm = new THREE.Group();
    norm.userData.sharedTemplate = true;
    norm.add(cloned);
    norm.scale.setScalar(s);
    norm.position.copy(center).multiplyScalar(-s);
    return norm;
  }

  private hasGocarPower(id: GocarPowerId): boolean {
    return this.gocarActivePowerSet.has(id);
  }

  private getGocarFocusBall(gc: GocarContestantState): GocarBallState {
    if (gc.balls.length === 0) {
      throw new Error('GocarContestantState has no balls');
    }
    const cur = gc.balls[gc.activeBallIdx];
    if (gc.car.isPlayer) {
      if (gc.manualBallLock && cur && !cur.sunk) {
        return cur;
      }
      if (!cur || cur.sunk) {
        gc.manualBallLock = false;
      }
      // Automatically focus nearest unsunk ball to player car unless player pressed Tab to lock one
      let bestIdx = -1;
      let bestD2 = Infinity;
      for (let i = 0; i < gc.balls.length; i++) {
        const b = gc.balls[i];
        if (b.sunk) continue;
        const d2 = gc.car.pos.distanceToSquared(b.pos);
        if (d2 < bestD2) {
          bestD2 = d2;
          bestIdx = i;
        }
      }
      if (bestIdx !== -1) {
        gc.activeBallIdx = bestIdx;
        return gc.balls[bestIdx];
      }
      return gc.balls[0];
    }

    if (cur && !cur.sunk) return cur;
    const firstUnsunk = gc.balls.findIndex((b) => !b.sunk);
    if (firstUnsunk !== -1) {
      gc.activeBallIdx = firstUnsunk;
      return gc.balls[firstUnsunk];
    }
    return gc.balls[0];
  }

  cycleGocarPlayerBall(): void {
    if (!this.isGocarMode() || this.gocarContestants.length === 0) return;
    const pGc = this.gocarContestants[0];
    if (!pGc || pGc.holeFinished || pGc.finished) return;
    const unsunkIndices: number[] = [];
    for (let i = 0; i < pGc.balls.length; i++) {
      if (!pGc.balls[i].sunk) unsunkIndices.push(i);
    }
    if (unsunkIndices.length <= 1) return;
    const curPos = unsunkIndices.indexOf(pGc.activeBallIdx);
    const nextIdx = unsunkIndices[(curPos + 1) % unsunkIndices.length];
    pGc.activeBallIdx = nextIdx;
    pGc.manualBallLock = true;
    const chosen = pGc.balls[nextIdx];
    this.gocarActiveBallLabel = chosen.modelLabel;
    this.showBanner(
      `BALL ${nextIdx + 1} / ${pGc.balls.length}`,
      chosen.modelLabel,
      '#38bdf8',
      900,
    );
    this.emitHudSnapshot(true);
  }

  private replaceGocarBallVisual(
    ballState: GocarBallState,
    newVisual: THREE.Object3D,
    label: string,
    castShadow = false,
  ): void {
    while (ballState.mesh.children.length > 0) {
      const child = ballState.mesh.children[0];
      ballState.mesh.remove(child);
      if (!this.gocarBallModels.release(child)) this.disposeObject3D(child);
    }
    newVisual.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = castShadow;
      }
    });
    ballState.mesh.add(newVisual);
    ballState.modelLabel = label;
  }

  private createGocarBallState(
    variant: number,
    colorHex: number,
    castShadow: boolean,
    maxAniso: number,
    withVisual = true,
  ): GocarBallState {
    // Physics owns this stable transform; only its visual child is recycled.
    const mesh = new THREE.Group();
    if (withVisual) mesh.add(this.gocarBallModels.acquire(variant, GOCAR_BALL_R, castShadow, maxAniso));
    this.scene.add(mesh);
    let shadowMaterial = this.gocarBallShadowMaterials.get(colorHex);
    if (!shadowMaterial) {
      shadowMaterial = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      this.gocarBallShadowMaterials.set(colorHex, shadowMaterial);
    }
    const shadowRing = new THREE.Mesh(this.gocarBallShadowGeometry, shadowMaterial);
    shadowRing.rotation.x = -Math.PI / 2;
    this.scene.add(shadowRing);
    return {
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      angVel: new THREE.Vector3(),
      lastSafePos: new THREE.Vector3(),
      mesh,
      shadowRing,
      modelLabel: getGocarProceduralBallLabel(variant),
      proceduralVariant: variant,
      driveBallId: null,
      preloadedNextDriveBall: null,
      preloadSeq: 0,
      waterTimer: 0,
      cupSettleTimer: 0,
      sunk: false,
      sunkAnimTimer: 0,
      asleep: false,
    };
  }

  private disposeGocarBallState(b: GocarBallState): void {
    this.scene?.remove(b.mesh);
    this.scene?.remove(b.shadowRing);
    b.preloadSeq++;
    b.preloadedNextDriveBall = null;
    for (const child of [...b.mesh.children]) {
      b.mesh.remove(child);
      if (!this.gocarBallModels.release(child)) this.disposeObject3D(child);
    }
  }

  private updateContestantBallSummaryLabel(gc: GocarContestantState): void {
    if (gc.balls.length === 0) return;
    if (gc.balls.length === 1) {
      gc.ballModelLabel = gc.balls[0].modelLabel;
    } else {
      gc.ballModelLabel = `${gc.balls.length} BALLS: ${gc.balls.map((b) => b.modelLabel).join(' · ')}`;
    }
    if (gc.car.isPlayer) {
      const focus = this.getGocarFocusBall(gc);
      this.gocarActiveBallLabel = focus.modelLabel;
    }
  }

  private syncGocarPlayerBallFromMain(): void {
    if (!this.isGocarMode() || this.gocarContestants.length === 0 || !this.ball) return;
    const playerGc = this.gocarContestants[0];
    if (this.ball.customModel && playerGc.balls.length > 0) {
      const cloned = this.cloneNormalizedModelForGocar(this.ball.customModel, BASE_BALL_R * 2);
      this.replaceGocarBallVisual(playerGc.balls[0], cloned, this.gocarActiveBallLabel, !this.isSoftwareGl);
      this.updateContestantBallSummaryLabel(playerGc);
      this.emitHudSnapshot(true);
    }
  }

  private pickDistinctProceduralVariant(
    gc: GocarContestantState,
    excludeOnContestant: Set<number>,
    prevVariant?: number,
  ): number {
    const usedByOthers = new Set<number>();
    for (const other of this.gocarContestants) {
      if (other !== gc) {
        for (const ob of other.balls) {
          usedByOthers.add(ob.proceduralVariant);
        }
      }
    }
    const candidates: number[] = [];
    for (let v = 0; v < GOCAR_PROCEDURAL_BALL_COUNT; v++) {
      if (v !== prevVariant && !excludeOnContestant.has(v) && !usedByOthers.has(v)) {
        candidates.push(v);
      }
    }
    if (candidates.length > 0) {
      return candidates[Math.floor(Math.random() * candidates.length)];
    }
    const fallbackCandidates: number[] = [];
    for (let v = 0; v < GOCAR_PROCEDURAL_BALL_COUNT; v++) {
      if (v !== prevVariant && !excludeOnContestant.has(v)) {
        fallbackCandidates.push(v);
      }
    }
    if (fallbackCandidates.length > 0) {
      return fallbackCandidates[Math.floor(Math.random() * fallbackCandidates.length)];
    }
    for (let v = 0; v < GOCAR_PROCEDURAL_BALL_COUNT; v++) {
      if (!excludeOnContestant.has(v)) return v;
    }
    return 0;
  }

  private async pickNextDriveBallCandidate(
    excludeId: string | null,
    avoidUsedIds: Set<string>,
  ): Promise<DrivePickedBall | null> {
    const pool = this.gocarDrivePool;
    const inventory = this.gocarDriveInventory;
    const token = this.gocarDriveToken;

    if (inventory.length > 0) {
      for (let attempt = 0; attempt < 6; attempt++) {
        const picked = await pickRandomBallFromInventory(
          token,
          inventory,
          excludeId ?? undefined,
        ).catch(() => null);
        if (picked && picked.id !== excludeId && !avoidUsedIds.has(picked.id)) {
          return picked;
        }
      }
    }

    if (pool.length > 0) {
      const fresh = pool.filter((b) => b.id !== excludeId && !avoidUsedIds.has(b.id));
      if (fresh.length > 0) {
        return fresh[Math.floor(Math.random() * fresh.length)];
      }
    }

    return null;
  }

  private async getOrBuildDriveTemplate(
    picked: DrivePickedBall,
  ): Promise<{ root: THREE.Object3D; label: string }> {
    const token = this.gocarDriveToken;
    return this.gocarDriveTemplates.getOrLoad(picked.id, async () => {
      const built = await this.buildDriveBallModel(picked, token);
      // Normalize once per imported template, not once per ball/clone/hole.
      return {
        root: this.cloneNormalizedModelForGocar(built.root),
        label: picked.folderName || picked.name,
      };
    });
  }

  private async preloadNextGocarDriveBall(gc: GocarContestantState, ballState: GocarBallState): Promise<void> {
    if (!this.isGocarMode() || this.disposed) return;
    if (this.gocarDrivePool.length === 0 && this.gocarDriveInventory.length === 0) return;

    const seq = ++ballState.preloadSeq;
    const avoidIds = new Set<string>();
    if (ballState.driveBallId) avoidIds.add(ballState.driveBallId);
    for (const c of this.gocarContestants) {
      for (const b of c.balls) {
        if (b.driveBallId) avoidIds.add(b.driveBallId);
        if (b.preloadedNextDriveBall) avoidIds.add(b.preloadedNextDriveBall.id);
      }
    }

    const picked = await this.pickNextDriveBallCandidate(ballState.driveBallId, avoidIds);
    if (!picked || seq !== ballState.preloadSeq || this.disposed || !this.isGocarMode()) return;

    try {
      const tpl = await this.getOrBuildDriveTemplate(picked);
      if (seq !== ballState.preloadSeq || this.disposed || !this.isGocarMode()) return;
      ballState.preloadedNextDriveBall = {
        id: picked.id,
        root: tpl.root,
        label: tpl.label,
      };
    } catch {
      // Ignore preload failure; next hole will use cached/procedural fallback
    }
  }

  private setContestantBallCount(
    gc: GocarContestantState,
    targetCount: number,
    holeIdx: number,
  ): void {
    const maxAniso = this.renderer?.capabilities?.getMaxAnisotropy() ?? 4;
    const castShadow = !this.isSoftwareGl && (gc.car.isPlayer || this.gocarContestants.length <= 8);
    const prevVariants = new Set<number>();
    const prevDriveIds = new Set<string>();
    for (const b of gc.balls) {
      prevVariants.add(b.proceduralVariant);
      if (b.driveBallId) prevDriveIds.add(b.driveBallId);
    }

    while (gc.balls.length > targetCount) {
      const removed = gc.balls.pop();
      if (removed) this.disposeGocarBallState(removed);
    }
    while (gc.balls.length < targetCount) {
      const nextVar = this.pickDistinctProceduralVariant(gc, prevVariants);
      prevVariants.add(nextVar);
      gc.balls.push(this.createGocarBallState(nextVar, gc.colorHex, castShadow, maxAniso, false));
    }

    gc.activeBallIdx = 0;
    gc.manualBallLock = false;
    this.assignNewBallsForContestantHole(gc, holeIdx, prevVariants, prevDriveIds);
  }

  private assignNewBallsForContestantHole(
    gc: GocarContestantState,
    holeIdx: number,
    prevVariants?: Set<number>,
    prevDriveIds?: Set<string>,
  ): void {
    const maxAniso = this.renderer?.capabilities?.getMaxAnisotropy() ?? 4;
    const hasDrivePool = this.gocarDrivePool.length > 0 || this.gocarDriveInventory.length > 0;
    const castShadow = !this.isSoftwareGl && (gc.car.isPlayer || this.gocarContestants.length <= 8);
    const usedVariantsOnGc = new Set<number>();
    const usedDriveIdsOnGc = new Set<string>();

    for (let bi = 0; bi < gc.balls.length; bi++) {
      const b = gc.balls[bi];
      b.preloadSeq++; // Invalidate work from the previous hole, even when reusing a state.
      const oldVariant = b.proceduralVariant;
      const oldDriveId = b.driveBallId;
      b.sunk = false;
      b.sunkAnimTimer = 0;
      b.cupSettleTimer = 0;
      b.waterTimer = 0;
      b.asleep = false;
      b.mesh.visible = true;
      b.mesh.scale.setScalar(1);
      b.shadowRing.visible = true;

      let appliedDrive = false;
      if (hasDrivePool) {
        const pre = b.preloadedNextDriveBall;
        b.preloadedNextDriveBall = null;
        if (
          pre &&
          pre.id !== oldDriveId &&
          !prevDriveIds?.has(pre.id) &&
          !usedDriveIdsOnGc.has(pre.id)
        ) {
          const visual = this.cloneNormalizedModelForGocar(pre.root, GOCAR_BALL_R * 2);
          this.replaceGocarBallVisual(b, visual, pre.label, castShadow);
          b.driveBallId = pre.id;
          usedDriveIdsOnGc.add(pre.id);
          appliedDrive = true;
        } else if (this.gocarDriveTemplates.size > 0) {
          const activeIds = new Set<string>(usedDriveIdsOnGc);
          for (const other of this.gocarContestants) {
            for (const ob of other.balls) {
              if (ob.driveBallId) activeIds.add(ob.driveBallId);
            }
          }
          const entries = Array.from(this.gocarDriveTemplates.entries());
          const unused = entries.filter(
            ([id]) => id !== oldDriveId && !prevDriveIds?.has(id) && !activeIds.has(id),
          );
          const nonGcDup = entries.filter(
            ([id]) => id !== oldDriveId && !usedDriveIdsOnGc.has(id),
          );
          const reusable = entries.filter(([id]) => id !== oldDriveId);
          const poolPick = unused.length > 0 ? unused : nonGcDup.length > 0 ? nonGcDup : this.privateMatchSettings?.enabled
            ? reusable.length > 0 ? reusable : entries
            : [];
          if (poolPick.length > 0) {
            const [pickedId, tpl] = poolPick[Math.floor(Math.random() * poolPick.length)];
            const visual = this.cloneNormalizedModelForGocar(tpl.root, GOCAR_BALL_R * 2);
            this.replaceGocarBallVisual(b, visual, tpl.label, castShadow);
            b.driveBallId = pickedId;
            usedDriveIdsOnGc.add(pickedId);
            appliedDrive = true;
          }
        }
      }

      if (!appliedDrive) {
        const nextVar = this.pickDistinctProceduralVariant(gc, usedVariantsOnGc, oldVariant);
        usedVariantsOnGc.add(nextVar);
        const procMesh = this.gocarBallModels.acquire(nextVar, GOCAR_BALL_R, castShadow, maxAniso);
        this.replaceGocarBallVisual(b, procMesh, getGocarProceduralBallLabel(nextVar), castShadow);
        b.proceduralVariant = nextVar;
        b.driveBallId = null;

        if (hasDrivePool) {
          const targetHoleIdx = holeIdx;
          const seq = ++b.preloadSeq;
          const avoidIds = new Set<string>(usedDriveIdsOnGc);
          if (oldDriveId) avoidIds.add(oldDriveId);
          for (const other of this.gocarContestants) {
            for (const ob of other.balls) {
              if (ob.driveBallId) avoidIds.add(ob.driveBallId);
            }
          }
          void (async () => {
            try {
              const picked = await this.pickNextDriveBallCandidate(oldDriveId, avoidIds);
              if (!picked || seq !== b.preloadSeq || this.disposed || !this.isGocarMode()) return;
              if (gc.holeIndex !== targetHoleIdx) return;
              // Private multiball can reuse Drive models when the loaded pool is smaller than the requested count.
              if (!this.privateMatchSettings?.enabled && gc.balls.some((otherB) => otherB !== b && otherB.driveBallId === picked.id)) return;
              const tpl = await this.getOrBuildDriveTemplate(picked);
              if (seq !== b.preloadSeq || this.disposed || !this.isGocarMode()) return;
              if (gc.holeIndex !== targetHoleIdx) return;
              if (!this.privateMatchSettings?.enabled && gc.balls.some((otherB) => otherB !== b && otherB.driveBallId === picked.id)) return;
              const visual = this.cloneNormalizedModelForGocar(tpl.root, GOCAR_BALL_R * 2);
              this.replaceGocarBallVisual(b, visual, tpl.label, castShadow);
              b.driveBallId = picked.id;
              this.updateContestantBallSummaryLabel(gc);
              this.emitHudSnapshot(true);
            } catch {
              // Keep distinct procedural ball if Drive fetch fails
            } finally {
              if (seq === b.preloadSeq && gc.holeIndex === targetHoleIdx && targetHoleIdx + 1 < GOCAR_HOLES) {
                void this.preloadNextGocarDriveBall(gc, b);
              }
            }
          })();
        }
      }

      if (hasDrivePool && appliedDrive && holeIdx + 1 < GOCAR_HOLES) {
        void this.preloadNextGocarDriveBall(gc, b);
      }
    }

    this.updateContestantBallSummaryLabel(gc);
    if (gc.car.isPlayer) {
      const label =
        gc.balls.length > 1
          ? `${gc.balls.length} Balls (${gc.balls.map((x) => x.modelLabel).join(' / ')})`
          : gc.balls[0]?.modelLabel ?? '';
      this.callbacks.onBallStatus(`Hole ${holeIdx + 1}: ${label}`, '#55ff99');
    }
    this.emitHudSnapshot(true);
  }

  private async assignGocarDriveBalls(): Promise<void> {
    if (!this.isGocarMode() || this.gocarContestants.length === 0) return;
    this.syncGocarPlayerBallFromMain();
    const seq = ++this.gocarDriveSeq;
    const pool = this.gocarDrivePool;
    const inventory = this.gocarDriveInventory;
    const token = this.gocarDriveToken;
    if (pool.length === 0 && inventory.length === 0) return;

    const usedIds = new Set<string>();
    const playerClean = this.gocarActiveBallLabel.toLowerCase();

    const pickDistinctBall = async (
      seedIdx: number,
      avoidOnContestant: Set<string>,
    ): Promise<DrivePickedBall | null> => {
      let repeatCandidate: DrivePickedBall | null = null;
      for (let i = 0; i < pool.length; i++) {
        const candidate = pool[(i + seedIdx * 3) % pool.length];
        repeatCandidate ??= candidate;
        if (
          !usedIds.has(candidate.id) &&
          !avoidOnContestant.has(candidate.id) &&
          (seedIdx === 0 || !playerClean.includes(candidate.folderName.toLowerCase()))
        ) {
          usedIds.add(candidate.id);
          avoidOnContestant.add(candidate.id);
          return candidate;
        }
      }
      if (inventory.length > 0) {
        for (let attempt = 0; attempt < 5; attempt++) {
          const picked = await pickRandomBallFromInventory(token, inventory);
          repeatCandidate ??= picked;
          if (picked && !usedIds.has(picked.id) && !avoidOnContestant.has(picked.id)) {
            usedIds.add(picked.id);
            avoidOnContestant.add(picked.id);
            return picked;
          }
        }
      }
      for (let i = 0; i < pool.length; i++) {
        const fallback = pool[(seedIdx + i) % pool.length];
        if (!avoidOnContestant.has(fallback.id)) {
          avoidOnContestant.add(fallback.id);
          return fallback;
        }
      }
      if (this.privateMatchSettings?.enabled && repeatCandidate) { avoidOnContestant.add(repeatCandidate.id); return repeatCandidate; }
      return null;
    };

    const contestants = [...this.gocarContestants];
    await Promise.allSettled(
      contestants.map(async (gc, ci) => {
        const avoidOnContestant = new Set<string>();
        const castShadow = !this.isSoftwareGl && (ci === 0 || contestants.length <= 8);
        for (let bi = 0; bi < gc.balls.length; bi++) {
          const ballState = gc.balls[bi];
          if (ci === 0 && bi === 0 && this.ball?.customModel && gc.holeIndex === 0) {
            void this.preloadNextGocarDriveBall(gc, ballState);
            continue;
          }
          const holeIndex = gc.holeIndex;
          const ballSeq = ++ballState.preloadSeq;
          const isCurrent = () => seq === this.gocarDriveSeq && !this.disposed && this.isGocarMode() &&
            this.gocarContestants[ci] === gc && gc.balls[bi] === ballState &&
            gc.holeIndex === holeIndex && ballState.preloadSeq === ballSeq;
          const picked = await pickDistinctBall(ci * 3 + bi, avoidOnContestant);
          if (!picked || !isCurrent()) return;

          const cached = await this.getOrBuildDriveTemplate(picked);
          if (!isCurrent()) return;
          const targetGc = this.gocarContestants[ci];
          const targetBall = targetGc?.balls[bi];
          if (!targetGc || !targetBall) return;
          const visual = this.cloneNormalizedModelForGocar(cached.root, GOCAR_BALL_R * 2);
          this.replaceGocarBallVisual(targetBall, visual, cached.label, castShadow);
          targetBall.driveBallId = picked.id;
          this.updateContestantBallSummaryLabel(targetGc);
          this.emitHudSnapshot(true);
          void this.preloadNextGocarDriveBall(targetGc, targetBall);
        }
      }),
    );
  }

  async loadDriveBall(
    picked: DrivePickedBall,
    accessToken?: string | null,
  ): Promise<void> {
    if (!this.engineReady) return;
    this.kickoffBallSeq++;
    this.clearPendingKickoffModel();
    try {
      this.callbacks.onBallStatus(`Loading ${picked.folderName}/${picked.name}...`, '#8ee5ff');
      const built = await this.buildDriveBallModel(picked, accessToken);
      if (this.disposed) {
        this.disposeObject3D(built.root);
        return;
      }
      this.applyObject3DToBall(built.root, built.label);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Download failed';
      this.callbacks.onBallStatus(`Drive ball failed: ${msg}`, '#ff8866');
    }
  }

  getBallRotationEpoch(): number { return this.ballRotationEpoch; }

  async preloadDriveBallForKickoff(
    picked: DrivePickedBall,
    accessToken?: string | null,
    expectedEpoch = this.ballRotationEpoch,
  ): Promise<void> {
    if (!this.engineReady || this.disposed || expectedEpoch !== this.ballRotationEpoch) return;
    const seq = ++this.kickoffBallSeq;
    try {
      const built = await this.buildDriveBallModel(picked, accessToken);
      if (this.disposed || seq !== this.kickoffBallSeq || expectedEpoch !== this.ballRotationEpoch) {
        this.disposeObject3D(built.root);
        return;
      }
      if (this.phase === 'goal' || this.phase === 'replay') {
        this.clearPendingKickoffModel();
        this.pendingKickoffModel = built;
      } else {
        this.applyObject3DToBall(built.root, built.label);
      }
    } catch {
      // Keep current ball if background goal-swap download fails
    }
  }

  private async buildDriveBallModel(
    picked: DrivePickedBall,
    accessToken?: string | null,
  ): Promise<{ root: THREE.Object3D; label: string }> {
    const buf = await downloadDriveFileBuffer(accessToken, picked.id);

    // Converted GLBs normally contain their textures. Parse first so a complete
    // model never waits for recursive folder/parent scans across the collection.
    // Keep this scene for the repair path too: an incomplete GLB is parsed once.
    let parsedGlb: GLTF | undefined;
    if (picked.ext === 'glb') {
      parsedGlb = await new GLTFLoader().parseAsync(buf, '');
      const root = parsedGlb.scene || parsedGlb.scenes?.[0];
      if (!root) throw new Error('No scene in GLB/GLTF');
      let needsRepair = false;
      root.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        if (mats.some((m) => {
          const map = (m as THREE.MeshStandardMaterial).map;
          return !map || !map.image;
        })) needsRepair = true;
      });
      if (!needsRepair) return { root, label: `${picked.folderName}/${picked.name}` };
    }

      // Deep-scan folder (and parent folder if needed) so nested textures/MTLs/bins are never missed
      let allImages: Array<{ id: string; name: string }> = [...(picked.folderImages ?? [])];
      let allBins: Array<{ id: string; name: string }> = [...(picked.folderBins ?? [])];
      let resolvedMtlId = picked.mtlFileId;

      const mergeAssets = (deep: {
        images: Array<{ id: string; name: string }>;
        mtls: Array<{ id: string; name: string }>;
        bins: Array<{ id: string; name: string }>;
      }) => {
        const imgSeen = new Set(allImages.map((i) => i.id));
        for (const img of deep.images) {
          if (!imgSeen.has(img.id)) {
            imgSeen.add(img.id);
            allImages.push(img);
          }
        }
        const binSeen = new Set(allBins.map((b) => b.id));
        for (const b of deep.bins) {
          if (!binSeen.has(b.id)) {
            binSeen.add(b.id);
            allBins.push(b);
          }
        }
        if (!resolvedMtlId && deep.mtls.length > 0) {
          resolvedMtlId = deep.mtls[0].id;
        }
      };

      if (picked.folderId) {
        const deep = await listDeepFolderAssets(accessToken, picked.folderId, 3).catch(() => null);
        if (deep) mergeAssets(deep);
      }
      if (allImages.length === 0 && picked.parentFolderId) {
        const parentDeep = await listDeepFolderAssets(accessToken, picked.parentFolderId, 2).catch(
          () => null,
        );
        if (parentDeep) mergeAssets(parentDeep);
      }

      const normalizeStem = (s: string) =>
        s
          .replace(/\.[^.]+$/, '')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '');

      const imageByName = new Map<string, { id: string; name: string }>();
      for (const img of allImages) {
        imageByName.set(img.name.toLowerCase(), img);
        const stem = img.name.replace(/\.[^.]+$/, '').toLowerCase();
        if (!imageByName.has(stem)) imageByName.set(stem, img);
        const norm = normalizeStem(img.name);
        if (norm && !imageByName.has(`~${norm}`)) imageByName.set(`~${norm}`, img);
      }

      const findImageEntry = (filename?: string): { id: string; name: string } | undefined => {
        if (!filename) return undefined;
        const clean = filename.replace(/\\/g, '/').split('/').pop() ?? filename;
        const lower = clean.toLowerCase();
        const exact = imageByName.get(lower);
        if (exact) return exact;
        const stem = lower.replace(/\.[^.]+$/, '');
        const byStem = imageByName.get(stem);
        if (byStem) return byStem;
        const norm = normalizeStem(clean);
        return norm ? imageByName.get(`~${norm}`) : undefined;
      };

      const texCache = new Map<string, Promise<THREE.Texture | null>>();
      const getTex = (
        entry: { id: string; name: string } | undefined,
        isSrgb: boolean,
        isNormal = false,
      ) => {
        if (!entry) return Promise.resolve(null);
        const cacheKey = `${entry.id}:${isSrgb ? 's' : 'l'}:${isNormal ? 'n' : 'r'}`;
        let p = texCache.get(cacheKey);
        if (!p) {
          p = this.loadDriveTexture(accessToken, entry.id, entry.name, isSrgb, isNormal).catch(
            () => null,
          );
          texCache.set(cacheKey, p);
        }
        return p;
      };

      const fallbackAlbEntry =
        allImages.find((f) => f.id === picked.textureFileId) ??
        allImages.find((f) => /(albedo|alb|diffuse|dif|basecolor|base_color|color|col)/i.test(f.name)) ??
        allImages.find(
          (f) => !/(normal|norm|nrm|bump|rough|rgh|_srm|srm|spec|_ao|height|disp)/i.test(f.name),
        ) ??
        allImages[0];
      const fallbackNrmEntry =
        allImages.find((f) => f.id === picked.normalFileId) ??
        allImages.find(
          (f) => /(normal|norm|nrm|bump)/i.test(f.name) && f.id !== fallbackAlbEntry?.id,
        );
      const fallbackSrmEntry =
        allImages.find((f) => f.id === picked.srmFileId) ??
        allImages.find((f) => /(_srm|srm)/i.test(f.name) && f.id !== fallbackAlbEntry?.id);
      const fallbackRoughEntry =
        allImages.find((f) => f.id === picked.roughnessFileId) ??
        allImages.find((f) => /(rough|rgh)/i.test(f.name) && f.id !== fallbackAlbEntry?.id);

      if (picked.ext === 'obj') {
        const objText = new TextDecoder().decode(buf);
        const objLoader = new OBJLoader();

        const mtlBuf = resolvedMtlId
          ? await downloadDriveFileBuffer(accessToken, resolvedMtlId).catch(() => null)
          : null;
        const mtlDefs = mtlBuf ? this.parseMtlDefinitions(new TextDecoder().decode(mtlBuf)) : null;

        const [fbAlb, fbNrm, fbSrm, fbRough] = await Promise.all([
          getTex(fallbackAlbEntry, true, false),
          getTex(fallbackNrmEntry, false, true),
          getTex(fallbackSrmEntry, false, false),
          getTex(fallbackRoughEntry, false, false),
        ]);

        const mtlMaterialMap = new Map<string, THREE.MeshPhysicalMaterial>();
        if (mtlDefs) {
          await Promise.all(
            Array.from(mtlDefs.entries()).map(async ([matName, def]) => {
              const kdEntry = findImageEntry(def.mapKd) ?? fallbackAlbEntry;
              const bumpEntry = findImageEntry(def.mapBump) ?? fallbackNrmEntry;
              const roughEntry = findImageEntry(def.mapRough) ?? fallbackRoughEntry;
              const metalEntry = findImageEntry(def.mapMetal) ?? fallbackSrmEntry;
              const emEntry = findImageEntry(def.mapEmissive);

              const [mapTex, nrmTex, rghTex, mtlTex, emTex] = await Promise.all([
                getTex(kdEntry, true, false),
                getTex(bumpEntry, false, true),
                getTex(roughEntry, false, false),
                getTex(metalEntry, false, false),
                getTex(emEntry, true, false),
              ]);

              const resolvedMap = mapTex ?? fbAlb ?? this.proBallTextures?.map ?? null;
              const resolvedBump =
                nrmTex ? null : (mapTex ? this.microDetailMaps?.bumpMap : this.proBallTextures?.bumpMap) ?? null;
              const finalRoughMap =
                rghTex ??
                (mtlTex === fbSrm ? fbSrm : null) ??
                (mapTex ? this.microDetailMaps?.roughnessMap : this.proBallTextures?.roughnessMap) ??
                null;
              const finalMetalMap =
                mtlTex ?? (mapTex ? null : this.proBallTextures?.metalnessMap ?? null);

              const pbrMat = new THREE.MeshPhysicalMaterial({
                name: matName,
                color: resolvedMap ? new THREE.Color(0xffffff) : new THREE.Color(...def.kd),
                map: resolvedMap,
                normalMap: nrmTex,
                normalScale: new THREE.Vector2(1.15, 1.15),
                bumpMap: resolvedBump,
                bumpScale: mapTex ? 0.025 : 0.055,
                roughnessMap: finalRoughMap,
                roughness: finalRoughMap ? 0.92 : def.roughness,
                metalnessMap: finalMetalMap,
                metalness: finalMetalMap ? 0.85 : def.metalness,
                emissiveMap: emTex,
                emissive: emTex ? new THREE.Color(0xffffff) : new THREE.Color(0x000000),
                emissiveIntensity: emTex ? 0.8 : 0,
                clearcoat: 0.52,
                clearcoatRoughness: 0.16,
                ior: 1.5,
                reflectivity: 0.72,
                envMapIntensity: 1.2,
                transparent: def.opacity < 0.99,
                opacity: def.opacity,
                side: THREE.DoubleSide,
              });
              mtlMaterialMap.set(matName, pbrMat);
              mtlMaterialMap.set(matName.toLowerCase(), pbrMat);
            }),
          );
        }

        const buildSinglePbrMat = (): THREE.MeshPhysicalMaterial | THREE.MeshStandardMaterial => {
          if (fbAlb) {
            const finalRoughMap = fbRough ?? fbSrm ?? this.microDetailMaps?.roughnessMap ?? null;
            return new THREE.MeshPhysicalMaterial({
              map: fbAlb,
              normalMap: fbNrm,
              normalScale: new THREE.Vector2(1.15, 1.15),
              bumpMap: fbNrm ? null : this.microDetailMaps?.bumpMap ?? null,
              bumpScale: 0.025,
              roughnessMap: finalRoughMap,
              roughness: finalRoughMap ? 0.92 : 0.34,
              metalnessMap: fbSrm,
              metalness: fbSrm ? 0.85 : 0.08,
              clearcoat: 0.52,
              clearcoatRoughness: 0.16,
              ior: 1.5,
              reflectivity: 0.72,
              envMapIntensity: 1.2,
              side: THREE.DoubleSide,
            });
          }
          return this.buildFallbackObjMaterial();
        };

        const objGroup = objLoader.parse(objText);
        let meshCount = 0;
        objGroup.traverse((child) => {
          const mesh = child as THREE.Mesh;
          if (mesh.isMesh) {
            meshCount++;
            this.ensureMeshNormalsAndUVs(mesh.geometry);
            if (mtlMaterialMap.size > 0) {
              if (Array.isArray(mesh.material)) {
                mesh.material = mesh.material.map(
                  (m) =>
                    mtlMaterialMap.get(m.name) ??
                    mtlMaterialMap.get((m.name || '').toLowerCase()) ??
                    buildSinglePbrMat(),
                );
              } else {
                const matName = mesh.material?.name ?? '';
                const matched =
                  mtlMaterialMap.get(matName) ?? mtlMaterialMap.get(matName.toLowerCase());
                mesh.material =
                  matched ?? Array.from(mtlMaterialMap.values())[0] ?? buildSinglePbrMat();
              }
            } else {
              mesh.material = buildSinglePbrMat();
            }
          }
        });
        if (meshCount === 0) throw new Error('OBJ contains no mesh geometry');
        return { root: objGroup, label: `${picked.folderName}/${picked.name}` };
      } else {
        // GLB or GLTF: resolve any external URIs in .gltf from Drive, and patch missing maps after parse
        const blobUrlsToRevoke: string[] = [];
        try {
          let payload: ArrayBuffer | string = buf;
          if (picked.ext === 'gltf') {
            const gltfJson = JSON.parse(new TextDecoder().decode(buf)) as {
              buffers?: Array<{ uri?: string }>;
              images?: Array<{ uri?: string }>;
            };

            const resolveExternalUri = async (
              uri: string,
              isImage: boolean,
            ): Promise<string> => {
              if (!uri || uri.startsWith('data:') || uri.startsWith('blob:')) return uri;
              const clean = uri.replace(/\\/g, '/').split('/').pop() ?? uri;
              const pool = isImage ? allImages : allBins;
              const match =
                pool.find((f) => f.name.toLowerCase() === clean.toLowerCase()) ??
                pool.find(
                  (f) =>
                    f.name.replace(/\.[^.]+$/, '').toLowerCase() ===
                    clean.replace(/\.[^.]+$/, '').toLowerCase(),
                );
              if (!match) return uri;
              const fileBuf = await downloadDriveFileBuffer(accessToken, match.id);
              const kind = sniffBuffer(fileBuf);
              const mime = kind.startsWith('image/') ? kind : 'application/octet-stream';
              const bUrl = URL.createObjectURL(new Blob([fileBuf], { type: mime }));
              blobUrlsToRevoke.push(bUrl);
              return bUrl;
            };

            if (Array.isArray(gltfJson.buffers)) {
              for (const b of gltfJson.buffers) {
                if (b.uri) b.uri = await resolveExternalUri(b.uri, false).catch(() => b.uri!);
              }
            }
            if (Array.isArray(gltfJson.images)) {
              for (const img of gltfJson.images) {
                if (img.uri) {
                  img.uri = await resolveExternalUri(img.uri, true).catch(() => img.uri!);
                }
              }
            }
            payload = JSON.stringify(gltfJson);
          }

          const gltf = parsedGlb ?? await new GLTFLoader().parseAsync(payload, '');
          const root = gltf.scene || (gltf.scenes && gltf.scenes[0]);
          if (!root) throw new Error('No scene in GLB/GLTF');

          // Check if any mesh in the GLB/GLTF is missing its albedo map
          let hasMissingMap = false;
          root.traverse((o) => {
            const mesh = o as THREE.Mesh;
            if (mesh.isMesh) {
              const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
              for (const m of mats) {
                const std = m as THREE.MeshStandardMaterial;
                if (!std.map || !std.map.image) {
                  hasMissingMap = true;
                }
              }
            }
          });

          if (hasMissingMap) {
            const [fbAlb, fbNrm, fbSrm, fbRough] = await Promise.all([
              getTex(fallbackAlbEntry, true, false),
              getTex(fallbackNrmEntry, false, true),
              getTex(fallbackSrmEntry, false, false),
              getTex(fallbackRoughEntry, false, false),
            ]);
            root.traverse((o) => {
              const mesh = o as THREE.Mesh;
              if (mesh.isMesh) {
                this.ensureMeshNormalsAndUVs(mesh.geometry);
                const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
                mats.forEach((m) => {
                  const std = m as THREE.MeshStandardMaterial;
                  if (!std.map || !std.map.image) {
                    if (fbAlb) {
                      std.map = fbAlb;
                      std.color.setHex(0xffffff);
                      if (fbNrm && !std.normalMap) std.normalMap = fbNrm;
                      if ((fbRough || fbSrm) && !std.roughnessMap) {
                        std.roughnessMap = fbRough ?? fbSrm;
                      }
                      if (fbSrm && !std.metalnessMap) std.metalnessMap = fbSrm;
                    } else if (this.proBallTextures) {
                      std.map = this.proBallTextures.map;
                      std.color.setHex(0xffffff);
                      std.bumpMap = this.proBallTextures.bumpMap;
                      std.bumpScale = 0.055;
                      std.roughnessMap = this.proBallTextures.roughnessMap;
                      std.metalnessMap = this.proBallTextures.metalnessMap;
                    }
                    std.needsUpdate = true;
                  }
                });
              }
            });
          }

          return { root, label: `${picked.folderName}/${picked.name}` };
        } finally {
          blobUrlsToRevoke.forEach((u) => URL.revokeObjectURL(u));
        }
      }
  }

  handleBallFile(file: File): void {
    if (!file) return;
    if (!this.engineReady) {
      this.callbacks.onBallStatus('3D loader still initializing...', '#ffdd66');
      return;
    }
    this.callbacks.onBallStatus(`Reading ${file.name}...`, '#8ee5ff');
    file
      .arrayBuffer()
      .then((buf) => {
        const lower = file.name.toLowerCase();
        let kind: AssetBufferKind;
        if (lower.endsWith('.obj')) kind = 'obj';
        else if (lower.endsWith('.gltf')) kind = 'gltf';
        else kind = sniffBuffer(buf) === 'gltf' ? 'gltf' : 'glb';
        this.applyBallBuffer(buf, kind, file.name);
      })
      .catch(() => this.callbacks.onBallStatus('Could not read file', '#ff8866'));
  }

  private clearCustomBallModel(): void {
    if (!this.ball) return;
    if (this.ball.customModel) {
      this.ball.customModel.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach((m) => m.dispose());
        }
      });
      this.ball.mesh.remove(this.ball.customModel);
      this.ball.customModel = null;
    }
    if (this.ball.defaultMesh) {
      if (this.ball.defaultMesh.parent !== this.ball.mesh) this.ball.mesh.add(this.ball.defaultMesh);
      this.ball.defaultMesh.visible = true;
      const mat = this.ball.defaultMesh.material;
      if (this.proBallTextures) {
        mat.map = this.proBallTextures.map;
        mat.bumpMap = this.proBallTextures.bumpMap;
        mat.bumpScale = 0.065;
        mat.roughnessMap = this.proBallTextures.roughnessMap;
        mat.roughness = 0.92;
        mat.metalnessMap = this.proBallTextures.metalnessMap;
        mat.metalness = 0.85;
        mat.emissiveMap = this.proBallTextures.emissiveMap;
        mat.emissive.setHex(0xffffff);
        mat.emissiveIntensity = 0.65;
      } else if (this.ball.defaultTextureBackup) {
        mat.map = this.ball.defaultTextureBackup;
      }
      mat.needsUpdate = true;
    }
  }

  private applyObject3DToBall(root: THREE.Object3D, label: string): void {
    this.clearCustomBallModel();
    const wrapper = new THREE.Group();
    wrapper.add(root);
    wrapper.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(wrapper);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    const maxDim = Math.max(size.x, size.y, size.z, 1e-4);
    const s = (BASE_BALL_R * 2) / maxDim;
    const norm = new THREE.Group();
    norm.add(root);
    norm.scale.setScalar(s);
    norm.position.copy(center).multiplyScalar(-s);
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    norm.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = !this.isSoftwareGl;
        mesh.receiveShadow = !this.isSoftwareGl;
        this.ensureMeshNormalsAndUVs(mesh.geometry);
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => {
          const std = m as THREE.MeshStandardMaterial;
          if (typeof std.envMapIntensity === 'number') {
            std.envMapIntensity = Math.max(std.envMapIntensity, 1.2);
          }
          const texList = [
            std.map,
            std.normalMap,
            std.bumpMap,
            std.roughnessMap,
            std.metalnessMap,
            std.emissiveMap,
          ];
          texList.forEach((tex) => {
            if (tex) {
              tex.anisotropy = maxAniso;
              tex.minFilter = THREE.LinearMipmapLinearFilter;
              tex.magFilter = THREE.LinearFilter;
              tex.needsUpdate = true;
            }
          });
          std.needsUpdate = true;
        });
      }
    });
    this.ball.customModel = norm;
    this.ball.mesh.add(norm);
    if (this.ball.defaultMesh) this.ball.defaultMesh.visible = false;
    this.gocarActiveBallLabel = label;
    if (this.isGocarMode()) {
      this.syncGocarPlayerBallFromMain();
    }
    this.callbacks.onBallStatus(`Ball: ${label}`, '#55ff99');
  }

  private applyParsedGLTFToBall(gltf: GLTF, label: string): void {
    const root = gltf.scene || (gltf.scenes && gltf.scenes[0]);
    if (!root) throw new Error('No scene in GLB/GLTF');
    this.applyObject3DToBall(root, label);
  }

  private applyBallBuffer(buf: ArrayBuffer, kind: AssetBufferKind, label: string): void {
    if (!this.engineReady || !this.ball) return;
    if (kind === 'obj') {
      try {
        const objText = new TextDecoder().decode(buf);
        const objGroup = new OBJLoader().parse(objText);
        objGroup.traverse((child) => {
          const mesh = child as THREE.Mesh;
          if (mesh.isMesh) {
            this.ensureMeshNormalsAndUVs(mesh.geometry);
            mesh.material = this.buildFallbackObjMaterial();
          }
        });
        this.applyObject3DToBall(objGroup, label);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'OBJ parse failed';
        this.callbacks.onBallStatus(`OBJ error: ${msg}`, '#ff8866');
      }
    } else if (kind === 'glb' || kind === 'gltf') {
      const loader = new GLTFLoader();
      const payload: ArrayBuffer | string = kind === 'gltf' ? new TextDecoder().decode(buf) : buf;
      loader.parse(
        payload,
        '',
        (gltf) => {
          try {
            this.applyParsedGLTFToBall(gltf, label);
          } catch (err) {
            const msg = err instanceof Error ? err.message : 'Unknown error';
            this.callbacks.onBallStatus(`Model error: ${msg}`, '#ff8866');
          }
        },
        (err) => {
          const msg = err instanceof Error ? err.message : String(err ?? '');
          this.callbacks.onBallStatus(`GLB/GLTF parse failed${msg ? `: ${msg}` : ''}`, '#ff8866');
        },
      );
    } else if (kind.startsWith('image/')) {
      const blobUrl = URL.createObjectURL(new Blob([buf], { type: kind }));
      new THREE.TextureLoader().load(
        blobUrl,
        (tex) => {
          URL.revokeObjectURL(blobUrl);
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
          this.clearCustomBallModel();
          const mat = this.ball.defaultMesh.material;
          mat.map = tex;
          mat.bumpMap = this.microDetailMaps?.bumpMap ?? null;
          mat.bumpScale = 0.035;
          mat.roughnessMap = this.microDetailMaps?.roughnessMap ?? null;
          mat.roughness = 0.45;
          mat.metalnessMap = null;
          mat.metalness = 0.14;
          mat.emissiveMap = null;
          mat.emissive.setHex(0x000000);
          mat.emissiveIntensity = 0;
          mat.needsUpdate = true;
          this.callbacks.onBallStatus(`Ball texture: ${label}`, '#55ff99');
        },
        undefined,
        () => {
          URL.revokeObjectURL(blobUrl);
          this.callbacks.onBallStatus('Image texture failed to decode', '#ff8866');
        },
      );
    }
  }

  private isMegaGoalMode(): boolean {
    return (
      this.arenaMode === 'closing' ||
      this.arenaMode === 'giant' ||
      this.arenaMode === 'supergiant'
    );
  }

  private isSuperfastMode(): boolean {
    return (
      this.hasPrivateMutation('superfast_ball') ||
      this.arenaMode === 'superfast' ||
      this.arenaMode === 'supergiant' ||
      this.arenaMode === 'superfast_hoops' ||
      this.arenaMode === 'quad_chaos'
    );
  }

  private isTowerLikeMode(): boolean {
    return this.arenaMode === 'tower' || this.arenaMode === 'hoops_tower';
  }

  private hasInfBoostMode(): boolean {
    return (
      this.hasPrivateMutation('infinite_boost') ||
      this.arenaMode === 'pinch_challenge' ||
      isSportsMode(this.arenaMode) || isBatSport(this.arenaMode) || isMysteryMode(this.arenaMode) ||
      this.isTowerLikeMode() ||
      this.arenaMode === 'quad_chaos' ||
      (this.isGocarMode() &&
        (this.hasGocarPower('infinite_boost') ||
          this.hasGocarPower('afterburner') ||
          this.hasGocarPower('hyperdrive_pulse')))
    );
  }

  private hasSuperFlightMode(): boolean {
    return this.isTowerLikeMode() || this.arenaMode === 'quad_chaos';
  }

  private isHoopMode(): boolean {
    return (
      this.arenaMode === 'hoops' ||
      this.arenaMode === 'hoops_tower' ||
      this.arenaMode === 'superfast_hoops'
    );
  }

  private isPinballMode(): boolean {
    return this.arenaMode === 'hyper_pinball';
  }

  private isGocarMode(): boolean {
    return this.arenaMode === 'gocar';
  }

  private getGocarLaneCount(): number {
    if (this.gameMode === '20p') return 20;
    if (this.gameMode === '15p') return 15;
    if (this.gameMode === '1v1v1v1v1v1v1v1v1v1') return 10;
    if (this.gameMode === '1v1v1v1v1') return 5;
    if (this.gameMode === '1v1v1v1') return 4;
    return 2;
  }

  private getGocarSpectateTarget(): GocarContestantState | null {
    if (!this.isGocarMode() || this.gocarContestants.length === 0) return null;
    const pGc = this.gocarContestants[0];
    if (!pGc || !pGc.holeFinished || pGc.finished) return pGc ?? null;

    if (this.gocarSpectateLaneIdx !== null) {
      const candidate = this.gocarContestants[this.gocarSpectateLaneIdx];
      if (candidate && !candidate.car.isPlayer && !candidate.holeFinished) {
        return candidate;
      }
    }
    const firstActiveAi = this.gocarContestants.find((c) => !c.car.isPlayer && !c.holeFinished);
    if (firstActiveAi) {
      this.gocarSpectateLaneIdx = firstActiveAi.laneIdx;
      return firstActiveAi;
    }
    if (this.gocarSpectateLaneIdx !== null && this.gocarContestants[this.gocarSpectateLaneIdx]) {
      return this.gocarContestants[this.gocarSpectateLaneIdx];
    }
    const anyAi = this.gocarContestants.find((c) => !c.car.isPlayer);
    return anyAi ?? pGc;
  }

  cycleGocarSpectate(dir: 1 | -1 = 1): void {
    if (!this.isGocarMode() || this.gocarContestants.length <= 1) return;
    const pGc = this.gocarContestants[0];
    if (!pGc || !pGc.holeFinished) return;

    const activeAis = this.gocarContestants.filter((c) => !c.car.isPlayer && !c.holeFinished);
    const pool = activeAis.length > 0 ? activeAis : this.gocarContestants.filter((c) => !c.car.isPlayer);
    if (pool.length === 0) return;

    const curIdx = pool.findIndex((c) => c.laneIdx === this.gocarSpectateLaneIdx);
    const nextIdx =
      curIdx === -1 ? 0 : (curIdx + dir + pool.length) % pool.length;
    this.gocarSpectateLaneIdx = pool[nextIdx].laneIdx;
    this.emitHudSnapshot(true);
  }

  setGocarSpectateLane(laneIdx: number): void {
    if (!this.isGocarMode() || this.gocarContestants.length <= 1) return;
    const pGc = this.gocarContestants[0];
    const target = this.gocarContestants[laneIdx];
    if (!pGc || !pGc.holeFinished || !target || target.car.isPlayer) return;
    this.gocarSpectateLaneIdx = target.laneIdx;
    this.emitHudSnapshot(true);
  }

  private disposeGocarContestants(): void {
    this.gocarDriveSeq++;
    for (const gc of this.gocarContestants) {
      for (const b of gc.balls) {
        this.disposeGocarBallState(b);
      }
    }
    this.gocarContestants = [];
  }

  private disposeGocarWorld(): void {
    this.disposeGocarContestants();
    if (this.gocarWorld) {
      this.scene?.remove(this.gocarWorld.group);
      this.gocarWorld.dispose();
      this.gocarWorld = null;
    }
  }

  private ensureGocarWorld(): GocarWorld {
    const laneCount = this.getGocarLaneCount();
    if (
      !this.gocarWorld ||
      this.gocarWorld.laneCount !== laneCount ||
      this.gocarWorld.courseSeed !== this.gocarCourseSeed
    ) {
      if (this.gocarWorld) {
        this.scene?.remove(this.gocarWorld.group);
        this.gocarWorld.dispose();
        this.gocarWorld = null;
      }
      const maxAniso = this.renderer?.capabilities?.getMaxAnisotropy() ?? 4;
      this.gocarWorld = new GocarWorld(
        laneCount,
        this.isSoftwareGl,
        maxAniso,
        this.gocarCourseSeed,
        this.gocarCourseThemeIdx,
      );
      this.scene.add(this.gocarWorld.group);
    }
    if (this.scene && this.gocarWorld) {
      this.scene.background = new THREE.Color(this.gocarWorld.theme.skyHex);
      this.scene.fog = new THREE.FogExp2(this.gocarWorld.theme.skyHex, 0.00145);
    }
    return this.gocarWorld;
  }

  private getHoopConfig() {
    const isHoopsTower = this.arenaMode === 'hoops_tower';
    const rimR = isHoopsTower ? HOOP_TOWER_RIM_R : HOOP_RIM_R;
    const tubeR = isHoopsTower ? 0.72 : 0.65;
    const rimZAbs = this.arena.HALF_L - (isHoopsTower ? HOOP_TOWER_WALL_INSET : HOOP_WALL_INSET);
    const rimYBase = isHoopsTower ? HOOP_TOWER_BASE_Y : HOOP_RIM_Y;
    const bbHalfW = isHoopsTower ? 14.5 : 12;
    const bbHalfH = isHoopsTower ? 7.5 : 7;
    const bbOffsetY = isHoopsTower ? 4.5 : 4.2;
    const bbCenterZAbs = rimZAbs + rimR + 0.9;
    const count = isHoopsTower ? TOWER_FLOORS : 1;
    const stepY = TOWER_TIER_STEP;
    return {
      rimR,
      tubeR,
      rimZAbs,
      rimYBase,
      bbHalfW,
      bbHalfH,
      bbOffsetY,
      bbCenterZAbs,
      count,
      stepY,
    };
  }

  private getEffectiveGoalOpen(goalKey: TeamId): { halfW: number; height: number; pct: number } {
    const c = this.arenaMode === 'closing' ? this.goalCover[goalKey] : 0;
    if (c <= 0) return { halfW: this.arena.GOAL_HALF_W, height: this.arena.GOAL_H, pct: 0 };
    const sideCover = Math.min(this.arena.GOAL_HALF_W - 3.8, c * 5.2);
    const topCover = Math.min(this.arena.GOAL_H - 7.6, c * 2.9);
    const halfW = this.arena.GOAL_HALF_W - sideCover;
    const height = this.arena.GOAL_H - topCover;
    const pct = Math.round((1 - (halfW * height) / (this.arena.GOAL_HALF_W * this.arena.GOAL_H)) * 100);
    return { halfW, height, pct };
  }

  private getTowerFloorHex(floorIndexZeroBased: number): number {
    const t = floorIndexZeroBased / Math.max(1, TOWER_FLOORS - 1);
    if (t >= 0.93) return 0xffe044;
    if (t >= 0.72) return 0xf43f5e;
    if (t >= 0.48) return 0xd946ef;
    if (t >= 0.24) return 0x818cf8;
    return 0x38bdf8;
  }

  private isTowerOpenY(y: number): boolean {
    if (y < 0) return false;
    const tierIdx = Math.floor(y / TOWER_TIER_STEP);
    return tierIdx < TOWER_FLOORS && y - tierIdx * TOWER_TIER_STEP < TOWER_GOAL_H;
  }

  private updateTowerFloorVisuals(): void {
    if (!this.towerRingInstanced || this.towerRingSegCount <= 0) return;
    const cTmp = new THREE.Color();
    for (let f = 0; f < TOWER_FLOORS; f++) {
      const floorNum = f + 1;
      if (this.lastTowerScoredFloor === floorNum) {
        cTmp.setHex(0xffffff);
      } else {
        cTmp.setHex(this.getTowerFloorHex(f));
        if (floorNum < TOWER_FLOORS) {
          cTmp.multiplyScalar(0.68 + (f / TOWER_FLOORS) * 0.3);
        }
      }
      const baseIdx = f * this.towerRingSegCount;
      for (let s = 0; s < this.towerRingSegCount; s++) {
        this.towerRingInstanced.setColorAt(baseIdx + s, cTmp);
      }
    }
    if (this.towerRingInstanced.instanceColor) {
      this.towerRingInstanced.instanceColor.needsUpdate = true;
    }
  }

  private applyGoalDimensions(forceShellRebuild = false): void {
    if (this.mysteryWorld && this.mysteryWorld.mode !== this.arenaMode) {
      this.mysteryWorld.dispose(); this.mysteryWorld = null; this.mysteryMatch = null;
    }
    if (isMysteryMode(this.arenaMode) && !this.mysteryWorld) {
      this.mysteryMatch = new MysteryMatch(this.arenaMode);
      this.mysteryWorld = new MysteryWorld(this.arenaMode);
      this.scene.add(this.mysteryWorld.group);
    }
    if (this.sportsWorld && (this.sportsWorld.mode !== this.arenaMode || this.sportsWorld.playerCount !== this.getSportsPlayerCount())) {
      this.disposeBowlingRivals();
      this.sportsWorld.dispose();
      this.sportsWorld = null;
    }
    if (this.batSportsWorld && this.batSportsWorld.mode !== this.arenaMode) {
      this.disposeBaseballContestants(); this.batSportsWorld.dispose(); this.batSportsWorld = null;
    }
    if (isBatSport(this.arenaMode)) {
      this.disposeGocarWorld();
      if (!this.batSportsWorld) { this.batSportsWorld = new BatSportsWorld(this.arenaMode); this.scene.add(this.batSportsWorld.group); }
      for (const group of [this.arenaShellGroup, this.goalStaticGroup, this.boostPadGroup]) if (group) group.visible = false;
      this.blueNet?.dispose(); this.blueNet = null; this.orangeNet?.dispose(); this.orangeNet = null; this.hoopsNet?.dispose(); this.hoopsNet = null;
      this.pinballBumpers = [];
      Object.assign(this.arena, { HALF_W: this.batSportsWorld.halfW, HALF_L: this.batSportsWorld.halfL, HEIGHT: this.batSportsWorld.height, CORNER_R: 0, RAMP_R: 0, GOAL_HALF_W: 0, GOAL_H: 0, GOAL_DEPTH: 0 });
      this.scene.background = new THREE.Color(0x070d20); this.scene.fog = new THREE.FogExp2(0x070d20, 0.0015);
      this.ball.mesh.visible = this.ball.shadowRing.visible = true;
      this.camera.far = 2600; this.camera.updateProjectionMatrix();
      this.mainLight.position.set(25, 85, 20); Object.assign(this.mainLight.shadow.camera, { left: -100, right: 100, top: 110, bottom: -110, far: 260 }); this.mainLight.shadow.camera.updateProjectionMatrix();
      return;
    }
    if (isSportsMode(this.arenaMode)) {
      this.disposeGocarWorld();
      if (!this.sportsWorld) {
        this.sportsWorld = new SportsWorld(this.arenaMode, this.getSportsPlayerCount());
        this.scene.add(this.sportsWorld.group);
      }
      for (const group of [this.arenaShellGroup, this.goalStaticGroup, this.boostPadGroup]) {
        if (group) group.visible = false;
      }
      this.blueNet?.dispose(); this.blueNet = null;
      this.orangeNet?.dispose(); this.orangeNet = null;
      this.hoopsNet?.dispose(); this.hoopsNet = null;
      this.pinballBumpers = [];
      Object.assign(this.arena, {
        HALF_W: this.sportsWorld.halfW, HALF_L: this.sportsWorld.halfL,
        HEIGHT: this.sportsWorld.height, CORNER_R: 0, RAMP_R: 0,
        GOAL_HALF_W: 0, GOAL_H: 0, GOAL_DEPTH: 0,
      });
      this.scene.background = new THREE.Color(0x070d20);
      this.scene.fog = new THREE.FogExp2(0x070d20, 0.002);
      this.ball.mesh.visible = this.ball.shadowRing.visible = true;
      this.camera.far = 920;
      this.camera.updateProjectionMatrix();
      this.mainLight.position.set(25, 85, 20);
      Object.assign(this.mainLight.shadow.camera, { left: -90, right: 90, top: 105, bottom: -105, far: 260 });
      this.mainLight.shadow.camera.updateProjectionMatrix();
      return;
    }
    if (this.isGocarMode()) {
      if (this.arenaShellGroup) this.arenaShellGroup.visible = false;
      if (this.goalStaticGroup) this.goalStaticGroup.visible = false;
      if (this.boostPadGroup) this.boostPadGroup.visible = false;
      this.blueNet?.dispose();
      this.blueNet = null;
      this.orangeNet?.dispose();
      this.orangeNet = null;
      this.hoopsNet?.dispose();
      this.hoopsNet = null;
      if (this.ball) {
        this.ball.mesh.visible = false;
        this.ball.shadowRing.visible = false;
      }
      if (this.camera) {
        this.camera.far = 920;
        this.camera.updateProjectionMatrix();
      }
      if (this.mainLight) {
        this.mainLight.shadow.camera.left = -58;
        this.mainLight.shadow.camera.right = 58;
        this.mainLight.shadow.camera.top = 72;
        this.mainLight.shadow.camera.bottom = -72;
        this.mainLight.shadow.camera.far = 190;
        this.mainLight.shadow.camera.updateProjectionMatrix();
      }
      this.ensureGocarWorld();
      return;
    }

    this.disposeGocarWorld();
    if (this.arenaShellGroup) this.arenaShellGroup.visible = true;
    if (this.goalStaticGroup) this.goalStaticGroup.visible = true;
    if (this.boostPadGroup) this.boostPadGroup.visible = true;
    if (this.ball) {
      this.ball.mesh.visible = true;
      this.ball.shadowRing.visible = true;
    }
    if (this.scene) {
      this.scene.background = new THREE.Color(0x040712);
      this.scene.fog = new THREE.FogExp2(0x050918, 0.0032);
    }
    if (this.mainLight) {
      this.mainLight.shadow.camera.left = -85;
      this.mainLight.shadow.camera.right = 85;
      this.mainLight.shadow.camera.top = 105;
      this.mainLight.shadow.camera.bottom = -105;
      this.mainLight.shadow.camera.far = 260;
      this.mainLight.shadow.camera.updateProjectionMatrix();
    }

    const mega = this.isMegaGoalMode();
    const isTowerLike = this.isTowerLikeMode();
    const isHoops = this.arenaMode === 'hoops' || this.arenaMode === 'superfast_hoops';
    const isPinchChallenge = this.arenaMode === 'pinch_challenge';
    const isQuad = this.arenaMode === 'quad_chaos';
    const isPinball = this.isPinballMode();
    if (isTowerLike) {
      this.arena.HALF_W = 72;
      this.arena.HALF_L = 104;
      this.arena.CORNER_R = 20;
      this.arena.RAMP_R = 16;
      this.arena.GOAL_HALF_W = 42;
      this.arena.GOAL_H = TOWER_FLOORS * TOWER_TIER_STEP - TOWER_GOAL_GAP;
      this.arena.HEIGHT = this.arena.GOAL_H;
      this.arena.GOAL_DEPTH = 20;
    } else if (isHoops) {
      this.arena.HALF_W = 52;
      this.arena.HALF_L = 76;
      this.arena.HEIGHT = 46;
      this.arena.CORNER_R = 16;
      this.arena.RAMP_R = 7;
      this.arena.GOAL_HALF_W = 15;
      this.arena.GOAL_H = 15;
      this.arena.GOAL_DEPTH = 12;
    } else if (isQuad) {
      const g = this.quadGrowthCount;
      this.arena.HALF_W = Math.min(180, 54 + g * 8);
      this.arena.HALF_L = Math.min(260, 84 + g * 12);
      this.arena.HEIGHT = Math.min(120, 40 + g * 5);
      this.arena.CORNER_R = Math.min(36, 16 + g * 1.2);
      this.arena.RAMP_R = 7;
      this.arena.GOAL_HALF_W = Math.min(this.arena.HALF_W - this.arena.CORNER_R - 2, 18 + g * 5.5);
      this.arena.GOAL_H = Math.min(this.arena.HEIGHT - 2, 14 + g * 3.5);
      this.arena.GOAL_DEPTH = Math.min(40, 13 + g * 2.0);
    } else if (isPinchChallenge) {
      this.arena.HALF_W = 44;
      this.arena.HALF_L = 118;
      this.arena.HEIGHT = 34;
      this.arena.CORNER_R = 12;
      this.arena.RAMP_R = 6;
      this.arena.GOAL_HALF_W = 13;
      this.arena.GOAL_H = 14;
      this.arena.GOAL_DEPTH = 16;
    } else {
      this.arena.HALF_W = 52;
      this.arena.HALF_L = 82;
      this.arena.HEIGHT = isPinball ? 48 : 38;
      this.arena.CORNER_R = 16;
      this.arena.RAMP_R = 7;
      this.arena.GOAL_HALF_W = mega ? 30 : 15;
      this.arena.GOAL_H = mega ? 22 : 12;
      this.arena.GOAL_DEPTH = mega ? 15 : 12;
    }
    if (this.camera) {
      this.camera.far = isTowerLike
        ? 3800
        : Math.max(450, this.arena.HALF_L * 5 + this.arena.HEIGHT * 2);
      this.camera.updateProjectionMatrix();
    }
    const targetMapKind: 'standard' | 'tower' | 'hoops' | 'hoops_tower' | 'pinball' | 'pinch' =
      this.arenaMode === 'tower'
        ? 'tower'
        : this.arenaMode === 'hoops' || this.arenaMode === 'superfast_hoops'
          ? 'hoops'
          : this.arenaMode === 'hoops_tower'
            ? 'hoops_tower'
            : isPinchChallenge
              ? 'pinch'
              : isPinball
                ? 'pinball'
                : 'standard';
    if (forceShellRebuild || this.builtMapKind !== targetMapKind) {
      this.rebuildArenaShell(targetMapKind);
    }
    this.rebuildArenaGoals();
    this.updateTowerFloorVisuals();
  }

  private showBanner(title: string, sub: string, color = '#ffffff', autoHideMs?: number): void {
    if (this.bannerTimeout !== null) {
      window.clearTimeout(this.bannerTimeout);
      this.bannerTimeout = null;
    }
    this.callbacks.onBanner({ visible: true, title, sub, color });
    if (autoHideMs !== undefined) {
      this.bannerTimeout = window.setTimeout(() => {
        this.hideBanner();
      }, autoHideMs);
    }
  }

  private hideBanner(): void {
    if (this.bannerTimeout !== null) {
      window.clearTimeout(this.bannerTimeout);
      this.bannerTimeout = null;
    }
    this.callbacks.onBanner({ visible: false, title: '', sub: '', color: '#ffffff' });
  }

  private hideLuckyToast(): void {
    this.luckyToastTimer = 0;
    this.callbacks.onLuckyToast({
      visible: false,
      label: '',
      color: '#ffdd44',
      border: '#ffdd44',
      key: this.luckyToastCounter,
    });
  }

  private clearEffects(): void {
    if (this.explosionLight) this.explosionLight.intensity = 0;
    for (const sw of this.shockwaves) {
      this.scene.remove(sw.mesh);
      sw.mesh.geometry.dispose();
      sw.mesh.material.dispose();
    }
    this.shockwaves.length = 0;
    for (const p of this.particles) {
      this.scene.remove(p.mesh);
      p.mesh.material.dispose();
    }
    this.particles.length = 0;
  }

  private spawnBoostFlame(pos: THREE.Vector3, dir: THREE.Vector3, speed: number): void {
    const cap = this.cars.length > 15000 ? 50 : this.cars.length > 4000 ? 90 : 520;
    if (this.particles.length > cap) return;
    const mesh = new THREE.Mesh(
      this.sparkGeo,
      new THREE.MeshBasicMaterial({
        color: Math.random() > 0.35 ? 0xff8800 : 0xffee66,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      }),
    );
    mesh.position.copy(pos);
    mesh.scale.setScalar(0.65 + Math.random() * 0.5);
    this.scene.add(mesh);
    const vel = dir.clone().multiplyScalar(-16 - speed * 0.25);
    vel.x += (Math.random() - 0.5) * 4.5;
    vel.y += (Math.random() - 0.5) * 4.5;
    vel.z += (Math.random() - 0.5) * 4.5;
    this.particles.push({
      mesh,
      vel,
      life: 0.24 + Math.random() * 0.14,
      maxLife: 0.38,
      gravity: -4,
      shrink: true,
      spin: 0,
    });
  }

  private spawnHitSparks(pos: THREE.Vector3, colorHex: number, count = 14): void {
    const maxParticles = this.cars.length > 15000 ? 75 : this.cars.length > 4000 ? 140 : 340;
    const room = maxParticles - this.particles.length;
    if (room <= 0) return;
    const spawnCount = Math.min(room, this.cars.length > 4000 ? Math.min(8, count) : Math.min(28, count));
    for (let i = 0; i < spawnCount; i++) {
      const mesh = new THREE.Mesh(
        this.sparkGeo,
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? colorHex : 0xffffff,
          transparent: true,
          opacity: 1,
          depthWrite: false,
        }),
      );
      mesh.position.copy(pos);
      mesh.scale.setScalar(0.45 + Math.random() * 0.45);
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 32,
          Math.random() * 20 + 4,
          (Math.random() - 0.5) * 32,
        ),
        life: 0.45,
        maxLife: 0.45,
        gravity: 32,
        shrink: true,
        spin: 0,
      });
    }
  }

  private triggerSuperGoalExplosion(
    origin: THREE.Vector3,
    scoringTeam: TeamId,
    affectCars = true,
  ): void {
    const explosion = GOAL_EXPLOSIONS.find((style) => style.id === this.selectedExplosionStyle) ?? GOAL_EXPLOSIONS[0];
    const primary = explosion.primary;
    const secondary = explosion.secondary;
    const pattern = explosion.pattern;
    const motif = pattern % 5;
    const intensity = Math.floor(pattern / 5);
    this.explosionLight.color.setHex(primary);
    this.explosionLight.position.copy(origin);
    this.explosionLight.intensity = 18;

    const addWave = (
      geo: THREE.BufferGeometry,
      mat: THREE.MeshBasicMaterial,
      life: number,
      maxScale: number,
      type: 'sphere' | 'ring',
    ) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.copy(origin);
      m.frustumCulled = false;
      m.renderOrder = 6;
      if (type === 'ring') {
        m.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      }
      this.scene.add(m);
      this.shockwaves.push({ mesh: m, life, maxLife: life, maxScale, type });
    };

    addWave(
      new THREE.SphereGeometry(1, 24, 24),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
      0.7,
      34,
      'sphere',
    );
    addWave(
      new THREE.SphereGeometry(1, 24, 24),
      new THREE.MeshBasicMaterial({
        color: primary,
        transparent: true,
        opacity: 0.65,
        wireframe: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
      1.15,
      52,
      'sphere',
    );
    const ringCount = 3 + motif * 2 + intensity;
    for (let r = 0; r < ringCount; r++) {
      addWave(
        new THREE.TorusGeometry(1, 0.09 + (motif % 2) * 0.035, 10, 48),
        new THREE.MeshBasicMaterial({
          color: r % 2 === 0 ? primary : secondary,
          transparent: true,
          opacity: 0.85,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
        1.2 + r * 0.14,
        45 + r * 14,
        'ring',
      );
    }

    const particleCap = this.cars.length > 15000 ? 85 : this.cars.length > 4000 ? 125 : 240;
    const particleCount = Math.min(125 + motif * 22 + intensity * 12, Math.max(0, particleCap - this.particles.length));
    for (let i = 0; i < particleCount; i++) {
      const shardRatio = motif === 3 ? 0.82 : motif === 4 ? 0.28 : 0.56;
      const isShard = i % 100 < shardRatio * 100;
      const colorPick = i % 7 === 0 ? 0xffffff : isShard ? primary : secondary;
      const mesh = new THREE.Mesh(
        isShard ? this.shardGeo : this.sparkGeo,
        new THREE.MeshBasicMaterial({
          color: colorPick,
          transparent: true,
          opacity: 1,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      );
      mesh.position.copy(origin);
      mesh.renderOrder = 6;
      mesh.scale.setScalar(isShard ? 0.8 + Math.random() * 1.6 : 0.9 + Math.random() * 1.9);
      this.scene.add(mesh);
      const phase = (i / Math.max(1, particleCount)) * Math.PI * 2;
      const theta = motif === 2 ? phase * 3 + Math.random() * 0.3 : Math.random() * Math.PI * 2;
      const phi = motif === 4
        ? Math.PI * (0.2 + (i % 7) / 8) + (Math.random() - 0.5) * 0.12
        : Math.acos(2 * Math.random() - 1);
      const spd = (motif === 1 ? 42 : 28) + Math.random() * (motif === 2 ? 100 : 78);
      const swirl = motif === 2 ? (i % 2 ? 1 : -1) * 20 : 0;
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(
          Math.sin(phi) * Math.cos(theta) * spd - Math.sin(theta) * swirl,
          Math.abs(Math.cos(phi)) * spd * (motif === 1 ? 1.12 : 0.85) + (motif === 4 ? 22 : 10),
          Math.sin(phi) * Math.sin(theta) * spd + Math.cos(theta) * swirl,
        ),
        life: 1.3 + Math.random() * (motif === 3 ? 1.4 : 1.1),
        maxLife: 2.7,
        gravity: motif === 1 ? 6 : isShard ? 28 : 12,
        shrink: true,
        spin: (Math.random() - 0.5) * (motif === 2 ? 24 : 14),
      });
    }

    if (affectCars) {
      for (const car of this.cars) {
        _blastDir.subVectors(car.pos, origin);
        const dist = Math.max(5, _blastDir.length());
        _blastDir.normalize();
        car.vel.addScaledVector(_blastDir, Math.min(95, 1900 / dist));
        car.vel.y += 18 + Math.random() * 14;
        car.grounded = false;
        car.flipTimer = 0.8;
        car.flipAxis.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
      }
    }
    this.blueNet?.applyExplosionImpulse(origin, 130);
    this.orangeNet?.applyExplosionImpulse(origin, 130);
    this.hoopsNet?.applyExplosionImpulse(origin, 140);
  }

  private updateEffects(dt: number): void {
    if (this.explosionLight.intensity > 0) {
      this.explosionLight.intensity = Math.max(0, this.explosionLight.intensity - dt * 13);
    }
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      const t = 1 - sw.life / sw.maxLife;
      const ease = 1 - Math.pow(1 - t, 3);
      sw.mesh.scale.setScalar(0.5 + ease * sw.maxScale);
      sw.mesh.material.opacity = Math.max(0, (1 - t) * 0.9);
      if (sw.life <= 0) {
        this.scene.remove(sw.mesh);
        sw.mesh.geometry.dispose();
        sw.mesh.material.dispose();
        this.shockwaves.splice(i, 1);
      }
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.vel.y -= p.gravity * dt;
      p.vel.multiplyScalar(Math.exp(-1.1 * dt));
      p.mesh.position.addScaledVector(p.vel, dt);
      if (p.mesh.position.y < 0.3) {
        p.mesh.position.y = 0.3;
        p.vel.y = Math.abs(p.vel.y) * 0.45;
      }
      if (p.spin) {
        p.mesh.rotation.x += p.spin * dt;
        p.mesh.rotation.y += p.spin * dt;
      }
      p.mesh.material.opacity = Math.max(0, p.life / p.maxLife);
      if (p.shrink) p.mesh.scale.multiplyScalar(Math.exp(-0.9 * dt));
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        p.mesh.material.dispose();
        this.particles.splice(i, 1);
      }
    }
    for (let i = 0; i < this.pinballBumpers.length; i++) {
      const b = this.pinballBumpers[i];
      b.ring.rotation.y += dt * 2.4;
      b.ring.rotation.z += dt * 0.9;
      if (b.pulse > 0) {
        b.pulse = Math.max(0, b.pulse - dt * 4.5);
        b.group.scale.setScalar(1 + b.pulse * 0.35);
      } else if (b.group.scale.x !== 1) {
        b.group.scale.setScalar(1);
      }
    }
  }

  private rollSuperfastMultiplier(): number {
    const r = Math.random();
    if (r < 0.006) return 20;
    if (r < 0.016) return 15;
    if (r < 0.036) return 10;
    if (r < 0.07) return 5;
    if (r < 0.12) return 4;
    if (r < 0.2) return 3;
    if (r < 0.35) return 2;
    return 1;
  }

  private triggerLuckyFeedback(carName: string, mult: number, soundTime = this.playElapsed): void {
    const k = Math.round(SUPERFAST_STEP * 2.2) * mult;
    const styles: Record<number, { label: string; color: string; border: string }> = {
      2: { label: `LUCKY x2! +${k} KPH (${carName})`, color: '#ffe044', border: '#ffbb00' },
      3: { label: `SUPER LUCKY x3! +${k} KPH (${carName})`, color: '#ff9933', border: '#ff6600' },
      4: { label: `MEGA LUCKY x4! +${k} KPH (${carName})`, color: '#ff55dd', border: '#ff22bb' },
      5: { label: `ULTRA LUCKY x5! +${k} KPH (${carName})`, color: '#44f0ff', border: '#00ccff' },
      10: { label: `JACKPOT x10!! +${k} KPH (${carName})`, color: '#ffffff', border: '#ff3366' },
      15: { label: `MYTHIC x15!! +${k} KPH (${carName})`, color: '#e9d5ff', border: '#a855f7' },
      20: { label: `GODLIKE x20!!! +${k} KPH (${carName})`, color: '#fef08a', border: '#ef4444' },
    };
    const st = styles[mult] || styles[2];
    this.luckyToastCounter++;
    this.luckyToastTimer = mult >= 20 ? 2.8 : mult >= 15 ? 2.4 : mult >= 10 ? 2.1 : 1.35;
    this.callbacks.onLuckyToast({
      visible: true,
      label: st.label,
      color: st.color,
      border: st.border,
      key: this.luckyToastCounter,
    });
    this.sound.playLuckyHit(mult);
    this.pushReplaySound(soundTime, 'lucky', mult);
    if (mult >= 4) {
      this.cameraShake = Math.max(this.cameraShake, Math.min(1.4, 0.2 + mult * 0.08));
    }
  }

  private ensureSharedCarAssets(): SharedCarAssets {
    if (this.sharedCarAssets) return this.sharedCarAssets;

    const place = (
      geo: THREE.BufferGeometry,
      x: number,
      y: number,
      z: number,
      rx = 0,
      rz = 0,
    ): THREE.BufferGeometry => {
      if (rx !== 0) geo.rotateX(rx);
      if (rz !== 0) geo.rotateZ(rz);
      geo.translate(x, y, z);
      return geo;
    };

    const wheelCoords: ReadonlyArray<readonly [number, number, number]> = [
      [-1.32, -0.35, -1.45],
      [1.32, -0.35, -1.45],
      [-1.32, -0.35, 1.45],
      [1.32, -0.35, 1.45],
    ];

    const colorize = (
      geo: THREE.BufferGeometry,
      r: number,
      g: number,
      b: number,
      bakeShade = false,
    ): THREE.BufferGeometry => {
      const posAttr = geo.attributes.position;
      const normAttr = geo.attributes.normal;
      const count = posAttr.count;
      const colors = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        let shade = 1.0;
        if (bakeShade && normAttr) {
          const ny = normAttr.getY(i);
          const nz = normAttr.getZ(i);
          shade = 0.68 + Math.max(0, ny) * 0.44 + (ny < -0.5 ? -0.14 : 0) + (nz < -0.5 ? 0.08 : 0);
        }
        const o = i * 3;
        colors[o] = r * shade;
        colors[o + 1] = g * shade;
        colors[o + 2] = b * shade;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      return geo;
    };

    const swarmParts: THREE.BufferGeometry[] = [
      colorize(place(new THREE.BoxGeometry(2.5, 0.85, 4.7), 0, 0.25, 0), 1.0, 1.0, 1.0),
      colorize(place(new THREE.BoxGeometry(2.35, 0.45, 1.6), 0, 0.52, -1.4, 0.18), 1.0, 1.0, 1.0),
      colorize(place(new THREE.BoxGeometry(2.0, 0.72, 2.2), 0, 0.92, 0.25), 0.14, 0.17, 0.25),
      colorize(place(new THREE.BoxGeometry(2.55, 0.16, 0.55), 0, 1.15, 2.05), 1.25, 1.25, 1.25),
      colorize(place(new THREE.BoxGeometry(0.45, 0.18, 0.12), -0.8, 0.32, -2.36), 2.1, 2.1, 2.0),
      colorize(place(new THREE.BoxGeometry(0.45, 0.18, 0.12), 0.8, 0.32, -2.36), 2.1, 2.1, 2.0),
    ];
    for (let i = 0; i < wheelCoords.length; i++) {
      const [wx, wy, wz] = wheelCoords[i];
      swarmParts.push(
        colorize(
          place(new THREE.CylinderGeometry(0.58, 0.58, 0.46, 6), wx, wy, wz, 0, Math.PI / 2),
          0.12,
          0.14,
          0.2,
        ),
      );
    }

    // 60-triangle baked-shade ultra-LOD car mesh for 5000v5000–10000v10000 (MeshBasicMaterial = zero shader light loops)
    const ultraParts: THREE.BufferGeometry[] = [
      colorize(place(new THREE.BoxGeometry(2.5, 0.85, 4.7), 0, 0.25, 0), 1.0, 1.0, 1.0, true),
      colorize(place(new THREE.BoxGeometry(2.0, 0.72, 2.2), 0, 0.92, 0.25), 0.16, 0.2, 0.3, true),
      colorize(place(new THREE.BoxGeometry(2.55, 0.18, 0.55), 0, 1.15, 2.05), 1.25, 1.25, 1.25, true),
      colorize(place(new THREE.BoxGeometry(2.85, 0.55, 0.85), 0, -0.22, -1.55), 0.14, 0.16, 0.22, true),
      colorize(place(new THREE.BoxGeometry(2.85, 0.55, 0.85), 0, -0.22, 1.55), 0.14, 0.16, 0.22, true),
    ];

    // 24-triangle hyper-LOD car mesh for 20000v20000–35000v35000 (40k–70k cars)
    const hyperParts: THREE.BufferGeometry[] = [
      colorize(place(new THREE.BoxGeometry(2.55, 0.9, 4.7), 0, 0.25, 0), 1.0, 1.0, 1.0, true),
      colorize(place(new THREE.BoxGeometry(2.0, 0.72, 2.2), 0, 0.92, 0.25), 0.16, 0.2, 0.3, true),
    ];

    const swarmGeo = mergeGeometries(swarmParts);
    const ultraGeo = mergeGeometries(ultraParts);
    const hyperGeo = mergeGeometries(hyperParts);

    swarmParts.forEach((g) => g.dispose());
    ultraParts.forEach((g) => g.dispose());
    hyperParts.forEach((g) => g.dispose());

    this.sharedCarAssets = {
      bodyMat: new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        roughness: 0.16,
        metalness: 0.72,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
        envMapIntensity: 1.45,
      }),
      darkMat: new THREE.MeshStandardMaterial({
        color: 0x141926,
        roughness: 0.52,
        metalness: 0.55,
      }),
      carGlassMat: new THREE.MeshPhysicalMaterial({
        color: 0x0b1628,
        roughness: 0.08,
        metalness: 0.35,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        envMapIntensity: 1.8,
      }),
      carRimMat: new THREE.MeshStandardMaterial({
        color: 0xdce6f5,
        roughness: 0.18,
        metalness: 0.92,
        envMapIntensity: 1.5,
      }),
      glowMat: new THREE.MeshBasicMaterial({ color: 0xffffff }),
      headlightMat: new THREE.MeshBasicMaterial({ color: 0xf4f9ff }),
      swarmGeo,
      swarmMat: new THREE.MeshLambertMaterial({
        color: 0xffffff,
        vertexColors: true,
      }),
      ultraGeo,
      ultraMat: new THREE.MeshBasicMaterial({
        color: 0xffffff,
        vertexColors: true,
      }),
      hyperGeo,
    };
    return this.sharedCarAssets;
  }

  private disposeHeroCarVisual(): void {
    if (!this.heroCarVisual) return;
    this.scene?.remove(this.heroCarVisual.group);
    this.heroCarVisual.dispose();
    this.heroCarVisual = null;
  }

  private rebuildHeroCarVisual(): void {
    this.disposeHeroCarVisual();
    if (!this.playerCar || !this.scene) return;
    const castShadow = !this.isSoftwareGl && this.cars.length <= 200;
    this.heroCarVisual = createHeroCarVisual(
      this.playerCar.carModel,
      this.playerCar.team,
      castShadow,
      this.selectedWheelStyle,
    );
    this.scene.add(this.heroCarVisual.group);
    this.syncHeroCarVisual();
  }

  private syncHeroCarVisual(): void {
    const hv = this.heroCarVisual;
    const pc = this.playerCar;
    if (!hv || !pc) return;
    hv.group.position.copy(pc.pos);
    hv.group.quaternion.copy(pc.quat);
    for (let i = 0; i < hv.steerPivots.length; i++) {
      hv.steerPivots[i].rotation.y = pc.steerVisual;
    }
    for (let i = 0; i < hv.spinGroups.length; i++) {
      hv.spinGroups[i].rotation.x = pc.wheelSpin;
    }
  }

  private disposeCarInstances(): void {
    this.disposeHeroCarVisual();
    if (!this.carInstanced) return;
    if (this.carInstanced.swarm) {
      this.scene.remove(this.carInstanced.swarm);
      this.carInstanced.swarm.dispose();
    }
    if (this.carInstanced.batches) {
      for (const batch of this.carInstanced.batches) {
        this.scene.remove(batch.body);
        this.scene.remove(batch.dark);
        this.scene.remove(batch.glass);
        this.scene.remove(batch.rim);
        this.scene.remove(batch.glow);
        this.scene.remove(batch.headlight);
        batch.body.dispose();
        batch.dark.dispose();
        batch.glass.dispose();
        batch.rim.dispose();
        batch.glow.dispose();
        batch.headlight.dispose();
      }
    }
    this.carInstanced = null;
  }

  private rebuildCarInstances(): void {
    this.disposeCarInstances();
    const count = this.cars.length;
    if (count === 0) return;

    if (this.renderer && !this.isSoftwareGl) {
      this.renderer.setPixelRatio(
        count > 20000
          ? 1
          : count > 4000
            ? Math.min(window.devicePixelRatio, 1.25)
            : this.isGocarMode() && count >= 12
              ? Math.min(window.devicePixelRatio, 1.35)
              : Math.min(window.devicePixelRatio, 2),
      );
    }

    this.rebuildHeroCarVisual();
    const assets = this.ensureSharedCarAssets();
    if (count > 100) {
      const isHyper = count > 20000;
      const isUltra = count > 4000;
      const swarm = new THREE.InstancedMesh(
        isHyper ? assets.hyperGeo : isUltra ? assets.ultraGeo : assets.swarmGeo,
        isUltra ? assets.ultraMat : assets.swarmMat,
        count,
      );
      swarm.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      swarm.frustumCulled = false;
      swarm.castShadow = false;
      swarm.receiveShadow = false;
      for (let i = 0; i < count; i++) {
        swarm.setColorAt(i, this.cars[i].team === 'blue' ? _blueBodyColor : _orangeBodyColor);
      }
      if (swarm.instanceColor) swarm.instanceColor.needsUpdate = true;
      this.scene.add(swarm);
      this.carInstanced = { mode: 'swarm', swarm };
      this.syncCarInstances();
      return;
    }

    // Group non-player AI cars by sculpted CarModelId so all 7 high-detail cars render with instancing
    const grouped = new Map<CarModelId, number[]>();
    for (let i = 0; i < count; i++) {
      const c = this.cars[i];
      if (c.isPlayer && this.heroCarVisual) continue;
      let arr = grouped.get(c.carModel);
      if (!arr) {
        arr = [];
        grouped.set(c.carModel, arr);
      }
      arr.push(i);
    }

    const castShadow = !this.isSoftwareGl && (this.isGocarMode() ? count <= 10 : count <= 24);
    const batches: DetailCarBatch[] = [];

    for (const [modelId, carIndices] of grouped.entries()) {
      const mCount = carIndices.length;
      if (mCount === 0) continue;
      const specs = getCarModelGeometries(modelId);
      const body = new THREE.InstancedMesh(specs.bodyGeo, assets.bodyMat, mCount);
      const dark = new THREE.InstancedMesh(specs.darkWithWheelsGeo, assets.darkMat, mCount);
      const glass = new THREE.InstancedMesh(specs.glassGeo, assets.carGlassMat, mCount);
      const rim = new THREE.InstancedMesh(specs.rimWithWheelsGeo, assets.carRimMat, mCount);
      const glow = new THREE.InstancedMesh(specs.glowWithWheelsGeo, assets.glowMat, mCount);
      const headlight = new THREE.InstancedMesh(specs.headlightGeo, assets.headlightMat, mCount);

      body.frustumCulled = false;
      dark.frustumCulled = false;
      glass.frustumCulled = false;
      rim.frustumCulled = false;
      glow.frustumCulled = false;
      headlight.frustumCulled = false;
      body.castShadow = castShadow;
      dark.castShadow = castShadow;

      for (let k = 0; k < mCount; k++) {
        const isBlue = this.cars[carIndices[k]].team === 'blue';
        const tint = this.isSportsFfa() || this.arenaMode === 'car_baseball' ? new THREE.Color(SPORTS_COLORS[this.cars[carIndices[k]].idx]) : null;
        body.setColorAt(k, tint ?? (isBlue ? _blueBodyColor : _orangeBodyColor));
        glow.setColorAt(k, tint ?? (isBlue ? _blueGlowColor : _orangeGlowColor));
      }
      if (body.instanceColor) body.instanceColor.needsUpdate = true;
      if (glow.instanceColor) glow.instanceColor.needsUpdate = true;

      this.scene.add(body, dark, glass, rim, glow, headlight);
      batches.push({ modelId, carIndices, body, dark, glass, rim, glow, headlight });
    }

    this.carInstanced = { mode: 'detail', batches };
    this.syncCarInstances();
  }

  private syncCarInstances(): void {
    this.syncHeroCarVisual();
    const inst = this.carInstanced;
    if (!inst) return;
    const cars = this.cars;
    const count = cars.length;

    if (inst.mode === 'swarm' && inst.swarm) {
      const arr = inst.swarm.instanceMatrix.array as Float32Array;
      const hidePlayerSlot = !!(cars[0]?.isPlayer && this.heroCarVisual);
      if (hidePlayerSlot && count > 0) {
        arr.fill(0, 0, 16);
      }
      const startIdx = hidePlayerSlot ? 1 : 0;
      for (let i = startIdx; i < count; i++) {
        const c = cars[i];
        const q = c.quat;
        const p = c.pos;
        const x = q.x;
        const y = q.y;
        const z = q.z;
        const w = q.w;
        const x2 = x + x;
        const y2 = y + y;
        const z2 = z + z;
        const xx = x * x2;
        const xy = x * y2;
        const xz = x * z2;
        const yy = y * y2;
        const yz = y * z2;
        const zz = z * z2;
        const wx = w * x2;
        const wy = w * y2;
        const wz = w * z2;
        const off = i * 16;
        arr[off] = 1 - (yy + zz);
        arr[off + 1] = xy + wz;
        arr[off + 2] = xz - wy;
        arr[off + 3] = 0;
        arr[off + 4] = xy - wz;
        arr[off + 5] = 1 - (xx + zz);
        arr[off + 6] = yz + wx;
        arr[off + 7] = 0;
        arr[off + 8] = xz + wy;
        arr[off + 9] = yz - wx;
        arr[off + 10] = 1 - (xx + yy);
        arr[off + 11] = 0;
        arr[off + 12] = p.x;
        arr[off + 13] = p.y;
        arr[off + 14] = p.z;
        arr[off + 15] = 1;
      }
      inst.swarm.instanceMatrix.needsUpdate = true;
      return;
    }

    const batches = inst.batches;
    if (!batches) return;
    for (let b = 0; b < batches.length; b++) {
      const batch = batches[b];
      const { carIndices, body, dark, glass, rim, glow, headlight } = batch;
      const bArr = body.instanceMatrix.array as Float32Array;
      const dArr = dark.instanceMatrix.array as Float32Array;
      const glsArr = glass.instanceMatrix.array as Float32Array;
      const rArr = rim.instanceMatrix.array as Float32Array;
      const gArr = glow.instanceMatrix.array as Float32Array;
      const hArr = headlight.instanceMatrix.array as Float32Array;
      const mCount = carIndices.length;
      for (let k = 0; k < mCount; k++) {
        const c = cars[carIndices[k]];
        _carMat4.compose(c.pos, c.quat, _oneScale);
        const te = _carMat4.elements;
        const off = k * 16;
        bArr.set(te, off);
        dArr.set(te, off);
        glsArr.set(te, off);
        rArr.set(te, off);
        gArr.set(te, off);
        hArr.set(te, off);
      }
      body.instanceMatrix.needsUpdate = true;
      dark.instanceMatrix.needsUpdate = true;
      glass.instanceMatrix.needsUpdate = true;
      rim.instanceMatrix.needsUpdate = true;
      glow.instanceMatrix.needsUpdate = true;
      headlight.instanceMatrix.needsUpdate = true;
    }
  }

  private createCar(
    idx: number,
    id: string,
    name: string,
    team: TeamId,
    isPlayer: boolean,
    carModel: CarModelId,
  ): CarState {
    return {
      idx,
      id,
      name,
      team,
      isPlayer,
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      quat: new THREE.Quaternion(),
      boost: 34,
      grounded: true,
      groundNormal: new THREE.Vector3(0, 1, 0),
      jumpsLeft: 2,
      airTime: 0,
      flipTimer: 0,
      flipAxis: new THREE.Vector3(1, 0, 0),
      boostTick: 0,
      hitCooldown: 0,
      isBoosting: false,
      aiRole: 'striker',
      aiSlotIndex: 0,
      aiRoleTotal: 1,
      aiChallengeBall: true,
      aiInputReady: false,
      lastInput: { throttle: 0, steer: 0, boost: false, drift: false, jump: false },
      carModel,
      wheelSpin: 0,
      steerVisual: 0,
      rocketAngularVelocity: new THREE.Vector3(),
      rocketHandbrake: 0,
      rocketJumpHeld: false,
      rocketJumping: false,
      rocketJumpTime: 0,
      rocketJumpHoldBroken: false,
      rocketHasJumped: false,
      rocketHasDoubleJumped: false,
      rocketHasFlipped: false,
    };
  }

  private setupRoster(stayMenu = false): void {
    this.disposeBaseballContestants();
    this.disposeBowlingRivals();
    this.cars = [];
    this.tacticsFrameCounter = 0;
    this.simFrameCounter = 0;

    if (isBatSport(this.arenaMode)) {
      this.disposeGocarContestants();
      this.playerCar = this.createCar(0, 'p1', 'YOU', 'blue', true, this.selectedCarModel); this.cars.push(this.playerCar);
      const n = this.arenaMode === 'car_tennis' ? Number.parseInt(this.gameMode, 10) || 1 : 1;
      if (this.arenaMode === 'car_tennis') {
        for (let i = 1; i < n * 2; i++) this.cars.push(this.createCar(i, `tennis_${i}`, i < n ? `BLUE ${i + 1}` : `ORANGE ${i - n + 1}`, i < n ? 'blue' : 'orange', false, CAR_CATALOG[i % CAR_CATALOG.length].id));
      } else {
        for (let i = 1; i < 11; i++) this.cars.push(this.createCar(i, `baseball_${i}`, SPORTS_RIVALS[i], 'orange', false, CAR_CATALOG[i % CAR_CATALOG.length].id));
        this.initializeBaseballContestants();
      }
      this.carReplayPool = []; this.rebuildCarInstances(); this.resetBatSportsRally(stayMenu); return;
    }
    if (isSportsMode(this.arenaMode)) {
      this.disposeGocarContestants();
      this.playerCar = this.createCar(0, 'p1', 'YOU', 'blue', true, this.selectedCarModel);
      this.cars.push(this.playerCar);
      const count = this.getSportsPlayerCount();
      for (let i = 1; i < count; i++) {
        this.cars.push(this.createCar(i, `sports_ai_${i}`, SPORTS_RIVALS[i], 'orange', false, CAR_CATALOG[i % CAR_CATALOG.length].id));
      }
      this.initializeBowlingRivals();
      this.carReplayPool = [];
      this.rebuildCarInstances();
      this.resetKickoff(stayMenu);
      return;
    }
    if (this.isGocarMode()) {
      const world = this.ensureGocarWorld();
      this.disposeGocarContestants();
      const laneCount = world.laneCount;
      const maxAniso = this.renderer?.capabilities?.getMaxAnisotropy() ?? 4;
      this.gocarHolePowers = [];
      this.gocarActivePowerSet.clear();
      this.gocarMajorityAnnounced = false;
      this.gocarQuakeTimer = 3.8;

      let idx = 0;
      this.playerCar = this.createCar(idx++, 'p1', 'YOU', 'blue', true, this.selectedCarModel);
      this.cars.push(this.playerCar);

      for (let i = 1; i < laneCount; i++) {
        const prof = GOCAR_PROFILES[i % GOCAR_PROFILES.length];
        const carModel = CAR_CATALOG[i % CAR_CATALOG.length].id;
        const aiCar = this.createCar(idx++, `gocar_ai_${i}`, prof.name, 'orange', false, carModel);
        this.cars.push(aiCar);
      }

      for (let i = 0; i < laneCount; i++) {
        const prof = GOCAR_PROFILES[i % GOCAR_PROFILES.length];
        const ballCount = this.getGocarBallCountForMatch();
        const castShadow = !this.isSoftwareGl && (i === 0 || laneCount <= 8);
        const balls: GocarBallState[] = [];
        const usedVars = new Set<number>();
        for (let bi = 0; bi < ballCount; bi++) {
          const variant = (i + bi * 5) % GOCAR_PROCEDURAL_BALL_COUNT;
          usedVars.add(variant);
          balls.push(this.createGocarBallState(variant, prof.colorHex, castShadow, maxAniso));
        }

        const label =
          i === 0 && this.ball?.customModel
            ? this.gocarActiveBallLabel
            : balls.length === 1
              ? balls[0].modelLabel
              : `${balls.length} BALLS: ${balls.map((x) => x.modelLabel).join(' · ')}`;

        this.gocarContestants.push({
          laneIdx: i,
          car: this.cars[i],
          name: prof.name,
          colorHex: prof.colorHex,
          colorCss: prof.colorCss,
          ballModelLabel: label,
          skill: prof.skill,
          holeIndex: 0,
          strokes: 0,
          holeStrokes: 0,
          parCompleted: 0,
          holeFinished: false,
          finished: false,
          balls,
          activeBallIdx: 0,
          manualBallLock: false,
          strokeCooldown: 0,
          celebrationTimer: 0,
          aiStuckTimer: 0,
          aiUnstuckTimer: 0,
          aiUnstuckSteer: 1,
          aiPlanTimer: (i % 4) * 0.028,
          aiCachedTargetBallIdx: 0,
          aiCachedAimU: 0,
          aiCachedAimV: 32,
          aiCachedShotDirU: 0,
          aiCachedShotDirV: 1,
          aiCachedTargetCarSpd: 18,
          aiCachedLinedUp: false,
          aiCachedWaitForGate: false,
          aiCachedNeedLaunch: false,
          aiCachedFinalPutt: false,
          aiCachedPredBallU: 0,
          aiCachedPredBallV: 32,
        });
      }

      this.rebuildCarInstances();
      this.resetKickoff(stayMenu);
      void this.assignGocarDriveBalls();
      return;
    }

    const teamCount = Math.min(35000, Math.max(1, Number.parseInt(this.gameMode, 10) || 1));
    const blueNames = [
      'WINGMAN',
      'NOVA',
      'FALCON',
      'APEX',
      'SPECTRE',
      'PHOENIX',
      'SONIC',
      'DRIFT',
      'VALKYRIE',
    ];
    const orangeNames = [
      'VORTEX',
      'BLAZE',
      'SHADOW',
      'TITAN',
      'REAPER',
      'INFERNO',
      'VIPER',
      'MAGMA',
      'COBALT',
      'FURY',
    ];

    let idx = 0;
    this.playerCar = this.createCar(idx++, 'p1', 'YOU', 'blue', true, this.selectedCarModel);
    this.cars.push(this.playerCar);
    for (let i = 0; i < teamCount - 1; i++) {
      const id = `b${i + 2}`;
      const name = blueNames[i] ?? `BLUE-${i + 2}`;
      const model = CAR_CATALOG[(i + 1) % CAR_CATALOG.length].id;
      this.cars.push(this.createCar(idx++, id, name, 'blue', false, model));
    }
    for (let i = 0; i < teamCount; i++) {
      const id = `o${i + 1}`;
      const name = orangeNames[i] ?? `ORANGE-${i + 1}`;
      const model = CAR_CATALOG[(i + 2) % CAR_CATALOG.length].id;
      this.cars.push(this.createCar(idx++, id, name, 'orange', false, model));
    }
    if (this.arenaMode === 'pinch_challenge' && this.cars[1]) {
      this.cars[1].team = 'blue';
      this.cars[1].name = 'PINCH AI';
      this.cars[1].aiRole = 'striker';
    }
    if (this.carReplayPool.length > 0 && this.carReplayPool[0].cars.length !== this.cars.length * 7) {
      this.carReplayPool = [];
    }
    this.rebuildCarInstances();
    this.resetKickoff(stayMenu);
  }

  private syncBallScale(): void {
    if (!this.ball) return;
    const s = this.ball.radius / BASE_BALL_R;
    this.ball.mesh.scale.setScalar(s);
  }

  private withBallState<T>(ball: BallState, callback: () => T): T {
    const previous = this.ball;
    this.ball = ball;
    try { return callback(); }
    finally { this.ball = previous; }
  }

  private withGoalBall<T>(callback: () => T): T {
    const goalBall = this.goalBallForCelebration;
    const primary = this.primaryBall;
    if (!goalBall || !primary || goalBall === primary) return callback();
    goalBall.mesh.visible = true;
    try { return this.withBallState(goalBall, callback); }
    finally {
      if (this.ball !== primary) this.ball = primary;
    }
  }

  private nearestPrivateBallForCar(car: CarState): BallState {
    const primary = this.primaryBall ?? this.ball;
    if (!this.privateMatchSettings?.enabled || this.isGocarMode() || this.privateMatchSettings.ballCount <= 1) return primary;
    let nearest = primary;
    let distanceSq = car.pos.distanceToSquared(primary.pos);
    const count = Math.min(this.privateExtraBalls.length, this.privateMatchSettings.ballCount - 1);
    for (let i = 0; i < count; i++) {
      const extra = this.privateExtraBalls[i];
      if (extra.scored) continue;
      const candidateDistanceSq = car.pos.distanceToSquared(extra.pos);
      if (candidateDistanceSq < distanceSq) {
        nearest = extra.state;
        distanceSq = candidateDistanceSq;
      }
    }
    return nearest;
  }

  private netBallStates(): BallState[] {
    const scorer = this.goalBallForCelebration ?? this.ball;
    const balls = [scorer];
    if (this.privateMatchSettings?.enabled && !this.isGocarMode()) {
      const count = Math.min(this.privateExtraBalls.length, this.privateMatchSettings.ballCount - 1);
      for (let i = 0; i < count; i++) {
        const extra = this.privateExtraBalls[i];
        if (extra.state !== scorer && (extra.released && !extra.scored || extra.state === this.goalBallForCelebration)) {
          balls.push(extra.state);
        }
      }
    }
    return balls;
  }

  private queuePrivateBallModelRotation(): void {
    this.privateExtraBallRotationPending = true;
  }

  private applyPendingPrivateBallModelRotation(): void {
    if (!this.privateExtraBallRotationPending) return;
    this.privateExtraBallRotationPending = false;
    if (!this.privateMatchSettings?.enabled || this.isGocarMode() || this.privateMatchSettings.ballCount <= 1) return;
    this.schedulePrivateBallModelChanges();
  }

  private makePrivateDriveBallModel(template: THREE.Object3D): THREE.Group {
    const wrapper = new THREE.Group();
    wrapper.userData.privateDriveBallModel = true;
    wrapper.scale.setScalar(BASE_BALL_R / GOCAR_BALL_R);
    wrapper.add(template.clone(true));
    wrapper.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const cloneMaterial = (material: THREE.Material): THREE.Material => {
        const cloned = material.clone();
        cloned.userData.privateBallOwnedMaterial = true;
        return cloned;
      };
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map(cloneMaterial) : cloneMaterial(mesh.material);
    });
    return wrapper;
  }

  private removePrivateBallCustomModel(ball: BallState): void {
    const previous = ball.customModel;
    if (!previous) return;
    ball.mesh.remove(previous);
    if (previous.userData.privateDriveBallModel || previous.userData.sharedTemplate) {
      previous.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh) return;
        for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
          if (material.userData.privateBallOwnedMaterial) material.dispose();
        }
      });
    } else {
      this.disposeObject3D(previous);
    }
    ball.customModel = null;
  }

  private removePrivateBallFallbackSphere(ball: BallState): void {
    const fallback = ball.defaultMesh;
    if (!fallback || !fallback.parent) return;
    fallback.parent.remove(fallback);
    fallback.visible = false;
    // The sphere geometry is shared by the primary and extra fallback meshes.
    fallback.material.dispose();
  }

  private schedulePrivateBallModelChanges(): void {
    if (!this.privateMatchSettings?.enabled || this.isGocarMode() || this.privateMatchSettings.ballCount <= 1) return;
    const activeCount = Math.min(this.privateExtraBalls.length, this.privateMatchSettings.ballCount - 1);
    const slots: Array<{
      currentId: string | null;
      pendingId: string | null;
      setPending: (picked: DrivePickedBall | null) => void;
      bumpVersion: () => void;
      assign: () => void;
    }> = [];
    if (this.primaryBall) slots.push({
      currentId: this.primaryPrivateBallModelId,
      pendingId: this.primaryPrivateBallPendingModel?.id ?? null,
      setPending: (picked) => { this.primaryPrivateBallPendingModel = picked; },
      bumpVersion: () => { this.primaryPrivateBallModelVersion++; },
      assign: () => { if (!this.primaryPrivateBallLoadingModel) void this.assignPrivatePrimaryBallModel(); },
    });
    for (let i = 0; i < activeCount; i++) {
      const ball = this.privateExtraBalls[i];
      slots.push({
        currentId: ball.modelId,
        pendingId: ball.pendingModel?.id ?? null,
        setPending: (picked) => { ball.pendingModel = picked; },
        bumpVersion: () => { ball.modelVersion++; },
        assign: () => { if (!ball.loadingModel) void this.assignPrivateExtraBallModel(ball); },
      });
    }
    const pool = [...new Map(this.gocarDrivePool.map((model) => [model.id, model])).values()];
    if (pool.length) {
      if (pool.every((model) => this.privateBallModelCycleUsedIds.has(model.id))) this.privateBallModelCycleUsedIds.clear();
      const occupied = new Set<string>();
      for (const slot of slots) {
        if (slot.currentId) occupied.add(slot.currentId);
        if (slot.pendingId) occupied.add(slot.pendingId);
      }
      const shuffle = <T,>(items: T[]): T[] => {
        for (let i = items.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [items[i], items[j]] = [items[j], items[i]];
        }
        return items;
      };
      const findUniquePlan = (preferFresh: boolean): Array<DrivePickedBall | null> | null => {
        // A complete unique assignment is impossible when there are fewer models than balls.
        // Bail out instead of exploring a factorial search tree for large multiball counts.
        if (slots.length > pool.length) return null;
        const plan: Array<DrivePickedBall | null> = Array(slots.length).fill(null);
        const candidatesBySlot = slots.map((slot) => {
          const candidates = shuffle(pool.filter((model) =>
            model.id !== slot.currentId && model.id !== slot.pendingId &&
            (!preferFresh || (!occupied.has(model.id) && !this.privateBallModelCycleUsedIds.has(model.id))),
          ));
          if (!preferFresh) candidates.sort((a, b) => {
            const score = (model: DrivePickedBall) => (this.privateBallModelCycleUsedIds.has(model.id) ? 2 : 0) + (occupied.has(model.id) ? 1 : 0);
            return score(a) - score(b);
          });
          return candidates;
        });
        if (candidatesBySlot.some((candidates) => candidates.length === 0)) return null;
        const modelToSlot = new Map<string, number>();
        const order = slots.map((_, index) => index).sort((a, b) => candidatesBySlot[a].length - candidatesBySlot[b].length);
        const assign = (slotIndex: number, visited: Set<string>): boolean => {
          for (const candidate of candidatesBySlot[slotIndex]) {
            if (visited.has(candidate.id)) continue;
            visited.add(candidate.id);
            const previousSlot = modelToSlot.get(candidate.id);
            if (previousSlot === undefined || assign(previousSlot, visited)) {
              modelToSlot.set(candidate.id, slotIndex);
              plan[slotIndex] = candidate;
              return true;
            }
          }
          return false;
        };
        for (const slotIndex of order) {
          if (!assign(slotIndex, new Set())) return null;
        }
        return plan;
      };
      const plan = findUniquePlan(true) ?? findUniquePlan(false);
      if (plan) {
        for (let i = 0; i < slots.length; i++) {
          slots[i].setPending(plan[i]);
          const picked = plan[i];
          if (picked) this.privateBallModelCycleUsedIds.add(picked.id);
        }
      } else {
        // If the pool is smaller than the active ball count, still change each ball and avoid duplicates where possible.
        const reserved = new Set<string>();
        for (const slot of slots) {
          let candidates = pool.filter((model) => model.id !== slot.currentId && model.id !== slot.pendingId && !reserved.has(model.id));
          if (!candidates.length) candidates = pool.filter((model) => model.id !== slot.currentId && model.id !== slot.pendingId);
          candidates.sort((a, b) => Number(this.privateBallModelCycleUsedIds.has(a.id)) - Number(this.privateBallModelCycleUsedIds.has(b.id)));
          const picked = candidates[Math.floor(Math.random() * candidates.length)] ?? null;
          slot.setPending(picked);
          if (picked) {
            reserved.add(picked.id);
            this.privateBallModelCycleUsedIds.add(picked.id);
          }
        }
      }
    } else {
      for (const slot of slots) slot.setPending(null);
    }
    for (const slot of slots) {
      slot.bumpVersion();
      slot.assign();
    }
  }

  private preloadPrivateDriveBallModels(): void {
    if (!this.privateMatchSettings?.enabled || this.isGocarMode() || this.gocarDrivePool.length === 0) return;
    const pool = this.gocarDrivePool;
    const preferred = new Set<string>();
    if (this.primaryPrivateBallPendingModel) preferred.add(this.primaryPrivateBallPendingModel.id);
    else if (this.primaryPrivateBallModelId) preferred.add(this.primaryPrivateBallModelId);
    const extraCount = Math.min(this.privateExtraBalls.length, this.privateMatchSettings.ballCount - 1);
    for (let i = 0; i < extraCount; i++) {
      const ball = this.privateExtraBalls[i];
      if (ball.pendingModel) preferred.add(ball.pendingModel.id);
      else if (ball.modelId) preferred.add(ball.modelId);
    }
    const ordered = [
      ...pool.filter((picked) => preferred.has(picked.id)),
      ...pool.filter((picked) => !preferred.has(picked.id)),
    ];
    for (const picked of ordered) void this.getOrBuildDriveTemplate(picked).catch(() => undefined);
  }

  private async pickNextPrivateBallModel(currentId: string | null): Promise<DrivePickedBall | null> {
    const pool = this.gocarDrivePool.filter((model) => model.id !== currentId);
    if (pool.length) return pool[Math.floor(Math.random() * pool.length)];
    return this.pickNextDriveBallCandidate(currentId, new Set());
  }

  private async assignPrivatePrimaryBallModel(): Promise<void> {
    const primary = this.primaryBall;
    if (!primary || !this.privateMatchSettings?.enabled || this.isGocarMode() || this.privateMatchSettings.ballCount <= 1 ||
      this.primaryPrivateBallLoadingModel || (!this.gocarDrivePool.length && !this.gocarDriveInventory.length)) return;
    const version = this.primaryPrivateBallModelVersion;
    const alive = () => !this.disposed && this.primaryBall === primary && this.primaryPrivateBallModelVersion === version;
    this.primaryPrivateBallLoadingModel = true;
    try {
      const picked = this.primaryPrivateBallPendingModel ?? await this.pickNextPrivateBallModel(this.primaryPrivateBallModelId);
      if (!picked || !alive()) return;
      const template = await this.getOrBuildDriveTemplate(picked);
      if (!alive()) return;
      const wrapper = this.makePrivateDriveBallModel(template.root);
      this.removePrivateBallCustomModel(primary);
      primary.mesh.add(wrapper);
      primary.customModel = wrapper;
      this.removePrivateBallFallbackSphere(primary);
      this.primaryPrivateBallModelId = picked.id;
      if (this.primaryPrivateBallPendingModel?.id === picked.id) this.primaryPrivateBallPendingModel = null;
    } catch { /* Keep the current ball model if Drive is unavailable. */ }
    finally {
      this.primaryPrivateBallLoadingModel = false;
      if (!this.disposed && this.primaryBall === primary && this.primaryPrivateBallModelVersion !== version) {
        void this.assignPrivatePrimaryBallModel();
      }
    }
  }

  private syncPrivateBallInstances(): void {
    const instances = this.privateBallInstances;
    if (!instances) return;
    const active = this.privateMatchSettings?.enabled && !this.isGocarMode() ? Math.min(this.privateExtraBalls.length, this.privateMatchSettings.ballCount - 1) : 0;
    const replaying = this.phase === 'replay';
    if (this.primaryBall) {
      this.primaryBall.mesh.visible = !(replaying && this.goalBallForCelebration && this.goalBallForCelebration !== this.primaryBall);
    }
    for (let i = 0; i < instances.length; i++) {
      const ball = this.privateExtraBalls[i];
      const mesh = instances[i];
      const visibleDuringGoal = this.phase === 'goal';
      mesh.visible = i < active && (replaying
        ? ball.state === this.goalBallForCelebration
        : visibleDuringGoal || !ball.scored || ball.state === this.goalBallForCelebration);
      if (i >= active) continue;
      mesh.position.copy(ball.pos);
      mesh.quaternion.copy(ball.state.mesh.quaternion);
      mesh.scale.setScalar(ball.radius / BASE_BALL_R);
      ball.shadowRing.position.set(ball.pos.x, 0.09, ball.pos.z);
      const heightFade = Math.max(0.28, 1 - (ball.pos.y - ball.radius) / (this.isTowerLikeMode() ? 1100 : 36));
      ball.shadowRing.scale.setScalar((ball.radius / BASE_BALL_R) * heightFade);
      ball.shadowRing.material.opacity = 0.55 * heightFade;
      ball.shadowRing.visible = mesh.visible;
    }
  }

  private async assignPrivateExtraBallModel(ball: PrivateExtraBall): Promise<void> {
    const index = this.privateExtraBalls.indexOf(ball);
    if (!this.privateMatchSettings?.enabled || this.isGocarMode() || index < 0 || index >= this.privateMatchSettings.ballCount - 1 ||
      ball.loadingModel || (!this.gocarDrivePool.length && !this.gocarDriveInventory.length)) return;
    const version = ball.modelVersion;
    const alive = () => !this.disposed && ball.modelVersion === version && this.privateExtraBalls.includes(ball);
    ball.loadingModel = true;
    try {
      const picked = ball.pendingModel ?? await this.pickNextPrivateBallModel(ball.modelId);
      if (!picked || !alive()) return;
      const template = await this.getOrBuildDriveTemplate(picked);
      if (!alive()) return;
      const wrapper = this.makePrivateDriveBallModel(template.root);
      this.removePrivateBallCustomModel(ball.state);
      ball.mesh.add(wrapper);
      ball.state.customModel = wrapper;
      this.removePrivateBallFallbackSphere(ball.state);
      ball.modelId = picked.id;
      if (ball.pendingModel?.id === picked.id) ball.pendingModel = null;
    } catch { /* Keep the current ball model if Drive is unavailable. */ }
    finally {
      ball.loadingModel = false;
      if (!this.disposed && this.privateExtraBalls.includes(ball) && ball.modelVersion !== version) void this.assignPrivateExtraBallModel(ball);
    }
  }

  private resetPrivateExtraBalls(): void {
    if (!this.privateBallInstances || !this.ball) return;
    const active = this.privateMatchSettings?.enabled && !this.isGocarMode() ? Math.min(this.privateExtraBalls.length, this.privateMatchSettings.ballCount - 1) : 0;
    const radius = this.privateBallRadius();
    const origin = this.ball.pos;
    for (let i = 0; i < active; i++) {
      const ball = this.privateExtraBalls[i];
      ball.scored = false;
      ball.released = false;
      ball.pinsKnocked = 0;
      ball.lastTouchTeam = null;
      ball.replayFrames.length = 0;
      const angle = i * 2.399963229728653;
      const ring = 0.18 + Math.sqrt(i) * 0.12;
      ball.radius = radius;
      ball.state.radius = radius;
      if (!ball.state.customModel) {
        ball.defaultMesh.material.color.setHSL((i * 0.61803398875) % 1, 0.72, 0.62);
      }
      ball.pos.set(
        THREE.MathUtils.clamp(origin.x + Math.cos(angle) * ring, -this.arena.HALF_W + radius + 1, this.arena.HALF_W - radius - 1),
        Math.max(radius + 0.02, origin.y + ((i % 5) - 2) * 0.06),
        THREE.MathUtils.clamp(origin.z + Math.sin(angle) * ring, -this.arena.HALF_L + radius + 1, this.arena.HALF_L - radius - 1),
      );
      ball.prevPos.copy(ball.pos);
      ball.vel.set(0, 0, 0);
      ball.angVel.set(0, 0, 0);
      ball.state.lastTouchTeam = null;
      ball.state.lastTouchName = 'STRIKER';
      ball.mesh.visible = true;
      ball.shadowRing.visible = true;
      ball.state.mesh.quaternion.identity();
      ball.spinAxis.set(0, 1, 0);
      ball.spinSpeed = 0;
    }
    this.syncPrivateBallInstances();
  }

  private resolvePrivateBallPair(posA: THREE.Vector3, velA: THREE.Vector3, radiusA: number, posB: THREE.Vector3, velB: THREE.Vector3, radiusB: number, restitution: number): void {
    _diff.subVectors(posB, posA);
    const minDist = radiusA + radiusB;
    const dSq = _diff.lengthSq();
    if (dSq >= minDist * minDist || dSq < 1e-6) return;
    const d = Math.sqrt(dSq);
    _n.copy(_diff).multiplyScalar(1 / d);
    const overlap = minDist - d + 0.01;
    posA.addScaledVector(_n, -overlap * 0.5);
    posB.addScaledVector(_n, overlap * 0.5);
    const relativeNormal = _v0.subVectors(velB, velA).dot(_n);
    if (relativeNormal < 0) {
      const impulse = -(1 + Math.min(1.08, restitution)) * relativeNormal * 0.5;
      velA.addScaledVector(_n, -impulse);
      velB.addScaledVector(_n, impulse);
    }
  }

  private recordPrivateBowlingRoll(ball: PrivateExtraBall): boolean {
    if (this.arenaMode !== 'car_bowling' || !this.sportsWorld || this.phase !== 'play') return false;
    const finishedAtEnd = ball.pos.z < -63;
    const settled = ball.vel.lengthSq() < 9;
    if (!finishedAtEnd && !settled) return false;
    const knocked = Math.min(10, ball.pinsKnocked);
    const result = this.bowlingGame.addRoll(knocked);
    this.scoreBlue = this.bowlingGame.total;
    this.sportsStatus = result.strike ? 'STRIKE!' : result.spare ? 'SPARE!' : knocked ? `${knocked} PINS DOWN` : 'GUTTER / MISS';
    this.queuePrivateBallModelRotation();
    this.callbacks.onBallEvent?.('BOWLING ROLL');
    this.emitHudSnapshot(true);
    ball.scored = true;
    ball.vel.set(0, 0, 0);
    this.sportsWorld.resetRack();
    if (this.bowlingGame.complete && (!this.isSportsFfa() || this.bowlingRivals.every((rival) => rival.game.complete))) this.finishSportsMatch();
    return true;
  }

  private checkPrivateExtraBallScore(ball: PrivateExtraBall): boolean {
    if (this.phase !== 'play') return false;
    if (this.isHoopMode()) {
      if (ball.vel.y >= 0 || ball.pos.y >= ball.prevPos.y) return false;
      const hoop = this.getHoopConfig();
      const isTower = this.arenaMode === 'hoops_tower';
      const floorGuess = isTower ? Math.floor((ball.prevPos.y - hoop.rimYBase) / hoop.stepY) : 0;
      const floorStart = isTower ? Math.max(0, floorGuess - 1) : 0;
      const floorEnd = isTower ? Math.min(TOWER_FLOORS - 1, floorGuess + 1) : 0;
      for (let floor = floorStart; floor <= floorEnd; floor++) {
        const planeY = hoop.rimYBase + floor * hoop.stepY - 0.5;
        if (ball.prevPos.y < planeY || ball.pos.y >= planeY) continue;
        const t = THREE.MathUtils.clamp((planeY - ball.prevPos.y) / (ball.pos.y - ball.prevPos.y || -1), 0, 1);
        const x = ball.prevPos.x + (ball.pos.x - ball.prevPos.x) * t;
        const z = ball.prevPos.z + (ball.pos.z - ball.prevPos.z) * t;
        const scoreRadius = getHoopScoreRadius(ball.radius, hoop.rimR, hoop.tubeR);
        if (scoreRadius <= 0) continue;
        if (Math.hypot(x, z + hoop.rimZAbs) < scoreRadius) {
          this.onGoalScored('blue', floor + 1);
          ball.scored = true;
          this.callbacks.onBallEvent?.('PRIVATE BALL SCORE');
          return true;
        }
        if (Math.hypot(x, z - hoop.rimZAbs) < scoreRadius) {
          this.onGoalScored('orange', floor + 1);
          ball.scored = true;
          this.callbacks.onBallEvent?.('PRIVATE BALL SCORE');
          return true;
        }
      }
      return false;
    }
    if (this.arenaMode === 'volleycar' && ball.pos.y <= ball.radius && ball.vel.y < 0) {
      if (this.sportsPause > 0) return false;
      if (this.isSportsFfa()) {
        const radius = Math.hypot(ball.pos.x, ball.pos.z);
        const defender = radius >= VOLLEY_INNER_RADIUS && radius <= VOLLEY_OUTER_RADIUS ? volleySector(ball.pos.x, ball.pos.z) : null;
        this.awardVolleyFfaPoint(defender, 'MULTIBALL FLOOR CONTACT');
      } else {
        this.awardVolleyPoint(volleyGroundPoint(ball.pos.z), 'MULTIBALL FLOOR CONTACT');
      }
      ball.scored = true;
      this.callbacks.onBallEvent?.('VOLLEY POINT');
      return true;
    }
    if (this.arenaMode === 'car_tennis' && ball.pos.y <= ball.radius && ball.vel.y < 0) {
      const point = this.tennisGame.ground(ball.pos.x, ball.pos.z);
      if (point) {
        this.awardTennisPoint(point);
        ball.scored = true;
        ball.vel.set(0, 0, 0);
      } else { ball.pos.y = ball.radius; ball.vel.y = 13; ball.vel.x *= 0.72; ball.vel.z *= 0.72; }
      return Boolean(point);
    }
    if (this.arenaMode === 'car_baseball' && (
      ball.pos.y <= ball.radius && ball.vel.y < 0 || baseballLanding(ball.pos.x, ball.pos.z, ball.pos.y) === 'HOME RUN'
    )) {
      const batter = this.baseballContestants?.[0];
      if (batter && !batter.game.complete) {
        const result = baseballLanding(ball.pos.x, ball.pos.z, ball.pos.y);
        batter.game.record(result);
        this.scoreBlue = batter.game.runs;
        this.callbacks.onBallEvent?.('BASEBALL PLAY');
        this.emitHudSnapshot(true);
        ball.scored = true;
        ball.vel.set(0, 0, 0);
        return true;
      }
    }
    if (this.arenaMode === 'car_bowling' && ball.pinsKnocked > 0 && ball.vel.lengthSq() < 16) {
      const knocked = Math.min(10, ball.pinsKnocked);
      const result = this.bowlingGame.addRoll(knocked);
      this.scoreBlue = this.bowlingGame.total;
      this.sportsStatus = result.strike ? 'STRIKE!' : result.spare ? 'SPARE!' : `${knocked} PINS DOWN`;
      this.callbacks.onBallEvent?.('BOWLING ROLL');
      this.emitHudSnapshot(true);
      ball.scored = true;
      this.sportsWorld?.resetRack();
      return true;
    }
    if (isSportsMode(this.arenaMode) || isBatSport(this.arenaMode) || this.isGocarMode() || this.mysteryMatch?.closedGoals) return false;
    const crossedEnd = Math.abs(ball.prevPos.z) < this.arena.HALF_L && Math.abs(ball.pos.z) >= this.arena.HALF_L;
    if (!crossedEnd) return false;
    const goalKey: TeamId = ball.pos.z < 0 ? 'orange' : 'blue';
    const open = this.getEffectiveGoalOpen(goalKey);
    const openY = this.arenaMode === 'tower' ? this.isTowerOpenY(ball.pos.y) : ball.pos.y < open.height;
    if (Math.abs(ball.pos.x) >= open.halfW || !openY) return false;
    const team: TeamId = ball.pos.z < 0 ? 'blue' : 'orange';
    const tier = this.arenaMode === 'tower' ? Math.max(1, Math.floor(ball.pos.y / TOWER_TIER_STEP) + 1) : undefined;
    this.onGoalScored(team, tier);
    ball.scored = true;
    this.callbacks.onBallEvent?.('PRIVATE BALL SCORE');
    return true;
  }

  private releasePrivateExtraBalls(car: CarState, count: number, center: THREE.Vector3): void {
    for (let i = 0; i < count; i++) {
      const ball = this.privateExtraBalls[i];
      if (ball.released || ball.scored) continue;
      const angle = i * 2.399963229728653;
      const radialX = Math.cos(angle), radialZ = Math.sin(angle);
      const spread = ball.radius * (0.55 + Math.sqrt(i) * 0.12);
      ball.pos.set(center.x + radialX * spread, Math.max(ball.radius + 0.1, center.y + (i % 5) * 0.18), center.z + radialZ * spread);
      ball.prevPos.copy(ball.pos);
      const burst = 15 + (i % 5) * 2.5;
      ball.vel.set(radialX * burst + car.vel.x * 0.25, 8 + (i % 4) * 1.4, radialZ * burst + car.vel.z * 0.25);
      ball.angVel.set(0, 0, 0);
      ball.lastTouchTeam = car.team;
      ball.state.lastTouchTeam = car.team;
      ball.state.lastTouchName = car.name;
      ball.released = true;
    }
  }

  private recordPrivateBallReplay(ball: PrivateExtraBall): void {
    const q = ball.state.mesh.quaternion;
    const frame: BallReplayFrame = {
      t: this.playElapsed,
      x: ball.pos.x, y: ball.pos.y, z: ball.pos.z,
      qx: q.x, qy: q.y, qz: q.z, qw: q.w,
    };
    const last = ball.replayFrames[ball.replayFrames.length - 1];
    if (last && Math.abs(last.t - frame.t) <= 1e-6) Object.assign(last, frame);
    else ball.replayFrames.push(frame);
    const cutoff = frame.t - REPLAY_MAX_SEC;
    while (ball.replayFrames.length > 2 && ball.replayFrames[1].t <= cutoff) ball.replayFrames.shift();
  }

  private recordPrivateBaseballPlay(ball: PrivateExtraBall, landed: boolean): boolean {
    if (this.arenaMode !== 'car_baseball') return false;
    const batter = this.baseballContestants?.[0];
    if (!batter || batter.game.complete) return false;
    const result = baseballLanding(ball.pos.x, ball.pos.z, ball.pos.y);
    if (!landed && result !== 'HOME RUN') return false;
    batter.game.record(result);
    this.scoreBlue = batter.game.runs;
    this.queuePrivateBallModelRotation();
    this.applyPendingPrivateBallModelRotation();
    this.callbacks.onBallEvent?.('BASEBALL PLAY');
    this.emitHudSnapshot(true);
    ball.scored = true;
    ball.state.vel.set(0, 0, 0);
    return true;
  }

  private updatePrivateExtraBalls(dt: number): void {
    if (this.isGocarMode()) { this.syncPrivateBallInstances(); return; }
    const instances = this.privateBallInstances;
    if (!instances || !this.privateMatchSettings?.enabled || this.privateMatchSettings.ballCount <= 1) return;
    const count = Math.min(this.privateExtraBalls.length, this.privateMatchSettings.ballCount - 1);

    // Multiballs wait together at center, then burst radially from the first car touch.
    const waiting = this.privateExtraBalls.slice(0, count).some((ball) => !ball.released && !ball.scored);
    if (waiting) {
      const waitingBall = this.privateExtraBalls.slice(0, count).find((ball) => !ball.released && !ball.scored)!;
      const center = waitingBall.pos;
      const touchingCar = this.cars.find((car) => {
        const dx = car.pos.x - center.x, dy = car.pos.y - center.y, dz = car.pos.z - center.z;
        const reach = this.privateBallRadius() + 2.8;
        return dx * dx + dy * dy + dz * dz <= reach * reach;
      });
      const nearestCar = touchingCar ?? (this.ballHitCarThisFrame
        ? [...this.cars].sort((a, b) => a.pos.distanceToSquared(center) - b.pos.distanceToSquared(center))[0]
        : undefined);
      if (nearestCar) this.releasePrivateExtraBalls(nearestCar, count, center);
    }

    for (let i = 0; i < count; i++) {
      const ball = this.privateExtraBalls[i];
      if (ball.scored || !ball.released) continue;
      ball.state.radius = ball.radius = this.privateBallRadius();
      ball.state.lastTouchTeam = ball.lastTouchTeam;
      const yBefore = ball.pos.y;
      const previousPhase = this.phase;
      const pinsBefore = this.arenaMode === 'car_bowling' ? this.sportsWorld?.knocked ?? 0 : 0;
      this.activePrivateExtraBall = ball;
      try {
        this.withBallState(ball.state, () => {
          this.carBallHitStamp.fill(0);
          this.updateBall(dt);
          if (this.arenaMode === 'car_bowling' && this.sportsWorld) {
            ball.pinsKnocked += Math.max(0, this.sportsWorld.knocked - pinsBefore);
          }
          if (this.phase === 'play' && this.arenaMode === 'car_baseball') {
            const landed = yBefore > ball.radius + 0.08 && ball.pos.y <= ball.radius + 0.15 && ball.state.vel.y >= -0.1;
            this.recordPrivateBaseballPlay(ball, landed);
          } else if (this.phase === 'play' && this.arenaMode !== 'car_bowling') {
            this.checkPrivateExtraBallScore(ball);
          }
        });
      } finally {
        this.activePrivateExtraBall = null;
      }
      ball.lastTouchTeam = ball.state.lastTouchTeam;
      if (this.phase !== previousPhase || this.phase !== 'play') ball.scored = true;
      if (!ball.scored && this.arenaMode === 'car_tennis' && this.batSportsPause > 0) ball.scored = true;
      if (!ball.scored && this.arenaMode === 'volleycar' && this.sportsPause > 0) ball.scored = true;
      if (!ball.scored) this.recordPrivateBowlingRoll(ball);
      this.recordPrivateBallReplay(ball);
      if (this.phase !== 'play') break;
    }

    if (this.phase === 'play') {
      for (let i = 0; i < count; i++) {
        const a = this.privateExtraBalls[i];
        if (!a.released || a.scored) continue;
        this.resolvePrivateBallPair(this.ball.pos, this.ball.vel, this.ball.radius, a.pos, a.vel, a.radius, 0.85);
        for (let j = i + 1; j < count; j++) {
          const b = this.privateExtraBalls[j];
          if (b.released && !b.scored) this.resolvePrivateBallPair(a.pos, a.vel, a.radius, b.pos, b.vel, b.radius, 0.85);
        }
      }
    }
    this.syncPrivateBallInstances();
  }

  private resolveArenaCollision(
    pos: THREE.Vector3,
    vel: THREE.Vector3,
    radius: number,
    restitution: number,
    isGoalRoll = false,
    isBall = false,
  ): { hitNormal: THREE.Vector3 | null; hitSpeed: number } {
    if (!Number.isFinite(pos.x) || !Number.isFinite(pos.y) || !Number.isFinite(pos.z)) {
      pos.set(0, Math.max(radius, 5), 0);
      vel.set(0, 0, 0);
      return { hitNormal: null, hitSpeed: 0 };
    }
    if (!Number.isFinite(vel.x) || !Number.isFinite(vel.y) || !Number.isFinite(vel.z)) {
      vel.set(0, 0, 0);
    }

    const hw = this.arena.HALF_W;
    const hl = this.arena.HALF_L;
    const h = this.arena.HEIGHT;
    const cr = this.arena.CORNER_R;
    const rr = this.arena.RAMP_R;
    const safeWallR = Math.min(radius, hw - cr - 0.5, h * 0.48);

    if (isSportsMode(this.arenaMode) || isBatSport(this.arenaMode)) {
      let hitSpeed = 0;
      let hit = false;
      const collide = (axis: 'x' | 'y' | 'z', lower: number, upper: number) => {
        const side = pos[axis] < lower ? 1 : pos[axis] > upper ? -1 : 0;
        if (!side) return;
        pos[axis] = side > 0 ? lower : upper;
        _hitNormalOut.set(0, 0, 0); _hitNormalOut[axis] = side;
        hit = true;
        if (vel[axis] * side < 0) {
          hitSpeed = Math.max(hitSpeed, Math.abs(vel[axis]));
          vel[axis] *= -(axis === 'y' && this.arenaMode === 'car_bowling' ? 0.2 : restitution);
        }
      };
      const boundW = this.arenaMode === 'car_bowling' && this.isSportsFfa() ? 24 : hw;
      collide('x', -boundW + radius, boundW - radius);
      collide('z', -hl + radius, hl - radius);
      collide('y', radius, h - radius);
      return { hitNormal: hit ? _hitNormalOut : null, hitSpeed };
    }

    // O(1) Interior fast-path for cars (skips goal frame, corner SDF, and ramp math when in open field/air)
    if (!isBall) {
      const safeX = hw - cr - 0.5;
      const safeZ = hl - cr - 0.5;
      if (Math.abs(pos.x) < safeX && Math.abs(pos.z) < safeZ) {
        if (pos.y > rr + radius && pos.y < h - safeWallR) {
          return { hitNormal: null, hitSpeed: 0 };
        }
        if (pos.y < safeWallR) {
          pos.y = safeWallR;
          if (vel.y < 0) vel.y *= -restitution;
          _hitNormalOut.set(0, 1, 0);
          return { hitNormal: _hitNormalOut, hitSpeed: 0 };
        }
        if (pos.y <= rr + radius && pos.y < h - safeWallR) {
          return { hitNormal: null, hitSpeed: 0 };
        }
      }
    }

    let hasHitNormal = false;
    let hitSpeed = 0;

    const goalKey: TeamId = pos.z >= 0 ? 'blue' : 'orange';
    const open = this.getEffectiveGoalOpen(goalKey);
    const isHoop = this.isHoopMode();

    if (isHoop) {
      const hoop = this.getHoopConfig();
      const absZ = Math.abs(pos.z);
      if (
        absZ > hoop.rimZAbs - hoop.rimR - radius - 2 &&
        pos.y > hoop.rimYBase - hoop.tubeR - radius - 2
      ) {
        const zEnd = pos.z >= 0 ? 1 : -1;
        const zRim = zEnd * hoop.rimZAbs;
        const bbZ = zEnd * hoop.bbCenterZAbs;
        const isHoopsTower = this.arenaMode === 'hoops_tower';
        const nearTier = isHoopsTower
          ? Math.min(TOWER_FLOORS - 1, Math.max(0, Math.round((pos.y - hoop.rimYBase) / hoop.stepY)))
          : 0;
        const minT = isHoopsTower ? Math.max(0, nearTier - 1) : 0;
        const maxT = isHoopsTower ? Math.min(TOWER_FLOORS - 1, nearTier + 1) : 0;
        const bbHalfT = 0.55;
        const rimRest = isBall ? 0.72 : 0.25;
        const bbRest = isBall ? 0.8 : 0.25;

        for (let t = minT; t <= maxT; t++) {
          const rimY = hoop.rimYBase + t * hoop.stepY;
          const bbY = rimY + hoop.bbOffsetY;

          // Backboard AABB collision
          if (
            Math.abs(pos.x) < hoop.bbHalfW + radius &&
            Math.abs(pos.y - bbY) < hoop.bbHalfH + radius &&
            Math.abs(pos.z - bbZ) < bbHalfT + radius
          ) {
            const cx = Math.max(-hoop.bbHalfW, Math.min(hoop.bbHalfW, pos.x));
            const cy = Math.max(bbY - hoop.bbHalfH, Math.min(bbY + hoop.bbHalfH, pos.y));
            const cz = Math.max(bbZ - bbHalfT, Math.min(bbZ + bbHalfT, pos.z));
            const ox = pos.x - cx;
            const oy = pos.y - cy;
            const oz = pos.z - cz;
            const dSq = ox * ox + oy * oy + oz * oz;
            if (dSq < radius * radius) {
              if (dSq > 1e-6) {
                const d = Math.sqrt(dSq);
                _n.set(ox / d, oy / d, oz / d);
                pos.addScaledVector(_n, radius - d);
              } else {
                const fz = bbZ >= 0 ? -1 : 1;
                _n.set(0, 0, fz);
                pos.z = bbZ + fz * (bbHalfT + radius);
              }
              const vn = vel.dot(_n);
              if (vn < 0) {
                hitSpeed = Math.max(hitSpeed, -vn);
                vel.addScaledVector(_n, -(1 + bbRest) * vn);
              }
              _hitNormalOut.copy(_n);
              hasHitNormal = true;
            }
          }

          // Circular torus rim collision (skipped during goal swish so ball drops smoothly through net)
          if (!isGoalRoll && Math.abs(pos.y - rimY) < radius + hoop.tubeR + 0.5) {
            const dx = pos.x;
            const dz = pos.z - zRim;
            const rXZ = Math.hypot(dx, dz);
            const cpx = rXZ > 1e-4 ? (dx / rXZ) * hoop.rimR : hoop.rimR;
            const cpz = rXZ > 1e-4 ? zRim + (dz / rXZ) * hoop.rimR : zRim;
            const vx = pos.x - cpx;
            const vy = pos.y - rimY;
            const vz = pos.z - cpz;
            const d = Math.hypot(vx, vy, vz);
            const minD = radius + hoop.tubeR;
            if (d < minD && d > 1e-5) {
              _n.set(vx / d, vy / d, vz / d);
              pos.addScaledVector(_n, minD - d);
              const vn = vel.dot(_n);
              if (vn < 0) {
                hitSpeed = Math.max(hitSpeed, -vn);
                vel.addScaledVector(_n, -(1 + rimRest) * vn);
              }
              _hitNormalOut.copy(_n);
              hasHitNormal = true;
            }
          }
        }
      }
    } else {
      if (Math.abs(pos.z) > hl - radius - 1.5 && Math.abs(pos.z) < hl + radius + 1.5) {
        const frameR = 0.65;
        const zEnd = Math.sign(pos.z) * hl;
        const postRest = isBall ? Math.max(restitution, 0.98) : restitution;
        const crossbarRest = isBall ? Math.max(restitution, 1.22) : restitution;

        if (pos.y <= this.arena.GOAL_H) {
          for (let side = -1; side <= 1; side += 2) {
            const px = side * this.arena.GOAL_HALF_W;
            const dx = pos.x - px;
            const dz = pos.z - zEnd;
            const d = Math.hypot(dx, dz);
            const minD = radius + frameR;
            if (d < minD && d > 1e-4) {
              _n.set(dx / d, 0, dz / d);
              pos.addScaledVector(_n, minD - d);
              const vn = vel.dot(_n);
              if (vn < 0) {
                hitSpeed = Math.max(hitSpeed, -vn);
                vel.addScaledVector(_n, -(1 + postRest) * vn);
              }
              _hitNormalOut.copy(_n);
              hasHitNormal = true;
            }
          }
        }
        if (Math.abs(pos.x) <= this.arena.GOAL_HALF_W) {
          const bounceBar = (barY: number, isTopBar: boolean) => {
            const dy = pos.y - barY;
            const dz = pos.z - zEnd;
            const d = Math.hypot(dy, dz);
            const minD = radius + frameR;
            if (d < minD && d > 1e-4) {
              _n.set(0, dy / d, dz / d);
              pos.addScaledVector(_n, minD - d);
              const vn = vel.dot(_n);
              if (vn < 0) {
                hitSpeed = Math.max(hitSpeed, isBall ? -vn * 1.4 : -vn);
                vel.addScaledVector(_n, -(1 + crossbarRest) * vn);
                if (isBall && !isGoalRoll && isTopBar && dy >= -radius * 0.45) {
                  const skyPop = Math.min(54, Math.max(24, Math.abs(vn) * 1.15 + vel.length() * 0.42));
                  if (vel.y < skyPop) vel.y = skyPop;
                }
              }
              _hitNormalOut.copy(_n);
              hasHitNormal = true;
            }
          };
          if (this.arenaMode === 'tower') {
            const nearTier = Math.min(
              TOWER_FLOORS - 1,
              Math.max(0, Math.floor(pos.y / TOWER_TIER_STEP)),
            );
            const minT = Math.max(0, nearTier - 1);
            const maxT = Math.min(TOWER_FLOORS - 1, nearTier + 1);
            for (let t = minT; t <= maxT; t++) {
              const baseY = t * TOWER_TIER_STEP;
              if (pos.y > baseY - 4 && pos.y < baseY + TOWER_GOAL_H + 4) {
                if (t > 0) bounceBar(baseY, false);
                bounceBar(baseY + TOWER_GOAL_H, true);
              }
            }
          } else {
            bounceBar(this.arena.GOAL_H, true);
          }
        }
        if (open.pct > 0) {
          if (pos.y <= open.height) {
            for (let side = -1; side <= 1; side += 2) {
              const px = side * open.halfW;
              const dx = pos.x - px;
              const dz = pos.z - zEnd;
              const d = Math.hypot(dx, dz);
              const minD = radius + 0.4;
              if (d < minD && d > 1e-4) {
                _n.set(dx / d, 0, dz / d);
                pos.addScaledVector(_n, minD - d);
                const vn = vel.dot(_n);
                if (vn < 0) {
                  hitSpeed = Math.max(hitSpeed, -vn);
                  vel.addScaledVector(_n, -(1 + postRest) * vn);
                }
              }
            }
          }
          if (Math.abs(pos.x) <= open.halfW) {
            const dy = pos.y - open.height;
            const dz = pos.z - zEnd;
            const d = Math.hypot(dy, dz);
            const minD = radius + 0.4;
            if (d < minD && d > 1e-4) {
              _n.set(0, dy / d, dz / d);
              pos.addScaledVector(_n, minD - d);
              const vn = vel.dot(_n);
              if (vn < 0) {
                hitSpeed = Math.max(hitSpeed, isBall ? -vn * 1.4 : -vn);
                vel.addScaledVector(_n, -(1 + crossbarRest) * vn);
                if (isBall && !isGoalRoll && dy >= -radius * 0.45) {
                  const skyPop = Math.min(54, Math.max(24, Math.abs(vn) * 1.15 + vel.length() * 0.42));
                  if (vel.y < skyPop) vel.y = skyPop;
                }
              }
            }
          }
        }
      }

      const inGoalMouthX = Math.abs(pos.x) < this.arena.GOAL_HALF_W;
      const inGoalMouthY =
        this.arenaMode === 'tower' ? this.isTowerOpenY(pos.y) : pos.y < this.arena.GOAL_H;
      const deepTowerPocket =
        this.arenaMode === 'tower' &&
        inGoalMouthX &&
        !inGoalMouthY &&
        Math.abs(pos.z) >= hl + radius * 0.5;

      if (((inGoalMouthX && inGoalMouthY) || deepTowerPocket) && Math.abs(pos.z) >= hl) {
        const gr = isGoalRoll ? Math.max(0.62, restitution * 0.74) : restitution;
        const rPocketX = Math.min(radius, this.arena.GOAL_HALF_W - 0.5);
        const maxZ =
          hl + Math.max(this.arena.GOAL_DEPTH, rPocketX + 2) - Math.min(radius, this.arena.GOAL_DEPTH * 0.45);
        let pocketMinY = 0;
        let pocketMaxY = this.arena.GOAL_H;
        if (this.arenaMode === 'tower') {
          const tierIdx = Math.min(
            TOWER_FLOORS - 1,
            Math.max(
              0,
              deepTowerPocket
                ? Math.round((pos.y - TOWER_GOAL_H * 0.5) / TOWER_TIER_STEP)
                : Math.floor(pos.y / TOWER_TIER_STEP),
            ),
          );
          pocketMinY = tierIdx * TOWER_TIER_STEP;
          pocketMaxY = pocketMinY + TOWER_GOAL_H;
        }
        const rPocketY = Math.min(radius, (pocketMaxY - pocketMinY) * 0.48);
        if (pos.y < pocketMinY + rPocketY) {
          pos.y = pocketMinY + rPocketY;
          if (vel.y < 0) {
            const approachY = -vel.y;
            hitSpeed = Math.max(hitSpeed, approachY);
            if (isBall && approachY < 1.8) vel.y = 0;
            else vel.y *= -gr;
          }
          _hitNormalOut.set(0, 1, 0);
          hasHitNormal = true;
        }
        if (pos.y > pocketMaxY - rPocketY) {
          pos.y = pocketMaxY - rPocketY;
          if (vel.y > 0) vel.y *= -gr;
          _hitNormalOut.set(0, -1, 0);
          hasHitNormal = true;
        }
        if (pos.x < -this.arena.GOAL_HALF_W + rPocketX) {
          pos.x = -this.arena.GOAL_HALF_W + rPocketX;
          if (vel.x < 0) {
            hitSpeed = Math.max(hitSpeed, -vel.x);
            vel.x *= -gr;
          }
          _hitNormalOut.set(1, 0, 0);
          hasHitNormal = true;
        }
        if (pos.x > this.arena.GOAL_HALF_W - rPocketX) {
          pos.x = this.arena.GOAL_HALF_W - rPocketX;
          if (vel.x > 0) {
            hitSpeed = Math.max(hitSpeed, vel.x);
            vel.x *= -gr;
          }
          _hitNormalOut.set(-1, 0, 0);
          hasHitNormal = true;
        }
        if (Math.abs(pos.z) > maxZ) {
          const pSgn = Math.sign(pos.z);
          pos.z = pSgn * maxZ;
          if (Math.sign(vel.z) === pSgn) {
            hitSpeed = Math.max(hitSpeed, Math.abs(vel.z));
            vel.z *= -gr;
          }
          _hitNormalOut.set(0, 0, -pSgn);
          hasHitNormal = true;
        }
        if (
          open.pct > 0 &&
          Math.abs(pos.z) < hl + radius &&
          (Math.abs(pos.x) >= open.halfW || pos.y >= open.height)
        ) {
          const sgn = Math.sign(pos.z || 1);
          if (Math.abs(pos.z) < hl + radius * 0.5) {
            pos.z = sgn * (hl - safeWallR);
            if (Math.sign(vel.z) === sgn) vel.z *= -restitution;
          } else {
            pos.z = sgn * (hl + radius);
            if (Math.sign(vel.z) !== sgn) vel.z *= -gr;
          }
        }
        return { hitNormal: hasHitNormal ? _hitNormalOut : null, hitSpeed };
      }
    }

    const bx = hw - cr;
    const bz = hl - cr;
    const qx = Math.abs(pos.x) - bx;
    const qz = Math.abs(pos.z) - bz;
    const outX = Math.max(qx, 0);
    const outZ = Math.max(qz, 0);
    const outLen = Math.hypot(outX, outZ);
    const sdfXZ = outLen + Math.min(Math.max(qx, qz), 0) - cr;

    let nx = 0;
    let nz = 0;
    if (outLen > 1e-5) {
      nx = -(Math.sign(pos.x) * outX) / outLen;
      nz = -(Math.sign(pos.z) * outZ) / outLen;
    } else if (qx > qz) {
      nx = -Math.sign(pos.x || 1);
    } else {
      nz = -Math.sign(pos.z || 1);
    }

    let rampR = rr;
    if (!isHoop && Math.abs(pos.x) < this.arena.GOAL_HALF_W + rr && qz > qx) {
      rampR = rr * Math.max(0, (Math.abs(pos.x) - this.arena.GOAL_HALF_W) / rr);
    }
    if (rampR > 0 && sdfXZ > -rampR && pos.y < rr) {
      const dWall = sdfXZ + rampR;
      const dFloor = rr - pos.y;
      const dArc = Math.hypot(dWall, dFloor);
      const maxD = rr - safeWallR;
      if (dArc > maxD && dArc > 1e-5) {
        const overlap = dArc - maxD;
        _n.set(nx * (dWall / dArc), dFloor / dArc, nz * (dWall / dArc)).normalize();
        pos.addScaledVector(_n, overlap);
        const vn = vel.dot(_n);
        if (vn < 0) {
          hitSpeed = -vn;
          vel.addScaledVector(_n, -(1 + restitution) * vn);
        }
        _hitNormalOut.copy(_n);
        hasHitNormal = true;
      }
    }

    if (pos.y < safeWallR) {
      pos.y = safeWallR;
      if (vel.y < 0) {
        const approachY = -vel.y;
        hitSpeed = Math.max(hitSpeed, approachY);
        if (isBall && !isGoalRoll && approachY < 1.8) {
          vel.y = 0;
        } else {
          vel.y *= -restitution;
        }
      }
      _hitNormalOut.set(0, 1, 0);
      hasHitNormal = true;
    } else if (pos.y > h - safeWallR) {
      pos.y = Math.max(safeWallR, h - safeWallR);
      if (vel.y > 0) {
        hitSpeed = vel.y;
        vel.y *= -restitution;
      }
      _hitNormalOut.set(0, -1, 0);
      hasHitNormal = true;
    }

    const inGoalOpeningY =
      this.arenaMode === 'tower'
        ? this.isTowerOpenY(pos.y)
        : pos.y < this.getEffectiveGoalOpen(pos.z >= 0 ? 'blue' : 'orange').height;
    const inGoalOpening =
      !isHoop &&
      Math.abs(pos.x) < this.getEffectiveGoalOpen(pos.z >= 0 ? 'blue' : 'orange').halfW &&
      inGoalOpeningY &&
      Math.abs(pos.z) > hl - rr &&
      Math.abs(pos.z) <= hl + this.arena.GOAL_DEPTH;
    if (!inGoalOpening && sdfXZ > -safeWallR) {
      _n.set(nx, 0, nz);
      pos.addScaledVector(_n, sdfXZ + safeWallR);
      const vn = vel.dot(_n);
      if (vn < 0) {
        hitSpeed = Math.max(hitSpeed, -vn);
        vel.addScaledVector(_n, -(1 + restitution) * vn);
      }
      if (!hasHitNormal) {
        _hitNormalOut.copy(_n);
        hasHitNormal = true;
      }
    }

    return { hitNormal: hasHitNormal ? _hitNormalOut : null, hitSpeed };
  }

  private enforceBallInArenaBounds(): void {
    if (isSportsMode(this.arenaMode) || isBatSport(this.arenaMode)) {
      this.resolveArenaCollision(this.ball.pos, this.ball.vel, this.ball.radius, 0.65, false, true);
      return;
    }
    const pos = this.ball.pos;
    const vel = this.ball.vel;
    const r = this.ball.radius;
    const hw = this.arena.HALF_W;
    const hl = this.arena.HALF_L;
    const h = this.arena.HEIGHT;
    const cr = this.arena.CORNER_R;

    if (
      !Number.isFinite(pos.x) ||
      !Number.isFinite(pos.y) ||
      !Number.isFinite(pos.z) ||
      !Number.isFinite(vel.x) ||
      !Number.isFinite(vel.y) ||
      !Number.isFinite(vel.z)
    ) {
      pos.set(0, Math.max(r, 5), 0);
      vel.set(0, 0, 0);
      return;
    }

    const isHoop = this.isHoopMode();
    const safeWallR = Math.min(r, hw - cr - 0.5, h * 0.48);
    const goalKey: TeamId = pos.z >= 0 ? 'blue' : 'orange';
    const open = this.getEffectiveGoalOpen(goalKey);
    const inPocketX = !isHoop && Math.abs(pos.x) < this.arena.GOAL_HALF_W;
    const inPocketY =
      !isHoop && (this.arenaMode === 'tower' ? this.isTowerOpenY(pos.y) : pos.y < this.arena.GOAL_H);
    const deepTowerPocket =
      this.arenaMode === 'tower' &&
      inPocketX &&
      !inPocketY &&
      Math.abs(pos.z) >= hl + r * 0.5;

    if (((inPocketX && inPocketY) || deepTowerPocket) && Math.abs(pos.z) >= hl) {
      const rPocketX = Math.min(r, this.arena.GOAL_HALF_W - 0.5);
      let pocketMinY = 0;
      let pocketMaxY = this.arena.GOAL_H;
      if (this.arenaMode === 'tower') {
        const tierIdx = Math.min(
          TOWER_FLOORS - 1,
          Math.max(
            0,
            deepTowerPocket
              ? Math.round((pos.y - TOWER_GOAL_H * 0.5) / TOWER_TIER_STEP)
              : Math.floor(pos.y / TOWER_TIER_STEP),
          ),
        );
        pocketMinY = tierIdx * TOWER_TIER_STEP;
        pocketMaxY = pocketMinY + TOWER_GOAL_H;
      }
      const rPocketY = Math.min(r, (pocketMaxY - pocketMinY) * 0.48);
      const maxZ =
        hl + Math.max(this.arena.GOAL_DEPTH, rPocketX + 2) - Math.min(r, this.arena.GOAL_DEPTH * 0.45);
      pos.x = THREE.MathUtils.clamp(
        pos.x,
        -this.arena.GOAL_HALF_W + rPocketX,
        this.arena.GOAL_HALF_W - rPocketX,
      );
      pos.y = THREE.MathUtils.clamp(pos.y, pocketMinY + rPocketY, pocketMaxY - rPocketY);
      if (Math.abs(pos.z) > maxZ) {
        const sgn = Math.sign(pos.z);
        pos.z = sgn * maxZ;
        if (Math.sign(vel.z) === sgn) vel.z *= -0.5;
      }
      return;
    }

    pos.y = THREE.MathUtils.clamp(pos.y, safeWallR, Math.max(safeWallR, h - safeWallR));

    const bx = hw - cr;
    const bz = hl - cr;
    const qx = Math.abs(pos.x) - bx;
    const qz = Math.abs(pos.z) - bz;
    const outX = Math.max(qx, 0);
    const outZ = Math.max(qz, 0);
    const outLen = Math.hypot(outX, outZ);
    const sdfXZ = outLen + Math.min(Math.max(qx, qz), 0) - cr;

    const inGoalOpeningY =
      this.arenaMode === 'tower' ? this.isTowerOpenY(pos.y) : pos.y < open.height;
    const enteringOpenMouth =
      !isHoop &&
      Math.abs(pos.x) < open.halfW &&
      inGoalOpeningY &&
      Math.abs(pos.z) > hl - this.arena.RAMP_R &&
      Math.abs(pos.z) <= hl + this.arena.GOAL_DEPTH;

    if (!enteringOpenMouth && sdfXZ > -safeWallR) {
      let nx = 0;
      let nz = 0;
      if (outLen > 1e-5) {
        nx = -(Math.sign(pos.x) * outX) / outLen;
        nz = -(Math.sign(pos.z) * outZ) / outLen;
      } else if (qx > qz) {
        nx = -Math.sign(pos.x || 1);
      } else {
        nz = -Math.sign(pos.z || 1);
      }
      _n.set(nx, 0, nz);
      pos.addScaledVector(_n, sdfXZ + safeWallR);
      const vn = vel.dot(_n);
      if (vn < 0) vel.addScaledVector(_n, -1.5 * vn);
    }

    pos.x = THREE.MathUtils.clamp(pos.x, -(hw - safeWallR), hw - safeWallR);
    if (!enteringOpenMouth) {
      pos.z = THREE.MathUtils.clamp(pos.z, -(hl - safeWallR), hl - safeWallR);
    } else {
      pos.z = THREE.MathUtils.clamp(
        pos.z,
        -(hl + this.arena.GOAL_DEPTH),
        hl + this.arena.GOAL_DEPTH,
      );
    }
  }

  private getPlayerInput(): CarInput {
    const throttle =
      (this.keys['KeyW'] || this.keys['ArrowUp'] ? 1 : 0) -
      (this.keys['KeyS'] || this.keys['ArrowDown'] ? 1 : 0);
    const steer =
      (this.keys['KeyA'] || this.keys['ArrowLeft'] ? 1 : 0) -
      (this.keys['KeyD'] || this.keys['ArrowRight'] ? 1 : 0);
    const jump = this.jumpBuffered || !!this.keys['KeyK'];
    this.jumpBuffered = false;
    return {
      throttle,
      steer,
      boost: !!this.keys['KeyJ'],
      drift: !!(this.keys['ShiftLeft'] || this.keys['ShiftRight'] || this.keys['Space']),
      jump,
    };
  }

  private rebuildCarSpatialGrid(): void {
    const count = this.cars.length;
    if (count > 15000 && this.simFrameCounter > 1 && (this.simFrameCounter & 1) === 1) {
      return;
    }
    if (this.gridNext.length < count) {
      this.gridNext = new Int32Array(count);
    }
    this.gridHead.fill(-1);
    const baseCell = count > 400 ? 4.5 : 12;
    const cellSize = Math.max(baseCell, Math.max(this.arena.HALF_W / 21, this.arena.HALF_L / 29));
    const invCell = 1 / cellSize;
    this.carGridInvCell = invCell;
    const cols = this.gridCols;
    const maxCol = cols - 1;
    const maxRow = this.gridRows - 1;
    const cars = this.cars;
    const head = this.gridHead;
    const next = this.gridNext;
    for (let i = 0; i < count; i++) {
      const p = cars[i].pos;
      let cx = Math.floor(p.x * invCell) + 24;
      let cz = Math.floor(p.z * invCell) + 32;
      if (cx < 0) cx = 0;
      else if (cx > maxCol) cx = maxCol;
      if (cz < 0) cz = 0;
      else if (cz > maxRow) cz = maxRow;
      const cell = cz * cols + cx;
      next[i] = head[cell];
      head[cell] = i;
    }
  }

  private precomputeTactics(): void {
    const isTower = this.isTowerLikeMode();
    const minX = -this.arena.HALF_W + this.ball.radius + 1;
    const maxX = this.arena.HALF_W - this.ball.radius - 1;
    const minZ = -this.arena.HALF_L + 2;
    const maxZ = this.arena.HALF_L - 2;
    const maxY = this.arena.HEIGHT - this.ball.radius - 1;
    const stepDt = 0.14;
    const simSteps = 12;

    this.aiPredBall.copy(this.ball.pos);
    this.aiPredVel.copy(this.ball.vel);
    this.aiIncomingGoalX.blue = null;
    this.aiIncomingGoalX.orange = null;
    this.aiIncomingGoalY.blue = 2;
    this.aiIncomingGoalY.orange = 2;

    // 1. Predict 3D ball trajectory + detect incoming goal threats once per frame
    _v2.copy(this.ball.pos);
    _v3.copy(this.ball.vel);
    let capturedPred = false;
    for (let s = 1; s <= simSteps; s++) {
      const prevZ = _v2.z;
      _v3.y -= (this.mysteryMatch?.gravity ?? 17.5) * stepDt;
      _v2.addScaledVector(_v3, stepDt);
      if (_v2.y < this.ball.radius) {
        _v2.y = this.ball.radius + (this.ball.radius - _v2.y) * 0.72;
        if (_v3.y < 0) _v3.y = -_v3.y * 0.78;
      } else if (_v2.y > maxY) {
        _v2.y = maxY;
        if (_v3.y > 0) _v3.y *= -0.75;
      }
      if (_v2.x < minX || _v2.x > maxX) {
        _v2.x = THREE.MathUtils.clamp(_v2.x, minX, maxX);
        _v3.x *= -0.8;
      }
      // Check if trajectory threatens Blue (+Z) or Orange (-Z) goal crease
      const blueLine = this.arena.HALF_L - 10;
      const orangeLine = -this.arena.HALF_L + 10;
      if (this.aiIncomingGoalX.blue === null && _v3.z > 4 && (_v2.z >= blueLine || prevZ >= blueLine)) {
        if (Math.abs(_v2.x) < this.arena.GOAL_HALF_W + 14) {
          this.aiIncomingGoalX.blue = THREE.MathUtils.clamp(
            _v2.x,
            -this.arena.GOAL_HALF_W + 3,
            this.arena.GOAL_HALF_W - 3,
          );
          this.aiIncomingGoalY.blue = _v2.y;
        }
      }
      if (
        this.aiIncomingGoalX.orange === null &&
        _v3.z < -4 &&
        (_v2.z <= orangeLine || prevZ <= orangeLine)
      ) {
        if (Math.abs(_v2.x) < this.arena.GOAL_HALF_W + 14) {
          this.aiIncomingGoalX.orange = THREE.MathUtils.clamp(
            _v2.x,
            -this.arena.GOAL_HALF_W + 3,
            this.arena.GOAL_HALF_W - 3,
          );
          this.aiIncomingGoalY.orange = _v2.y;
        }
      }

      if (_v2.z < minZ || _v2.z > maxZ) {
        _v2.z = THREE.MathUtils.clamp(_v2.z, minZ, maxZ);
        _v3.z *= -0.8;
      }
      if (!capturedPred && s === (isTower ? 5 : 4)) {
        this.aiPredBall.copy(_v2);
        this.aiPredVel.copy(_v3);
        capturedPred = true;
      }
    }
    if (!capturedPred) {
      this.aiPredBall.copy(_v2);
      this.aiPredVel.copy(_v3);
    }

    // Throttle role assignments when hundreds to 70,000 cars are active
    this.tacticsFrameCounter++;
    const carCount = this.cars.length;
    const roleStep =
      carCount > 15000 ? 36 : carCount > 4000 ? 24 : carCount > 1500 ? 12 : carCount > 500 ? 6 : 1;
    if (roleStep > 1 && this.tacticsFrameCounter > 1 && this.tacticsFrameCounter % roleStep !== 1) {
      return;
    }

    // O(N) zero-sort tactical pass for large swarms (200..20,000 cars)
    if (carCount > 200) {
      const px = this.aiPredBall.x;
      const py = this.aiPredBall.y;
      const pz = this.aiPredBall.z;
      const halfTeam = Math.max(1, carCount >> 1);
      const keeperTotal = Math.max(1, Math.round(halfTeam * 0.08));
      const sweeperTotal = Math.max(1, Math.round(halfTeam * 0.16));
      const wingTotal = Math.max(1, Math.round(halfTeam * 0.12));
      const midTotal = Math.max(1, Math.round(halfTeam * 0.11));
      const finisherTotal = Math.max(1, Math.round(halfTeam * 0.18));

      let bBest0: CarState | null = null;
      let bBest1: CarState | null = null;
      let bBest2: CarState | null = null;
      let bS0 = Infinity;
      let bS1 = Infinity;
      let bS2 = Infinity;

      let oBest0: CarState | null = null;
      let oBest1: CarState | null = null;
      let oBest2: CarState | null = null;
      let oS0 = Infinity;
      let oS1 = Infinity;
      let oS2 = Infinity;

      let bIdx = 0;
      let oIdx = 0;
      for (let i = 0; i < carCount; i++) {
        const c = this.cars[i];
        if (c.isPlayer) continue;
        const isBlue = c.team === 'blue';
        const tIdx = isBlue ? bIdx++ : oIdx++;
        const band = tIdx % 100;
        const cycle = (tIdx / 100) | 0;
        if (band < 8) {
          c.aiRole = 'keeper';
          c.aiSlotIndex = cycle * 8 + band;
          c.aiRoleTotal = keeperTotal;
        } else if (band < 24) {
          c.aiRole = 'sweeper';
          c.aiSlotIndex = cycle * 16 + (band - 8);
          c.aiRoleTotal = sweeperTotal;
        } else if (band < 36) {
          c.aiRole = 'wing_left';
          c.aiSlotIndex = cycle * 12 + (band - 24);
          c.aiRoleTotal = wingTotal;
        } else if (band < 48) {
          c.aiRole = 'wing_right';
          c.aiSlotIndex = cycle * 12 + (band - 36);
          c.aiRoleTotal = wingTotal;
        } else if (band < 59) {
          c.aiRole = 'mid_left';
          c.aiSlotIndex = cycle * 11 + (band - 48);
          c.aiRoleTotal = midTotal;
        } else if (band < 70) {
          c.aiRole = 'mid_center';
          c.aiSlotIndex = cycle * 11 + (band - 59);
          c.aiRoleTotal = midTotal;
        } else if (band < 82) {
          c.aiRole = 'mid_right';
          c.aiSlotIndex = cycle * 12 + (band - 70);
          c.aiRoleTotal = midTotal;
        } else {
          c.aiRole = 'finisher';
          c.aiSlotIndex = cycle * 18 + (band - 82);
          c.aiRoleTotal = finisherTotal;
        }
        c.aiChallengeBall = false;

        const dx = c.pos.x - px;
        const dy = c.pos.y - py;
        const dz = c.pos.z - pz;
        const attackSign = isBlue ? -1 : 1;
        const score = dx * dx + dy * dy + dz * dz + (dz * attackSign > 4 ? 676 : 0);
        if (isBlue) {
          if (score < bS0) {
            bS2 = bS1; bBest2 = bBest1;
            bS1 = bS0; bBest1 = bBest0;
            bS0 = score; bBest0 = c;
          } else if (score < bS1) {
            bS2 = bS1; bBest2 = bBest1;
            bS1 = score; bBest1 = c;
          } else if (score < bS2) {
            bS2 = score; bBest2 = c;
          }
        } else {
          if (score < oS0) {
            oS2 = oS1; oBest2 = oBest1;
            oS1 = oS0; oBest1 = oBest0;
            oS0 = score; oBest0 = c;
          } else if (score < oS1) {
            oS2 = oS1; oBest2 = oBest1;
            oS1 = score; oBest1 = c;
          } else if (score < oS2) {
            oS2 = score; oBest2 = c;
          }
        }
      }

      const markStriker = (c: CarState | null, slot: number) => {
        if (!c) return;
        c.aiRole = 'striker';
        c.aiSlotIndex = slot;
        c.aiRoleTotal = 3;
        c.aiChallengeBall = true;
      };
      markStriker(bBest0, 0);
      markStriker(bBest1, 1);
      markStriker(bBest2, 2);
      markStriker(oBest0, 0);
      markStriker(oBest1, 1);
      markStriker(oBest2, 2);
      return;
    }

    // 2. Assign coordinated roles per team (stored directly on CarState, zero Map lookups)
    const fillPool = (bots: CarState[]) => {
      this.rolePoolBuf.length = 0;
      for (let i = 0; i < bots.length; i++) {
        if (!this.assignedCarsBuf.has(bots[i])) this.rolePoolBuf.push(bots[i]);
      }
    };
    const setOrder = (
      car: CarState,
      role: AiRole,
      slotIndex: number,
      roleTotal: number,
      challengeBall: boolean,
    ) => {
      car.aiRole = role;
      car.aiSlotIndex = slotIndex;
      car.aiRoleTotal = roleTotal;
      car.aiChallengeBall = challengeBall;
    };

    for (let ti = 0; ti < 2; ti++) {
      const team: TeamId = ti === 0 ? 'blue' : 'orange';
      const attackSign = team === 'blue' ? -1 : 1;
      const ownZ = -attackSign * this.arena.HALF_L;
      const bots = this.botsBuf;
      bots.length = 0;
      let totalOnTeam = 0;
      for (let i = 0; i < this.cars.length; i++) {
        const c = this.cars[i];
        if (c.team === team) {
          totalOnTeam++;
          if (!c.isPlayer) bots.push(c);
        }
      }
      const n = bots.length;
      if (n === 0) continue;

      // In a 2-player squad with one human and one bot, the bot must actively support
      // the attack instead of being assigned a permanent goalkeeper role.
      if (totalOnTeam === 2 && n === 1) {
        setOrder(bots[0], 'striker', 0, 1, true);
        continue;
      }

      if (totalOnTeam === 1) {
        setOrder(bots[0], 'striker', 0, 1, true);
        continue;
      }

      // Compute role quotas tailored to team size
      let keeperQ = 1;
      let sweeperQ = 0;
      let midQ = 0;
      let wingQ = 0;
      if (totalOnTeam === 2) {
        keeperQ = 1;
      } else if (totalOnTeam === 3) {
        keeperQ = 1;
        midQ = 1;
      } else if (totalOnTeam === 4) {
        keeperQ = 1;
        sweeperQ = 1;
        wingQ = 1;
      } else if (totalOnTeam === 5) {
        keeperQ = 1;
        sweeperQ = 1;
        wingQ = 2;
      } else {
        keeperQ = totalOnTeam <= 10 ? 2 : Math.min(8, Math.max(2, Math.round(n * 0.08)));
        sweeperQ = Math.max(1, Math.round(n * 0.16));
        midQ = Math.max(2, Math.round(n * 0.34));
        wingQ = Math.max(2, Math.round(n * 0.24));
      }
      const reserveAtk = totalOnTeam === 2 && team === 'blue' ? 0 : 1;
      keeperQ = Math.min(keeperQ, Math.max(1, n - reserveAtk));
      const remAfterK = Math.max(0, n - keeperQ - reserveAtk);
      sweeperQ = Math.min(sweeperQ, remAfterK);
      const remAfterS = Math.max(0, remAfterK - sweeperQ);
      midQ = Math.min(midQ, remAfterS);
      const remAfterM = Math.max(0, remAfterS - midQ);
      wingQ = Math.min(wingQ, remAfterM);

      this.assignedCarsBuf.clear();

      // A. Pick Goalkeepers: bots closest to own goal mouth & centered
      fillPool(bots);
      this.rolePoolBuf.sort((a, b) => {
        const da = Math.abs(a.pos.z - ownZ) + Math.abs(a.pos.x) * 0.45;
        const db = Math.abs(b.pos.z - ownZ) + Math.abs(b.pos.x) * 0.45;
        return da - db;
      });
      this.rolePoolBuf.length = Math.min(keeperQ, this.rolePoolBuf.length);
      this.rolePoolBuf.sort((a, b) => a.pos.x - b.pos.x);
      for (let idx = 0; idx < this.rolePoolBuf.length; idx++) {
        const c = this.rolePoolBuf[idx];
        this.assignedCarsBuf.add(c);
        setOrder(c, 'keeper', idx, keeperQ, false);
      }

      // B. Pick Sweepers: next deepest defenders
      if (sweeperQ > 0 && this.assignedCarsBuf.size < n) {
        fillPool(bots);
        this.rolePoolBuf.sort((a, b) => Math.abs(a.pos.z - ownZ) - Math.abs(b.pos.z - ownZ));
        this.rolePoolBuf.length = Math.min(sweeperQ, this.rolePoolBuf.length);
        this.rolePoolBuf.sort((a, b) => a.pos.x - b.pos.x);
        for (let idx = 0; idx < this.rolePoolBuf.length; idx++) {
          const c = this.rolePoolBuf[idx];
          this.assignedCarsBuf.add(c);
          setOrder(c, 'sweeper', idx, sweeperQ, false);
        }
      }

      // C. Pick Strikers + Finishers: bots best positioned to strike the ball
      const remUnassigned = n - this.assignedCarsBuf.size;
      const strikerTotal = Math.max(0, remUnassigned - midQ - wingQ);
      if (strikerTotal > 0) {
        fillPool(bots);
        this.rolePoolBuf.sort((a, b) => {
          const sa =
            a.pos.distanceTo(this.aiPredBall) +
            ((a.pos.z - this.aiPredBall.z) * attackSign > 4 ? 26 : 0);
          const sb =
            b.pos.distanceTo(this.aiPredBall) +
            ((b.pos.z - this.aiPredBall.z) * attackSign > 4 ? 26 : 0);
          return sa - sb;
        });
        const activeChallengers = totalOnTeam <= 3 ? 1 : totalOnTeam <= 10 ? 2 : 3;
        const limit = Math.min(strikerTotal, this.rolePoolBuf.length);
        for (let idx = 0; idx < limit; idx++) {
          const c = this.rolePoolBuf[idx];
          this.assignedCarsBuf.add(c);
          const isChallenger = idx < activeChallengers;
          setOrder(
            c,
            isChallenger ? 'striker' : 'finisher',
            isChallenger ? idx : idx - activeChallengers,
            isChallenger
              ? Math.min(activeChallengers, limit)
              : Math.max(1, limit - activeChallengers),
            isChallenger,
          );
        }
      }

      // D. Pick Wingers: split left/right flanks by current X
      if (wingQ > 0 && this.assignedCarsBuf.size < n) {
        fillPool(bots);
        this.rolePoolBuf.sort((a, b) => Math.abs(b.pos.x) - Math.abs(a.pos.x));
        this.rolePoolBuf.length = Math.min(wingQ, this.rolePoolBuf.length);
        this.rolePoolBuf.sort((a, b) => a.pos.x - b.pos.x);
        const leftCount = Math.ceil(this.rolePoolBuf.length / 2);
        for (let idx = 0; idx < this.rolePoolBuf.length; idx++) {
          const c = this.rolePoolBuf[idx];
          this.assignedCarsBuf.add(c);
          const isLeft = idx < leftCount;
          setOrder(
            c,
            isLeft ? 'wing_left' : 'wing_right',
            isLeft ? idx : idx - leftCount,
            isLeft ? leftCount : Math.max(1, this.rolePoolBuf.length - leftCount),
            false,
          );
        }
      }

      // E. Remaining bots fill structured Midfield Left / Center / Right lanes
      fillPool(bots);
      this.rolePoolBuf.sort((a, b) => a.pos.x - b.pos.x);
      const midPerLane = Math.max(1, Math.ceil(this.rolePoolBuf.length / 3));
      for (let idx = 0; idx < this.rolePoolBuf.length; idx++) {
        const lane = idx % 3;
        const role: AiRole = lane === 0 ? 'mid_left' : lane === 1 ? 'mid_center' : 'mid_right';
        setOrder(this.rolePoolBuf[idx], role, Math.floor(idx / 3), midPerLane, false);
      }
    }
  }

  private getPrivateMatchBallTarget(carIndex: number): { pos: THREE.Vector3; vel: THREE.Vector3; radius: number } | null {
    if (!this.privateMatchSettings?.enabled || this.privateMatchSettings.ballCount <= 1) return null;
    const extras = this.privateExtraBalls?.slice(0, this.privateMatchSettings.ballCount - 1).filter((ball) => !ball.scored) ?? [];
    const slot = carIndex % (extras.length + 1);
    return slot === 0 ? this.ball : extras[slot - 1] ?? this.ball;
  }

  private getAIInput(car: CarState): CarInput {
    if (this.arenaMode === 'pinch_challenge' && !car.isPlayer) {
      if (this.pinchAttemptActive || this.pinchResetTimer > 0) return IDLE_CAR_INPUT;
      return driveToTarget(car, this.ball.pos.x, this.ball.pos.z, false, 64);
    }
    // Time-slice AI steering decisions in massive swarm modes (4x–16x less AI CPU)
    const carCount = this.cars.length;
    if (carCount > 300 && car.aiInputReady) {
      const aiStep = car.aiChallengeBall
        ? carCount > 4000
          ? 2
          : 1
        : carCount > 8000
          ? 16
          : carCount > 1000
            ? 8
            : 4;
      if (aiStep > 1 && (car.idx & (aiStep - 1)) !== (this.simFrameCounter & (aiStep - 1))) {
        return car.lastInput;
      }
    }

    const isTower = this.isTowerLikeMode();
    const isHoop = this.isHoopMode();
    const hoopCfg = isHoop ? this.getHoopConfig() : null;
    const attackSign = car.team === 'blue' ? -1 : 1; // blue attacks -Z, orange attacks +Z
    const targetZ = attackSign * (hoopCfg ? hoopCfg.rimZAbs : this.arena.HALF_L + 4);
    const ownZ = -attackSign * (hoopCfg ? hoopCfg.rimZAbs - 12 : this.arena.HALF_L);

    // Use precomputed frame ball prediction (or compute locally if called standalone)
    _pred.copy(this.aiPredBall);
    const difficulty = difficultyProfile(this.aiDifficulty);
    if (car.aiChallengeBall && !(this.privateMatchSettings?.enabled && this.privateMatchSettings.ballCount > 1)) {
      predictAiIntercept(
        this.aiPredBall,
        this.aiPredVel,
        car.pos,
        car.vel.length(),
        this.mysteryMatch?.gravity ?? 17.5,
        difficulty.anticipation,
        {
          minX: -this.arena.HALF_W + this.ball.radius + 1,
          maxX: this.arena.HALF_W - this.ball.radius - 1,
          minY: this.ball.radius,
          maxY: this.arena.HEIGHT - this.ball.radius - 1,
          minZ: -this.arena.HALF_L + 2,
          maxZ: this.arena.HALF_L - 2,
        },
        _pred,
      );
    }
    _pred.x += difficultyAimError(difficulty, car.idx, this.playElapsed || 0);
    _pred.z += difficultyAimError(difficulty, car.idx + 5, this.playElapsed || 0);
    const aiRole = car.aiRole;
    const aiSlotIndex = car.aiSlotIndex;
    const aiRoleTotal = car.aiRoleTotal;

    // Shot target inside opponent goal or elevated above basketball hoop rim
    const distToHoopXZ = Math.hypot(_pred.x, targetZ - _pred.z);
    const hoopArcLift = isHoop ? Math.min(18, 3.5 + distToHoopXZ * 0.14) : 0;
    const targetY = isHoop
      ? this.arenaMode === 'hoops_tower'
        ? Math.min(
            this.arena.HEIGHT - 8,
            Math.floor(Math.max(_pred.y + 10, 16) / TOWER_TIER_STEP) * TOWER_TIER_STEP +
              HOOP_TOWER_BASE_Y +
              hoopArcLift,
          )
        : HOOP_RIM_Y + hoopArcLift
      : isTower
        ? Math.min(
            this.arena.HEIGHT - 8,
            Math.max(
              7,
              Math.floor(Math.max(_pred.y + 10, 12) / TOWER_TIER_STEP) * TOWER_TIER_STEP +
                TOWER_GOAL_H * 0.5,
            ),
          )
        : Math.min(this.arena.GOAL_H * 0.55, Math.max(2, _pred.y * 0.45 + 1.5));

    const mysteryAim = this.mysteryMatch?.aim(car.team);
    _toT.set(mysteryAim?.x ?? 0, targetY, mysteryAim?.z ?? targetZ).sub(_pred);
    if (_toT.lengthSq() > 1e-4) _toT.normalize();
    else _toT.set(0, isHoop ? 0.35 : 0, attackSign).normalize();

    const distToBall = car.pos.distanceTo(this.ball.pos);
    const distBallToOwnGoal = Math.hypot(_pred.x, _pred.z - ownZ);
    const ballMovingToOwnGoal = this.ball.vel.z * -attackSign > 4;
    const incomingX = this.aiIncomingGoalX[car.team];
    const incomingY = this.aiIncomingGoalY[car.team];
    let holdGuardPose = false;

    if (aiRole === 'keeper') {
      const spreadT = aiRoleTotal <= 1 ? 0 : (aiSlotIndex / (aiRoleTotal - 1)) * 2 - 1;
      const goalSpan = this.arena.GOAL_HALF_W * 0.72;
      const baseGuardX =
        incomingX !== null
          ? THREE.MathUtils.clamp(
              incomingX + spreadT * Math.min(10, goalSpan * 0.35),
              -goalSpan,
              goalSpan,
            )
          : THREE.MathUtils.clamp(
              _pred.x * 0.42 + spreadT * goalSpan * 0.65,
              -goalSpan,
              goalSpan,
            );
      const keeperZ = ownZ * (distBallToOwnGoal < 56 ? 0.92 : 0.86);
      const keeperY = isTower
        ? THREE.MathUtils.clamp(
            (incomingX !== null ? incomingY : _pred.y) * 0.88 + (aiSlotIndex % 3) * 14,
            1.05,
            this.arena.HEIGHT - 20,
          )
        : 1.05;

      const inSaveBox =
        Math.abs(_pred.z - ownZ) < 38 && Math.abs(_pred.x) < this.arena.GOAL_HALF_W + 18;
      // Commit early to slow or rolling attacks too; waiting until 32 units let shots walk past the keeper.
      const shouldClear =
        (inSaveBox && (ballMovingToOwnGoal || distToBall < 52)) ||
        (incomingX !== null && distBallToOwnGoal < 54 && Math.abs(car.pos.x - incomingX) < 18);

      if (shouldClear) {
        const clearDirX = _pred.x >= 0 ? 0.45 : -0.45;
        _toT.set(clearDirX, isTower ? 0.35 : 0.15, attackSign).normalize();
        _aim.copy(_pred).addScaledVector(_toT, -(this.ball.radius + 1.2));
      } else {
        _aim.set(baseGuardX, keeperY, keeperZ);
        if (!isTower && car.pos.distanceToSquared(_aim) < 30.25) {
          holdGuardPose = true;
        }
      }
    } else if (aiRole === 'sweeper') {
      const spreadT = aiRoleTotal <= 1 ? 0 : (aiSlotIndex / (aiRoleTotal - 1)) * 2 - 1;
      const backpostX =
        aiRoleTotal === 1
          ? THREE.MathUtils.clamp(-Math.sign(_pred.x || 1) * 14, -this.arena.HALF_W + 10, this.arena.HALF_W - 10)
          : spreadT * (this.arena.HALF_W * 0.58);
      const sweepZ = THREE.MathUtils.clamp(
        (_pred.z + ownZ) * 0.52 - attackSign * ((aiSlotIndex % 2) * 8),
        -this.arena.HALF_L + 16,
        this.arena.HALF_L - 16,
      );
      const sweepY = isTower ? THREE.MathUtils.clamp(_pred.y * 0.65, 1.05, this.arena.HEIGHT - 24) : 1.05;
      if (distToBall < 24 && (car.pos.z - _pred.z) * attackSign <= 4) {
        _aim.copy(_pred).addScaledVector(_toT, -(this.ball.radius + 1.35));
      } else {
        _aim.set(backpostX, sweepY, sweepZ);
      }
    } else if (aiRole === 'mid_left' || aiRole === 'mid_center' || aiRole === 'mid_right') {
      const laneBaseX =
        aiRole === 'mid_left'
          ? -this.arena.HALF_W * 0.48
          : aiRole === 'mid_right'
            ? this.arena.HALF_W * 0.48
            : 0;
      const jitterX = ((aiSlotIndex % 3) - 1) * 9;
      const depthRow = Math.min(4, Math.floor(aiSlotIndex / 3));
      const midZ = THREE.MathUtils.clamp(
        _pred.z - attackSign * (22 + depthRow * 12),
        -this.arena.HALF_L + 16,
        this.arena.HALF_L - 16,
      );
      const midY = isTower ? THREE.MathUtils.clamp(_pred.y * 0.72, 1.05, this.arena.HEIGHT - 24) : 1.05;
      if (distToBall < 18 && (car.pos.z - _pred.z) * attackSign <= 3) {
        _aim.copy(_pred).addScaledVector(_toT, -(this.ball.radius + 1.35));
      } else {
        _aim.set(
          THREE.MathUtils.clamp(laneBaseX + jitterX, -this.arena.HALF_W + 8, this.arena.HALF_W - 8),
          midY,
          midZ,
        );
      }
    } else if (aiRole === 'wing_left' || aiRole === 'wing_right') {
      const side = aiRole === 'wing_left' ? -1 : 1;
      const flankX = side * (this.arena.HALF_W * 0.56 - (aiSlotIndex % 3) * 8);
      const wingZ = THREE.MathUtils.clamp(
        _pred.z + attackSign * (10 + Math.floor(aiSlotIndex / 3) * 10),
        -this.arena.HALF_L + 14,
        this.arena.HALF_L - 14,
      );
      const wingY = isTower ? THREE.MathUtils.clamp(_pred.y * 0.8, 1.05, this.arena.HEIGHT - 20) : 1.05;
      if (distToBall < 20 && Math.sign(_pred.x || side) === side) {
        _aim.copy(_pred).addScaledVector(_toT, -(this.ball.radius + 1.35));
      } else {
        _aim.set(flankX, wingY, wingZ);
      }
    } else if (aiRole === 'finisher') {
      const spreadT = aiRoleTotal <= 1 ? 0 : (aiSlotIndex / (aiRoleTotal - 1)) * 2 - 1;
      const farSide = _pred.x >= 0 ? -1 : 1;
      const boxX = THREE.MathUtils.clamp(
        farSide * (this.arena.GOAL_HALF_W * 0.55) + spreadT * 18,
        -this.arena.HALF_W + 10,
        this.arena.HALF_W - 10,
      );
      const boxZ = THREE.MathUtils.clamp(
        attackSign * (this.arena.HALF_L * 0.56 - (aiSlotIndex % 3) * 10),
        -this.arena.HALF_L + 14,
        this.arena.HALF_L - 14,
      );
      const boxY = isTower ? THREE.MathUtils.clamp(_pred.y * 0.9, 1.05, this.arena.HEIGHT - 16) : 1.05;
      if (distToBall < 18) {
        _aim.copy(_pred).addScaledVector(_toT, -(this.ball.radius + 1.35));
      } else {
        _aim.set(boxX, boxY, boxZ);
      }
    } else {
      _c2b.subVectors(this.ball.pos, car.pos);
      const c2bLenSq = _c2b.lengthSq();
      const alignedShot =
        distToBall < this.ball.radius + 4.8 &&
        c2bLenSq > 1e-4 &&
        _c2b.dot(_toT) / Math.sqrt(c2bLenSq) > 0.35;
      if (alignedShot) {
        _aim.copy(this.ball.pos).addScaledVector(_toT, this.ball.radius + 3.5);
      } else {
        _aim.copy(_pred).addScaledVector(_toT, -(this.ball.radius + 1.35));
      }
      if (_pred.y < 14 && (car.pos.z - _pred.z) * attackSign > 3.5) {
        _aim.set(
          THREE.MathUtils.clamp(
            _pred.x + (car.pos.x >= _pred.x ? 11 : -11),
            -this.arena.HALF_W + 6,
            this.arena.HALF_W - 6,
          ),
          Math.max(1.05, _pred.y * 0.4),
          THREE.MathUtils.clamp(
            _pred.z - attackSign * 14,
            -this.arena.HALF_L + 6,
            this.arena.HALF_L - 6,
          ),
        );
      }
    }

    if (!car.isPlayer) {
      const target = this.getPrivateMatchBallTarget(car.idx);
      if (target && target !== this.ball) _aim.set(target.pos.x, Math.max(1.05, target.pos.y), target.pos.z);
    }

    if (mysteryAim && (car.aiChallengeBall || carCount <= 4 || distToBall < 24)) {
      if (this.mysteryMatch?.closedGoals && this.ball.lastTouchTeam === car.team && this.ball.pos.distanceTo(mysteryAim) < 12) {
        // Guard a captured ring rather than repeatedly smashing our own ball out.
        _aim.set(mysteryAim.x + (car.idx % 2 ? -18 : 18), 1.05, mysteryAim.z - attackSign * 15);
      } else _aim.copy(_pred).addScaledVector(_toT, -(this.ball.radius + 2.5));
    }

    // O(1) Local neighbor separation using flat Int32Array spatial grid so bots never clump
    if (carCount <= 8000 || car.aiChallengeBall || (car.idx & 1) === 0) {
      const invCell = this.carGridInvCell;
      let cx = Math.floor(car.pos.x * invCell) + 24;
      let cz = Math.floor(car.pos.z * invCell) + 32;
      if (cx < 0) cx = 0;
      else if (cx >= this.gridCols) cx = this.gridCols - 1;
      if (cz < 0) cz = 0;
      else if (cz >= this.gridRows) cz = this.gridRows - 1;

      const neighborCap = carCount > 4000 ? 3 : carCount > 400 ? 8 : 64;
      const head = this.gridHead;
      const next = this.gridNext;
      const cars = this.cars;
      const cols = this.gridCols;
      const rows = this.gridRows;
      let checked = 0;
      for (let ox = -1; ox <= 1 && checked < neighborCap; ox++) {
        const nx = cx + ox;
        if (nx < 0 || nx >= cols) continue;
        for (let oz = -1; oz <= 1 && checked < neighborCap; oz++) {
          const nz = cz + oz;
          if (nz < 0 || nz >= rows) continue;
          let bi = head[nz * cols + nx];
          while (bi !== -1 && checked < neighborCap) {
            const mate = cars[bi];
            bi = next[bi];
            if (mate === car) continue;
            checked++;
            const dSq = car.pos.distanceToSquared(mate.pos);
            const sepRangeSq =
              carCount > 400
                ? mate.team === car.team
                  ? 22
                  : 14
                : mate.team === car.team
                  ? 90
                  : 32;
            if (dSq > 0.01 && dSq < sepRangeSq) {
              _v0.subVectors(car.pos, mate.pos).normalize();
              const strength = mate.team === car.team ? 0.95 : 0.45;
              _aim.addScaledVector(_v0, (Math.sqrt(sepRangeSq) - Math.sqrt(dSq)) * strength);
            }
          }
        }
      }
    }

    _aim.x = THREE.MathUtils.clamp(_aim.x, -this.arena.HALF_W + 4, this.arena.HALF_W - 4);
    _aim.z = THREE.MathUtils.clamp(_aim.z, -this.arena.HALF_L + 4, this.arena.HALF_L - 4);
    _aim.y = THREE.MathUtils.clamp(_aim.y, 1.05, this.arena.HEIGHT - 4);

    // 3. Car basis vectors
    _fwd.set(0, 0, -1).applyQuaternion(car.quat).normalize();
    _up.set(0, 1, 0).applyQuaternion(car.quat).normalize();
    _rgt.set(1, 0, 0).applyQuaternion(car.quat).normalize();

    const dx = _aim.x - car.pos.x;
    const dz = _aim.z - car.pos.z;
    const distXZ = Math.hypot(dx, dz);
    const heightDiff = _aim.y - car.pos.y;
    const hasFuel = isTower || car.boost > 18;
    const wantAerial =
      !car.grounded ||
      (hasFuel &&
        _aim.y > this.ball.radius + 4.0 &&
        (isTower ? distXZ < 195 : _aim.y < 32 && distXZ < 58));

    const out = car.lastInput;
    car.aiInputReady = true;

    if (car.grounded) {
      if (holdGuardPose) {
        _v0.set(this.ball.pos.x - car.pos.x, 0, this.ball.pos.z - car.pos.z);
        if (_v0.lengthSq() > 1e-4) _v0.normalize();
        else _v0.set(0, 0, attackSign);
        _v1.set(_fwd.x, 0, _fwd.z).normalize();
        _v2.set(_rgt.x, 0, _rgt.z).normalize();
        const dotF = _v1.dot(_v0);
        const dotR = _v2.dot(_v0);
        const spd = car.vel.length();
        out.throttle = spd > 2.5 ? -Math.sign(car.vel.dot(_fwd)) * 0.35 : dotF < 0.7 ? 0.25 : 0;
        out.steer = dotF < 0.92 ? THREE.MathUtils.clamp(-dotR * 2.4, -1, 1) : 0;
        out.boost = false;
        out.drift = false;
        out.jump = false;
        return out;
      }

      _v0.set(dx, 0, dz);
      const lenXZ = _v0.length();
      if (lenXZ > 1e-4) _v0.divideScalar(lenXZ);
      else _v0.copy(_fwd);

      _v1.set(_fwd.x, 0, _fwd.z);
      if (_v1.lengthSq() > 1e-4) _v1.normalize();
      else _v1.set(0, 0, -1);

      _v2.set(_rgt.x, 0, _rgt.z);
      if (_v2.lengthSq() > 1e-4) _v2.normalize();
      else _v2.set(1, 0, 0);

      const dotF = _v1.dot(_v0);
      const dotR = _v2.dot(_v0);

      const launchAerial =
        wantAerial && dotF > (isTower ? 0.18 : 0.45) && (isTower || distXZ > 6);
      const lowBallShotJump =
        distToBall < this.ball.radius + (isHoop ? 7.5 : 7) &&
        (isHoop || this.ball.pos.y > this.ball.radius + 0.3) &&
        this.ball.pos.y < 14 &&
        dotF > 0.6;

      const forwardSpeed = car.vel.dot(_fwd);
      const aiTopSpeed = Math.min(66, 55 * difficulty.movement);
      const desiredSpeed = Math.min(aiTopSpeed, 18 + lenXZ * 1.2);
      out.throttle = dotF > -0.22
        ? THREE.MathUtils.clamp((desiredSpeed - forwardSpeed) / 12, -1, 1)
        : -1;
      out.steer = THREE.MathUtils.clamp(-dotR * 2.5, -1, 1);
      // When the target is exactly behind, dotR is zero: force a clean reverse-turn
      // instead of backing up in a straight line with no chance to face the play.
      if (dotF < -0.45 && lenXZ > 10 && Math.abs(dotR) < 0.18) {
        out.steer = car.idx % 2 ? -0.68 : 0.68;
      }
      const canBoostForRunup = lenXZ > 22 && dotF > 0.78 && forwardSpeed < aiTopSpeed * 0.82;
      out.boost = (isTower || car.boost > 8) && dotF > 0.72 && (canBoostForRunup || wantAerial);
      out.drift = Math.abs(dotR) > 0.68 && car.vel.lengthSq() > 400;
      out.jump = launchAerial || lowBallShotJump;
      return out;
    }

    // 4. Full 3D Airborne Flight + Intercept Controller
    const compSec = isTower ? 0.34 : 0.24;
    _toT.copy(_aim).sub(car.pos).addScaledVector(car.vel, -compSec);
    if (heightDiff > -2 || isTower) {
      _toT.y += isTower ? 11 : 13;
    }
    const dist3D = _toT.length();
    if (dist3D > 1e-4) _toT.divideScalar(dist3D);
    else _toT.copy(_fwd);

    const localFwd = _toT.dot(_fwd);
    const localUp = _toT.dot(_up);
    const localRight = _toT.dot(_rgt);

    const dodgeHit =
      distToBall < this.ball.radius + 6.5 &&
      car.jumpsLeft > 0 &&
      car.airTime > 0.07 &&
      car.airTime < 1.3 &&
      localFwd > 0.55 &&
      (!isTower || _aim.y < 24);
    const towerClimbJump =
      isTower &&
      car.jumpsLeft > 0 &&
      heightDiff > 10 &&
      car.airTime > 0.08 &&
      car.airTime < 0.8 &&
      car.vel.y < 36;

    if (dodgeHit) {
      out.throttle = 1;
      out.steer = THREE.MathUtils.clamp(-localRight * 1.5, -1, 1);
      out.boost = true;
      out.drift = false;
      out.jump = true;
      return out;
    }
    if (towerClimbJump) {
      out.throttle = 0;
      out.steer = 0;
      out.boost = true;
      out.drift = false;
      out.jump = true;
      return out;
    }

    let airThrottle = THREE.MathUtils.clamp(-localUp * 3.5, -1, 1);
    if (localFwd < -0.25 && Math.abs(localUp) < 0.25) {
      airThrottle = -1;
    }
    const airSteer = THREE.MathUtils.clamp(-localRight * 3.5, -1, 1);
    const fireBoost =
      (isTower || car.boost > 3) &&
      (localFwd > 0.22 || (isTower && heightDiff > 6 && _fwd.y > 0.08)) &&
      car.pos.distanceToSquared(_aim) > 6.25;

    out.throttle = airThrottle;
    out.steer = airSteer;
    out.boost = fireBoost;
    out.drift = false;
    out.jump = false;
    return out;
  }

  private getRocketSimWheelContact(car: CarState): { count: number; normal: THREE.Vector3 } {
    const rampRadius = this.arena.RAMP_R;
    const cornerRadius = this.arena.CORNER_R;
    const halfWidth = this.arena.HALF_W;
    const halfLength = this.arena.HALF_L;
    const rampHeightAt = (x: number, z: number): number => {
      if (rampRadius <= 0) return 0;
      const qx = Math.abs(x) - (halfWidth - cornerRadius);
      const qz = Math.abs(z) - (halfLength - cornerRadius);
      const sdf = Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - cornerRadius;
      const rampDistance = sdf + rampRadius;
      if (rampDistance <= 0) return 0;
      if (rampDistance >= rampRadius) return rampRadius;
      return rampRadius - Math.sqrt(rampRadius * rampRadius - rampDistance * rampDistance);
    };
    const wheelOffsets: ReadonlyArray<readonly [number, number, number]> = [
      [-1.32, -0.35, -1.45], [1.32, -0.35, -1.45],
      [-1.32, -0.35, 1.45], [1.32, -0.35, 1.45],
    ];
    const point = new THREE.Vector3();
    const terrainNormal = new THREE.Vector3();
    let contactCount = 0;
    let normalX = 0;
    let normalY = 0;
    let normalZ = 0;
    for (const [x, y, z] of wheelOffsets) {
      point.set(x, y, z).applyQuaternion(car.quat).add(car.pos);
      const floorY = rampHeightAt(point.x, point.z);
      // Cast each wheel down to the procedural floor/ramp; wheel radius is 0.58 UU-scaled game units.
      if (point.y - floorY > 0.78 || point.y - floorY < -0.35) continue;
      const delta = 0.08;
      const dx = (rampHeightAt(point.x + delta, point.z) - rampHeightAt(point.x - delta, point.z)) / (2 * delta);
      const dz = (rampHeightAt(point.x, point.z + delta) - rampHeightAt(point.x, point.z - delta)) / (2 * delta);
      terrainNormal.set(-dx, 1, -dz).normalize();
      normalX += terrainNormal.x;
      normalY += terrainNormal.y;
      normalZ += terrainNormal.z;
      contactCount++;
    }
    const normal = contactCount > 0
      ? new THREE.Vector3(normalX, normalY, normalZ).normalize()
      : new THREE.Vector3(0, 1, 0);
    return { count: contactCount, normal };
  }

  private usesRocketSimCarPhysics(): boolean {
    const coreModes: ArenaMode[] = ['normal', 'closing', 'giant', 'supergiant', 'pinch_challenge', 'hoops'];
    if (!coreModes.includes(this.arenaMode) || this.cars.length > 200 || this.isGocarMode()) return false;
    if (this.privateMatchSettings?.enabled && this.privateMatchSettings.mutations.length > 0) return false;
    return true;
  }

  private usesRocketSimBallPhysics(): boolean {
    const supportedModes: ArenaMode[] = ['normal', 'closing', 'giant', 'supergiant', 'pinch_challenge', 'hoops'];
    if (!supportedModes.includes(this.arenaMode)) return false;
    const physicsMutations: PrivateMutationId[] = [
      'zero_gravity', 'super_gravity', 'heavy_ball', 'feather_ball', 'moon_gravity',
      'sticky_ball', 'low_friction', 'soft_bounce', 'super_bounce', 'chaos_bounce',
      'turbo_kick', 'curveball',
    ];
    return !physicsMutations.some((mutation) => this.hasPrivateMutation(mutation));
  }

  private updateCar(
    car: CarState,
    input: CarInput,
    dt: number,
    posDt = dt,
    skipArenaCollision = false,
  ): void {
    if (!car.isPlayer && this.getDifficulty() !== 'normal') {
      input = tuneAiControls(input, difficultyProfile(this.aiDifficulty), car.idx, this.playElapsed || 0, this.difficultyInput);
    }
    if (!car.isPlayer && !this.isGocarMode()) {
      input = recoverAiMotion(car, input, dt, this.aiMovementInput);
    }
    const infBoost = this.hasInfBoostMode();
    const superFlight = this.hasSuperFlightMode();
    const isPinball = this.isPinballMode();
    if (infBoost) car.boost = 100;
    else if (isPinball) car.boost = Math.min(100, car.boost + 28 * dt);
    if (car.hitCooldown > 0) car.hitCooldown = Math.max(0, car.hitCooldown - dt);
    _fwd.set(0, 0, -1).applyQuaternion(car.quat).normalize();
    _up.set(0, 1, 0).applyQuaternion(car.quat).normalize();
    _rgt.set(1, 0, 0).applyQuaternion(car.quat).normalize();

    if (this.usesRocketSimCarPhysics()) {
      const wasGrounded = car.grounded;
      const forwardSpeedBefore = car.vel.dot(_fwd);
      const events = stepRocketSimCar(car, input, dt, infBoost);
      if (infBoost) car.boost = 100;
      if (car.isPlayer) {
        this.sound.setBoost(events.boosting, Math.min(1, car.vel.length() / 46));
        if (events.jumped) {
          this.sound.playJump(false);
          this.pushReplaySound(this.playElapsed, 'jump', 1, false);
        } else if (events.doubleJumped || events.dodged) {
          this.sound.playJump(true);
          this.pushReplaySound(this.playElapsed, 'jump', 1, true);
        }
        const wheelR = this.heroCarVisual?.wheelRadii[0] ?? 0.6;
        car.wheelSpin -= (forwardSpeedBefore * posDt) / Math.max(0.3, wheelR);
        const targetSteer = input.steer * 0.42;
        car.steerVisual = targetSteer;
      }
      if (events.boosting) {
        car.boostTick += dt;
        const flameInterval = car.isPlayer
          ? 0.025
          : this.cars.length > 15000 ? 4.5
            : this.cars.length > 4000 ? 2.6
              : this.cars.length > 800 ? 0.95
                : this.cars.length > 200 ? 0.45
                  : this.cars.length > 40 ? 0.14 : 0.04;
        if (car.boostTick > flameInterval) {
          car.boostTick = 0;
          _v0.copy(car.pos).addScaledVector(_fwd, -2.5).addScaledVector(_up, 0.25);
          this.spawnBoostFlame(_v0, _fwd, car.vel.length());
        }
      }

      if (!skipArenaCollision) {
        const col = this.resolveArenaCollision(car.pos, car.vel, 1.05, 0.12);
        _up.set(0, 1, 0).applyQuaternion(car.quat).normalize();
        const wheelContact = this.getRocketSimWheelContact(car);
        const collisionContact = !!col.hitNormal && col.hitNormal.dot(_up) > 0.65 && col.hitNormal.y >= 0.42;
        const grounded = wheelContact.count >= 2 || collisionContact;
        car.grounded = grounded && car.vel.dot(wheelContact.normal) <= 1.5;
        if (car.grounded) car.groundNormal.copy(wheelContact.count >= 2 ? wheelContact.normal : col.hitNormal!);
        else car.groundNormal.set(0, 1, 0);
        if (!wasGrounded && car.grounded) resetRocketSimFlipOnLanding(car);
      }
      if (!infBoost && (car.isPlayer || this.cars.length <= 200)) {
        for (const pad of this.boostPads) {
          if (pad.cooldown > 0 || car.boost >= 100) continue;
          if (car.pos.distanceToSquared(pad.pos) < (pad.big ? 11 : 7)) {
            car.boost = Math.min(100, car.boost + pad.amount);
            pad.cooldown = pad.maxCooldown;
            pad.orb.visible = false;
            if (car.isPlayer) {
              this.sound.playPickup(pad.big);
              this.pushReplaySound(this.playElapsed, 'pickup', 1, pad.big);
            }
          }
        }
      }
      const q = car.quat;
      const qLenSq = q.x * q.x + q.y * q.y + q.z * q.z + q.w * q.w;
      if (Math.abs(qLenSq - 1) > 1e-4) q.normalize();
      return;
    }

    if (input.jump && car.jumpsLeft > 0) {
      if (car.grounded) {
        car.vel.addScaledVector(car.groundNormal, superFlight ? 26 : isPinball ? 24 : 20.5);
        car.grounded = false;
        car.jumpsLeft = 1;
        car.airTime = 0;
        if (car.isPlayer) {
          this.sound.playJump(false);
          this.pushReplaySound(this.playElapsed, 'jump', 1, false);
        }
      } else if (car.airTime < (superFlight ? 3.0 : isPinball ? 2.4 : 1.6)) {
        car.jumpsLeft = 0;
        if (Math.abs(input.throttle) > 0.1 || Math.abs(input.steer) > 0.1) {
          _dDir.set(0, 0, 0).addScaledVector(_fwd, input.throttle).addScaledVector(_rgt, -input.steer);
          _dDir.y = 0;
          if (_dDir.lengthSq() > 0.01) _dDir.normalize();
          car.vel.addScaledVector(_dDir, superFlight ? 32 : isPinball ? 28 : 24);
          car.vel.y = Math.max(car.vel.y * 0.35, superFlight ? 12 : isPinball ? 8 : 4.5);
          car.flipAxis.crossVectors(_yAxis, _dDir).normalize();
          car.flipTimer = 0.42;
          if (car.isPlayer) {
            this.sound.playJump(true);
            this.pushReplaySound(this.playElapsed, 'jump', 1, true);
          }
        } else {
          car.vel.y += superFlight ? 34 : isPinball ? 23 : 17;
          if (car.isPlayer) {
            this.sound.playJump(false);
            this.pushReplaySound(this.playElapsed, 'jump', 1, false);
          }
        }
      }
    }

    let isBoosting = false;
    if (input.boost && (infBoost || car.boost > 0.5)) {
      isBoosting = true;
      if (!infBoost) car.boost = Math.max(0, car.boost - 33 * dt);
      const groundThrust = superFlight ? 72 : isPinball ? 58 : 44;
      const airThrust = superFlight ? 115 : isPinball ? 54 : 39;
      car.vel.addScaledVector(_fwd, (car.grounded ? groundThrust : airThrust) * dt);
      if (superFlight && !car.grounded) {
        // Dedicated super-flight upward thruster lift
        car.vel.y += 42 * dt;
      }
      car.boostTick += dt;
      const flameInterval = car.isPlayer
        ? 0.025
        : this.cars.length > 15000
          ? 4.5
          : this.cars.length > 4000
            ? 2.6
            : this.cars.length > 800
              ? 0.95
              : this.cars.length > 200
                ? 0.45
                : this.cars.length > 40
                  ? 0.14
                  : 0.04;
      if (car.boostTick > flameInterval) {
        car.boostTick = 0;
        const skipGocarOffFocusFlame =
          this.isGocarMode() &&
          this.gocarContestants.length > 6 &&
          car !== (this.getGocarSpectateTarget()?.car ?? this.playerCar);
        if (!skipGocarOffFocusFlame) {
          _v0.copy(car.pos).addScaledVector(_fwd, -2.5).addScaledVector(_up, 0.25);
          this.spawnBoostFlame(_v0, _fwd, car.vel.length());
        }
      }
    }
    car.isBoosting = isBoosting;
    if (car.isPlayer) {
      this.sound.setBoost(isBoosting, Math.min(1, car.vel.length() / (superFlight ? 130 : isPinball ? 95 : 65)));
    }

    if (car.grounded && car.groundNormal.y < 0.35) {
      car.grounded = false;
      car.groundNormal.set(0, 1, 0);
    }

    if (car.grounded) {
      car.jumpsLeft = 2;
      car.airTime = 0;
      const fwdS = car.vel.dot(_fwd);
      const accel = input.throttle >= 0 ? (superFlight ? 64 : isPinball ? 62 : 52) : 44;
      if (Math.abs(input.throttle) > 0.05) {
        car.vel.addScaledVector(_fwd, input.throttle * accel * dt);
      } else {
        car.vel.addScaledVector(_fwd, -fwdS * 2.2 * dt);
      }
      const gripDamp = input.drift ? 2.6 : 11.5;
      car.vel.addScaledVector(_rgt, -car.vel.dot(_rgt) * Math.min(1, gripDamp * dt));
      const turnRate =
        (input.drift ? 3.55 : 2.55) *
        Math.min(1, Math.abs(fwdS) / 10 + 0.15) *
        (fwdS < -1.5 ? -1 : 1);
      if (Math.abs(input.steer) > 0.05) {
        _q0.setFromAxisAngle(_up, input.steer * turnRate * dt);
        car.quat.premultiply(_q0);
      }
      if (car.groundNormal.y >= 0.35 && (car.groundNormal.y < 0.998 || _up.y < 0.998)) {
        _q1.setFromUnitVectors(_up, car.groundNormal).multiply(car.quat);
        car.quat.slerp(_q1, Math.min(1, 14 * dt));
      }
    } else {
      car.airTime += dt;
      car.vel.y -= (isPinball ? 19 : 34) * dt;
      if (car.flipTimer > 0) {
        car.flipTimer -= dt;
        _q0.setFromAxisAngle(car.flipAxis, ((Math.PI * 2) / 0.42) * dt);
        car.quat.premultiply(_q0);
      } else {
        const pitchRate = superFlight ? 3.8 : 3.1;
        const yawRate = superFlight ? 3.5 : 2.9;
        if (Math.abs(input.throttle) > 0.05) {
          _q0.setFromAxisAngle(_rgt, -input.throttle * pitchRate * dt);
          car.quat.premultiply(_q0);
        }
        if (Math.abs(input.steer) > 0.05) {
          _q0.setFromAxisAngle(_up, input.steer * yawRate * dt);
          car.quat.premultiply(_q0);
        }
        // Keep wings cleanly leveled (skip heavy basis/slerp for dense swarm bots)
        if (car.isPlayer || this.cars.length <= 500) {
          _fwd.set(0, 0, -1).applyQuaternion(car.quat).normalize();
          _v0.crossVectors(_fwd, _yAxis);
          if (_v0.lengthSq() > 0.04) {
            _v0.normalize();
            _v1.crossVectors(_v0, _fwd).normalize();
            _v2.copy(_fwd).negate();
            _m0.makeBasis(_v0, _v1, _v2);
            _q1.setFromRotationMatrix(_m0);
            car.quat.slerp(_q1, Math.min(1, 5.2 * dt));
          }
        }
      }
    }

    const maxCarSpd = superFlight ? 155 : isPinball ? 94 : 68;
    if (car.vel.lengthSq() > maxCarSpd * maxCarSpd) car.vel.setLength(maxCarSpd);
    if (car.isPlayer) {
      const fwdSpd = _fwd.dot(car.vel);
      const wheelR = this.heroCarVisual?.wheelRadii[0] ?? 0.6;
      car.wheelSpin -= (fwdSpd * posDt) / Math.max(0.3, wheelR);
      const targetSteer = input.steer * 0.42;
      car.steerVisual += (targetSteer - car.steerVisual) * Math.min(1, 16 * dt);
    }
    car.pos.addScaledVector(car.vel, posDt);
    if (this.pinballBumpers.length > 0) {
      for (let bi = 0; bi < this.pinballBumpers.length; bi++) {
        const b = this.pinballBumpers[bi];
        const dx = car.pos.x - b.pos.x;
        const dz = car.pos.z - b.pos.z;
        const dy = car.pos.y - b.pos.y;
        const minR = b.radius + 1.45;
        if (dy > -b.pos.y && dy < b.radius + 1.8) {
          const dSq = dx * dx + dz * dz;
          if (dSq < minR * minR) {
            const d = Math.sqrt(dSq) || 0.001;
            const nx = dx / d;
            const nz = dz / d;
            car.pos.x = b.pos.x + nx * minR;
            car.pos.z = b.pos.z + nz * minR;
            const vn = car.vel.x * nx + car.vel.z * nz;
            if (vn < 36) {
              const kick = Math.max(36 - vn, 26);
              car.vel.x += nx * kick;
              car.vel.z += nz * kick;
              car.vel.y = Math.max(car.vel.y, 12);
              car.grounded = false;
              car.boost = Math.min(100, car.boost + 25);
              b.pulse = 1.0;
              if (car.isPlayer) this.sound.playHit(0.95);
            }
          }
        }
      }
    }
    if (!skipArenaCollision) {
      const col = this.resolveArenaCollision(car.pos, car.vel, 1.05, 0.12);
      if (col.hitNormal && col.hitNormal.y >= 0.42) {
        car.grounded = true;
        car.groundNormal.copy(col.hitNormal);
      } else if (car.pos.y <= 1.22 && car.vel.y <= 2.5) {
        car.grounded = true;
        car.groundNormal.set(0, 1, 0);
      } else {
        car.grounded = false;
        car.groundNormal.set(0, 1, 0);
      }
    }

    if (
      !infBoost &&
      (car.isPlayer ||
        this.cars.length <= 200 ||
        (this.cars.length > 4000
          ? (car.idx & 15) === (this.simFrameCounter & 15)
          : (car.idx & 7) === (this.simFrameCounter & 7)))
    ) {
      const pads = this.boostPads;
      for (let pi = 0; pi < pads.length; pi++) {
        const pad = pads[pi];
        if (pad.cooldown > 0 || car.boost >= 100) continue;
        if (car.pos.distanceToSquared(pad.pos) < (pad.big ? 11 : 7)) {
          car.boost = Math.min(100, car.boost + pad.amount);
          pad.cooldown = pad.maxCooldown;
          pad.orb.visible = false;
          if (car.isPlayer) {
            this.sound.playPickup(pad.big);
            this.pushReplaySound(this.playElapsed, 'pickup', 1, pad.big);
          }
        }
      }
    }

    const q = car.quat;
    const qLenSq = q.x * q.x + q.y * q.y + q.z * q.z + q.w * q.w;
    if (Math.abs(qLenSq - 1) > 1e-4) q.normalize();
  }

  private applyBallSurfaceSpin(
    normal: THREE.Vector3,
    hitSpeed: number,
    sdt: number,
    isGoalRoll: boolean,
    maxAngSpeed: number,
  ): void {
    const r = Math.max(0.5, this.ball.radius);
    const v = this.ball.vel;
    const w = this.ball.angVel;
    const spinCap = Math.max(maxAngSpeed, v.length() / r + 16);

    const vn = v.dot(normal);
    _tanVel.copy(v).addScaledVector(normal, -vn);
    _spinTmp.crossVectors(w, normal).multiplyScalar(-r).add(_tanVel);
    const slipN = _spinTmp.dot(normal);
    _spinTmp.addScaledVector(normal, -slipN);
    const slipSpd = _spinTmp.length();

    if (hitSpeed > 1.8) {
      if (slipSpd > 1e-4) {
        // Crisp hollow-soccer-ball bounce spin without deadening pace
        const impulseMag = Math.min(0.28 * slipSpd, (isGoalRoll ? 0.26 : 0.16) * hitSpeed);
        _spinTmp.multiplyScalar(impulseMag / slipSpd);
        v.addScaledVector(_spinTmp, -1);
        _spinAxis.crossVectors(normal, _spinTmp).multiplyScalar(1 / (0.65 * r));
        w.add(_spinAxis);
      }
      const wNorm = w.dot(normal);
      w.addScaledVector(normal, -wNorm * 0.15);
    } else {
      // Smooth surface rolling traction locked to tangential motion (normal x v_tan / r)
      const isTurf = normal.y > 0.7;
      const wNorm = w.dot(normal) * Math.exp((isTurf ? -2.2 : -1.5) * sdt);
      _spinAxis.crossVectors(normal, _tanVel).multiplyScalar(1 / r);
      _spinAxis.addScaledVector(normal, wNorm);

      const spinGrip = 1 - Math.exp((isTurf ? -20 : -13) * sdt);
      w.lerp(_spinAxis, spinGrip);

      // Subtle spin bite on turf without slamming brakes on shots
      if (slipSpd > 2.0) {
        const microBite = Math.min(0.03, (1 - Math.exp(-1.5 * sdt)) * 0.04);
        v.addScaledVector(_spinTmp, -microBite);
      }
      if (normal.y > 0.82) {
        const tanSpdSq = _tanVel.lengthSq();
        if (tanSpdSq < 0.004 && Math.abs(vn) < 0.2) {
          const restDamp = Math.exp(-8.0 * sdt);
          v.x *= restDamp;
          v.z *= restDamp;
          w.multiplyScalar(Math.exp(-10.0 * sdt));
        } else {
          const turfDamp = Math.exp((tanSpdSq < 4.8 ? -0.9 : -0.035) * sdt);
          v.x *= turfDamp;
          v.z *= turfDamp;
        }
      }
    }

    const wLenSq = w.lengthSq();
    if (wLenSq > spinCap * spinCap) {
      w.multiplyScalar(spinCap / Math.sqrt(wLenSq));
    }
  }

  private updateBall(dt: number, inGoalCelebration = false): void {
    if (this.mysteryMatch && this.phase === 'play' && !inGoalCelebration) {
      this.handleMysteryEvents(this.mysteryMatch.advance(dt, this.ball, !this.activePrivateExtraBall));
      this.mysteryWorld?.sync(this.mysteryMatch);
    }
    const superfast = this.isSuperfastMode();
    const isTower = this.isTowerLikeMode();
    const isHoop = this.isHoopMode();
    const isPinball = this.isPinballMode();
    const rocketBallPhysics = this.usesRocketSimBallPhysics();
    const maxStep = Math.min(1.0, Math.max(0.45, this.ball.radius * 0.35));
    const speed = this.ball.vel.length();
    const steps = Math.min(
      512,
      Math.max(1, Math.ceil((speed * dt) / maxStep)),
    );
    const sdt = dt / steps;
    const baseGravity = this.mysteryMatch?.gravity ?? (rocketBallPhysics ? ROCKETSIM_GRAVITY : this.arenaMode === 'volleycar' ? VOLLEY_GRAVITY : isPinball ? 8.8 : 17.5);
    const gravityScale = this.hasPrivateMutation('zero_gravity') ? 0
      : this.hasPrivateMutation('super_gravity') ? 2.3
        : this.hasPrivateMutation('heavy_ball') ? 1.65
          : this.hasPrivateMutation('feather_ball') ? 0.55 : 1;
    const ballGravity = baseGravity * gravityScale * (this.hasPrivateMutation('moon_gravity') ? 0.32 : 1);
    const ballDrag = rocketBallPhysics ? -ROCKETSIM_BALL_DRAG : this.hasPrivateMutation('sticky_ball') ? -0.16
      : this.hasPrivateMutation('low_friction') ? -0.012 : isTower ? -0.025 : isPinball ? -0.018 : -0.07;
    const ballRestitution = rocketBallPhysics ? ROCKETSIM_BALL_RESTITUTION : this.hasPrivateMutation('chaos_bounce') ? 1.28
      : this.hasPrivateMutation('soft_bounce') ? 0.55
        : this.hasPrivateMutation('super_bounce') ? 1.08 : isPinball ? 0.98 : isTower ? 0.9 : 0.85;
    const maxAngSpeed = superfast || isTower || isPinball ? 88 : 38;
    const modeMaxSpd = rocketBallPhysics
      ? ROCKETSIM_MAX_BALL_SPEED
      : superfast
        ? this.ballMaxSpeed
        : isPinball
          ? 220
          : isTower
            ? TOWER_BALL_MAX_SPEED
            : BASE_BALL_MAX_SPEED;

    // Spatial-grid broadphase for dense super-high duels (avoids scanning 70,000 cars or testing 1000s of overlapping cars)
    const carCount = this.cars.length;
    if (this.carBallHitStamp.length < carCount) {
      this.carBallHitStamp = new Uint32Array(carCount);
    }
    const travelPad = speed * dt + this.ball.radius + 8;
    const maxNearby = carCount > 4000 ? 64 : carCount > 800 ? 96 : carCount;
    this.nearbyBallCars.length = 0;
    const pCar = this.playerCar;
    if (
      pCar &&
      Math.abs(pCar.pos.x - this.ball.pos.x) <= travelPad &&
      Math.abs(pCar.pos.z - this.ball.pos.z) <= travelPad &&
      Math.abs(pCar.pos.y - this.ball.pos.y) <= travelPad
    ) {
      this.nearbyBallCars.push(pCar);
    }
    if (carCount > 400 && travelPad <= 65 && this.gridNext.length >= carCount) {
      const invCell = this.carGridInvCell;
      const cellPad = travelPad + 6;
      const cols = this.gridCols;
      const rows = this.gridRows;
      const bcx = Math.min(cols - 1, Math.max(0, Math.floor(this.ball.pos.x * invCell) + 24));
      const bcz = Math.min(rows - 1, Math.max(0, Math.floor(this.ball.pos.z * invCell) + 32));
      const cellRad = Math.min(20, Math.ceil(cellPad * invCell));
      const minCx = Math.max(0, bcx - cellRad);
      const maxCx = Math.min(cols - 1, bcx + cellRad);
      const minCz = Math.max(0, bcz - cellRad);
      const maxCz = Math.min(rows - 1, bcz + cellRad);
      const padSq = travelPad * travelPad;
      const head = this.gridHead;
      const next = this.gridNext;
      const cars = this.cars;
      // Scan concentric rings around the ball cell so closest touching cars are always collected first
      for (let ring = 0; ring <= cellRad && this.nearbyBallCars.length < maxNearby; ring++) {
        const zLo = Math.max(minCz, bcz - ring);
        const zHi = Math.min(maxCz, bcz + ring);
        const xLo = Math.max(minCx, bcx - ring);
        const xHi = Math.min(maxCx, bcx + ring);
        for (let cz = zLo; cz <= zHi && this.nearbyBallCars.length < maxNearby; cz++) {
          for (let cx = xLo; cx <= xHi && this.nearbyBallCars.length < maxNearby; cx++) {
            if (ring > 0 && cz !== bcz - ring && cz !== bcz + ring && cx !== bcx - ring && cx !== bcx + ring) {
              continue;
            }
            let ci = head[cz * cols + cx];
            while (ci !== -1) {
              const car = cars[ci];
              ci = next[ci];
              if (car.isPlayer) continue;
              const dy = car.pos.y - this.ball.pos.y;
              if (Math.abs(dy) > travelPad) continue;
              const dx = car.pos.x - this.ball.pos.x;
              const dz = car.pos.z - this.ball.pos.z;
              if (dx * dx + dy * dy + dz * dz <= padSq) {
                this.nearbyBallCars.push(car);
                if (this.nearbyBallCars.length >= maxNearby) break;
              }
            }
          }
        }
      }
    } else {
      for (let i = 0; i < carCount; i++) {
        const car = this.cars[i];
        if (car.isPlayer) continue;
        if (
          Math.abs(car.pos.x - this.ball.pos.x) <= travelPad &&
          Math.abs(car.pos.z - this.ball.pos.z) <= travelPad &&
          Math.abs(car.pos.y - this.ball.pos.y) <= travelPad
        ) {
          this.nearbyBallCars.push(car);
        }
      }
    }

    this.ballHitCarThisFrame = false;
    const frameStartT = this.playElapsed - dt;
    let substepKeys = 0;
    let frameBounces = 0;
    const maxFrameBounces = carCount > 4000 ? 12 : carCount > 800 ? 18 : 64;
    const rBall = this.ball.radius;
    const carStepStride =
      steps > 24 && (carCount > 400 || this.nearbyBallCars.length > 12)
        ? Math.max(1, Math.min(Math.ceil(steps / 24), Math.floor((rBall * 0.65) / maxStep)))
        : 1;
    let bestSoundIntensity = 0;
    let bestSoundTime = frameStartT;
    let bestSparkCount = 0;
    let bestSparkColor = 0xffffff;
    const sphereCheckSq = (rBall + 3.45) * (rBall + 3.45);

    for (let s = 0; s < steps; s++) {
      const goalNow = inGoalCelebration || this.phase === 'goal';
      const prevZ = this.ball.pos.z;
      this.prevSubstepBallPos.copy(this.ball.pos);
      this.ball.vel.y -= ballGravity * sdt;
      // Subtle soccer Magnus curler/dip only when clearly airborne (never hijacks gravity or turf roll)
      if (!goalNow && !isTower && this.ball.pos.y > this.ball.radius + 1.0) {
        const curSpdSq = this.ball.vel.lengthSq();
        if (curSpdSq > 16 && curSpdSq < 19600 && this.ball.angVel.lengthSq() > 0.36) {
          _spinAxis.crossVectors(this.ball.angVel, this.ball.vel);
          const curveScale = this.hasPrivateMutation('curveball') ? 3.2 : 1;
          const magLat = 0.0028 * curveScale;
          const magVert = 0.0012 * curveScale;
          let ax = _spinAxis.x * magLat;
          let ay = _spinAxis.y * magVert;
          let az = _spinAxis.z * magLat;
          const latLen = Math.hypot(ax, az);
          if (latLen > 6.5) {
            const sc = 6.5 / latLen;
            ax *= sc;
            az *= sc;
          }
          if (ay > 3.2) ay = 3.2;
          else if (ay < -3.2) ay = -3.2;
          this.ball.vel.x += ax * sdt;
          this.ball.vel.y += ay * sdt;
          this.ball.vel.z += az * sdt;
        }
      }
      this.ball.vel.multiplyScalar(Math.exp(ballDrag * sdt));
      if (this.ball.vel.length() > modeMaxSpd) this.ball.vel.setLength(modeMaxSpd);
      this.ball.pos.addScaledVector(this.ball.vel, sdt);
      if (this.stepSportsBall() || this.stepBatSportsBall()) break;

      // Swept goal-plane anti-tunneling guard for extreme superfast speeds (soccer modes)
      let wallBounced = false;
      if (
        !isHoop &&
        !isSportsMode(this.arenaMode) && !isBatSport(this.arenaMode) &&
        !goalNow &&
        Math.abs(prevZ) < this.arena.HALF_L &&
        Math.abs(this.ball.pos.z) >= this.arena.HALF_L
      ) {
        const gKey: TeamId = this.ball.pos.z >= 0 ? 'blue' : 'orange';
        const open = this.getEffectiveGoalOpen(gKey);
        const openY = isTower ? this.isTowerOpenY(this.ball.pos.y) : this.ball.pos.y < open.height;
        if (Math.abs(this.ball.pos.x) >= open.halfW || !openY) {
          const sgn = Math.sign(this.ball.pos.z || 1);
          const safeWallR = Math.min(this.ball.radius, this.arena.HALF_W - this.arena.CORNER_R - 0.5, this.arena.HEIGHT * 0.48);
          this.ball.pos.z = sgn * (this.arena.HALF_L - safeWallR);
          if (Math.sign(this.ball.vel.z) === sgn) {
            const wallApproach = Math.abs(this.ball.vel.z);
            this.ball.vel.z *= -ballRestitution;
            _n.set(0, 0, -sgn);
            this.applyBallSurfaceSpin(_n, wallApproach, sdt, false, maxAngSpeed);
          }
          wallBounced = true;
        }
      }

      const col = this.resolveArenaCollision(
        this.ball.pos,
        this.ball.vel,
        this.ball.radius,
        ballRestitution,
        goalNow,
        true,
      );
      if (col.hitNormal) {
        this.applyBallSurfaceSpin(col.hitNormal, col.hitSpeed, sdt, goalNow, maxAngSpeed);
      } else {
        this.ball.angVel.multiplyScalar(Math.exp(-0.14 * sdt));
      }
      if (col.hitSpeed > 12 && !goalNow) {
        const hitInt = col.hitSpeed / 55;
        if (hitInt > bestSoundIntensity) {
          bestSoundIntensity = hitInt;
          bestSoundTime = frameStartT + ((s + 0.5) / steps) * dt;
        }
      }
      let hitBumperInSubstep = false;
      if (this.pinballBumpers.length > 0 && !goalNow) {
        for (let bi = 0; bi < this.pinballBumpers.length; bi++) {
          const b = this.pinballBumpers[bi];
          _diff.subVectors(this.ball.pos, b.pos);
          const minD = rBall + b.radius;
          const dSq = _diff.lengthSq();
          if (dSq < minD * minD) {
            const d = Math.sqrt(dSq) || 0.001;
            _n.copy(_diff).divideScalar(d);
            this.ball.pos.addScaledVector(_n, minD - d + 0.04);
            const vn = this.ball.vel.dot(_n);
            if (vn < 0) {
              this.ball.vel.addScaledVector(_n, -2.25 * vn);
            }
            const curSpd = this.ball.vel.length();
            const boostSpd = Math.min(modeMaxSpd, Math.max(92, curSpd + 32));
            if (curSpd > 0.1) this.ball.vel.setLength(boostSpd);
            else this.ball.vel.copy(_n).multiplyScalar(boostSpd);
            this.ball.vel.y = Math.max(this.ball.vel.y, 14);
            b.pulse = 1.0;
            hitBumperInSubstep = true;
            if (1.4 > bestSoundIntensity) {
              bestSoundIntensity = 1.4;
              bestSoundTime = frameStartT + ((s + 0.5) / steps) * dt;
            }
            if (14 > bestSparkCount) {
              bestSparkCount = 14;
              bestSparkColor = 0xe879f9;
              _bestSparkPos.copy(b.pos).addScaledVector(_n, b.radius);
            }
          }
        }
      }
      const hitWallInSubstep = wallBounced || hitBumperInSubstep || col.hitSpeed > 0.25;

      let pushedByCar = false;
      let carBounced = false;
      const runCarStep =
        carStepStride === 1 || s === 0 || s === steps - 1 || s % carStepStride === 0;
      if (runCarStep) {
        let substepPushes = 0;
        for (let ci = 0; ci < this.nearbyBallCars.length; ci++) {
          const car = this.nearbyBallCars[ci];
          _diff.subVectors(this.ball.pos, car.pos);
          if (_diff.lengthSq() >= sphereCheckSq) continue;

          _fwd.set(0, 0, -1).applyQuaternion(car.quat).normalize();
          _rgt.set(1, 0, 0).applyQuaternion(car.quat).normalize();
          _up.set(0, 1, 0).applyQuaternion(car.quat).normalize();

          const lx = _diff.dot(_rgt);
          const ly = _diff.dot(_up) - 0.25;
          const lz = _diff.dot(_fwd);

          const hx = 1.38;
          const hy = 1.0;
          const hz = 2.48;
          const cx = Math.max(-hx, Math.min(hx, lx));
          const cy = Math.max(-hy, Math.min(hy, ly));
          const cz = Math.max(-hz, Math.min(hz, lz));

          const ox = lx - cx;
          const oy = ly - cy;
          const oz = lz - cz;
          const distSq = ox * ox + oy * oy + oz * oz;
          if (distSq >= rBall * rBall) continue;

          let nx = 0;
          let ny = 0;
          let nz = 0;
          let dist = 0;
          if (distSq > 1e-6) {
            dist = Math.sqrt(distSq);
            nx = ox / dist;
            ny = oy / dist;
            nz = oz / dist;
          } else {
            const dxFace = hx - Math.abs(lx);
            const dyFace = hy - Math.abs(ly);
            const dzFace = hz - Math.abs(lz);
            if (dzFace <= dxFace && dzFace <= dyFace) {
              nz = lz >= 0 ? 1 : -1;
            } else if (dxFace <= dyFace) {
              nx = lx >= 0 ? 1 : -1;
            } else {
              ny = ly >= 0 ? 1 : -1;
            }
          }

          const normal = _n
            .set(0, 0, 0)
            .addScaledVector(_rgt, nx)
            .addScaledVector(_up, ny)
            .addScaledVector(_fwd, nz)
            .normalize();
          const overlap = rBall - dist + 0.015;
          if (car.isPlayer || substepPushes < 12) {
            const ballPush = Math.min(overlap * 0.72, rBall * 0.45);
            this.ball.pos.addScaledVector(normal, ballPush);
            const carPush = Math.min(overlap * (car.isPlayer ? 0.55 : 0.35), 1.6);
            car.pos.addScaledVector(normal, -carPush);
            if (car.pos.y < 1.05) car.pos.y = 1.05;
            pushedByCar = true;
            substepPushes++;
          }

          _ballVelBeforeHit.copy(this.ball.vel);
          const vn = _v0.subVectors(this.ball.vel, car.vel).dot(normal);
          const botThrottled =
            !car.isPlayer &&
            (frameBounces >= maxFrameBounces ||
              (carCount > 400 && this.carBallHitStamp[car.idx] === this.simFrameCounter));
          if (vn < 0 && !botThrottled) {
            carBounced = true;
            if (this.arenaMode === 'pinch_challenge') this.recordPinchContact(car);
            frameBounces++;
            this.carBallHitStamp[car.idx] = this.simFrameCounter;
            if (!goalNow) this.ballHitCarThisFrame = true;
            const carSpd = car.vel.length();
            let fresh = false;
            let mult = 1;
            const evTime = frameStartT + ((s + 1) / steps) * dt;
            if (rocketBallPhysics) {
              applyRocketSimCarBallContact(this.ball, car, normal, _ballVelBeforeHit, _fwd);
              applyImpactAngularImpulse(this.ball.angVel, normal, _ballVelBeforeHit, this.ball.vel, rBall);
              if (this.ball.vel.length() > modeMaxSpd) this.ball.vel.setLength(modeMaxSpd);
            } else {
              fresh = !goalNow && superfast && car.hitCooldown <= 0 && -vn > 3;
            if (fresh) {
              mult = this.rollSuperfastMultiplier();
              this.ballMaxSpeed += SUPERFAST_STEP * mult;
              car.hitCooldown = 0.22;
              if (mult > 1) this.triggerLuckyFeedback(car.name, mult, evTime);
            }
            const hitMult = (superfast
              ? car.hitCooldown > 0 && !fresh
                ? 1.0
                : this.ballMaxSpeed / BASE_BALL_MAX_SPEED
              : isTower
                ? 2.85
                : 1.0) * (this.hasPrivateMutation('turbo_kick') ? 1.65 : 1);

            // Determine car's actual shooting direction (dodge direction if mid-flip, else car nose _fwd)
            if (car.flipTimer > 0) {
              _v1.crossVectors(car.flipAxis, _yAxis);
              if (_v1.lengthSq() > 0.01) _v1.normalize();
              else if (carSpd > 0.1) _v1.copy(car.vel).divideScalar(carSpd);
              else _v1.copy(_fwd);
            } else {
              _v1.copy(_fwd);
            }

            const bounce = -(1 + ballRestitution) * vn * (car.flipTimer > 0 ? 1.48 : 1.22) * hitMult;
            const aimDotN = _v1.dot(normal);
            const isForwardShot = aimDotN > 0.12 || (lz > 0.35 && aimDotN > -0.1);

            if (isForwardShot) {
              // Redirect shot directly where the car is aiming instead of letting old straight momentum carry it
              _v2.copy(_v1).multiplyScalar(0.86).addScaledVector(normal, 0.14);
              if (car.grounded && _v2.y < 0.16) {
                _v2.y += 0.12;
              }
              if (_v2.lengthSq() > 1e-6) _v2.normalize();
              else _v2.copy(normal);

              const oldBallSpd = this.ball.vel.length();
              const along = this.ball.vel.dot(_v2);
              _v3.copy(this.ball.vel).addScaledVector(_v2, -along);
              const redirectedAlong = Math.max(along, oldBallSpd * 0.85);
              this.ball.vel.copy(_v2).multiplyScalar(redirectedAlong).addScaledVector(_v3, 0.15);

              const fwdBoost = Math.max(0, car.vel.dot(_v1)) * (isTower ? 0.65 : 0.45) * hitMult;
              this.ball.vel.addScaledVector(_v2, bounce + fwdBoost);
              if (car.grounded || isTower) {
                this.ball.vel.y += Math.max(
                  0,
                  Math.min(isTower ? 115 : 22, carSpd * (isTower ? 0.68 : 0.18) * Math.sqrt(hitMult)),
                );
              }
            } else {
              this.ball.vel.addScaledVector(normal, bounce);
              this.ball.vel.addScaledVector(car.vel, (isTower ? 0.65 : 0.45) * hitMult);
              this.ball.vel.y += Math.max(
                0,
                Math.min(isTower ? 115 : 22, carSpd * (isTower ? 0.68 : 0.18) * Math.sqrt(hitMult)),
              );
            }

            const cap = superfast
              ? this.ballMaxSpeed
              : isPinball
                ? 220
                : isTower
                  ? TOWER_BALL_MAX_SPEED
                  : BASE_BALL_MAX_SPEED;
            if (this.ball.vel.length() > cap) this.ball.vel.setLength(cap);
            car.vel.addScaledVector(normal, -Math.min(22, bounce * (isTower ? 0.008 : 0.06)));

            // Spin comes from the impact impulse's lever arm, not a preset spin per shot type.
            // Centered hits add little spin; off-center/slicing hits create the corresponding torque.
            applyImpactAngularImpulse(
              this.ball.angVel,
              normal,
              _ballVelBeforeHit,
              this.ball.vel,
              rBall,
            );
            if (car.flipTimer > 0) {
              this.ball.angVel.addScaledVector(car.flipAxis, 4.5);
            }
            const spinCap = Math.max(maxAngSpeed, this.ball.vel.length() / rBall + 16);
            const angSq = this.ball.angVel.lengthSq();
            if (angSq > spinCap * spinCap) {
              this.ball.angVel.multiplyScalar(spinCap / Math.sqrt(angSq));
            }
            }

            if (this.mysteryMatch?.closedGoals && !goalNow) {
              this.ball.vel.clampLength(0, 24);
              this.ball.vel.y = Math.min(5, Math.max(0, this.ball.vel.y));
            }
            if (this.arenaMode === 'car_bowling' && !goalNow) {
              // Keep a bowling delivery on the lane instead of soccer's lofted chip.
              this.ball.vel.y = Math.min(2, Math.max(0, this.ball.vel.y));
            }
            if (this.arenaMode === 'car_tennis' && !goalNow) this.hitTennisBall(car);
            if (this.arenaMode === 'volleycar' && !goalNow) {
              // Arcade volley assist: a solid bumper hit reliably lifts the ball
              // over the net, while steering still controls placement.
              if (this.isSportsFfa()) this.launchFfaVolley(car.idx);
              else {
                const attack = car.team === 'blue' ? -1 : 1;
                this.ball.vel.y = Math.max(this.ball.vel.y, 23);
                this.ball.vel.z = attack * Math.max(24, Math.min(40, Math.abs(this.ball.vel.z)));
                this.ball.vel.x = THREE.MathUtils.clamp(this.ball.vel.x, -22, 22);
              }
            }
            if (!goalNow) {
              this.ball.lastTouchTeam = car.team;
              this.ball.lastTouchName = car.name;
            }
            const intensity = Math.min(1, (Math.abs(vn) + carSpd) / 55);
            if (intensity > bestSoundIntensity) {
              bestSoundIntensity = intensity;
              bestSoundTime = evTime;
            }
            const spkCount = Math.min(
              carCount > 4000 ? 8 : 36,
              Math.floor(8 + intensity * 12 + (mult > 1 ? mult * 3 : 0)),
            );
            if (spkCount > bestSparkCount) {
              bestSparkCount = spkCount;
              bestSparkColor =
                mult >= 20
                  ? 0xffee33
                  : mult >= 15
                    ? 0xd946ef
                    : mult >= 10
                      ? 0xff33aa
                      : mult > 1
                        ? 0xffdd33
                        : fresh
                          ? 0xffaa22
                          : car.team === 'blue'
                            ? 0x00ccff
                            : 0xff8800;
              _bestSparkPos.copy(this.ball.pos).addScaledVector(normal, -rBall);
            }
          }
        }
      }
      if (hitWallInSubstep && (s < steps - 1 || pushedByCar) && substepKeys < 16) {
        substepKeys++;
        this.pushBallReplayKey(frameStartT + ((s + 0.5) / steps) * dt);
      }
      let postHitSpeed = 0;
      if (pushedByCar) {
        const postCol = this.resolveArenaCollision(
          this.ball.pos,
          this.ball.vel,
          this.ball.radius,
          ballRestitution,
          goalNow,
          true,
        );
        postHitSpeed = postCol.hitSpeed;
        if (postCol.hitNormal) {
          this.applyBallSurfaceSpin(postCol.hitNormal, postCol.hitSpeed, sdt, goalNow, maxAngSpeed);
        }
      }
      if ((carBounced || postHitSpeed > 0.25) && s < steps - 1 && substepKeys < 16) {
        substepKeys++;
        this.pushBallReplayKey(frameStartT + ((s + 1) / steps) * dt);
      }
      if (this.phase === 'play' && this.mysteryMatch) {
        this.handleMysteryEvents(this.mysteryMatch.interact(this.prevSubstepBallPos, this.ball, sdt));
        if (this.mysteryMatch.closedGoals && Math.abs(this.ball.pos.z) > this.arena.HALF_L - this.ball.radius - 1) {
          this.ball.pos.z = Math.sign(this.ball.pos.z) * (this.arena.HALF_L - this.ball.radius - 1);
          this.ball.vel.z *= -0.8;
        }
      }
      if (this.phase === 'play') this.checkGoal();

      const wSpd = this.ball.angVel.length();
      if (wSpd > 1e-4) {
        _rollAxis.copy(this.ball.angVel).divideScalar(wSpd);
        _q0.setFromAxisAngle(_rollAxis, wSpd * sdt);
        this.ball.mesh.quaternion.premultiply(_q0);
      }
    }

    if (bestSoundIntensity > 0) {
      this.pushReplaySound(bestSoundTime, 'hit', bestSoundIntensity);
      if (this.lastLiveHitSoundT < 0 || this.playElapsed - this.lastLiveHitSoundT >= 0.04) {
        this.lastLiveHitSoundT = this.playElapsed;
        this.sound.playHit(bestSoundIntensity);
      }
    }
    if (bestSparkCount > 0) {
      this.spawnHitSparks(_bestSparkPos, bestSparkColor, bestSparkCount);
    }

    this.enforceBallInArenaBounds();

    // O(N) flat Int32Array spatial-grid car-to-car collisions (handles up to 35000v35000 / 70,000 cars smoothly)
    if (carCount <= 4000 || this.playElapsed >= 0.25) {
      const invCell = this.carGridInvCell;
      const staggerStep =
        carCount > 30000 ? 12 : carCount > 15000 ? 8 : carCount > 8000 ? 6 : carCount > 4000 ? 4 : carCount > 1200 ? 2 : 1;
      const startIdx = staggerStep > 1 ? this.simFrameCounter % staggerStep : 0;
      const maxPairs = carCount > 15000 ? 1 : carCount > 4000 ? 2 : carCount > 800 ? 4 : 64;
      const head = this.gridHead;
      const next = this.gridNext;
      const cars = this.cars;
      const cols = this.gridCols;
      const rows = this.gridRows;
      for (let i = startIdx; i < carCount; i += staggerStep) {
        const a = cars[i];
        let cx = Math.floor(a.pos.x * invCell) + 24;
        let cz = Math.floor(a.pos.z * invCell) + 32;
        if (cx < 0) cx = 0;
        else if (cx >= cols) cx = cols - 1;
        if (cz < 0) cz = 0;
        else if (cz >= rows) cz = rows - 1;
        let pairs = 0;
        for (let ox = -1; ox <= 1 && pairs < maxPairs; ox++) {
          const nx = cx + ox;
          if (nx < 0 || nx >= cols) continue;
          for (let oz = -1; oz <= 1 && pairs < maxPairs; oz++) {
            const nz = cz + oz;
            if (nz < 0 || nz >= rows) continue;
            let bi = head[nz * cols + nx];
            while (bi !== -1 && pairs < maxPairs) {
              const b = cars[bi];
              bi = next[bi];
              if (b.idx <= a.idx) continue;
              _diff.subVectors(b.pos, a.pos);
              const distSq = _diff.lengthSq();
              if (distSq < 11.56 && distSq > 1e-6) {
                pairs++;
                const dist = Math.sqrt(distSq);
                const n = _diff.divideScalar(dist);
                const pen = (3.4 - dist) * 0.5;
                a.pos.addScaledVector(n, -pen);
                b.pos.addScaledVector(n, pen);
                const rv = _v0.subVectors(b.vel, a.vel).dot(n);
                if (rv < 0) {
                  a.vel.addScaledVector(n, rv * 0.65);
                  b.vel.addScaledVector(n, -rv * 0.65);
                }
              }
            }
          }
        }
      }
    }

    this.ball.mesh.position.copy(this.ball.pos);
    this.ball.mesh.quaternion.normalize();

    if (!this.ball.customModel && this.ball.defaultMesh) {
      const mat = this.ball.defaultMesh.material;
      const isHot = superfast && this.ball.vel.length() > BASE_BALL_MAX_SPEED;
      if (mat.emissiveMap) {
        mat.emissive.setHex(isHot ? 0xff5500 : 0xffffff);
        mat.emissiveIntensity = isHot
          ? Math.min(2.6, 0.85 + Math.max(0, this.ball.vel.length() - 90) / 110)
          : 0.65;
      } else {
        mat.emissive.setHex(isHot ? 0xff4400 : 0x000000);
        mat.emissiveIntensity = isHot
          ? Math.min(1.6, 0.25 + Math.max(0, this.ball.vel.length() - 90) / 140)
          : 0;
      }
    }

    this.ball.shadowRing.position.set(this.ball.pos.x, 0.09, this.ball.pos.z);
    const hr = Math.max(0.28, 1 - (this.ball.pos.y - this.ball.radius) / (isTower ? 1100 : 36));
    this.ball.shadowRing.scale.setScalar((this.ball.radius / BASE_BALL_R) * hr);
    this.ball.shadowRing.material.opacity = 0.55 * hr;
  }

  private pushReplaySound(
    t: number,
    kind: ReplaySoundEvent['kind'],
    val: number,
    flag?: boolean,
  ): void {
    if (!this.matchRunning) return;
    if (this.phase !== 'play' && this.phase !== 'goal') {
      return;
    }
    if (kind === 'hit' && t - this.lastReplayHitSoundT < 0.035) {
      return;
    }
    if (kind === 'hit') this.lastReplayHitSoundT = t;
    this.replaySounds.push({ t, kind, val, flag });
  }

  private pushBallReplayKey(t: number): void {
    if (!this.matchRunning) return;
    if (this.phase !== 'play' && this.phase !== 'goal') {
      return;
    }
    const len = this.ballReplayFrames.length;
    if (len > 0 && t <= this.ballReplayFrames[len - 1].t + 1e-6) return;
    const q = this.ball.mesh.quaternion;
    this.ballReplayFrames.push({
      t,
      x: this.ball.pos.x,
      y: this.ball.pos.y,
      z: this.ball.pos.z,
      qx: q.x,
      qy: q.y,
      qz: q.z,
      qw: q.w,
    });
  }

  private recordReplayFrame(trim = true): void {
    this.replayFrameCounter++;
    const t = this.playElapsed;
    const q = this.ball.mesh.quaternion;
    const bLen = this.ballReplayFrames.length;
    if (bLen > 0 && Math.abs(t - this.ballReplayFrames[bLen - 1].t) <= 1e-6) {
      const last = this.ballReplayFrames[bLen - 1];
      last.x = this.ball.pos.x;
      last.y = this.ball.pos.y;
      last.z = this.ball.pos.z;
      last.qx = q.x;
      last.qy = q.y;
      last.qz = q.z;
      last.qw = q.w;
    } else {
      this.ballReplayFrames.push({
        t,
        x: this.ball.pos.x,
        y: this.ball.pos.y,
        z: this.ball.pos.z,
        qx: q.x,
        qy: q.y,
        qz: q.z,
        qw: q.w,
      });
    }

    const count = this.cars.length;
    const carStride = count > 30000 ? 8 : count > 15000 ? 5 : count > 4000 ? 3 : count > 1000 ? 2 : 1;
    const shouldRecordCars =
      !trim ||
      carStride === 1 ||
      this.replayFrameCounter % carStride === 0 ||
      (count <= 15000 && this.ballHitCarThisFrame) ||
      this.replayFrames.length < 2;

    if (shouldRecordCars) {
      if (count > 200) {
        const needed = count * 7;
        let packedCars: Float32Array;
        let packedBoost: Uint8Array;
        const pooled = this.carReplayPool.pop();
        if (pooled && pooled.cars.length === needed && pooled.boost.length === count) {
          packedCars = pooled.cars;
          packedBoost = pooled.boost;
        } else {
          packedCars = new Float32Array(needed);
          packedBoost = new Uint8Array(count);
        }
        for (let i = 0; i < count; i++) {
          const c = this.cars[i];
          const o = i * 7;
          packedCars[o] = c.pos.x;
          packedCars[o + 1] = c.pos.y;
          packedCars[o + 2] = c.pos.z;
          packedCars[o + 3] = c.quat.x;
          packedCars[o + 4] = c.quat.y;
          packedCars[o + 5] = c.quat.z;
          packedCars[o + 6] = c.quat.w;
          packedBoost[i] = c.isBoosting ? 1 : 0;
        }
        this.replayFrames.push({
          t,
          packedCars,
          packedBoost,
        });
      } else {
        this.replayFrames.push({
          t,
          cars: this.cars.map((c) => ({
            p: [c.pos.x, c.pos.y, c.pos.z],
            q: [c.quat.x, c.quat.y, c.quat.z, c.quat.w],
            b: c.isBoosting,
          })),
        });
      }
    }

    if (trim) {
      const cutoff = t - REPLAY_MAX_SEC;
      while (this.ballReplayFrames.length > 2 && this.ballReplayFrames[1].t <= cutoff) {
        this.ballReplayFrames.shift();
      }
      while (this.replaySounds.length > 0 && this.replaySounds[0].t < cutoff) {
        this.replaySounds.shift();
      }
      const maxPool = count > 15000 ? 60 : count > 4000 ? 160 : 450;
      while (this.replayFrames.length > 2 && this.replayFrames[1].t <= cutoff) {
        const old = this.replayFrames.shift();
        if (old?.packedCars && old.packedBoost && this.carReplayPool.length < maxPool) {
          this.carReplayPool.push({ cars: old.packedCars, boost: old.packedBoost });
        }
      }
    }
  }

  private startReplay(): void {
    if (this.ballReplayFrames.length < 2) {
      this.finishReplay();
      return;
    }
    this.clearEffects();
    this.blueNet?.reset();
    this.orangeNet?.reset();
    this.hoopsNet?.reset();
    this.hideBanner();
    this.hideLuckyToast();
    this.phase = 'replay';
    this.replayPlayTime = 0;
    this.replayHoldTimer = 0.35;
    this.replayExplosionTriggered = false;
    this.ballReplayCursor = 0;
    this.carReplayCursor = 0;
    this.replayStartTime = this.ballReplayFrames[0].t;
    this.replayEndTime = this.ballReplayFrames[this.ballReplayFrames.length - 1].t;
    this.replayDuration = Math.max(0.05, this.replayEndTime - this.replayStartTime);
    this.replaySoundCursor = 0;
    while (
      this.replaySoundCursor < this.replaySounds.length &&
      this.replaySounds[this.replaySoundCursor].t < this.replayStartTime
    ) {
      this.replaySoundCursor++;
    }
    if (this.replayExplosionAt === null) {
      this.replayExplosionAt = this.replayEndTime;
    }
    this.emitHudSnapshot(true);
  }

  private finishReplay(): void {
    this.sound.setBoost(false);
    this.jumpBuffered = false;
    this.clearEffects();
    if (this.overtime) this.endMatch();
    else this.resetKickoff(false);
    this.emitHudSnapshot(true);
  }

  private updateReplay(dt: number): void {
    if (this.replayPlayTime < this.replayDuration) {
      const curT = this.replayStartTime + this.replayPlayTime;
      const expAt = this.replayExplosionAt ?? this.replayEndTime;
      this.replayPlayTime += dt * (Math.abs(expAt - curT) < 0.55 ? 0.65 : 1.0);
      const targetT = Math.min(this.replayEndTime, this.replayStartTime + this.replayPlayTime);

      const bFrames = this.ballReplayFrames;
      while (
        this.ballReplayCursor < bFrames.length - 2 &&
        bFrames[this.ballReplayCursor + 1].t < targetT
      ) {
        this.ballReplayCursor++;
      }
      const bf0 = bFrames[this.ballReplayCursor];
      const bf1 = bFrames[this.ballReplayCursor + 1];
      const bAlpha = THREE.MathUtils.clamp(
        (targetT - bf0.t) / Math.max(1e-6, bf1.t - bf0.t),
        0,
        1,
      );

      this.ball.pos.set(
        bf0.x + (bf1.x - bf0.x) * bAlpha,
        bf0.y + (bf1.y - bf0.y) * bAlpha,
        bf0.z + (bf1.z - bf0.z) * bAlpha,
      );
      this.ball.mesh.position.copy(this.ball.pos);

      _q0.set(bf0.qx, bf0.qy, bf0.qz, bf0.qw);
      _q1.set(bf1.qx, bf1.qy, bf1.qz, bf1.qw);
      this.ball.mesh.quaternion.copy(_q0).slerp(_q1, bAlpha);

      this.ball.shadowRing.position.set(this.ball.pos.x, 0.09, this.ball.pos.z);
      const hr = Math.max(
        0.28,
        1 - (this.ball.pos.y - this.ball.radius) / (this.isTowerLikeMode() ? 1100 : 36),
      );
      this.ball.shadowRing.scale.setScalar((this.ball.radius / BASE_BALL_R) * hr);
      this.ball.shadowRing.material.opacity = 0.55 * hr;

      const cFrames = this.replayFrames;
      if (cFrames.length >= 2) {
        while (
          this.carReplayCursor < cFrames.length - 2 &&
          cFrames[this.carReplayCursor + 1].t < targetT
        ) {
          this.carReplayCursor++;
        }
        const f0 = cFrames[this.carReplayCursor];
        const f1 = cFrames[this.carReplayCursor + 1];
        const alpha = THREE.MathUtils.clamp((targetT - f0.t) / Math.max(1e-6, f1.t - f0.t), 0, 1);

        if (f0.packedCars && f1.packedCars) {
          const p0 = f0.packedCars;
          const p1 = f1.packedCars;
          const b0 = f0.packedBoost;
          this.sound.setBoost(!!b0?.[0], 0.65);
          const maxCars = Math.min(this.cars.length, Math.floor(p0.length / 7), Math.floor(p1.length / 7));
          const oneMinusAlpha = 1 - alpha;
          const flameCooldown =
            this.cars.length > 15000 ? 4.5 : this.cars.length > 4000 ? 2.6 : this.cars.length > 800 ? 0.95 : 0.45;
          for (let i = 0; i < maxCars; i++) {
            const c = this.cars[i];
            const o = i * 7;
            if (c.isPlayer) _v3.copy(c.pos);
            c.pos.set(
              p0[o] + (p1[o] - p0[o]) * alpha,
              p0[o + 1] + (p1[o + 1] - p0[o + 1]) * alpha,
              p0[o + 2] + (p1[o + 2] - p0[o + 2]) * alpha,
            );
            const q0x = p0[o + 3];
            const q0y = p0[o + 4];
            const q0z = p0[o + 5];
            const q0w = p0[o + 6];
            let q1x = p1[o + 3];
            let q1y = p1[o + 4];
            let q1z = p1[o + 5];
            let q1w = p1[o + 6];
            if (q0x * q1x + q0y * q1y + q0z * q1z + q0w * q1w < 0) {
              q1x = -q1x;
              q1y = -q1y;
              q1z = -q1z;
              q1w = -q1w;
            }
            const rx = q0x * oneMinusAlpha + q1x * alpha;
            const ry = q0y * oneMinusAlpha + q1y * alpha;
            const rz = q0z * oneMinusAlpha + q1z * alpha;
            const rw = q0w * oneMinusAlpha + q1w * alpha;
            const invLen = 1 / (Math.hypot(rx, ry, rz, rw) || 1);
            c.quat.set(rx * invLen, ry * invLen, rz * invLen, rw * invLen);
            if (c.isPlayer) {
              _v2.subVectors(c.pos, _v3);
              _fwd.set(0, 0, -1).applyQuaternion(c.quat);
              const wheelR = this.heroCarVisual?.wheelRadii[0] ?? 0.6;
              c.wheelSpin -= _fwd.dot(_v2) / Math.max(0.3, wheelR);
              c.steerVisual *= 0.92;
            }
            if (b0?.[i] && (c.boostTick += dt) > flameCooldown) {
              c.boostTick = 0;
              _fwd.set(0, 0, -1).applyQuaternion(c.quat);
              _up.set(0, 1, 0).applyQuaternion(c.quat);
              _v0.copy(c.pos).addScaledVector(_fwd, -2.5).addScaledVector(_up, 0.25);
              this.spawnBoostFlame(_v0, _fwd, 40);
            }
          }
        } else if (f0.cars && f1.cars) {
          this.sound.setBoost(!!f0.cars[0]?.b, 0.65);
          for (let i = 0; i < this.cars.length && i < f0.cars.length && i < f1.cars.length; i++) {
            const c = this.cars[i];
            const c0 = f0.cars[i];
            const c1 = f1.cars[i];
            _v0.set(...c0.p);
            _v1.set(...c1.p);
            c.pos.copy(_v0).lerp(_v1, alpha);
            _q0.set(...c0.q);
            _q1.set(...c1.q);
            c.quat.copy(_q0).slerp(_q1, alpha);
            if (
              c0.b &&
              (c.boostTick += dt) >
                (c.isPlayer
                  ? 0.03
                  : this.cars.length > 800
                    ? 0.95
                    : this.cars.length > 200
                      ? 0.45
                      : this.cars.length > 40
                        ? 0.14
                        : 0.05)
            ) {
              c.boostTick = 0;
              _fwd.set(0, 0, -1).applyQuaternion(c.quat);
              _up.set(0, 1, 0).applyQuaternion(c.quat);
              _v0.copy(c.pos).addScaledVector(_fwd, -2.5).addScaledVector(_up, 0.25);
              this.spawnBoostFlame(_v0, _fwd, 40);
            }
          }
        }
        this.syncCarInstances();
      }

      while (
        this.replaySoundCursor < this.replaySounds.length &&
        this.replaySounds[this.replaySoundCursor].t <= targetT
      ) {
        const ev = this.replaySounds[this.replaySoundCursor++];
        if (ev.kind === 'hit') this.sound.playHit(ev.val);
        else if (ev.kind === 'lucky') this.sound.playLuckyHit(ev.val);
        else if (ev.kind === 'jump') this.sound.playJump(!!ev.flag);
        else if (ev.kind === 'pickup') this.sound.playPickup(!!ev.flag);
      }

      if (!this.replayExplosionTriggered && targetT >= expAt) {
        this.replayExplosionTriggered = true;
        this.goalCamFocus.copy(this.ball.pos);
        this.triggerSuperGoalExplosion(this.ball.pos.clone(), this.replayGoalTeam, false);
        this.sound.playGoalExplosion();
        this.cameraShake = 1.45;
      }
    } else {
      this.sound.setBoost(false);
      if ((this.replayHoldTimer -= dt) <= 0) {
        this.finishReplay();
      }
    }
  }

  private resetKickoff(stayMenu = false): void {
    if (this.primaryBall) {
      this.ball = this.primaryBall;
      this.primaryBall.mesh.visible = true;
    }
    this.activePrivateExtraBall = null;
    this.goalBallForCelebration = null;
    this.applyPendingPrivateBallModelRotation();
    if (isBatSport(this.arenaMode)) {
      this.resetBatSportsRally(stayMenu);
      return;
    }
    if (isSportsMode(this.arenaMode)) {
      this.resetSportsRally(stayMenu);
      return;
    }
    this.mysteryMatch?.kickoff();
    this.clearEffects();
    this.hideLuckyToast();
    this.blueNet?.reset();
    this.orangeNet?.reset();
    this.hoopsNet?.reset();
    this.goalCover.blue = this.pendingCover.blue;
    this.goalCover.orange = this.pendingCover.orange;
    this.updateShutterVisuals();

    if (this.arenaMode === 'quad_chaos') {
      const nextGrowth = stayMenu ? 0 : this.pendingQuadGrowthCount;
      if (nextGrowth !== this.quadGrowthCount) {
        this.quadGrowthCount = nextGrowth;
        this.applyGoalDimensions(true);
      }
    }

    if (!stayMenu && this.pendingKickoffModel) {
      const nextBall = this.pendingKickoffModel;
      this.pendingKickoffModel = null;
      this.applyObject3DToBall(nextBall.root, nextBall.label);
    }

    this.ball.radius = this.hasPrivateMutation('giant_ball') || this.hasPrivateMutation('tiny_ball')
      ? this.privateBallRadius(this.pendingBallRadius)
      : this.pendingBallRadius;
    this.syncBallScale();
    while (this.replayFrames.length > 0) {
      const old = this.replayFrames.pop();
      if (old?.packedCars && old.packedBoost && this.carReplayPool.length < 450) {
        this.carReplayPool.push({ cars: old.packedCars, boost: old.packedBoost });
      }
    }
    this.ballReplayFrames = [];
    this.replaySounds = [];
    this.ballReplayCursor = 0;
    this.carReplayCursor = 0;
    this.replaySoundCursor = 0;
    this.lastReplayHitSoundT = -1;
    this.lastLiveHitSoundT = -1;
    if (this.arenaMode === 'pinch_challenge') {
      this.pinchFirstHitCar = -1;
      this.pinchFirstHitAt = -Infinity;
      this.pinchAttemptActive = false;
      this.pinchAttemptElapsed = 0;
      this.pinchQuietElapsed = 0;
      this.pinchCurrentDistance = 0;
      this.pinchAttemptPeakKph = 0;
      this.pinchResetTimer = 0;
    }
    this.carBallHitStamp.fill(0);
    this.ballHitCarThisFrame = false;
    this.playElapsed = 0;
    this.jumpBuffered = false;

    this.ball.mesh.visible = true;
    this.ball.pos.set(0, this.ball.radius, 0);
    this.ball.vel.set(0, 0, 0);
    this.ball.angVel.set(0, 0, 0);
    this.ball.mesh.position.copy(this.ball.pos);
    this.ball.mesh.quaternion.identity();
    if (!this.ball.customModel && this.ball.defaultMesh) {
      const mat = this.ball.defaultMesh.material;
      if (mat.emissiveMap) {
        mat.emissive.setHex(0xffffff);
        mat.emissiveIntensity = 0.65;
      } else {
        mat.emissive.setHex(0x000000);
        mat.emissiveIntensity = 0;
      }
    }
    this.ball.lastTouchTeam = null;
    this.ball.lastTouchName = 'STRIKER';
    this.ball.shadowRing.position.set(0, 0.09, 0);
    this.ball.shadowRing.scale.setScalar(this.ball.radius / BASE_BALL_R);
    this.ball.shadowRing.material.opacity = 0.55;
    this.resetPrivateExtraBalls();

    if (this.isGocarMode() && this.gocarWorld) {
      this.gocarHolePowers = [];
      this.gocarActivePowerSet.clear();
      this.gocarMajorityAnnounced = false;
      this.gocarQuakeTimer = 3.8;
      this.gocarWorld.resetLuckyBlocksForHole();
      for (let i = 0; i < this.gocarContestants.length; i++) {
        const gc = this.gocarContestants[i];
        const hadAdvanced = gc.holeIndex > 0;
        gc.holeIndex = 0;
        gc.strokes = 0;
        gc.holeStrokes = 0;
        gc.parCompleted = 0;
        gc.holeFinished = false;
        gc.finished = false;
        gc.strokeCooldown = 0;
        gc.celebrationTimer = 0;
        gc.aiStuckTimer = 0;
        gc.aiUnstuckTimer = 0;
        gc.aiPlanTimer = (i % 4) * 0.028;
        gc.manualBallLock = false;
        const ballCount = stayMenu && gc.balls.length > 0 ? gc.balls.length : this.getGocarBallCountForMatch();
        if (hadAdvanced || !stayMenu) {
          for (const b of gc.balls) {
            b.preloadedNextDriveBall = null;
          }
          this.setContestantBallCount(gc, ballCount, 0);
          if (i === 0 && this.ball?.customModel && this.gocarDrivePool.length === 0 && gc.balls.length > 0) {
            const cloned = this.cloneNormalizedModelForGocar(this.ball.customModel, BASE_BALL_R * 2);
            this.replaceGocarBallVisual(gc.balls[0], cloned, this.gocarActiveBallLabel, !this.isSoftwareGl);
            this.updateContestantBallSummaryLabel(gc);
          }
        }
        this.placeGocarContestantOnHole(gc, 0);
      }
      if (this.gocarDrivePool.length > 0 || this.gocarDriveInventory.length > 0) {
        void this.assignGocarDriveBalls();
      }
      this.gocarSpectateLaneIdx = null;
      this.syncCarInstances();
      if (stayMenu) {
        this.phase = 'menu';
        this.matchRunning = false;
      } else {
        this.phase = 'countdown';
        this.phaseTimer = 2.1;
        this.lastCountdownInt = 4;
        const pGc = this.gocarContestants[0];
        const h1 = this.gocarWorld.holes[0];
        if (pGc && h1) {
          this.showBanner(
            `${this.gocarWorld.theme.name} · HOLE 1 / ${GOCAR_HOLES}`,
            `${h1.name} · ${pGc.balls.length} BALL${pGc.balls.length > 1 ? 'S' : ''} · HIT ? BLOCKS FOR POWERS`,
            this.gocarWorld.theme.accentCss,
            2400,
          );
        }
      }
      this.emitHudSnapshot(true);
      return;
    }

    const teamCount = Math.min(35000, Math.max(1, Number.parseInt(this.gameMode, 10) || 1));
    const buildFormation = (isBlue: boolean): Array<{ pos: [number, number, number]; yaw: number }> => {
      if (teamCount <= 10) {
        if (isBlue) {
          return stayMenu
            ? [
                { pos: [4, 1.05, 8], yaw: 0.45 },
                { pos: [-16, 1.05, 42], yaw: -0.25 },
                { pos: [16, 1.05, 42], yaw: 0.25 },
                { pos: [-28, 1.05, 56], yaw: -0.4 },
                { pos: [28, 1.05, 56], yaw: 0.4 },
                { pos: [0, 1.05, 50], yaw: 0 },
                { pos: [-38, 1.05, 48], yaw: -0.5 },
                { pos: [38, 1.05, 48], yaw: 0.5 },
                { pos: [-14, 1.05, 64], yaw: -0.18 },
                { pos: [14, 1.05, 64], yaw: 0.18 },
              ]
            : [
                { pos: [0, 1.05, 34], yaw: 0 },
                { pos: [-18, 1.05, 38], yaw: -0.44 },
                { pos: [18, 1.05, 38], yaw: 0.44 },
                { pos: [-34, 1.05, 44], yaw: -0.62 },
                { pos: [34, 1.05, 44], yaw: 0.62 },
                { pos: [0, 1.05, 52], yaw: 0 },
                { pos: [-16, 1.05, 56], yaw: -0.26 },
                { pos: [16, 1.05, 56], yaw: 0.26 },
                { pos: [-10, 1.05, 68], yaw: -0.14 },
                { pos: [10, 1.05, 68], yaw: 0.14 },
              ];
        }
        return [
          { pos: [0, 1.05, -34], yaw: Math.PI },
          { pos: [18, 1.05, -38], yaw: Math.PI - 0.44 },
          { pos: [-18, 1.05, -38], yaw: Math.PI + 0.44 },
          { pos: [34, 1.05, -44], yaw: Math.PI - 0.62 },
          { pos: [-34, 1.05, -44], yaw: Math.PI + 0.62 },
          { pos: [0, 1.05, -52], yaw: Math.PI },
          { pos: [16, 1.05, -56], yaw: Math.PI - 0.26 },
          { pos: [-16, 1.05, -56], yaw: Math.PI + 0.26 },
          { pos: [10, 1.05, -68], yaw: Math.PI - 0.14 },
          { pos: [-10, 1.05, -68], yaw: Math.PI + 0.14 },
        ];
      }

      // Structured non-overlapping formation grid for 20v20..35000v35000 (up to 35,000 cars per half)
      const zSign = isBlue ? 1 : -1;
      const baseYaw = isBlue ? 0 : Math.PI;
      const slots: Array<{ pos: [number, number, number]; yaw: number }> = [
        {
          pos: [
            0,
            1.05,
            zSign *
              (teamCount > 10000 ? 4.5 : teamCount > 2000 ? 6.5 : teamCount > 500 ? 8.5 : teamCount > 100 ? 12 : 24),
          ],
          yaw: baseYaw,
        },
      ];
      const hw = this.arena.HALF_W;
      const hl = this.arena.HALF_L;
      const cr = this.arena.CORNER_R;
      const wallMargin = teamCount > 10000 ? 1.8 : teamCount > 2000 ? 2.6 : 4.2;
      const startZ =
        teamCount > 10000 ? 5.0 : teamCount > 2000 ? 8.0 : teamCount > 500 ? 10.5 : teamCount > 100 ? 16.5 : 30;
      const endZ = hl - wallMargin;
      const dzStep =
        teamCount > 10000 ? 2.15 : teamCount > 2000 ? 3.1 : teamCount > 500 ? 3.45 : teamCount > 100 ? 3.7 : 6.0;
      const dxStep =
        teamCount > 10000 ? 1.6 : teamCount > 2000 ? 2.8 : teamCount > 500 ? 3.45 : teamCount > 100 ? 3.7 : 5.4;
      const layerStepY =
        teamCount > 10000 ? 1.58 : teamCount > 2000 ? 2.05 : teamCount > 500 ? 3.55 : 4.2;
      const maxLayers = Math.min(
        teamCount > 10000 ? 26 : teamCount > 2000 ? 16 : teamCount > 500 ? 8 : 4,
        Math.max(1, Math.floor((this.arena.HEIGHT - 2.0) / layerStepY) + 1),
      );

      for (let layer = 0; layer < maxLayers && slots.length < teamCount; layer++) {
        const y = 1.05 + layer * layerStepY;
        for (let absZ = startZ + (layer > 0 ? 1.0 : 0); absZ <= endZ && slots.length < teamCount; absZ += dzStep) {
          let maxX = hw - wallMargin;
          if (absZ > hl - cr) {
            const dzc = absZ - (hl - cr);
            const rSafe = Math.max(0, cr - wallMargin);
            maxX = hw - cr + Math.sqrt(Math.max(0, rSafe * rSafe - dzc * dzc));
          }
          if (maxX < 3) continue;
          const cols = Math.max(2, Math.floor((maxX * 2) / dxStep) + 1);
          for (let cIdx = 0; cIdx < cols && slots.length < teamCount; cIdx++) {
            const t = cols <= 1 ? 0 : (cIdx / (cols - 1)) * 2 - 1;
            const x = t * maxX * (isBlue ? 1 : -1);
            const yawBias = -Math.sign(x) * Math.min(0.32, Math.abs(x) / 140) * zSign;
            slots.push({ pos: [x, y, zSign * absZ], yaw: baseYaw + yawBias });
          }
        }
      }
      return slots;
    };

    const bSpawns = buildFormation(true);
    const oSpawns = buildFormation(false);

    const startBoost = this.hasInfBoostMode() || this.isPinballMode() ? 100 : 34;
    let bi = 0;
    let oi = 0;
    for (const c of this.cars) {
      const sp = c.team === 'blue' ? bSpawns[bi++ % bSpawns.length] : oSpawns[oi++ % oSpawns.length];
      c.pos.set(...sp.pos);
      c.vel.set(0, 0, 0);
      c.quat.setFromAxisAngle(_yAxis, sp.yaw);
      c.boost = startBoost;
      c.grounded = true;
      c.groundNormal.set(0, 1, 0);
      c.jumpsLeft = 2;
      c.flipTimer = 0;
      resetRocketSimFlipOnLanding(c, true);
      c.hitCooldown = 0;
      c.isBoosting = false;
      c.aiInputReady = false;
      c.aiStallTime = c.aiRecoveryTime = 0;
      c.wheelSpin = 0;
      c.steerVisual = 0;
    }
    if (this.arenaMode === 'pinch_challenge' && !stayMenu && this.playerCar && this.cars[1]) {
      this.playerCar.pos.set(-9, 1.05, -18);
      this.playerCar.quat.setFromAxisAngle(_yAxis, -2.62);
      this.playerCar.boost = 100;
      this.cars[1].team = 'blue';
      this.cars[1].pos.set(9, 1.05, -18);
      this.cars[1].quat.setFromAxisAngle(_yAxis, 2.62);
      this.cars[1].boost = 100;
    }
    this.syncCarInstances();

    this.boostPads.forEach((p) => {
      p.cooldown = 0;
      p.orb.visible = true;
    });

    if (stayMenu) {
      this.phase = 'menu';
      this.matchRunning = false;
    } else {
      this.phase = 'countdown';
      this.phaseTimer = 2.6;
      this.lastCountdownInt = 4;
    }
    this.emitHudSnapshot(true);
  }

  private recordPinchContact(car: CarState): void {
    if (car.team !== 'blue' || this.pinchAttemptActive || this.pinchResetTimer > 0) return;
    const now = this.playElapsed;
    if (
      this.pinchFirstHitCar < 0 ||
      car.idx === this.pinchFirstHitCar ||
      now - this.pinchFirstHitAt > 0.85
    ) {
      if (car.idx !== this.pinchFirstHitCar || now - this.pinchFirstHitAt > 0.85) {
        this.pinchFirstHitCar = car.idx;
        this.pinchFirstHitAt = now;
        this.pinchFirstHitPos.copy(this.ball.pos);
      }
      return;
    }

    this.pinchLaunchOrigin.copy(this.pinchFirstHitPos);
    this.pinchAttemptActive = true;
    this.pinchAttemptElapsed = 0;
    this.pinchQuietElapsed = 0;
    this.pinchCurrentDistance = this.pinchLaunchOrigin.distanceTo(this.ball.pos);
    this.pinchAttemptPeakKph = Math.round(this.ball.vel.length() * 2.2);
    this.pinchFirstHitCar = -1;
    this.showBanner('PINCH!', 'YOU + AI · FOLLOW THE BALL', '#fbbf24', 1100);
  }

  private updatePinchChallenge(dt: number): void {
    if (this.arenaMode !== 'pinch_challenge') return;
    if (this.pinchResetTimer > 0) {
      this.pinchResetTimer = Math.max(0, this.pinchResetTimer - dt);
      if (this.pinchResetTimer === 0 && this.phase === 'play') this.resetKickoff(false);
      return;
    }
    if (!this.pinchAttemptActive) return;

    this.pinchAttemptElapsed += dt;
    this.pinchCurrentDistance = Math.max(
      this.pinchCurrentDistance,
      this.pinchLaunchOrigin.distanceTo(this.ball.pos),
    );
    this.pinchAttemptPeakKph = Math.max(this.pinchAttemptPeakKph, Math.round(this.ball.vel.length() * 2.2));
    this.pinchQuietElapsed = this.ball.vel.length() < 6
      ? this.pinchQuietElapsed + dt
      : 0;
    if (this.pinchAttemptElapsed >= 9 || this.pinchAttemptElapsed > 0.8 && this.pinchQuietElapsed >= 0.8) {
      this.pinchLastDistance = Math.round(this.pinchCurrentDistance * 10) / 10;
      this.pinchLastPeakKph = this.pinchAttemptPeakKph;
      if (this.pinchLastDistance > this.pinchBestDistance) {
        this.pinchBestDistance = this.pinchLastDistance;
        this.pinchBestPeakKph = this.pinchLastPeakKph;
      } else if (this.pinchLastDistance === this.pinchBestDistance) {
        this.pinchBestPeakKph = Math.max(this.pinchBestPeakKph, this.pinchLastPeakKph);
      }
      this.pinchAttemptActive = false;
      this.pinchFirstHitCar = -1;
      this.pinchResetTimer = 2.2;
      this.showBanner(
        `PINCH · ${this.pinchLastDistance.toFixed(1)} M`,
        `PEAK ${this.pinchLastPeakKph} KPH · BEST ${this.pinchBestDistance.toFixed(1)} M`,
        '#fbbf24',
        2100,
      );
    }
  }

  private disposeBaseballContestants(): void {
    this.baseballGeneration = (this.baseballGeneration ?? 0) + 1;
    for (const contestant of this.baseballContestants ?? []) if (contestant.index > 0) {
      contestant.mesh.removeFromParent();
      for (const child of [...contestant.mesh.children]) {
        contestant.mesh.remove(child);
        if (!this.gocarBallModels.release(child)) this.disposeObject3D(child);
      }
    }
    this.baseballContestants = [];
  }

  private initializeBaseballContestants(): void {
    this.disposeBaseballContestants();
    if (this.arenaMode !== 'car_baseball' || this.cars.length !== 11) return;
    const aniso = Math.min(4, this.renderer?.capabilities?.getMaxAnisotropy() ?? 4);
    for (let i = 0; i < 11; i++) {
      const mesh = i ? new THREE.Group() : this.ball.mesh;
      if (i) { mesh.add(this.gocarBallModels.acquire(i, BASE_BALL_R, false, aniso)); this.scene.add(mesh); }
      const participant = new BaseballContestant(i, this.cars[i], i ? new THREE.Vector3() : this.ball.pos, i ? new THREE.Vector3() : this.ball.vel, mesh);
      this.baseballContestants.push(participant);
      if (i) void this.assignBaseballModel(participant);
    }
  }

  private async assignBaseballModel(participant: BaseballContestant): Promise<void> {
    if (participant.loadingModel || participant.game.complete || (!this.gocarDrivePool.length && !this.gocarDriveInventory.length)) return;
    const generation = this.baseballGeneration, version = participant.rollVersion;
    const alive = () => !this.disposed && this.arenaMode === 'car_baseball' && generation === this.baseballGeneration && this.baseballContestants.includes(participant);
    if (!alive()) return;
    participant.loadingModel = true;
    try {
      const modelPool = this.gocarDrivePool;
      const picked = modelPool.length ? modelPool[(participant.index + version) % modelPool.length] : await this.pickNextDriveBallCandidate(participant.modelId, new Set());
      if (!picked || !alive()) return;
      const template = await this.getOrBuildDriveTemplate(picked);
      if (!alive() || version !== participant.rollVersion) return;
      const wrapper = new THREE.Group(); wrapper.userData.sharedTemplate = true;
      wrapper.scale.setScalar(BASE_BALL_R / GOCAR_BALL_R); wrapper.add(template.root.clone(true));
      for (const child of [...participant.mesh.children]) {
        participant.mesh.remove(child); if (!this.gocarBallModels.release(child)) this.disposeObject3D(child);
      }
      participant.mesh.add(wrapper); participant.modelId = picked.id; participant.modelLabel = template.label;
    } catch { /* Keep the current playable model/fallback. */ }
    finally { participant.loadingModel = false; if (alive() && version !== participant.rollVersion) void this.assignBaseballModel(participant); }
  }

  private getBaseballStandings(): SportsStanding[] {
    return this.baseballContestants.map((p) => ({ id: p.index, name: SPORTS_RIVALS[p.index], score: p.game.runs,
      progress: p.game.complete ? `FINISHED · ${p.game.hits} HITS` : `PITCH ${Math.min(BASEBALL_PITCHES, p.game.pitches + 1)}/${BASEBALL_PITCHES} · ${p.game.hits} HITS`,
      finished: p.game.complete, isPlayer: p.index === 0, color: `#${SPORTS_COLORS[p.index].toString(16).padStart(6, '0')}`,
    })).sort((a, b) => b.score - a.score || a.id - b.id);
  }

  private getBatSportsHud(): import('./types').BatSportsHud {
    const p = this.baseballContestants[0];
    if (this.arenaMode === 'car_baseball' && p) {
      const standings = this.getBaseballStandings();
      return { mode: 'car_baseball', status: this.sportsPlayerPaused ? 'YOUR FIELD IS PAUSED · TEN RIVALS KEEP BATTING' : p.game.complete ? 'YOUR 12 PITCHES ARE COMPLETE · WAITING FOR RIVALS' : p.phase === 'pitch' ? 'PITCH INCOMING · TIME YOUR K SWING' : p.phase === 'flight' ? 'BALL IN FLIGHT' : p.game.lastPlay,
        instruction: 'WASD aim/move in your batting box · K swing near the plate · J boost to ram · Singles/doubles/triples advance runners · 12 pitches each', playerPaused: this.sportsPlayerPaused,
        baseball: { pitches: p.game.pitches, totalPitches: BASEBALL_PITCHES, runs: p.game.runs, hits: p.game.hits, strikes: p.game.strikes, outs: p.game.outs, bases: [...p.game.bases], distance: Math.round(p.peakDistance) },
        standings, winnerIds: this.phase === 'over' ? standings.filter((s) => s.score === standings[0].score).map((s) => s.id) : undefined };
    }
    return { mode: 'car_tennis', status: this.tennisGame.reason, playerPaused: false, serving: this.tennisGame.server, bounces: this.tennisGame.bounces,
      perTeam: Number.parseInt(this.gameMode, 10) || 1,
      instruction: 'ONE SHARED COURT · WASD drive · K jump · J boost · Return before the second bounce · Serve must bounce · 7 points, win by 2' };
  }

  private finishBatSportsMatch(): void {
    if (this.arenaMode === 'car_baseball') {
      this.scoreBlue = this.baseballContestants[0]?.game.runs ?? 0;
      this.scoreOrange = Math.max(0, ...this.baseballContestants.slice(1).map((p) => p.game.runs));
    }
    this.phase = 'over'; this.matchRunning = false; this.sportsPlayerPaused = false;
    this.sound.setBoost(false); this.hideBanner(); this.emitHudSnapshot(true);
    this.callbacks.onMatchEnd(this.scoreBlue, this.scoreOrange);
  }

  private resetBatSportsRally(stayMenu: boolean): void {
    this.applyPendingPrivateBallModelRotation();
    this.clearEffects(); this.hideBanner(); this.hideLuckyToast();
    this.batSportsTime = this.batSportsPause = 0; this.batSportsLaunched = false;
    this.tennisContactLock = 0; this.tennisContactCar = -1;
    this.ball.radius = this.privateBallRadius(); this.pendingBallRadius = this.ball.radius; this.syncBallScale();
    if (this.pendingKickoffModel && !stayMenu) { const pending = this.pendingKickoffModel; this.pendingKickoffModel = null; this.applyObject3DToBall(pending.root, pending.label); }
    if (this.arenaMode === 'car_tennis') {
      this.tennisGame.resetRally();
      const side = this.tennisGame.server === 'blue' ? 1 : -1;
      this.ball.pos.set(0, 11, side * 49); this.ball.vel.set(0, 0, 0); this.ball.angVel.set(0, 0, 0);
      this.ball.lastTouchTeam = null; this.ball.mesh.quaternion.identity();
      const count = Math.max(1, Number.parseInt(this.gameMode, 10) || 1), cols = Math.min(4, count), rows = Math.ceil(count / cols);
      for (const car of this.cars) {
        const side = car.team === 'blue' ? 1 : -1, slot = car.idx % count;
        const col = slot % cols, row = Math.floor(slot / cols);
        car.pos.set((col - (cols - 1) / 2) * (60 / cols), 1.05, side * (rows === 1 ? 40 : 22 + row * 18));
        car.vel.set(0, 0, 0); car.quat.setFromAxisAngle(_yAxis, side > 0 ? 0 : Math.PI);
        car.aiStallTime = car.aiRecoveryTime = 0;
        car.grounded = true; car.groundNormal.set(0, 1, 0); car.boost = 100; car.jumpsLeft = 2; car.flipTimer = car.hitCooldown = 0;
      }
    }
    this.ball.mesh.position.copy(this.ball.pos);
    this.ball.shadowRing.position.set(this.ball.pos.x, 0.09, this.ball.pos.z);
    this.resetPrivateExtraBalls();
    this.syncCarInstances(); this.phase = stayMenu ? 'menu' : 'countdown'; this.phaseTimer = 2; this.lastCountdownInt = 3;
    if (stayMenu) this.matchRunning = false;
    this.emitHudSnapshot(true);
  }

  private awardTennisPoint(team: TeamId | null): void {
    if (!team || this.batSportsPause > 0 || this.phase !== 'play') return;
    this.scoreBlue = this.tennisGame.scores.blue; this.scoreOrange = this.tennisGame.scores.orange;
    this.batSportsPause = 1.8; this.ball.vel.set(0, 0, 0);
    this.sound.playBeep(true); this.showBanner(`${team.toUpperCase()} POINT`, this.tennisGame.reason, team === 'blue' ? '#38bdf8' : '#fb923c', 1500);
    // Point completion, not every collision: one inventory rotation per point.
    this.queuePrivateBallModelRotation();
    this.callbacks.onBallEvent?.('TENNIS POINT');
    if (this.tennisGame.ended) this.finishBatSportsMatch();
    this.emitHudSnapshot(true);
  }

  private hitTennisBall(car: CarState): void {
    if (this.tennisGame.pointOver || this.tennisContactLock > 0 && this.tennisContactCar === car.idx) return;
    const result = this.tennisGame.hit(car.team);
    this.tennisContactCar = car.idx; this.tennisContactLock = 0.3;
    if (!result.legal) { this.awardTennisPoint(result.point); return; }
    const side = car.team === 'blue' ? -1 : 1;
    _fwd.set(0, 0, -1).applyQuaternion(car.quat);
    const up = 16;
    const flight = (up + Math.sqrt(up * up + 35 * Math.max(0, this.ball.pos.y - this.ball.radius))) / 17.5 * 0.98;
    const travel = (1 - Math.exp(-0.07 * flight)) / 0.07;
    const targetX = car.isPlayer ? THREE.MathUtils.clamp(this.ball.pos.x + _fwd.x * 28, -28, 28)
      : Math.sin(car.idx * 2.13 + this.batSportsTime * 1.7 + this.scoreBlue + this.scoreOrange * 0.6) * 27;
    const depth = car.isPlayer ? 44 : 20 + (Math.sin(car.idx * 1.31 + this.batSportsTime + this.scoreOrange) + 1) * 14;
    this.ball.vel.set((targetX - this.ball.pos.x) / travel, up, (side * depth - this.ball.pos.z) / travel);
  }

  private stepBatSportsBall(): boolean {
    if (this.arenaMode !== 'car_tennis' || this.phase !== 'play') return false;
    if (this.tennisGame.pointOver) return true;
    const b = this.ball;
    if (Math.abs(b.pos.x) > 45 || Math.abs(b.pos.z) > 80) { this.awardTennisPoint(this.tennisGame.point(this.tennisGame.bounces > 0 ? this.tennisGame.lastHit : opposite(this.tennisGame.lastHit), this.tennisGame.bounces > 0 ? 'UNRETURNED AFTER LEGAL BOUNCE' : 'OUT OF ARENA')); return true; }
    if (b.pos.y <= b.radius && b.vel.y < 0) {
      const team = this.tennisGame.ground(b.pos.x, b.pos.z);
      if (team) { this.awardTennisPoint(team); return true; }
      b.pos.y = b.radius; b.vel.y = 13; b.vel.x *= 0.72; b.vel.z *= 0.72;
    }
    const prev = this.prevSubstepBallPos, reach = b.radius + 0.15;
    if (Math.abs(b.pos.z) < reach || Math.sign(prev.z) !== Math.sign(b.pos.z)) {
      const side = prev.z >= 0 ? 1 : -1;
      const t = THREE.MathUtils.clamp((side * reach - prev.z) / (b.pos.z - prev.z || 1), 0, 1);
      if (prev.y + (b.pos.y - prev.y) * t < TENNIS_NET_HEIGHT + b.radius) { b.pos.z = side * reach; if (b.vel.z * side < 0) b.vel.z *= -0.4; }
    }
    return false;
  }

  private stepBaseballOpponents(dt: number): void {
    const extras = this.privateMatchSettings?.enabled
      ? this.privateExtraBalls?.slice(0, this.privateMatchSettings.ballCount - 1).filter((ball) => !ball.scored) ?? []
      : [];
    for (const p of this.baseballContestants) if (p.index) {
      if (p.step(dt, false, true, difficultyProfile(this.aiDifficulty))) void this.assignBaseballModel(p);
      if (extras.length) {
        const target = extras[p.index % extras.length];
        const center = baseballFieldX(p.index);
        const tx = THREE.MathUtils.clamp(target.pos.x, center - 9, center + 9);
        const tz = THREE.MathUtils.clamp(target.pos.z, 46, 60);
        this.updateCar(p.car, driveSportsTarget(p.car, tx, tz,
          Math.hypot(p.car.pos.x - target.pos.x, p.car.pos.z - target.pos.z) < 6 && target.pos.y < 10 && target.vel.y < 0,
          24 * difficultyProfile(this.aiDifficulty).movement), dt, dt, true);
        p.car.pos.x = THREE.MathUtils.clamp(p.car.pos.x, center - 10, center + 10);
        p.car.pos.z = THREE.MathUtils.clamp(p.car.pos.z, 46, 60);
        p.car.pos.y = 1.05; p.car.vel.y = 0; p.car.grounded = true;
      }
    }
  }

  private updateBatSportsSimulation(dt: number): void {
    if (this.arenaMode === 'car_baseball') {
      this.stepBaseballOpponents(dt);
      if (this.sportsPlayerPaused) this.sound.setBoost(false);
      const p = this.baseballContestants[0]; if (!p) return;
      if (!this.sportsPlayerPaused && !p.game.complete) {
        const input = this.getPlayerInput(), swing = input.jump;
        this.updateCar(p.car, { ...input, jump: false }, dt, dt, true);
        p.car.pos.x = THREE.MathUtils.clamp(p.car.pos.x, -12, 12); p.car.pos.z = THREE.MathUtils.clamp(p.car.pos.z, 35, 61);
        p.car.pos.y = 1.05; p.car.vel.y = 0; p.car.grounded = true;
        if (p.step(dt, swing)) { this.queuePrivateBallModelRotation(); this.applyPendingPrivateBallModelRotation(); this.callbacks.onBallEvent?.('BASEBALL PLAY'); this.sound.playBeep(true); this.emitHudSnapshot(true); }
      }
      this.ball.shadowRing.position.set(this.ball.pos.x, 0.09, this.ball.pos.z);
      this.scoreBlue = p.game.runs; this.scoreOrange = Math.max(0, ...this.baseballContestants.slice(1).map((p) => p.game.runs));
      if (this.baseballContestants.length === 11 && this.baseballContestants.every((p) => p.game.complete)) this.finishBatSportsMatch();
      return;
    }
    if (this.batSportsPause > 0) { this.batSportsPause -= dt; if (this.batSportsPause <= 0) this.resetBatSportsRally(false); return; }
    this.batSportsTime += dt; this.tennisContactLock = Math.max(0, this.tennisContactLock - dt);
    if (!this.batSportsLaunched) { this.batSportsLaunched = true; this.ball.vel.set(0, 14, this.tennisGame.server === 'blue' ? -42 : 42); }
    const flight = Math.max(0, (this.ball.vel.y + Math.sqrt(this.ball.vel.y ** 2 + 35 * Math.max(0, this.ball.pos.y - this.ball.radius))) / 17.5);
    const lead = (1 - Math.exp(-0.07 * flight)) / 0.07;
    const landing = { x: this.ball.pos.x + this.ball.vel.x * lead, z: this.ball.pos.z + this.ball.vel.z * lead };
    const receivingTeam = opposite(this.tennisGame.lastHit);
    // After a legal bounce, meet the ball's next short segment, not its distant second landing.
    const bounced = this.tennisGame.bounces > 0;
    const aimX = THREE.MathUtils.clamp(bounced ? this.ball.pos.x + this.ball.vel.x * 0.18 : landing.x, -33, 33);
    const aimZ = THREE.MathUtils.clamp(Math.abs(bounced ? this.ball.pos.z + this.ball.vel.z * 0.18 : landing.z), 7, 61);
    // Select a receiver before net crossing, without reserving a distant ball for an idle human.
    const chaser = tennisChaser(this.cars, receivingTeam, aimX, aimZ);
    const perTeam = Math.max(1, this.cars.length / 2);
    for (const car of this.cars) {
      let input: CarInput;
      if (car.isPlayer) input = this.getPlayerInput();
      else {
        const side = car.team === 'blue' ? 1 : -1, slot = car.idx % perTeam;
        const receiving = car.idx === chaser;
        const waitForServe = this.tennisGame.serve && this.tennisGame.bounces === 0;
        const cover = tennisCoverTarget(slot, perTeam, side, aimX, aimZ);
        if (receiving) {
          cover.x = aimX + difficultyAimError(difficultyProfile(this.aiDifficulty), car.idx, this.batSportsTime);
          cover.z = side * Math.min(65, aimZ + (waitForServe ? 11 : 1));
        }
        if (waitForServe && car.team === receivingTeam) {
          // Grounded cars also touch the ball: keep the whole receiving formation out
          // of the serve's landing corridor until its mandatory first bounce.
          avoidTennisServeLane(cover, aimX, aimZ, side, slot);
        }
        const target = this.getPrivateMatchBallTarget(car.idx) ?? this.ball;
        const privateTarget = target !== this.ball;
        const close = Math.hypot(car.pos.x - target.pos.x, car.pos.z - target.pos.z) < 6.5;
        input = driveSportsTarget(car, privateTarget ? THREE.MathUtils.clamp(target.pos.x, -38, 38) : cover.x,
          privateTarget ? side * THREE.MathUtils.clamp(Math.abs(target.pos.z), 7, 62) : cover.z,
          privateTarget ? close && target.pos.y < 10 && target.vel.y < 0 : receiving && !waitForServe && close && target.pos.y < 10 && target.vel.y < 0,
          28 * difficultyProfile(this.aiDifficulty).movement);
      }
      this.updateCar(car, input, dt);
      const side = car.team === 'blue' ? 1 : -1;
      car.pos.x = THREE.MathUtils.clamp(car.pos.x, -44, 44);
      if (car.pos.z * side < 4) { car.pos.z = side * 4; car.vel.z = side * Math.max(0, car.vel.z * side); }
    }
    this.playElapsed += dt; this.simFrameCounter++; this.rebuildCarSpatialGrid(); this.updateBall(dt);
    for (const car of this.cars) { const side = car.team === 'blue' ? 1 : -1; if (car.pos.z * side < 4) { car.pos.z = side * 4; car.vel.z = 0; } }
    if (this.batSportsTime > 35 && !this.tennisGame.pointOver) this.awardTennisPoint(this.tennisGame.point(opposite(this.tennisGame.lastHit), 'RALLY SHOT CLOCK'));
  }

  private isSportsFfa(): boolean { return isSportsMode(this.arenaMode) && this.gameMode === '11p'; }

  private getSportsPlayerCount(): number {
    return this.isSportsFfa() ? SPORTS_FFA_COUNT : this.arenaMode === 'car_bowling' ? 1 : 2;
  }

  private disposeBowlingRivals(): void {
    this.sportsRivalGeneration = (this.sportsRivalGeneration ?? 0) + 1;
    for (const rival of this.bowlingRivals ?? []) {
      rival.mesh.removeFromParent();
      for (const child of [...rival.mesh.children]) {
        rival.mesh.remove(child);
        if (!this.gocarBallModels.release(child)) this.disposeObject3D(child);
      }
    }
    this.bowlingRivals = [];
  }

  private initializeBowlingRivals(): void {
    this.disposeBowlingRivals();
    if (!this.isSportsFfa() || this.arenaMode !== 'car_bowling' || !this.sportsWorld) return;
    const maxAniso = Math.min(4, this.renderer?.capabilities?.getMaxAnisotropy() ?? 4);
    for (let i = 1; i < SPORTS_FFA_COUNT; i++) {
      const rival = new BowlingRival(i, this.sportsWorld.lane(i), this.cars[i], difficultyProfile(this.aiDifficulty));
      rival.mesh.add(this.gocarBallModels.acquire(i, BASE_BALL_R, false, maxAniso));
      this.scene.add(rival.mesh); this.bowlingRivals.push(rival);
      void this.assignBowlingRivalModel(rival);
    }
  }

  private async assignBowlingRivalModel(rival: BowlingRival): Promise<void> {
    if (rival.loadingModel || rival.game.complete || (!this.gocarDrivePool.length && !this.gocarDriveInventory.length)) return;
    const generation = this.sportsRivalGeneration, roll = rival.rollVersion;
    const alive = () => !this.disposed && this.isSportsFfa() && this.arenaMode === 'car_bowling' &&
      generation === this.sportsRivalGeneration && this.bowlingRivals.includes(rival);
    if (!alive()) return;
    rival.loadingModel = true;
    try {
      const modelPool = this.gocarDrivePool;
      const picked = modelPool.length
        ? modelPool[(rival.index + roll) % modelPool.length]
        : await this.pickNextDriveBallCandidate(rival.modelId, new Set());
      if (!picked || !alive()) return;
      const template = await this.getOrBuildDriveTemplate(picked);
      if (!alive() || roll !== rival.rollVersion) return;
      const visual = template.root.clone(true);
      // Cached templates are normalized to GoCar radius; retain shared resources
      // but rescale this instance to the bowling sphere's stable collision radius.
      const wrapper = new THREE.Group(); wrapper.userData.sharedTemplate = true;
      wrapper.scale.setScalar(BASE_BALL_R / GOCAR_BALL_R); wrapper.add(visual);
      for (const child of [...rival.mesh.children]) {
        rival.mesh.remove(child);
        if (!this.gocarBallModels.release(child)) this.disposeObject3D(child);
      }
      rival.mesh.add(wrapper); rival.modelId = picked.id; rival.modelLabel = template.label;
    } catch { /* Keep the current model/fallback; never block a rival's delivery. */ }
    finally {
      rival.loadingModel = false;
      // At most one pending request per rival, even when rapid rolls outrun downloads.
      if (alive() && roll !== rival.rollVersion) void this.assignBowlingRivalModel(rival);
    }
  }

  private stepBowlingOpponents(dt: number): void {
    for (const lane of this.sportsWorld?.lanes.slice(1) ?? []) lane.stepPins(dt);
    this.updateBowlingRivals(dt);
  }

  private updateBowlingRivals(dt: number): void {
    for (const rival of this.bowlingRivals) {
      const rolled = rival.step(dt, (car, input, delta) => {
        this.updateCar(car, input, delta, delta, true);
        const cx = bowlingLaneX(car.idx);
        car.pos.x = THREE.MathUtils.clamp(car.pos.x, cx - 21, cx + 21);
        car.pos.z = THREE.MathUtils.clamp(car.pos.z, -14, 73);
        if (car.pos.z <= -14) car.vel.z = Math.max(0, car.vel.z);
        if (car.pos.y <= 1.05) {
          car.pos.y = 1.05; car.vel.y = Math.max(0, car.vel.y);
          car.grounded = true; car.groundNormal.set(0, 1, 0);
        }
      });
      if (rolled) void this.assignBowlingRivalModel(rival);
    }
  }

  private getSportsStandings(): SportsStanding[] {
    if (!this.isSportsFfa()) return [];
    return Array.from({ length: SPORTS_FFA_COUNT }, (_, id) => {
      const bowling = this.arenaMode === 'car_bowling' ? (id === 0 ? this.bowlingGame : this.bowlingRivals[id - 1]?.game) : null;
      return {
        id, name: SPORTS_RIVALS[id], isPlayer: id === 0,
        color: `#${SPORTS_COLORS[id].toString(16).padStart(6, '0')}`,
        score: bowling ? bowling.total : this.sportsFfaScores[id],
        progress: bowling ? bowling.complete ? 'FINISHED' : `FRAME ${bowling.frame} · ROLL ${bowling.roll}` : `SECTOR ${id + 1}`,
        finished: bowling?.complete ?? this.phase === 'over',
      };
    }).sort((a, b) => b.score - a.score || a.id - b.id);
  }

  private launchFfaVolley(index: number, serve = false): void {
    const ball = this.ball;
    let target: number;
    if (index === 0 && !serve) {
      _fwd.set(0, 0, -1).applyQuaternion(this.playerCar!.quat);
      target = volleySector(ball.pos.x + _fwd.x * 160, ball.pos.z + _fwd.z * 160);
    } else target = (index + 4 + this.sportsFfaRally % 4) % SPORTS_FFA_COUNT;
    if (target === index) target = (index + 5) % SPORTS_FFA_COUNT;
    // Mix short drops and deep placements; identical center shots would let
    // stationary cars (including the player) return forever without defending.
    this.sportsFfaHits++;
    const radius = 31 + (index * 13 + this.sportsFfaHits * 17 + this.sportsFfaRally * 7) % 39;
    const angle = target * Math.PI * 2 / SPORTS_FFA_COUNT + Math.sin(this.sportsFfaHits * 2.4 + index) * 0.13;
    const point = { x: Math.sin(angle) * radius, z: Math.cos(angle) * radius };
    const up = serve ? 23 : 21 + index % 3;
    const flight = (up + Math.sqrt(up * up + 2 * VOLLEY_GRAVITY * Math.max(0, ball.pos.y - ball.radius))) / VOLLEY_GRAVITY * 0.96;
    const travel = (1 - Math.exp(-0.07 * flight)) / 0.07;
    ball.vel.set((point.x - ball.pos.x) / travel, up, (point.z - ball.pos.z) / travel);
    this.sportsLastTouch = index;
    this.sportsStatus = `${SPORTS_RIVALS[index]} ${serve ? 'SERVES' : 'RETURNS'} → SECTOR ${target + 1}`;
  }

  private getVolleyFfaAIInput(car: CarState): CarInput {
    const target = this.getPrivateMatchBallTarget(car.idx) ?? this.ball;
    const pos = target.pos, vel = target.vel, radius = target.radius;
    const landing = volleyLanding(pos, vel, radius);
    const difficulty = difficultyProfile(this.aiDifficulty);
    landing.x += difficultyAimError(difficulty, car.idx, this.playElapsed || 0);
    landing.z += difficultyAimError(difficulty, car.idx + 3, this.playElapsed || 0);
    const incoming = volleySector(landing.x, landing.z) === car.idx && Math.hypot(landing.x, landing.z) >= VOLLEY_INNER_RADIUS;
    const angle = car.idx * Math.PI * 2 / SPORTS_FFA_COUNT;
    const radial = THREE.MathUtils.clamp(Math.hypot(landing.x, landing.z), 34, 64);
    const lateral = THREE.MathUtils.clamp((landing.x * Math.cos(angle) - landing.z * Math.sin(angle)) * 0.16, -4, 4);
    const home = { x: Math.sin(angle) * radial + Math.cos(angle) * lateral, z: Math.cos(angle) * radial - Math.sin(angle) * lateral };
    const r = Math.hypot(landing.x, landing.z) || 1;
    const targetX = incoming ? landing.x + landing.x / r * 1.5 : home.x;
    const targetZ = incoming ? landing.z + landing.z / r * 1.5 : home.z;
    const close = Math.hypot(pos.x - car.pos.x, pos.z - car.pos.z) < 6.5;
    return driveSportsTarget(car, targetX, targetZ, incoming && close && pos.y < 9.5 && vel.y < 0, (8 + car.idx * 0.7) * difficulty.movement);
  }

  private awardVolleyFfaPoint(defender: number | null, reason = 'FLOOR CONTACT'): void {
    if (this.sportsPause > 0 || this.phase !== 'play') return;
    const result = scoreVolleyFfa(this.sportsFfaScores, this.sportsLastTouch, defender);
    this.sportsFfaServer = result.server; this.sportsFfaRally++;
    this.scoreBlue = this.sportsFfaScores[0]; this.scoreOrange = Math.max(...this.sportsFfaScores.slice(1));
    const label = result.scorer === null ? `${SPORTS_RIVALS[this.sportsLastTouch]} FAULT` : `${SPORTS_RIVALS[result.scorer]} +1`;
    this.sportsStatus = `${label} · ${reason}`;
    this.ball.vel.set(0, 0, 0); this.sound.playBeep(true);
    this.showBanner(label, result.scorer === null ? 'OWN SECTOR / NEUTRAL HUB · −1 POINT (MIN 0)' : `LANDED IN ${SPORTS_RIVALS[defender!]}’S SECTOR`, '#fbbf24', 1800);
    if (volleyFfaWinner(this.sportsFfaScores) !== null) this.finishSportsMatch();
    else { this.sportsPause = 2.2; this.notifyGoalScored('blue'); }
    this.emitHudSnapshot(true);
  }

  private resetSportsRally(stayMenu: boolean): void {
    this.applyPendingPrivateBallModelRotation();
    const world = this.sportsWorld;
    if (!world) return;
    this.clearEffects(); this.hideBanner(); this.hideLuckyToast();
    this.sportsPause = this.sportsShotTime = this.sportsIdleTime = this.sportsSettleTime = 0;
    this.sportsLaunched = false;
    this.jumpBuffered = false;
    this.playElapsed = 0;
    this.ball.radius = this.privateBallRadius(); this.pendingBallRadius = this.ball.radius;
    this.syncBallScale();
    this.ball.vel.set(0, 0, 0); this.ball.angVel.set(0, 0, 0);
    this.ball.lastTouchTeam = null; this.ball.lastTouchName = '';
    this.ball.mesh.quaternion.identity();
    if (this.pendingKickoffModel && !stayMenu) {
      const pending = this.pendingKickoffModel;
      this.pendingKickoffModel = null;
      this.applyObject3DToBall(pending.root, pending.label);
    }
    if (world.mode === 'car_bowling') {
      if (this.sportsNewRack) world.resetRack(); else world.clearFallen();
      this.ball.pos.set(0, BASE_BALL_R, 25);
      this.sportsStatus = 'LINE UP YOUR SHOT';
    } else if (this.isSportsFfa()) {
      const p = sectorPosition(this.sportsFfaServer, 42);
      this.ball.pos.set(p.x, 15, p.z);
      this.sportsLastTouch = this.sportsFfaServer;
      this.sportsStatus = `${SPORTS_RIVALS[this.sportsFfaServer]} SERVES · 11-PLAYER FREE-FOR-ALL`;
    } else {
      const side = this.sportsServing === 'blue' ? 1 : -1;
      this.ball.pos.set(0, 15, side * 18);
      this.sportsStatus = `${this.sportsServing.toUpperCase()} SERVES · FIRST TO 11, WIN BY 2`;
    }
    this.sportsLastKnocked = world.knocked;
    for (const c of this.cars) {
      if (this.isSportsFfa() && world.mode === 'car_bowling' && c.idx > 0) continue;
      const side = c.team === 'blue' ? 1 : -1;
      c.pos.set(0, 1.05, world.mode === 'car_bowling' ? 43 : side * 35);
      c.vel.set(0, 0, 0); c.quat.setFromAxisAngle(_yAxis, side > 0 ? 0 : Math.PI);
      c.boost = 100; c.grounded = true; c.groundNormal.set(0, 1, 0);
      c.jumpsLeft = 2; c.flipTimer = c.hitCooldown = 0; c.isBoosting = false;
      resetRocketSimFlipOnLanding(c, true);
      c.airTime = 0; c.wheelSpin = c.steerVisual = 0;
      if (this.isSportsFfa() && world.mode === 'volleycar') {
        const p = sectorPosition(c.idx, 52);
        c.pos.set(p.x, 1.05, p.z);
        c.quat.setFromAxisAngle(_yAxis, c.idx * Math.PI * 2 / SPORTS_FFA_COUNT);
      }
      c.aiStallTime = c.aiRecoveryTime = 0;
      c.lastInput = { ...IDLE_CAR_INPUT };
    }
    this.ball.mesh.position.copy(this.ball.pos);
    this.ball.shadowRing.position.set(this.ball.pos.x, 0.09, this.ball.pos.z);
    this.ball.shadowRing.scale.setScalar(1); this.ball.shadowRing.material.opacity = 0.5;
    this.resetPrivateExtraBalls();
    this.syncCarInstances();
    this.phase = stayMenu ? 'menu' : 'countdown';
    this.phaseTimer = 2.6; this.lastCountdownInt = 4;
    if (stayMenu) this.matchRunning = false;
    this.emitHudSnapshot(true);
  }

  private constrainSportsCar(car: CarState): void {
    if (this.isSportsFfa() && this.arenaMode === 'volleycar') {
      constrainVolleySector(car.pos, car.vel, car.idx);
      return;
    }
    if (this.isSportsFfa() && this.arenaMode === 'car_bowling') {
      const cx = bowlingLaneX(car.idx);
      car.pos.x = THREE.MathUtils.clamp(car.pos.x, cx - 21, cx + 21);
    }
    const limit = this.arenaMode === 'car_bowling' ? -14 : (car.team === 'blue' ? 3 : -3);
    if (this.arenaMode === 'car_bowling' || car.team === 'blue') {
      if (car.pos.z < limit) { car.pos.z = limit; car.vel.z = Math.max(0, car.vel.z); }
    } else if (car.pos.z > limit) { car.pos.z = limit; car.vel.z = Math.min(0, car.vel.z); }
  }

  private getVolleyAIInput(car: CarState): CarInput {
    const b = this.getPrivateMatchBallTarget(car.idx) ?? this.ball;
    const difficulty = difficultyProfile(this.aiDifficulty);
    const side = car.team === 'blue' ? 1 : -1;
    const ownSide = b.pos.z * side > 0;
    const fallTime = Math.max(0, (b.vel.y + Math.sqrt(Math.max(0, b.vel.y ** 2 + 2 * VOLLEY_GRAVITY * Math.max(0, b.pos.y - b.radius)))) / VOLLEY_GRAVITY);
    const lead = (1 - Math.exp(-0.07 * Math.min(3.5, fallTime))) / 0.07;
    const incoming = ownSide || b.vel.z * side > 0;
    const targetX = incoming ? THREE.MathUtils.clamp(b.pos.x + b.vel.x * lead * difficulty.anticipation + difficultyAimError(difficulty, car.idx, this.playElapsed || 0), -31, 31) : b.pos.x * 0.5;
    const landingZ = THREE.MathUtils.clamp((b.pos.z + b.vel.z * lead) * side + 2, 7, 54);
    const targetZ = incoming ? side * landingZ : side * 28;
    const close = Math.hypot(b.pos.x - car.pos.x, b.pos.z - car.pos.z) < 6.5;
    return driveSportsTarget(car, targetX, targetZ, ownSide && close && b.pos.y < 9.5 && b.vel.y < 0, 28 * difficulty.movement);
  }

  private finishSportsMatch(): void {
    if (this.isSportsFfa()) {
      this.scoreBlue = this.arenaMode === 'car_bowling' ? this.bowlingGame.total : this.sportsFfaScores[0];
      this.scoreOrange = Math.max(0, ...this.getSportsStandings().filter((p) => !p.isPlayer).map((p) => p.score));
    }
    this.phase = 'over'; this.matchRunning = false;
    this.sound.setBoost(false); this.hideBanner();
    this.emitHudSnapshot(true);
    this.callbacks.onMatchEnd(this.scoreBlue, this.scoreOrange);
  }

  private awardVolleyPoint(team: TeamId, reason = 'FLOOR CONTACT'): void {
    if (this.sportsPause > 0 || this.phase !== 'play') return;
    if (team === 'blue') this.scoreBlue++; else this.scoreOrange++;
    this.sportsServing = team;
    this.sportsStatus = `${team.toUpperCase()} POINT · ${reason}`;
    this.ball.vel.set(0, 0, 0);
    this.sound.playBeep(true);
    this.showBanner(`${team.toUpperCase()} POINT!`, reason, team === 'blue' ? '#38d9ff' : '#ffa14a', 1800);
    if (volleyWinner(this.scoreBlue, this.scoreOrange)) {
      this.finishSportsMatch();
    } else {
      this.sportsPause = 2.2;
      this.notifyGoalScored(team);
    }
    this.emitHudSnapshot(true);
  }

  /** Returns true when a volley point ends this substep. */
  private stepSportsBall(): boolean {
    const world = this.sportsWorld;
    if (!world || this.phase !== 'play') return false;
    const b = this.ball;
    if (world.mode === 'car_bowling') {
      world.collidePins(b.pos, b.vel, b.radius);
      return false;
    }
    if (this.isSportsFfa()) {
      const radius = Math.hypot(b.pos.x, b.pos.z);
      if (radius > VOLLEY_OUTER_RADIUS + 0.01 || b.pos.y <= b.radius && b.vel.y < 0) {
        const defender = radius >= VOLLEY_INNER_RADIUS && radius <= VOLLEY_OUTER_RADIUS ? volleySector(b.pos.x, b.pos.z) : null;
        this.awardVolleyFfaPoint(defender, radius > VOLLEY_OUTER_RADIUS ? 'OUT OF BOUNDS' : defender === null ? 'NEUTRAL HUB' : 'FLOOR CONTACT');
        return true;
      }
      world.collideVolleyFfaNet(this.prevSubstepBallPos, b.pos, b.vel, b.radius);
      return false;
    }
    if (b.pos.y <= b.radius && b.vel.y < 0) {
      this.awardVolleyPoint(volleyGroundPoint(b.pos.z));
      return true;
    }
    // Swept sphere vs net slab. Sample height at the front face so an airborne
    // fast shot cannot tunnel through the net between physics substeps.
    const prev = this.prevSubstepBallPos;
    const reach = b.radius + 0.25;
    const crossed = Math.sign(prev.z) !== Math.sign(b.pos.z);
    if (Math.abs(b.pos.z) < reach || crossed) {
      const side = prev.z >= 0 ? 1 : -1;
      const t = THREE.MathUtils.clamp((side * reach - prev.z) / (b.pos.z - prev.z || 1), 0, 1);
      const contactY = prev.y + (b.pos.y - prev.y) * t;
      if (contactY < VOLLEY_NET_HEIGHT + b.radius) {
        b.pos.z = side * reach;
        if (b.vel.z * side < 0) b.vel.z *= -0.55;
        b.vel.y *= 0.92;
      }
    }
    return false;
  }

  private updateSportsSimulation(dt: number): void {
    const world = this.sportsWorld;
    if (!world) return;
    if (this.isSportsFfa() && world.mode === 'car_bowling') {
      if (!this.sportsPlayerPaused) world.lane(0).stepPins(dt);
      this.stepBowlingOpponents(dt);
      this.scoreOrange = Math.max(0, ...this.bowlingRivals.map((r) => r.game.total));
    }
    else world.stepPins(dt);
    if (this.sportsPlayerPaused) { this.sound.setBoost(false); return; }
    if (this.sportsPause > 0) {
      this.sound.setBoost(false);
      this.sportsPause -= dt;
      if (this.sportsPause <= 0) {
        if (this.bowlingGame.complete && world.mode === 'car_bowling') {
          if (!this.isSportsFfa() || this.bowlingRivals.every((r) => r.game.complete)) this.finishSportsMatch();
          else { this.sportsPause = 0; this.sportsStatus = 'YOUR TEN FRAMES ARE COMPLETE · WAITING FOR RIVALS'; }
        } else this.resetSportsRally(false);
      }
      return;
    }
    if (this.isSportsFfa() && world.mode === 'car_bowling' && this.bowlingGame.complete) {
      if (this.bowlingRivals.every((r) => r.game.complete)) this.finishSportsMatch();
      return;
    }
    this.sportsIdleTime += dt;
    if (world.mode === 'volleycar' && !this.sportsLaunched) {
      this.sportsLaunched = true;
      if (this.isSportsFfa()) this.launchFfaVolley(this.sportsFfaServer, true);
      else this.ball.vel.set(0, 12, this.sportsServing === 'blue' ? -18 : 18);
      this.ball.lastTouchTeam = this.sportsServing;
    }
    this.playElapsed += dt; this.simFrameCounter++;
    this.rebuildCarSpatialGrid();
    for (const car of this.cars) {
      if (this.isSportsFfa() && world.mode === 'car_bowling' && !car.isPlayer) continue;
      const input = car.isPlayer ? this.getPlayerInput() : this.isSportsFfa() ? this.getVolleyFfaAIInput(car) : this.getVolleyAIInput(car);
      this.updateCar(car, input, dt);
      this.constrainSportsCar(car);
    }
    this.updateBall(dt);
    // Ball collision response may push a car: keep it on its legal side afterward too.
    for (const car of this.cars) this.constrainSportsCar(car);
    if (world.mode !== 'car_bowling' || this.phase !== 'play') {
      if (world.mode === 'volleycar' && this.sportsIdleTime > 45 && this.sportsPause <= 0) {
        // Prevent endless roof/wall rallies: last-touch side loses the shot clock.
        if (this.isSportsFfa()) this.awardVolleyFfaPoint(null, 'RALLY SHOT CLOCK');
        else this.awardVolleyPoint(this.ball.lastTouchTeam === 'orange' ? 'blue' : 'orange', 'RALLY SHOT CLOCK');
      }
      return;
    }
    if (!this.sportsLaunched && this.ball.vel.lengthSq() > 16) this.sportsLaunched = true;
    if (this.sportsLaunched) this.sportsShotTime += dt;
    this.sportsSettleTime += dt;
    if (world.knocked !== this.sportsLastKnocked) {
      this.sportsLastKnocked = world.knocked; this.sportsSettleTime = 0;
      this.sound.playHit(0.85);
    }
    this.sportsStatus = world.gutter ? 'GUTTER · LINE UP THE NEXT ROLL' : this.sportsLaunched ? 'BALL IN PLAY' : 'LINE UP YOUR SHOT';
    const rollDone = this.sportsIdleTime > 30 || (this.sportsLaunched && (
      this.sportsShotTime > 13 || (world.gutter && this.sportsShotTime > 2.5) ||
      (this.sportsSettleTime > 2 && (this.ball.pos.z < -63 || (this.sportsShotTime > 2.5 && this.ball.vel.lengthSq() < 9))) ||
      (world.knocked === this.bowlingGame.pinsAvailable && this.sportsSettleTime > 1.2)
    ));
    if (!rollDone) return;
    const pins = world.knocked;
    const result = this.bowlingGame.addRoll(pins);
    this.sportsNewRack = result.newRack;
    this.scoreBlue = this.bowlingGame.total;
    this.sportsStatus = result.strike ? 'STRIKE!' : result.spare ? 'SPARE!' : pins ? `${pins} PINS DOWN` : 'GUTTER / MISS';
    this.showBanner(this.sportsStatus, `CONFIRMED SCORE ${this.scoreBlue} · STRIKES/SPARES INCLUDE BONUS ROLLS`, '#fbbf24', 2000);
    this.ball.vel.set(0, 0, 0);
    this.sportsPause = 2.5;
    this.notifyGoalScored('blue');
    this.emitHudSnapshot(true);
  }

  private checkGoal(): void {
    if (this.arenaMode === 'pinch_challenge') return;
    if (this.phase !== 'play' || isSportsMode(this.arenaMode) || isBatSport(this.arenaMode) || this.mysteryMatch?.closedGoals) return;
    if (this.isHoopMode()) {
      if (this.ball.vel.y >= -0.2) return;
      const hoop = this.getHoopConfig();
      const prevY = this.prevSubstepBallPos.y;
      const curY = this.ball.pos.y;
      if (curY >= prevY) return;
      const isHoopsTower = this.arenaMode === 'hoops_tower';
      // The ball must fit wholly inside the rim opening; oversized mutation balls cannot score hoops.
      const scoreRadius = getHoopScoreRadius(this.ball.radius, hoop.rimR, hoop.tubeR);
      if (scoreRadius <= 0) return;

      for (let end = 0; end < 2; end++) {
        const zSign = end === 0 ? -1 : 1; // -1 = Orange hoop (Blue scores), +1 = Blue hoop (Orange scores)
        const zRim = zSign * hoop.rimZAbs;
        if (
          Math.abs(this.ball.pos.x) > hoop.rimR + 2 &&
          Math.abs(this.prevSubstepBallPos.x) > hoop.rimR + 2
        ) {
          continue;
        }
        if (
          Math.abs(this.ball.pos.z - zRim) > hoop.rimR + 2 &&
          Math.abs(this.prevSubstepBallPos.z - zRim) > hoop.rimR + 2
        ) {
          continue;
        }
        const minT = isHoopsTower
          ? Math.max(0, Math.floor((curY - hoop.rimYBase) / hoop.stepY) - 1)
          : 0;
        const maxT = isHoopsTower
          ? Math.min(TOWER_FLOORS - 1, Math.floor((prevY - hoop.rimYBase) / hoop.stepY) + 1)
          : 0;
        for (let t = minT; t <= maxT; t++) {
          const planeY = hoop.rimYBase + t * hoop.stepY - 0.5;
          if (prevY >= planeY && curY < planeY) {
            const frac = THREE.MathUtils.clamp((planeY - prevY) / (curY - prevY || -1), 0, 1);
            const cx =
              this.prevSubstepBallPos.x + (this.ball.pos.x - this.prevSubstepBallPos.x) * frac;
            const cz =
              this.prevSubstepBallPos.z + (this.ball.pos.z - this.prevSubstepBallPos.z) * frac;
            if (Math.hypot(cx, cz - zRim) < scoreRadius) {
              this.onGoalScored(zSign < 0 ? 'blue' : 'orange', t + 1);
              return;
            }
          }
        }
      }
      return;
    }

    const goalKey: TeamId = this.ball.pos.z < 0 ? 'orange' : 'blue';
    const open = this.getEffectiveGoalOpen(goalKey);
    const triggerDist = Math.min(
      this.ball.radius * 0.8,
      Math.max(0.5, (this.arena.GOAL_DEPTH - this.ball.radius) * 0.48),
    );
    const tz = this.arena.HALF_L + triggerDist;
    const validY =
      this.arenaMode === 'tower'
        ? this.isTowerOpenY(this.ball.pos.y)
        : this.ball.pos.y < open.height;
    if (Math.abs(this.ball.pos.x) < open.halfW && validY) {
      if (this.ball.pos.z < -tz) this.onGoalScored('blue');
      else if (this.ball.pos.z > tz) this.onGoalScored('orange');
    }
  }

  private handleMysteryEvents(events: MysteryEvent[]): void {
    for (const event of events) {
      if (event.score && event.team) this.onGoalScored(event.team);
      else {
        this.callbacks.onBallEvent?.(event.label);
        this.showBanner(event.label, this.gocarDriveInventory.length || this.gocarDrivePool.length ? 'BALL ROTATION · KEEP PLAYING WHILE IT LOADS' : 'CUSTOM BALL SUPPORTED · LOAD A DRIVE INVENTORY TO ROTATE', '#c084fc', 1600);
        this.sound.playBeep(false);
      }
    }
  }

  private notifyGoalScored(team: TeamId): void {
    this.queuePrivateBallModelRotation();
    // Rotate the entire multiball set as the score is awarded, not at the next kickoff.
    this.applyPendingPrivateBallModelRotation();
    this.callbacks.onGoalScored?.(team);
  }

  private onGoalScored(team: TeamId, scoredHoopFloor?: number): void {
    const scoringBall = this.ball;
    const scoredPrivateBall = this.activePrivateExtraBall;
    this.goalBallForCelebration = scoredPrivateBall ? scoringBall : null;
    if (scoredPrivateBall) {
      this.ballReplayFrames = scoredPrivateBall.replayFrames.map((frame) => ({ ...frame }));
      const q = scoringBall.mesh.quaternion;
      const finalFrame: BallReplayFrame = {
        t: this.playElapsed, x: scoringBall.pos.x, y: scoringBall.pos.y, z: scoringBall.pos.z,
        qx: q.x, qy: q.y, qz: q.z, qw: q.w,
      };
      const last = this.ballReplayFrames[this.ballReplayFrames.length - 1];
      if (last && Math.abs(last.t - finalFrame.t) <= 1e-6) Object.assign(last, finalFrame);
      else this.ballReplayFrames.push(finalFrame);
    }
    let pointsAwarded = this.mysteryMatch?.goalPoints(team) ?? 1;
    if (this.arenaMode === 'tower') {
      pointsAwarded = Math.min(
        TOWER_FLOORS,
        Math.max(1, scoredHoopFloor ?? Math.floor(this.ball.pos.y / TOWER_TIER_STEP) + 1),
      );
      this.lastTowerScoredFloor = pointsAwarded;
    } else if (this.arenaMode === 'hoops_tower') {
      pointsAwarded = Math.min(
        TOWER_FLOORS,
        Math.max(
          1,
          scoredHoopFloor ??
            Math.round((this.ball.pos.y - HOOP_TOWER_BASE_Y) / TOWER_TIER_STEP) + 1,
        ),
      );
      this.lastTowerScoredFloor = pointsAwarded;
    }

    if (team === 'blue') this.scoreBlue += pointsAwarded;
    else this.scoreOrange += pointsAwarded;
    this.replayPoints = pointsAwarded;

    this.replayGoalTeam = team;
    this.replayKph = Math.round(this.ball.vel.length() * 2.2);
    this.replayScorer =
      this.ball.lastTouchTeam === team && this.ball.lastTouchName
        ? this.ball.lastTouchName
        : team.toUpperCase();

    this.goalCamFocus.copy(this.ball.pos);
    this.goalExploded = false;
    this.goalRollElapsed = 0;
    this.replayExplosionAt = null;

    let extraSub = '';
    if (this.arenaMode === 'closing') {
      const targetGoal: TeamId = team === 'blue' ? 'orange' : 'blue';
      this.pendingCover[targetGoal]++;
      const saved = this.goalCover[targetGoal];
      this.goalCover[targetGoal] = this.pendingCover[targetGoal];
      const nextPct = this.getEffectiveGoalOpen(targetGoal).pct;
      this.goalCover[targetGoal] = saved;
      extraSub = `  ·  ${targetGoal.toUpperCase()} GOAL ${nextPct}% COVERED`;
    } else if (this.arenaMode === 'giant') {
      this.pendingBallRadius = Math.min(10.0, +(this.ball.radius + 1.2).toFixed(2));
      extraSub = `  ·  BALL ${(this.pendingBallRadius / BASE_BALL_R).toFixed(1)}x SIZE`;
    } else if (this.arenaMode === 'supergiant') {
      this.pendingBallRadius = +(this.ball.radius + 1.2).toFixed(2);
      extraSub = `  ·  BALL ${(this.pendingBallRadius / BASE_BALL_R).toFixed(1)}x SIZE (NO LIMIT)`;
    } else if (this.arenaMode === 'quad_chaos') {
      this.pendingBallRadius = +(this.ball.radius + 1.2).toFixed(2);
      this.pendingQuadGrowthCount++;
      const nextScalePct = Math.round(((54 + this.pendingQuadGrowthCount * 8) / 54 - 1) * 100);
      extraSub = `  ·  BALL ${(this.pendingBallRadius / BASE_BALL_R).toFixed(1)}x · GOAL & ARENA +${nextScalePct}% BIGGER`;
    } else if (this.arenaMode === 'tower') {
      extraSub = `  ·  FLOOR ${pointsAwarded}/${TOWER_FLOORS} · +${pointsAwarded} PTS!`;
      this.updateTowerFloorVisuals();
    } else if (this.arenaMode === 'hoops_tower') {
      extraSub = `  ·  HOOP ${pointsAwarded}/${TOWER_FLOORS} · +${pointsAwarded} PTS!`;
      this.updateTowerFloorVisuals();
    }

    this.sound.setBoost(false);
    this.sound.playBeep(true);
    this.showBanner(
      this.isTowerLikeMode()
        ? `+${pointsAwarded} PTS!`
        : this.mysteryMatch?.closedGoals ? 'CROWN CAPTURE!' : pointsAwarded > 1 ? `+${pointsAwarded} CIRCUIT GOAL!` : this.isHoopMode()
          ? 'SWISH!'
          : 'GOAL!',
      `${team.toUpperCase()} ${this.isHoopMode() ? 'BUCKETS!' : 'SCORES!'}  ·  ${this.replayKph} KPH${extraSub}`,
      this.isTowerLikeMode() && pointsAwarded >= 35
        ? '#ffe044'
        : team === 'blue'
          ? '#4ce4ff'
          : '#ff9933',
    );
    this.phase = 'goal';
    this.phaseTimer = 3.0;
    this.notifyGoalScored(team);
    this.emitHudSnapshot(true);
  }

  private endMatch(): void {
    this.phase = 'over';
    if (this.primaryBall) this.primaryBall.mesh.visible = true;
    this.syncPrivateBallInstances();
    this.matchRunning = false;
    this.hideBanner();
    this.hideLuckyToast();
    this.goalCover = { blue: 0, orange: 0 };
    this.pendingCover = { blue: 0, orange: 0 };
    this.pendingBallRadius = BASE_BALL_R;
    this.setupRoster(true);
    this.callbacks.onMatchEnd(this.scoreBlue, this.scoreOrange);
    this.emitHudSnapshot(true);
  }

  private updateCamera(dt: number): void {
    if (!this.playerCar) return;

    if (this.isGocarMode() && this.gocarWorld && this.gocarContestants.length > 0) {
      const pGc = this.gocarContestants[0];
      const focusGc = this.getGocarSpectateTarget() ?? pGc;
      const focusBall = this.getGocarFocusBall(focusGc);
      const focusCar = focusGc.car;
      const world = this.gocarWorld;
      const hole = world.holes[Math.min(world.holes.length - 1, Math.max(0, focusGc.holeIndex))];
      const cx = getGocarLaneCenterX(focusGc.laneIdx, world.laneCount);
      const maxCamZ = world.holes[0].zStart + GOCAR_HOLE1_BACK_EXT - 2.0;

      if (this.phase === 'menu' || this.phase === 'over') {
        const a = performance.now() * 0.00035;
        _dPos.set(
          THREE.MathUtils.clamp(
            focusCar.pos.x + Math.sin(a) * 11,
            cx - GOCAR_LANE_HALF_W + 3,
            cx + GOCAR_LANE_HALF_W - 3,
          ),
          focusCar.pos.y + 7.2 + Math.sin(a * 1.4) * 0.6,
          Math.min(maxCamZ, focusCar.pos.z + 13.5 + Math.cos(a) * 2.5),
        );
        _dLook.set(focusBall.pos.x, focusBall.pos.y + 0.8, focusBall.pos.z - 12);
        const alpha = 1 - Math.exp(-3.8 * dt);
        this.camPosCurrent.lerp(_dPos, alpha);
        this.camLookCurrent.lerp(_dLook, alpha);
        this.camera.position.copy(this.camPosCurrent);
        this.camera.lookAt(this.camLookCurrent);
        return;
      }

      if (this.ballCam) {
        // High-stability vehicular golf camera: frames car, active ball, and fairway flag
        const cupX = cx + hole.cupU;
        const cupZ = hole.zStart - hole.cupV;

        _fwd.set(0, 0, -1).applyQuaternion(focusCar.quat);
        _fwd.y = 0;
        if (_fwd.lengthSq() < 0.01) _fwd.set(0, 0, -1);
        _fwd.normalize();

        _c2b.subVectors(focusBall.pos, focusCar.pos);
        _c2b.y = 0;
        const dBall = _c2b.length();

        // Direction from ball towards the cup
        _v0.set(cupX - focusBall.pos.x, 0, cupZ - focusBall.pos.z);
        if (_v0.lengthSq() > 0.01) _v0.normalize();
        else _v0.set(0, 0, -1);

        // Stabilize camera direction: never invert 180° when car crosses or orbits the ball
        if (dBall > 0.4) {
          _c2b.normalize();
          // If car is driving past or away from ball, blend with car forward to prevent camera inversion
          if (_c2b.dot(_fwd) < 0.15) {
            _c2b.lerp(_fwd, 0.72).normalize();
          }
        } else {
          _c2b.copy(_fwd);
        }

        const camDist = THREE.MathUtils.clamp(14.2 + dBall * 0.22, 13.0, 23.0);
        const camH = THREE.MathUtils.clamp(6.8 + dBall * 0.16, 6.2, 11.5);

        _dPos.copy(focusCar.pos).addScaledVector(_c2b, -camDist);
        _dPos.y = Math.max(focusCar.pos.y + camH, focusBall.pos.y + 4.8);

        // Smooth lookahead framing ball (65%), car (20%), and cup ahead (15%)
        _dLook.set(
          focusBall.pos.x * 0.65 + focusCar.pos.x * 0.20 + cupX * 0.15,
          Math.max(focusBall.pos.y, focusCar.pos.y) + 1.8,
          focusBall.pos.z * 0.65 + focusCar.pos.z * 0.20 + cupZ * 0.15,
        );
      } else {
        _fwd.set(0, 0, -1).applyQuaternion(focusCar.quat);
        _fwd.y = 0;
        if (_fwd.lengthSq() < 0.01) _fwd.set(0, 0, -1);
        _fwd.normalize();
        _dPos.copy(focusCar.pos).addScaledVector(_fwd, -14.5);
        _dPos.y = focusCar.pos.y + 6.2;
        _dLook.copy(focusCar.pos).addScaledVector(_fwd, 14);
        _dLook.y = focusCar.pos.y + 2.0;
      }

      _dPos.x = THREE.MathUtils.clamp(_dPos.x, cx - GOCAR_LANE_HALF_W + 2.5, cx + GOCAR_LANE_HALF_W - 2.5);
      _dPos.z = Math.min(maxCamZ, _dPos.z);

      const alpha = 1 - Math.exp(-8.5 * dt);
      this.camPosCurrent.lerp(_dPos, alpha);
      this.camLookCurrent.lerp(_dLook, alpha);
      this.camera.position.copy(this.camPosCurrent);
      if (this.cameraShake > 0) {
        this.cameraShake = Math.max(0, this.cameraShake - dt * 1.4);
        this.camera.position.x += (Math.random() - 0.5) * this.cameraShake * 1.5;
        this.camera.position.y += (Math.random() - 0.5) * this.cameraShake * 1.5;
      }
      this.camera.lookAt(this.camLookCurrent);
      return;
    }

    if (this.phase === 'menu' || this.phase === 'over') {
      const a = performance.now() * 0.00028;
      _dPos.set(Math.cos(a) * 18 + 2, 7.2 + Math.sin(a * 1.4) * 1.1, Math.sin(a) * 18 + 6);
      _dLook.set(0.5, 2.4, 2);
      const alpha = 1 - Math.exp(-3.5 * dt);
      this.camPosCurrent.lerp(_dPos, alpha);
      this.camLookCurrent.lerp(_dLook, alpha);
      this.camera.position.copy(this.camPosCurrent);
      this.camera.lookAt(this.camLookCurrent);
      return;
    }

    if (this.phase === 'goal') {
      const t = (2.6 - this.phaseTimer) * 0.6;
      _dPos.set(
        this.goalCamFocus.x + Math.sin(t) * 28,
        Math.max(8, this.goalCamFocus.y + 11),
        this.goalCamFocus.z + (this.goalCamFocus.z > 0 ? -34 : 34),
      );
      _dLook.copy(this.goalCamFocus);
    } else if (this.phase === 'replay') {
      const focus = this.ball.pos;
      const zOffset = (this.replayGoalTeam === 'orange' ? -1 : 1) * 24;
      _dPos.set(
        THREE.MathUtils.clamp(
          focus.x + (this.goalCamFocus.x >= 0 ? -1 : 1) * 22,
          -this.arena.HALF_W + 4,
          this.arena.HALF_W - 4,
        ),
        THREE.MathUtils.clamp(focus.y + 11, 6, this.arena.HEIGHT - 4),
        THREE.MathUtils.clamp(
          focus.z + zOffset,
          -this.arena.HALF_L + 4,
          this.arena.HALF_L - 4,
        ),
      );
      _dLook.copy(focus);
    } else if (this.ballCam) {
      _c2b.subVectors(this.ball.pos, this.playerCar.pos);
      _c2b.y = 0;
      if (_c2b.lengthSq() < 0.5) _c2b.set(0, 0, -1);
      _c2b.normalize();
      _dPos.copy(this.playerCar.pos).addScaledVector(_c2b, -14.5);
      _dPos.y += 6.2;
      _dLook.copy(this.ball.pos).lerp(this.playerCar.pos, 0.25);
      _dLook.y = Math.max(1.8, _dLook.y);
    } else {
      _fwd.set(0, 0, -1).applyQuaternion(this.playerCar.quat);
      _fwd.y = 0;
      if (_fwd.lengthSq() < 0.01) _fwd.set(0, 0, -1);
      _fwd.normalize();
      _dPos.copy(this.playerCar.pos).addScaledVector(_fwd, -14.5);
      _dPos.y += 5.8;
      _dLook.copy(this.playerCar.pos).addScaledVector(_fwd, 12);
      _dLook.y += 2.2;
    }

    _dPos.x = THREE.MathUtils.clamp(_dPos.x, -this.arena.HALF_W + 2.5, this.arena.HALF_W - 2.5);
    _dPos.z = THREE.MathUtils.clamp(_dPos.z, -this.arena.HALF_L - 8, this.arena.HALF_L + 8);
    _dPos.y = Math.max(2.2, Math.min(this.arena.HEIGHT - 2, _dPos.y));

    const alpha = 1 - Math.exp(-8.5 * dt);
    this.camPosCurrent.lerp(_dPos, alpha);
    this.camLookCurrent.lerp(_dLook, alpha);
    this.camera.position.copy(this.camPosCurrent);
    if (this.cameraShake > 0) {
      this.cameraShake = Math.max(0, this.cameraShake - dt * 1.4);
      this.camera.position.x += (Math.random() - 0.5) * this.cameraShake * 2.1;
      this.camera.position.y += (Math.random() - 0.5) * this.cameraShake * 2.1;
    }
    this.camera.lookAt(this.camLookCurrent);
  }

  private placeGocarContestantOnHole(gc: GocarContestantState, holeIdx: number): void {
    const world = this.gocarWorld;
    if (!world) return;
    const h = world.holes[Math.min(world.holes.length - 1, Math.max(0, holeIdx))];
    const cx = getGocarLaneCenterX(gc.laneIdx, world.laneCount);

    const nBalls = gc.balls.length;
    const offsets: Array<[number, number]> = [];
    if (nBalls === 1) {
      offsets.push([0, 0]);
    } else if (nBalls === 2) {
      offsets.push([-4.8, 0], [4.8, 0]);
    } else if (nBalls === 3) {
      offsets.push([-6.2, -1.2], [0, 2.2], [6.2, -1.2]);
    } else {
      const perRow = Math.min(5, Math.ceil(Math.sqrt(nBalls * 1.5)));
      const spacingX = Math.min(6.8, 30 / Math.max(1, perRow - 1));
      const spacingZ = 5.2;
      const numRows = Math.ceil(nBalls / perRow);
      for (let i = 0; i < nBalls; i++) {
        const row = Math.floor(i / perRow);
        const col = i % perRow;
        const countInRow = Math.min(perRow, nBalls - row * perRow);
        const rowWidth = (countInRow - 1) * spacingX;
        const du = -rowWidth / 2 + col * spacingX;
        const dv = (row - (numRows - 1) / 2) * spacingZ;
        offsets.push([du, dv]);
      }
    }

    let leadBallX = cx + h.teeU;
    let leadBallZ = h.zStart - h.teeBallV;
    let leadGroundY = evaluateHoleHeightAndSurface(h, h.teeU, h.teeBallV).y;

    for (let bi = 0; bi < nBalls; bi++) {
      const b = gc.balls[bi];
      const [du, dv] = offsets[bi] ?? [0, 0];
      const u = THREE.MathUtils.clamp(h.teeU + du, -GOCAR_LANE_HALF_W + 4.5, GOCAR_LANE_HALF_W - 4.5);
      const v = h.teeBallV + dv;
      const bx = cx + u;
      const bz = h.zStart - v;
      const by = evaluateHoleHeightAndSurface(h, u, v).y;
      b.pos.set(bx, by + GOCAR_BALL_R, bz);
      b.vel.set(0, 0, 0);
      b.angVel.set(0, 0, 0);
      b.lastSafePos.copy(b.pos);
      b.sunk = false;
      b.sunkAnimTimer = 0;
      b.cupSettleTimer = 0;
      b.waterTimer = 0;
      b.asleep = false;
      b.mesh.position.copy(b.pos);
      b.mesh.quaternion.identity();
      b.mesh.scale.setScalar(1);
      b.mesh.visible = true;
      b.shadowRing.position.set(bx, by + 0.14, bz);
      b.shadowRing.visible = true;
      if (bi === 0) {
        leadBallX = bx;
        leadBallZ = bz;
        leadGroundY = by;
      }
    }

    const carX = cx + h.teeU;
    const carZ = h.zStart - h.teeCarV;
    const carGroundY = evaluateHoleHeightAndSurface(h, h.teeU, h.teeCarV).y;
    gc.car.pos.set(carX, carGroundY + 1.05, carZ);
    gc.car.vel.set(0, 0, 0);
    gc.car.quat.identity();
    gc.car.boost = 100;
    gc.car.grounded = true;
    gc.car.groundNormal.set(0, 1, 0);
    gc.car.jumpsLeft = 2;
    gc.car.flipTimer = 0;
    gc.car.hitCooldown = 0;
    gc.car.isBoosting = false;
    gc.car.wheelSpin = 0;
    gc.car.steerVisual = 0;

    if (gc.car.isPlayer && this.camera) {
      this.camPosCurrent.set(carX, carGroundY + 7.2, carZ + 14.5);
      this.camLookCurrent.set(leadBallX, leadGroundY + 1.4, leadBallZ - 8);
      this.camera.position.copy(this.camPosCurrent);
      this.camera.lookAt(this.camLookCurrent);
    }
  }

  private resetGocarPlayerCarToBall(): void {
    if (!this.gocarWorld || this.gocarContestants.length === 0) return;
    const gc = this.gocarContestants[0];
    if (gc.holeFinished || gc.celebrationTimer > 0 || gc.finished) return;
    const targetBall = this.getGocarFocusBall(gc);
    const h = this.gocarWorld.holes[gc.holeIndex];
    const cx = getGocarLaneCenterX(gc.laneIdx, this.gocarWorld.laneCount);
    const cupX = cx + h.cupU;
    const cupZ = h.zStart - h.cupV;

    _v0.set(cupX - targetBall.pos.x, 0, cupZ - targetBall.pos.z);
    if (_v0.lengthSq() < 0.01) _v0.set(0, 0, -1);
    _v0.normalize();

    const targetX = THREE.MathUtils.clamp(targetBall.pos.x - _v0.x * 9.5, cx - 21, cx + 21);
    const targetZ = THREE.MathUtils.clamp(targetBall.pos.z - _v0.z * 9.5, h.zEnd + 2.5, h.zStart - 2.5);
    sampleGocarTerrain(this.gocarWorld.holes, cx, targetX, targetZ, this.gocarTerrainSample);
    gc.car.pos.set(targetX, this.gocarTerrainSample.y + 1.1, targetZ);
    gc.car.vel.set(0, 0, 0);
    const yaw = Math.atan2(-_v0.x, -_v0.z);
    gc.car.quat.setFromAxisAngle(_yAxis, yaw);
    gc.car.grounded = true;
    gc.car.groundNormal.set(
      this.gocarTerrainSample.nx,
      this.gocarTerrainSample.ny,
      this.gocarTerrainSample.nz,
    );
    this.sound.playPickup(false);
    this.showBanner('ALIGNED TO BALL', 'READY TO SHOOT', '#38bdf8', 700);
  }

  private getGocarAIInput(gc: GocarContestantState, simDt: number): CarInput {
    const world = this.gocarWorld;
    if (!world || gc.finished || gc.holeFinished || gc.celebrationTimer > 0) return IDLE_CAR_INPUT;
    const h = world.holes[gc.holeIndex];
    const cx = getGocarLaneCenterX(gc.laneIdx, world.laneCount);
    const car = gc.car;
    const carU = car.pos.x - cx;
    const carV = h.zStart - car.pos.z;

    // 1. Stuck recovery maneuver
    if (gc.aiUnstuckTimer > 0) {
      gc.aiUnstuckTimer = Math.max(0, gc.aiUnstuckTimer - simDt);
      return {
        throttle: -1,
        steer: gc.aiUnstuckSteer,
        boost: false,
        drift: false,
        jump: gc.aiUnstuckTimer > 0.56 && car.grounded,
      };
    }

    _fwd.set(0, 0, -1).applyQuaternion(car.quat);
    _fwd.y = 0;
    if (_fwd.lengthSq() < 0.001) _fwd.set(0, 0, -1);
    _fwd.normalize();
    _rgt.set(1, 0, 0).applyQuaternion(car.quat);
    _rgt.y = 0;
    _rgt.normalize();

    const hasTinyCup = this.hasGocarPower('tiny_cup');
    const hasBlackIce = this.hasGocarPower('black_ice');
    const hasHeavyGrav = this.hasGocarPower('heavy_gravity');
    const hasMoon = this.hasGocarPower('moon_bounce');
    const hasBallOilSlick = this.hasGocarPower('ball_oil_slick');
    const hasBallIceGrip = this.hasGocarPower('ball_ice_grip');
    const hasBallStickyTurf = this.hasGocarPower('ball_sticky_turf');
    const hasBallTerrainRoll = this.hasGocarPower('ball_terrain_roll');
    const hasBallLowGravity = this.hasGocarPower('ball_low_gravity');
    const hasBallGlide = this.hasGocarPower('ball_glide');
    const cupSpeedChaos = this.gocarChaosModifiers.cup_speed + this.gocarChaosModifiers.cup_surge * (0.7 + 0.6 * Math.sin(world.getSimTime() * 2.2 + gc.laneIdx));
    const maxSinkSpeed = (23.0 - h.index * 0.34) * (hasTinyCup ? 0.85 : 1.0) * (1 + cupSpeedChaos * 2.5);

    // Choose best unsunk ball (prefer nearest unsunk ball that isn't already rolling accurately into the cup)
    let chosenIdx = gc.aiCachedTargetBallIdx;
    gc.aiPlanTimer -= simDt;
    const cachedTarget = gc.balls[chosenIdx];
    const cachedTargetDrift = cachedTarget
      ? Math.hypot(cachedTarget.pos.x - cx - gc.aiCachedPredBallU, h.zStart - cachedTarget.pos.z - gc.aiCachedPredBallV)
      : Infinity;
    const needReplan =
      gc.aiPlanTimer <= 0 ||
      !cachedTarget ||
      cachedTarget.sunk ||
      cachedTargetDrift > Math.max(7.5, cachedTarget ? Math.hypot(cachedTarget.vel.x, cachedTarget.vel.z) * 0.42 : 7.5);

    if (needReplan) {
      gc.aiPlanTimer = (this.gocarContestants.length >= 12 ? 0.22 : 0.12) * difficultyProfile(this.aiDifficulty).replan;

      let bestIdx = -1;
      let bestScore = Infinity;
      let anyUnsunk = -1;

      for (let bi = 0; bi < gc.balls.length; bi++) {
        const b = gc.balls[bi];
        if (b.sunk) continue;
        if (anyUnsunk === -1) anyUnsunk = bi;
        const bU = b.pos.x - cx;
        const bV = h.zStart - b.pos.z;
        const toCupU = h.cupU - bU;
        const toCupV = h.cupV - bV;
        const dCup = Math.hypot(toCupU, toCupV) || 0.001;
        const bSpd = Math.hypot(b.vel.x, b.vel.z);
        const align = bSpd > 2.5 ? (b.vel.x * toCupU + -b.vel.z * toCupV) / (bSpd * dCup) : 0;
        const alreadySinking =
          dCup < 40 && bSpd > 2.8 && bSpd <= maxSinkSpeed * 1.05 && align > 0.96;
        const dCar = Math.hypot(bU - carU, bV - carV);
        const clearLineToCup = world.hasClearSegment(h, bU, bV, h.cupU, h.cupV, 1.4, true);
        const score = scoreGocarAiBallTarget({
          carDistance: dCar,
          cupDistance: dCup,
          ballSpeed: bSpd,
          cupAlignment: align,
          alreadySinking,
          clearLineToCup,
        });
        if (score < bestScore) {
          bestScore = score;
          bestIdx = bi;
        }
      }

      if (bestIdx === -1) bestIdx = anyUnsunk;
      if (bestIdx === -1) return IDLE_CAR_INPUT;
      chosenIdx = bestIdx;
      gc.aiCachedTargetBallIdx = chosenIdx;
      gc.activeBallIdx = chosenIdx;

      const targetBall = gc.balls[chosenIdx];
      const ballU = targetBall.pos.x - cx;
      const ballV = h.zStart - targetBall.pos.z;
      const ballVelU = targetBall.vel.x;
      const ballVelV = -targetBall.vel.z;
      const ballSpeed = Math.hypot(ballVelU, ballVelV);
      const rawCarToBall = Math.hypot(ballU - carU, ballV - carV);
      const tLook = ballSpeed > 1.5 ? THREE.MathUtils.clamp(rawCarToBall / 48, 0.04, 0.28) : 0;

      let predBallU = ballU;
      let predBallV = ballV;
      if (tLook > 0) {
        const candU = ballU + ballVelU * tLook;
        const candV = ballV + ballVelV * tLook;
        if (world.hasClearSegment(h, ballU, ballV, candU, candV, 1.4, true)) {
          predBallU = THREE.MathUtils.clamp(candU, -21, 21);
          predBallV = THREE.MathUtils.clamp(candV, 4, h.length - 3);
        }
      }

      const shotPlan = world.planBallShot(gc.laneIdx, gc.holeIndex, predBallU, predBallV);
      const b2tU = shotPlan.targetU - predBallU;
      const b2tV = shotPlan.targetV - predBallV;
      const b2tDist = Math.hypot(b2tU, b2tV) || 1;
      const shotDirU = b2tU / b2tDist;
      const shotDirV = b2tV / b2tDist;

      const ballSurf = evaluateHoleHeightAndSurface(h, ballU, ballV).surface;
      const pathAnalysis = world.analyzeShotPath(
        gc.holeIndex,
        predBallU,
        predBallV,
        shotPlan.targetU,
        shotPlan.targetV,
      );
      const chaos = this.gocarChaosModifiers;
      const frictionMult = (hasBallOilSlick || hasBlackIce ? 0.42 : hasHeavyGrav ? 1.6 : hasMoon ? 0.78 : 1.0)
        + (hasBallIceGrip ? 0.72 : 0) + (hasBallStickyTurf ? 1.2 : 0) + (hasBallTerrainRoll ? -0.25 : 0)
        + chaos.ball_drag * 7.5 + chaos.ball_sticky * 5.5 + chaos.ball_stasis * 1.4;
      const effectiveFric = pathAnalysis.effectiveFriction * frictionMult;
      const gravScale = Math.max(0.12, (hasHeavyGrav ? 1.45 : hasMoon ? 0.58 : 1.0)
        - (hasBallLowGravity ? 0.38 : 0) - (hasBallGlide ? 0.28 : 0)
        + chaos.ball_gravity * 1.45 + chaos.ball_gravity_crush * 1.45 - chaos.ball_gravity_flip * 1.8);
      const dY = pathAnalysis.endY - pathAnalysis.startY;
      const climbHeight = Math.max(dY, pathAnalysis.crestRise);
      const distCup = Math.hypot(h.cupU - ballU, h.cupV - ballV) || 0.001;

      let targetCarSpd: number;
      if (shotPlan.needLaunchPower) {
        targetCarSpd = hasHeavyGrav ? 64 : 58;
      } else if (shotPlan.isFinalPutt) {
        const arrivalSpd = Math.min(maxSinkSpeed * 0.42, 4.0);
        let desiredBallSpd = distCup * effectiveFric + arrivalSpd;
        if (climbHeight > 0.2) {
          desiredBallSpd += Math.sqrt(2 * 26 * gravScale * climbHeight) * 1.1;
        } else if (dY < -0.15) {
          desiredBallSpd -= Math.sqrt(2 * 22 * gravScale * -dY) * 0.85;
        }
        if (ballSurf === 'bunker' && !hasBallTerrainRoll) {
          desiredBallSpd += distCup < 14 ? 11 : 17;
        }
        const maxCupEntry = dY > 1.8 ? 34 : Math.min(maxSinkSpeed * 0.84, 17.0);
        const hazardCap = dY > 1.8 ? maxCupEntry : Math.max(6.8, pathAnalysis.maxSafeBallSpeed);
        const minTapSpd = hasBlackIce ? 3.2 : dY < -0.75 ? 3.8 : 5.0;
        desiredBallSpd = THREE.MathUtils.clamp(
          desiredBallSpd,
          minTapSpd,
          Math.min(maxCupEntry, hazardCap),
        );
        targetCarSpd = THREE.MathUtils.clamp(desiredBallSpd / 1.66, 2.8, 26);
      } else {
        let desiredBallSpd = b2tDist * effectiveFric + 7.5;
        if (climbHeight > 0.25) {
          desiredBallSpd += Math.sqrt(2 * 28 * gravScale * climbHeight) * 1.15;
        } else if (dY < -0.3) {
          desiredBallSpd = Math.max(7.0, desiredBallSpd - Math.sqrt(2 * 22 * gravScale * -dY) * 0.75);
        }
        if (ballSurf === 'bunker' && !hasBallTerrainRoll) {
          desiredBallSpd += b2tDist < 16 ? 12 : 18;
        }
        if (pathAnalysis.crestRise < 1.5 && ballSurf !== 'bunker') {
          desiredBallSpd = Math.min(desiredBallSpd, Math.max(9.0, pathAnalysis.maxSafeBallSpeed));
        }
        targetCarSpd = THREE.MathUtils.clamp(desiredBallSpd / 1.66, 6.0, 54);
      }
      const chaosShotSpeedScale = THREE.MathUtils.clamp(
        1 + chaos.ball_drag * 0.55 + chaos.ball_sticky * 0.48 + chaos.ball_stasis * 0.24
          - chaos.ball_turbo * 0.4 - chaos.ball_speed_burst * 0.35 - chaos.ball_homing * 0.28
          + chaos.ball_speed_limit * 0.62 + chaos.cup_push * 0.3 + chaos.cup_decoy * 0.35
          - chaos.cup_pull * 0.26 - chaos.cup_vacuum * 0.4,
        0.18, 2.1,
      );
      targetCarSpd = THREE.MathUtils.clamp(targetCarSpd * chaosShotSpeedScale, 2.8, 62);

      const c2bU = predBallU - carU;
      const c2bV = predBallV - carV;
      const c2bDist = Math.hypot(c2bU, c2bV) || 0.001;
      const alignDot = (c2bU / c2bDist) * shotDirU + (c2bV / c2bDist) * shotDirV;
      const perpErr = Math.abs((carU - predBallU) * -shotDirV + (carV - predBallV) * shotDirU);
      const clearCarToBall = world.hasClearSegment(h, carU, carV, predBallU, predBallV, 1.3, true);
      const linedUp =
        alignDot > 0.84 &&
        perpErr < (shotPlan.isFinalPutt ? 1.85 : 2.55) &&
        c2bDist < 18.0 &&
        clearCarToBall;

      let aimU = predBallU;
      let aimV = predBallV;
      if (!linedUp) {
        const stageDist = shotPlan.isFinalPutt ? 7.2 : 8.2;
        let goalStage = world.findSafeStagingPoint(
          gc.holeIndex,
          predBallU,
          predBallV,
          shotDirU,
          shotDirV,
          stageDist,
        );
        if (alignDot < 0.3 && c2bDist < 11.5 && clearCarToBall) {
          const perpU = -shotDirV;
          const perpV = shotDirU;
          const sidePosU = predBallU + perpU * 8.2 - shotDirU * 4.2;
          const sidePosV = predBallV + perpV * 8.2 - shotDirV * 4.2;
          const sideNegU = predBallU - perpU * 8.2 - shotDirU * 4.2;
          const sideNegV = predBallV - perpV * 8.2 - shotDirV * 4.2;
          const posClear = world.isPointClear(h, sidePosU, sidePosV, 1.5, true);
          const negClear = world.isPointClear(h, sideNegU, sideNegV, 1.5, true);
          const carSide = (carU - predBallU) * perpU + (carV - predBallV) * perpV;
          const choosePos = posClear && (!negClear || carSide >= 0);
          if (posClear || negClear) {
            goalStage = choosePos ? { u: sidePosU, v: sidePosV } : { u: sideNegU, v: sideNegV };
          }
        }
        const route = world.planCarRoute(gc.holeIndex, carU, carV, goalStage.u, goalStage.v);
        aimU = route.aimU;
        aimV = route.aimV;
      }

      gc.aiCachedAimU = aimU + difficultyAimError(difficultyProfile(this.aiDifficulty), car.idx, this.playElapsed || 0) * 0.15;
      gc.aiCachedAimV = aimV;
      gc.aiCachedShotDirU = shotDirU;
      gc.aiCachedShotDirV = shotDirV;
      gc.aiCachedTargetCarSpd = targetCarSpd;
      gc.aiCachedLinedUp = linedUp;
      gc.aiCachedWaitForGate = shotPlan.waitForGate;
      gc.aiCachedNeedLaunch = shotPlan.needLaunchPower;
      gc.aiCachedFinalPutt = shotPlan.isFinalPutt;
      gc.aiCachedPredBallU = predBallU;
      gc.aiCachedPredBallV = predBallV;
    }

    const targetBall = gc.balls[gc.aiCachedTargetBallIdx];
    if (!targetBall || targetBall.sunk) return IDLE_CAR_INPUT;

    const liveBallU = targetBall.pos.x - cx;
    const liveBallV = h.zStart - targetBall.pos.z;
    const liveBallSpd = Math.hypot(targetBall.vel.x, targetBall.vel.z);
    const toCupU = h.cupU - liveBallU;
    const toCupV = h.cupV - liveBallV;
    const liveDistCup = Math.hypot(toCupU, toCupV) || 0.001;
    const ballCupAlign =
      liveBallSpd > 2.5 ? (targetBall.vel.x * toCupU + -targetBall.vel.z * toCupV) / (liveBallSpd * liveDistCup) : 0;

    const carSpd = car.vel.length();
    const fwdSpeed = car.vel.dot(_fwd);

    // 2. Live check: if chosen ball is already rolling cleanly into the cup, shadow gently behind it
    if (
      liveDistCup < 40 &&
      liveBallSpd > 2.8 &&
      liveBallSpd <= maxSinkSpeed * 1.05 &&
      ballCupAlign > 0.96
    ) {
      const cupDirU = toCupU / liveDistCup;
      const cupDirV = toCupV / liveDistCup;
      const shadowU = THREE.MathUtils.clamp(liveBallU - cupDirU * 10, -20.5, 20.5);
      const shadowV = THREE.MathUtils.clamp(liveBallV - cupDirV * 10, 4, h.length - 3);
      const toShadowX = cx + shadowU - car.pos.x;
      const toShadowZ = h.zStart - shadowV - car.pos.z;
      const shadowDist = Math.hypot(toShadowX, toShadowZ) || 1;
      const nx = toShadowX / shadowDist;
      const nz = toShadowZ / shadowDist;
      const fwdDot = _fwd.x * nx + _fwd.z * nz;
      const rightDot = _rgt.x * nx + _rgt.z * nz;
      let steer = THREE.MathUtils.clamp(-rightDot * 2.2, -1, 1);
      if (fwdSpeed < -1.2) steer = -steer;
      return {
        throttle: shadowDist > 5 && fwdDot > 0.4 ? 0.45 : 0.0,
        steer,
        boost: false,
        drift: false,
        jump: false,
      };
    }

    // 3. Recompute fine strike alignment using cached shotDir + live ball coords at full tick rate
    const shotDirU = gc.aiCachedShotDirU;
    const shotDirV = gc.aiCachedShotDirV;
    const targetCarSpd = gc.aiCachedTargetCarSpd;
    const c2bU = liveBallU - carU;
    const c2bV = liveBallV - carV;
    const c2bDist = Math.hypot(c2bU, c2bV) || 0.001;
    const alignDot = (c2bU / c2bDist) * shotDirU + (c2bV / c2bDist) * shotDirV;
    const perpErr = Math.abs((carU - liveBallU) * -shotDirV + (carV - liveBallV) * shotDirU);
    const linedUp =
      gc.aiCachedLinedUp &&
      alignDot > 0.8 &&
      perpErr < (gc.aiCachedFinalPutt ? 2.0 : 2.75) &&
      c2bDist < 19.0;

    const brakeDistNeeded =
      carSpd > targetCarSpd ? (carSpd * carSpd - targetCarSpd * targetCarSpd) / 76 : 0;
    const comingInWayTooHot =
      linedUp && c2bDist < 5.2 && carSpd > targetCarSpd + 9.5 && targetCarSpd < 18;

    let aimU = gc.aiCachedAimU;
    let aimV = gc.aiCachedAimV;
    if (comingInWayTooHot) {
      const perpU = -shotDirV;
      const perpV = shotDirU;
      const sideSign = (carU - liveBallU) * perpU + (carV - liveBallV) * perpV >= 0 ? 1 : -1;
      aimU = liveBallU + perpU * sideSign * 6.5 - shotDirU * 4.5;
      aimV = liveBallV + perpV * sideSign * 6.5 - shotDirV * 4.5;
    } else if (linedUp) {
      if (c2bDist > 4.2) {
        aimU = liveBallU - shotDirU * (GOCAR_BALL_R * 0.68);
        aimV = liveBallV - shotDirV * (GOCAR_BALL_R * 0.68);
      } else {
        aimU = liveBallU + shotDirU * 4.0;
        aimV = liveBallV + shotDirV * 4.0;
      }
    }

    const aimX = cx + THREE.MathUtils.clamp(aimU, -21.2, 21.2);
    const aimZ = h.zStart - aimV;
    const toAimX = aimX - car.pos.x;
    const toAimZ = aimZ - car.pos.z;
    const toAimLen = Math.hypot(toAimX, toAimZ) || 1;
    const nx = toAimX / toAimLen;
    const nz = toAimZ / toAimLen;
    const fwdDot = _fwd.x * nx + _fwd.z * nz;
    const rightDot = _rgt.x * nx + _rgt.z * nz;

    let rawSteer = THREE.MathUtils.clamp(-rightDot * 2.4, -1, 1);
    let throttle = 1.0;
    let boost = false;

    if (comingInWayTooHot) {
      throttle = -1.0;
    } else if (linedUp && gc.aiCachedWaitForGate && c2bDist < 10.5) {
      throttle = carSpd > 2.0 ? -0.55 : 0.0;
      rawSteer = THREE.MathUtils.clamp(-rightDot * 2.2, -1, 1);
    } else if (fwdDot < -0.45 && toAimLen < 11.5) {
      throttle = -0.9;
    } else if (linedUp) {
      if (carSpd > targetCarSpd + 1.4 && (c2bDist <= brakeDistNeeded + 2.8 || c2bDist < 8.0)) {
        throttle = carSpd > targetCarSpd + 5.5 ? -1.0 : -0.55;
      } else if (carSpd > targetCarSpd + 0.6) {
        throttle = 0.0;
      } else if (carSpd < targetCarSpd - 5.5) {
        throttle = 1.0;
        boost =
          (gc.aiCachedNeedLaunch || targetCarSpd > 38) &&
          c2bDist > brakeDistNeeded + 10 &&
          fwdDot > 0.9 &&
          Math.random() < Math.min(1, gc.skill * difficultyProfile(this.aiDifficulty).golfSkill);
      } else {
        throttle = THREE.MathUtils.clamp((targetCarSpd - carSpd) * 0.2 + 0.22, 0.12, 0.85);
      }
    } else {
      if (targetCarSpd < 26 && c2bDist < brakeDistNeeded + 4.5 && fwdSpeed > targetCarSpd + 4) {
        throttle = -0.85;
      } else if (toAimLen < 9.5 && fwdDot < 0.75) {
        throttle = 0.5;
      } else if (toAimLen < 11.0 && targetCarSpd < 20) {
        throttle = THREE.MathUtils.clamp((targetCarSpd + 5 - carSpd) * 0.12 + 0.35, 0.0, 0.8);
      } else {
        throttle = fwdDot < 0.15 ? 0.65 : 1.0;
      }
      boost =
        fwdDot > 0.9 &&
        toAimLen > 18 &&
        c2bDist > brakeDistNeeded + 14 &&
        carSpd < 56 &&
        Math.random() < Math.min(1, gc.skill * 0.85 * difficultyProfile(this.aiDifficulty).golfSkill);
    }

    const steer = fwdSpeed < -1.2 ? -rawSteer : rawSteer;
    const drift = !linedUp && !comingInWayTooHot && fwdDot < 0.52 && toAimLen > 7 && carSpd > 15;

    return {
      throttle,
      steer,
      boost,
      drift,
      jump: false,
    };
  }

  private updateGocarSimulation(simDt: number): void {
    const world = this.gocarWorld;
    if (!world || this.gocarContestants.length === 0) return;

    const focusGc = this.getGocarSpectateTarget() ?? this.gocarContestants[0];
    updateGocarChaosModifiers(this.gocarHolePowers, this.gocarChaosModifiers);
    world.update(simDt, focusGc.holeIndex, focusGc.laneIdx, this.gocarHolePowers);

    if (focusGc.car && this.mainLight) {
      this.mainLight.position.set(focusGc.car.pos.x + 25, 68, focusGc.car.pos.z + 30);
      this.mainLight.target.position.copy(focusGc.car.pos);
      this.mainLight.target.updateMatrixWorld();
    }

    const hasCrosswind = this.hasGocarPower('crosswind');
    const hasTinyCup = this.hasGocarPower('tiny_cup');
    const hasMegaCup =
      this.hasGocarPower('mega_cup') ||
      this.hasGocarPower('cup_funnel') ||
      this.hasGocarPower('vortex_funnel');
    const hasCupVacuum =
      this.hasGocarPower('cup_vacuum') ||
      this.hasGocarPower('magnet_cup') ||
      this.hasGocarPower('gravity_well');
    const hasWormholeCup =
      this.hasGocarPower('wormhole_cup') || this.hasGocarPower('phantom_cup');
    const hasAutoPutt =
      this.hasGocarPower('auto_putt') ||
      this.hasGocarPower('homing_glide') ||
      this.hasGocarPower('aim_tracer');
    const hasRepulsor = this.hasGocarPower('cup_repulsor');
    const hasBlackIce = this.hasGocarPower('black_ice');
    const hasHeavyGrav = this.hasGocarPower('heavy_gravity');
    const hasMoon =
      this.hasGocarPower('moon_bounce') ||
      this.hasGocarPower('zero_gravity') ||
      this.hasGocarPower('antigravity_zone');
    const hasQuake = this.hasGocarPower('quake_tremor');
    const hasCurve = this.hasGocarPower('curve_spin');
    const hasSuperNitro =
      this.hasGocarPower('super_nitro') ||
      this.hasGocarPower('sonic_boom') ||
      this.hasGocarPower('overdrive_kick');
    const hasClusterStrike =
      this.hasGocarPower('cluster_strike') || this.hasGocarPower('billiards_split');
    const hasWaterFreeze = this.hasGocarPower('water_freeze');
    const hasHazardShield =
      this.hasGocarPower('hazard_shield') || this.hasGocarPower('crater_shield');
    const hasSuperAnchor =
      this.hasGocarPower('speed_brake') || this.hasGocarPower('quantum_anchor');
    const hasInfBoost =
      this.hasGocarPower('infinite_boost') ||
      this.hasGocarPower('afterburner') ||
      this.hasGocarPower('hyperdrive_pulse');
    const chaos = this.gocarChaosModifiers;
    const hasBallOilSlick = this.hasGocarPower('ball_oil_slick');
    const hasBallIceGrip = this.hasGocarPower('ball_ice_grip');
    const hasBallStickyTurf = this.hasGocarPower('ball_sticky_turf');
    const hasBallTerrainRoll = this.hasGocarPower('ball_terrain_roll');
    const hasBallLowGravity = this.hasGocarPower('ball_low_gravity');
    const hasBallGlide = this.hasGocarPower('ball_glide');
    const hasBallSuperJump = this.hasGocarPower('ball_super_jump');
    const hasBallHyperJump = this.hasGocarPower('ball_hyper_jump');

    const simT = world.getSimTime();
    const activeHole = world.holes[Math.min(world.holes.length - 1, Math.max(0, focusGc.holeIndex))];
    const windAccelX = (hasCrosswind
      ? Math.sin(simT * 1.15 + activeHole.index * 1.7) * 6.8 + Math.cos(simT * 0.52) * 2.2
      : 0) + Math.sin(simT * 1.7 + activeHole.index) * (chaos.ball_sidewind + chaos.ball_crosswind) * 42
      + Math.sin(simT * 3.1 + activeHole.index * 2) * chaos.windmill_chaos * 34
      + Math.sin(simT * 2.3 + activeHole.index) * chaos.cup_sidewind * 52;
    const gravity = (hasHeavyGrav ? 43.5 : hasMoon ? 17.4 : 30)
      * (hasBallLowGravity ? 0.62 : 1) * (hasBallGlide ? 0.72 : 1)
      + (chaos.ball_gravity + chaos.ball_gravity_crush) * 72 - chaos.ball_gravity_flip * 64 + chaos.ball_scale * 12;
    const surfaceBounceMult = (hasMoon ? 1.55 : hasHeavyGrav ? 0.72 : 1.0)
      + (chaos.ball_bounce + chaos.ball_superbounce) * 1.6 + chaos.ball_meteor * 0.72 + chaos.ball_scale * 0.25;
    const frictionMult = (hasBallOilSlick || hasBlackIce ? 0.42 : hasHeavyGrav ? 1.6 : hasMoon ? 0.78 : 1.0)
      + (hasBallIceGrip ? 0.72 : 0) + (hasBallStickyTurf ? 1.2 : 0) + chaos.ball_drag * 7.5 + chaos.ball_sticky * 6 + chaos.ball_slip * 7.5;
    const obsRestitution = Math.min(0.98, (hasMoon ? 0.90 : 0.74) + chaos.obstacle_rush * 0.24);
    const repulseOn = hasRepulsor && world.isRepulsorShieldActive();

    let quakeTriggered = false;
    if (hasQuake) {
      this.gocarQuakeTimer -= simDt;
      if (this.gocarQuakeTimer <= 0) {
        this.gocarQuakeTimer = 4.5;
        quakeTriggered = true;
        this.cameraShake = Math.max(this.cameraShake, 0.45);
        if (!focusGc.holeFinished && focusGc.car.isPlayer) {
          this.sound.playPickup(false);
        }
      }
    }

    const subSteps = this.gocarContestants.length >= 15 ? 1 : this.gocarContestants.length >= 8 ? 2 : 3;
    const sdt = simDt / subSteps;

    for (let ci = 0; ci < this.gocarContestants.length; ci++) {
      const gc = this.gocarContestants[ci];
      const car = gc.car;
      const hole = world.holes[gc.holeIndex];
      const cx = getGocarLaneCenterX(gc.laneIdx, world.laneCount);
      const isFocus = gc === focusGc;

      if (gc.strokeCooldown > 0) gc.strokeCooldown = Math.max(0, gc.strokeCooldown - simDt);

      // Animate recently sunk balls dropping into cup cleanly
      const cupX = cx + hole.cupU;
      const cupZ = hole.zStart - hole.cupV;
      const cupSurfaceY = evaluateHoleHeightAndSurface(hole, hole.cupU + hole.cupRadius + 0.5, hole.cupV).y;
      for (let bi = 0; bi < gc.balls.length; bi++) {
        const b = gc.balls[bi];
        if (b.sunk && b.sunkAnimTimer > 0) {
          b.sunkAnimTimer = Math.max(0, b.sunkAnimTimer - simDt);
          b.pos.x += (cupX - b.pos.x) * Math.min(1, simDt * 14);
          b.pos.z += (cupZ - b.pos.z) * Math.min(1, simDt * 14);
          b.pos.y += (cupSurfaceY - 0.65 - b.pos.y) * Math.min(1, simDt * 10);
          b.mesh.position.copy(b.pos);
          b.mesh.scale.setScalar(Math.max(0.25, b.sunkAnimTimer / 0.55));
          if (b.sunkAnimTimer <= 0) {
            b.mesh.visible = false;
            b.shadowRing.visible = false;
          }
        }
      }

      // Handle cup celebration pause & majority (>50%) or full completion hole advancement
      if (gc.celebrationTimer > 0) {
        gc.celebrationTimer -= simDt;
        this.updateCar(car, IDLE_CAR_INPUT, simDt, simDt, true);
        if (gc.celebrationTimer <= 0) {
          gc.holeFinished = true;
          const pGc = this.gocarContestants[0];
          let finishedCount = 0;
          for (let k = 0; k < this.gocarContestants.length; k++) {
            if (this.gocarContestants[k].holeFinished) finishedCount++;
          }
          const majorityDone = finishedCount > this.gocarContestants.length * 0.5;
          const everyoneFinished = finishedCount === this.gocarContestants.length;

          // User Requirement: Be UNABLE to go to the next hole if you didn't complete the current hole!
          // Player MUST have finished before advancing to next hole!
          if (everyoneFinished || (pGc?.holeFinished && majorityDone)) {
            this.advanceGocarHole(gc.holeIndex);
            return;
          }

          if (!pGc?.holeFinished && majorityDone && !this.gocarMajorityAnnounced) {
            this.gocarMajorityAnnounced = true;
            this.showBanner(
              '50%+ CONTESTANTS SUNK!',
              'FINISH SINKING YOUR BALLS TO COMPLETE THE HOLE',
              '#fbbf24',
              2400,
            );
          }

          if (car.isPlayer) {
            const nextAi = this.gocarContestants.find((c) => !c.car.isPlayer && !c.holeFinished);
            if (nextAi) {
              this.gocarSpectateLaneIdx = nextAi.laneIdx;
              const needed = Math.floor(this.gocarContestants.length * 0.5) + 1;
              this.showBanner(
                'HOLE SUNK!',
                `SPECTATING ${nextAi.name} · A / D SWITCH · ${finishedCount}/${needed} FOR MAJORITY`,
                '#38bdf8',
                2200,
              );
            }
            this.emitHudSnapshot(true);
          } else if (pGc?.holeFinished && gc.laneIdx === this.gocarSpectateLaneIdx) {
            const nextAi = this.gocarContestants.find((c) => !c.car.isPlayer && !c.holeFinished);
            if (nextAi) {
              this.gocarSpectateLaneIdx = nextAi.laneIdx;
            }
            this.emitHudSnapshot(true);
          } else if (majorityDone) {
            this.emitHudSnapshot(true);
          }
        }
        continue;
      }

      if (gc.holeFinished || gc.finished) {
        this.updateCar(car, IDLE_CAR_INPUT, simDt, simDt, true);
        continue;
      }

      // 1. Update contestant's car using golf terrain & barriers; chaos powers hit humans and AI equally.
      const rawInput = car.isPlayer ? this.getPlayerInput() : this.getGocarAIInput(gc, simDt);
      const chaosPhase = simT * 1.9 + gc.laneIdx * 2.37;
      const input: CarInput = {
        ...rawInput,
        boost: rawInput.boost && chaos.boost_drain < 0.45,
      };
      this.updateCar(car, input, simDt, simDt, true);
      car.boost = Math.min(100, car.boost + 14 * simDt);
      car.boost = Math.max(0, car.boost - chaos.boost_drain * 92 * simDt);
      _fwd.set(0, 0, -1).applyQuaternion(car.quat).normalize();
      if (chaos.car_boost_surge > 0) {
        car.vel.addScaledVector(_fwd, chaos.car_boost_surge * (24 + Math.max(0, Math.sin(chaosPhase * 3.4)) * 72) * simDt);
      }
      if (chaos.car_speed_burst > 0) {
        car.vel.multiplyScalar(Math.exp(chaos.car_speed_burst * Math.max(0, Math.sin(chaosPhase * 2.8)) * 1.7 * simDt));
      }
      if (chaos.car_rubberband > 0) {
        const behindCup = hole.zStart - car.pos.z < hole.cupV;
        car.vel.addScaledVector(_fwd, (behindCup ? 1 : -1) * chaos.car_rubberband * 34 * simDt);
      }
      const carSpeedCap = Math.max(5, 60 * (1 - chaos.car_speed_cap * 0.86));
      const carHorizontalSpeed = Math.hypot(car.vel.x, car.vel.z);
      if (chaos.car_speed_cap > 0 && carHorizontalSpeed > carSpeedCap) {
        car.vel.x *= carSpeedCap / carHorizontalSpeed;
        car.vel.z *= carSpeedCap / carHorizontalSpeed;
      }

      // Lucky Block pickup by car
      const carLbHit = world.checkLuckyBlockHit(gc.laneIdx, gc.holeIndex, car.pos, 1.9);
      if (carLbHit) {
        this.triggerGocarLuckyBlock(gc, carLbHit);
      }

      if (!car.isPlayer) {
        if (Math.abs(input.throttle) > 0.25 && car.vel.length() < 3.2) {
          gc.aiStuckTimer += simDt;
          if (gc.aiStuckTimer > 0.6) {
            gc.aiStuckTimer = 0;
            gc.aiUnstuckTimer = 0.65;
            gc.aiUnstuckSteer = car.pos.x - cx > 0 ? -1 : 1;
          }
        } else if (car.vel.length() >= 4.5) {
          gc.aiStuckTimer = 0;
        }
      }

      // Check car boost pads on this hole
      for (let bi = 0; bi < hole.boostPads.length; bi++) {
        const bp = hole.boostPads[bi];
        const bpx = cx + bp.u;
        const bpz = hole.zStart - bp.v;
        const dx = car.pos.x - bpx;
        const dz = car.pos.z - bpz;
        if (dx * dx + dz * dz < (bp.radius + 1.8) * (bp.radius + 1.8)) {
          car.boost = Math.min(100, car.boost + 35);
          if (car.vel.z > -58) {
            car.vel.x += bp.dirU * 18 * simDt * 12;
            car.vel.z -= bp.dirV * 24 * simDt * 12;
          }
        }
      }

      const carObs = world.resolveObstacles(
        gc.laneIdx,
        gc.holeIndex,
        car.pos,
        car.vel,
        1.4,
        hasMoon ? 0.42 : 0.24,
        false,
      );
      if (carObs.hitBumper) {
        car.grounded = false;
        car.groundNormal.set(0, 1, 0);
        if (car.isPlayer) this.sound.playHit(0.9);
      }

      const carSample = sampleGocarTerrain(world.holes, cx, car.pos.x, car.pos.z, this.gocarTerrainSample);
      if (car.pos.y <= carSample.y + 1.2 && car.vel.y <= 3.5 && carSample.ny >= 0.35 && !carObs.hitBumper) {
        car.pos.y = carSample.y + 1.05;
        if (car.vel.y < 0) car.vel.y = 0;
        car.grounded = true;
        car.groundNormal.set(carSample.nx, carSample.ny, carSample.nz);
        if (carSample.surface === 'bunker') {
          car.vel.multiplyScalar(Math.max(0.7, 1 - 1.8 * simDt));
        }
      } else {
        car.grounded = false;
        car.groundNormal.set(0, 1, 0);
        if (carObs.hitWall && car.vel.y > 14 && !carObs.hitBumper) {
          car.vel.y = 14;
        }
      }

      if (car.mesh) {
        car.mesh.position.copy(car.pos);
        car.mesh.quaternion.copy(car.quat);
      }

      if (quakeTriggered) {
        for (let bi = 0; bi < gc.balls.length; bi++) {
          const b = gc.balls[bi];
          if (b.sunk) continue;
          b.asleep = false;
          b.vel.x += (Math.random() - 0.5) * 9.5;
          b.vel.z += (Math.random() - 0.5) * 9.5;
          b.vel.y += 2.2;
        }
      }

      // 2. Substepped multi-ball physics + car-hits-ball + ball-to-ball collisions
      const cupFloorY = cupSurfaceY - 1.95;
      const effectiveCupR = hasTinyCup
        ? hole.cupRadius * 0.65
        : hasMegaCup
          ? hole.cupRadius * 2.3
          : hole.cupRadius;
      const cupSpeedChaos = chaos.cup_speed + chaos.cup_surge * (0.7 + 0.6 * Math.sin(simT * 2.2 + gc.laneIdx));
      const maxSinkSpeed =
        (23.0 - hole.index * 0.34) * (hasTinyCup ? 0.85 : hasMegaCup ? 1.35 : 1.0) * (1 + cupSpeedChaos * 2.5);
      const lastShadowGroundY = this.gocarShadowYBuf;
      for (let bi = 0; bi < gc.balls.length; bi++) {
        lastShadowGroundY[bi] = gc.balls[bi].pos.y - GOCAR_BALL_R;
      }
      // Hoist car local axes once per frame outside all ball substeps
      _fwd.set(0, 0, -1).applyQuaternion(car.quat).normalize();
      _up.set(0, 1, 0).applyQuaternion(car.quat).normalize();
      _rgt.set(1, 0, 0).applyQuaternion(car.quat).normalize();
      const carSpdFrame = car.vel.length();
      const carFwdSpd = car.vel.dot(_fwd);

      for (let s = 0; s < subSteps; s++) {
        for (let bi = 0; bi < gc.balls.length; bi++) {
          const b = gc.balls[bi];
          if (b.sunk) continue;

          if (!b.asleep) {
            b.vel.y -= gravity * sdt;
            if (hasCrosswind || chaos.ball_sidewind > 0 || chaos.ball_crosswind > 0 || chaos.windmill_chaos > 0) {
              b.vel.x += windAccelX * sdt;
            }
            if (hasCurve || chaos.ball_curve > 0) {
              _spinTmp.crossVectors(b.angVel, b.vel);
              const curveScale = 0.042 + chaos.ball_curve * 0.24;
              b.vel.x += _spinTmp.x * curveScale * sdt;
              b.vel.z += _spinTmp.z * curveScale * sdt;
              if (chaos.ball_curve > 0 && b.angVel.lengthSq() < 0.25) {
                b.vel.x += Math.sin(simT * 2.6 + ci * 3 + bi) * chaos.ball_curve * 18 * sdt;
              }
            }
            if (chaos.ball_turbo > 0) {
              b.vel.multiplyScalar(Math.exp(chaos.ball_turbo * 0.92 * sdt));
            }
            if (chaos.ball_drag > 0) {
              b.vel.multiplyScalar(Math.max(0, 1 - chaos.ball_drag * 3.8 * sdt));
            }
            if (chaos.ball_shuffle > 0) {
              b.vel.x += Math.sin(simT * 5.4 + gc.laneIdx * 2 + bi) * chaos.ball_shuffle * 115 * sdt;
              b.vel.z += Math.cos(simT * 4.7 + gc.laneIdx + bi * 3) * chaos.ball_shuffle * 115 * sdt;
              b.asleep = false;
            }
            if (chaos.ball_speed_surge > 0 && Math.sin(simT * 3.4 + gc.laneIdx + bi) > 0.2) {
              b.vel.multiplyScalar(Math.exp(chaos.ball_speed_surge * 1.15 * sdt));
            }
            b.vel.x += Math.sin(simT * 3.1 + gc.laneIdx * 1.7 + bi) * chaos.ball_steering_wobble * 94 * sdt;
            b.vel.x += Math.sin(simT * 4.2 + gc.laneIdx + bi) * chaos.ball_slalom * 112 * sdt;
            b.vel.x += Math.sin(simT * 2.6 + gc.laneIdx * 2 + bi) * chaos.ball_traction_flip * 78 * sdt;
            b.vel.x += Math.sign(b.pos.x - cx || 1) * chaos.ball_lane_rail * 74 * sdt;
            if (chaos.ball_brake_lock > 0) b.vel.multiplyScalar(Math.exp(-chaos.ball_brake_lock * 8 * sdt));
            if (chaos.ball_brake_pulse > 0) {
              b.vel.multiplyScalar(Math.exp(-chaos.ball_brake_pulse * Math.max(0, Math.sin(simT * 2.5 + bi)) * 7 * sdt));
            }
            if ((chaos.ball_reverse_roll > 0 || chaos.ball_reverse_thrust > 0) &&
                Math.sin(simT * 2.1 + gc.laneIdx + bi) > 0.985 - Math.max(chaos.ball_reverse_roll, chaos.ball_reverse_thrust) * 0.25) {
              b.vel.multiplyScalar(-Math.max(0.15, chaos.ball_reverse_roll, chaos.ball_reverse_thrust));
            }
            if (chaos.ball_airlift > 0 && Math.sin(simT * 2.8 + gc.laneIdx * 2 + bi) > 0.97 - chaos.ball_airlift * 0.35) {
              b.vel.y += chaos.ball_airlift * 58 * sdt;
            }
            if (hasBallSuperJump && Math.sin(simT * 2.1 + gc.laneIdx + bi) > 0.97) b.vel.y += 28;
            if (hasBallHyperJump && Math.sin(simT * 3.3 + gc.laneIdx * 2 + bi) > 0.98) b.vel.y += 42;
            if (chaos.ball_terrain_tilt > 0) {
              b.vel.x += Math.sign(b.pos.x - cx || 1) * chaos.ball_terrain_tilt * 58 * sdt;
            }
            if (chaos.ball_random_chaos > 0) {
              b.vel.x += (Math.random() - 0.5) * chaos.ball_random_chaos * 72 * sdt;
              b.vel.z += (Math.random() - 0.5) * chaos.ball_random_chaos * 72 * sdt;
            }
            if (chaos.ball_magnet > 0 || chaos.ball_repulse > 0 || chaos.ball_suction_field > 0 || chaos.ball_repulsor_aura > 0 || chaos.ball_shockwave > 0) {
              _diff.subVectors(b.pos, car.pos);
              const carDist = _diff.length();
              if (carDist > 0.1 && carDist < 58) {
                const towardCar = chaos.ball_magnet * 78 + chaos.ball_suction_field * 86;
                const shockPulse = chaos.ball_shockwave * Math.max(0, Math.sin(simT * 2.4 + bi)) * 145;
                const awayCar = chaos.ball_repulse * 92 + chaos.ball_repulsor_aura * 98 + shockPulse;
                b.vel.addScaledVector(_diff, (awayCar - towardCar) * sdt / carDist);
              }
            }
            if (chaos.ball_spiral > 0) {
              const speed = Math.hypot(b.vel.x, b.vel.z) || 1;
              const velX = b.vel.x;
              const velZ = b.vel.z;
              b.vel.x += (-velZ / speed) * chaos.ball_spiral * 82 * sdt;
              b.vel.z += (velX / speed) * chaos.ball_spiral * 82 * sdt;
            }
            if (chaos.ball_orbit > 0) {
              _diff.set(b.pos.x - car.pos.x, 0, b.pos.z - car.pos.z);
              const orbitDist = _diff.length();
              if (orbitDist > 0.2 && orbitDist < 58) {
                const orbit = chaos.ball_orbit * 92 * sdt / orbitDist;
                b.vel.x += (-_diff.z - _diff.x * 0.12) * orbit;
                b.vel.z += (_diff.x - _diff.z * 0.12) * orbit;
              }
            }
            if (chaos.ball_stasis > 0 || chaos.ball_sticky > 0) {
              b.vel.multiplyScalar(Math.exp(-(chaos.ball_stasis * 8 + chaos.ball_sticky * 4) * sdt));
            }
            if (chaos.ball_timewarp > 0) {
              const timeScale = THREE.MathUtils.clamp(1 + Math.sin(simT * 4.1 + bi * 0.7) * chaos.ball_timewarp * 1.8, 0.12, 2.8);
              b.vel.multiplyScalar(Math.exp((timeScale - 1) * sdt * 3.2));
            }
            if (chaos.ball_slingshot > 0 && Math.sin(simT * 2.5 + gc.laneIdx + bi) > 0.9 - chaos.ball_slingshot * 0.45) {
              _v2.set(cupX - b.pos.x, 0, cupZ - b.pos.z).normalize();
              b.vel.addScaledVector(_v2, chaos.ball_slingshot * 42 * sdt);
            }
            if (chaos.ball_homing > 0) {
              const dx = cupX - b.pos.x;
              const dz = cupZ - b.pos.z;
              const dist = Math.hypot(dx, dz) || 1;
              b.vel.x += dx / dist * chaos.ball_homing * 92 * sdt;
              b.vel.z += dz / dist * chaos.ball_homing * 92 * sdt;
            }
            b.vel.x += Math.sign(b.pos.x - cx || 1) * chaos.ball_lane_snap * 74 * sdt;
            b.vel.x += Math.sin(simT * 4.3 + gc.laneIdx + bi) * chaos.ball_wobble * 104 * sdt;
            if (chaos.ball_rain > 0 && Math.sin(simT * 2.8 + gc.laneIdx * 2 + bi) > 0.97 - chaos.ball_rain * 0.35) {
              b.vel.y += chaos.ball_rain * 58 * sdt;
            }
            if (chaos.ball_meteor > 0 && Math.sin(simT * 3.2 + gc.laneIdx + bi * 1.7) > 0.98 - chaos.ball_meteor * 0.25) {
              b.vel.y += chaos.ball_meteor * 36;
            }
            if (chaos.ball_reverse_drive > 0 && Math.sin(simT * 2.1 + gc.laneIdx + bi) > 0.985 - chaos.ball_reverse_drive * 0.25) {
              b.vel.multiplyScalar(-Math.max(0.15, chaos.ball_reverse_drive));
            }
            if (chaos.ball_spin > 0 || chaos.ball_spinout > 0) {
              const spinChaos = Math.max(chaos.ball_spin, chaos.ball_spinout);
              b.angVel.y += spinChaos * 22 * sdt;
              b.vel.x += Math.sin(simT * 2.4 + bi) * spinChaos * 25 * sdt;
            }
            if (chaos.ball_speed_burst > 0) {
              b.vel.multiplyScalar(Math.exp(chaos.ball_speed_burst * 1.35 * sdt));
            }
            const ballSpeed = b.vel.length();
            const ballSpeedCap = Math.max(2.5, 75 * (1 - chaos.ball_speed_limit * 0.94));
            if (chaos.ball_speed_limit > 0 && ballSpeed > ballSpeedCap) b.vel.multiplyScalar(ballSpeedCap / ballSpeed);
            b.pos.addScaledVector(b.vel, sdt);
          } else if (hasCrosswind && Math.abs(windAccelX) > 4.6) {
            b.asleep = false;
            b.vel.x += windAccelX * sdt;
          }

          // Car-hits-golf-ball collision (uses hoisted _fwd, _up, _rgt)
          _diff.subVectors(b.pos, car.pos);
          const lx = _diff.dot(_rgt);
          const ly = _diff.dot(_up);
          const lz = _diff.dot(_fwd);
          const cxClamp = THREE.MathUtils.clamp(lx, -1.35, 1.35);
          const cyClamp = THREE.MathUtils.clamp(ly, -0.75, 0.85);
          const czClamp = THREE.MathUtils.clamp(lz, -2.4, 2.4);
          const ex = lx - cxClamp;
          const ey = ly - cyClamp;
          const ez = lz - czClamp;
          const distSq = ex * ex + ey * ey + ez * ez;
          if (distSq < GOCAR_BALL_R * GOCAR_BALL_R) {
            b.asleep = false;
            const d = Math.sqrt(distSq) || 0.001;
            const nlx = ex / d;
            const nly = ey / d;
            const nlz = ez / d;
            _n.set(0, 0, 0)
              .addScaledVector(_rgt, nlx)
              .addScaledVector(_up, nly)
              .addScaledVector(_fwd, nlz)
              .normalize();
            const pen = GOCAR_BALL_R - d + 0.05;
            b.pos.addScaledVector(_n, pen);

            _v1.copy(b.vel).sub(car.vel);
            const relVn = _v1.dot(_n);
            const hitMult = hasSuperNitro ? 1.62 : 1.0;
            if (relVn < 0) {
              b.vel.addScaledVector(_n, -1.46 * relVn * hitMult);
              b.vel.addScaledVector(_fwd, Math.max(0, carFwdSpd) * 0.25 * hitMult);
              b.vel.y +=
                (carSpdFrame < 12 ? carSpdFrame * 0.16 : 2.2 + Math.min(7.0, carSpdFrame * 0.11)) *
                (hasSuperNitro ? 1.3 : 1.0);
            } else {
              b.vel.addScaledVector(
                _n,
                Math.min(13, Math.max(3.5, carSpdFrame * 0.65 + 2.5)) * hitMult,
              );
            }

            b.angVel.crossVectors(_n, b.vel).divideScalar(GOCAR_BALL_R);

            if (hasClusterStrike) {
              for (let oi = 0; oi < gc.balls.length; oi++) {
                if (oi !== bi && !gc.balls[oi].sunk) {
                  const ob = gc.balls[oi];
                  ob.asleep = false;
                  ob.vel.addScaledVector(_n, 6.2);
                  ob.vel.y += 2.2;
                }
              }
            }

            if (gc.strokeCooldown <= 0) {
              gc.strokes += 1;
              gc.holeStrokes += 1;
              gc.strokeCooldown = 0.65;
              if (car.isPlayer) {
                this.sound.playHit(Math.min(1, Math.max(0.35, carSpdFrame / 55)));
                this.spawnHitSparks(b.pos.clone(), 0x38bdf8, 12);
              }
            }
          }

          if (b.asleep) continue;

          // Cup proximity, Repulsor shield & physical drop vs fast lip-out check
          const dxCup = cupX - b.pos.x;
          const dzCup = cupZ - b.pos.z;
          const distCupXZ = Math.hypot(dxCup, dzCup);
          const horizSpd = Math.hypot(b.vel.x, b.vel.z);

          if (distCupXZ > 0.4 && distCupXZ < 88 && (chaos.cup_pull > 0 || chaos.cup_vacuum > 0 || chaos.ball_homing > 0)) {
            const pullStrength = chaos.cup_pull * 125 + chaos.cup_vacuum * 215 + chaos.ball_homing * 92;
            const pull = (18 + pullStrength) * sdt / distCupXZ;
            b.vel.x += dxCup * pull;
            b.vel.z += dzCup * pull;
            b.asleep = false;
          }
          if (distCupXZ > 0.4 && distCupXZ < 64 && (chaos.cup_push > 0 || chaos.cup_decoy > 0)) {
            const shove = (chaos.cup_push * 145 + chaos.cup_decoy * 220) * sdt / distCupXZ;
            b.vel.x -= dxCup * shove;
            b.vel.z -= dzCup * shove;
            b.asleep = false;
          }
          if (distCupXZ > 0.4 && distCupXZ < 46 && chaos.cup_swirl > 0) {
            const swirl = chaos.cup_swirl * 112 * sdt / distCupXZ;
            b.vel.x += -dzCup * swirl;
            b.vel.z += dxCup * swirl;
            b.asleep = false;
          }

          if (
            repulseOn &&
            distCupXZ < hole.cupRadius * 2.25 &&
            b.pos.y <= cupSurfaceY + GOCAR_BALL_R + 2.0
          ) {
            const inv = distCupXZ > 0.05 ? 1 / distCupXZ : 0;
            const rx = -dxCup * inv;
            const rz = -dzCup * inv;
            b.vel.x += rx * 52 * sdt;
            b.vel.z += rz * 52 * sdt;
            b.vel.y = Math.max(b.vel.y, 1.5);
          }

          if (hasCupVacuum && distCupXZ < 42 && distCupXZ > 0.4) {
            const inv = 1 / distCupXZ;
            b.vel.x += dxCup * inv * 18 * sdt;
            b.vel.z += dzCup * inv * 18 * sdt;
            b.asleep = false;
          }

          if (hasAutoPutt && distCupXZ < 22 && distCupXZ > 0.4 && horizSpd > 0.4 && horizSpd < 20) {
            const inv = 1 / distCupXZ;
            const targetVx = dxCup * inv * horizSpd;
            const targetVz = dzCup * inv * horizSpd;
            b.vel.x = THREE.MathUtils.lerp(b.vel.x, targetVx, 2.5 * sdt);
            b.vel.z = THREE.MathUtils.lerp(b.vel.z, targetVz, 2.5 * sdt);
          }

          const overCupRim =
            distCupXZ < effectiveCupR * 0.96 && b.pos.y <= cupSurfaceY + GOCAR_BALL_R + 0.9;

          if (overCupRim && horizSpd > maxSinkSpeed) {
            const inv = distCupXZ > 0.05 ? 1 / distCupXZ : 0;
            const rx = -dxCup * inv;
            const rz = -dzCup * inv;
            b.vel.y = Math.max(b.vel.y, 2.4 + Math.min(4.0, (horizSpd - maxSinkSpeed) * 0.12));
            b.vel.x += (-rz * 0.45 + rx * 0.25) * 6.5;
            b.vel.z += (rx * 0.45 + rz * 0.25) * 6.5;
            b.cupSettleTimer = 0;
          } else if (overCupRim) {
            if (b.pos.y - GOCAR_BALL_R < cupFloorY) {
              b.pos.y = cupFloorY + GOCAR_BALL_R;
              if (b.vel.y < 0) b.vel.y = -b.vel.y * 0.22;
            }
            const innerR = Math.max(0.22, effectiveCupR - GOCAR_BALL_R * 0.52);
            if (distCupXZ > innerR && b.pos.y < cupSurfaceY + GOCAR_BALL_R * 0.45) {
              const inv = 1 / distCupXZ;
              const nx = dxCup * inv;
              const nz = dzCup * inv;
              b.pos.x = cupX - nx * innerR;
              b.pos.z = cupZ - nz * innerR;
              const vOut = -(b.vel.x * nx + b.vel.z * nz);
              if (vOut > 0) {
                b.vel.x += nx * vOut * 1.25;
                b.vel.z += nz * vOut * 1.25;
              }
            }
            b.vel.x *= Math.max(0, 1 - 2.6 * sdt);
            b.vel.z *= Math.max(0, 1 - 2.6 * sdt);
            b.vel.x += dxCup * 5.2 * sdt;
            b.vel.z += dzCup * 5.2 * sdt;

            _rollAxis.set(b.vel.z, 0, -b.vel.x).divideScalar(GOCAR_BALL_R);
            b.angVel.lerp(_rollAxis, Math.min(1, 14 * sdt));

            if (b.pos.y <= cupSurfaceY + GOCAR_BALL_R * 0.35) {
              b.cupSettleTimer += sdt;
            }
            if (b.pos.y <= cupSurfaceY + GOCAR_BALL_R * 0.25 && b.cupSettleTimer >= 0.42) {
              b.sunk = true;
              b.sunkAnimTimer = 0.55;
              b.vel.set(0, 0, 0);
              b.angVel.set(0, 0, 0);
              b.cupSettleTimer = 0;
              b.shadowRing.visible = false;

              let sunkCount = 0;
              for (let k = 0; k < gc.balls.length; k++) {
                if (gc.balls[k].sunk) sunkCount++;
              }
              const allSunk = sunkCount === gc.balls.length;
              if (allSunk) {
                gc.celebrationTimer = car.isPlayer ? 1.0 : 0.35;
                const diff = gc.holeStrokes - hole.par;
                const term =
                  gc.holeStrokes === 1
                    ? 'HOLE IN ONE!'
                    : diff <= -3
                      ? 'ALBATROSS!'
                      : diff === -2
                        ? 'EAGLE!'
                        : diff === -1
                          ? 'BIRDIE!'
                          : diff === 0
                            ? 'PAR!'
                            : diff === 1
                              ? 'BOGEY'
                              : `+${diff}`;
                if (car.isPlayer) {
                  this.spawnHitSparks(b.pos.clone(), 0xfbbf24, 34);
                  this.sound.playLuckyHit(diff <= -1 ? 12 : 4);
                  this.showBanner(
                    term,
                    `HOLE ${hole.holeNumber} SUNK IN ${gc.holeStrokes} STROKES`,
                    diff <= 0 ? '#4ade80' : '#fbbf24',
                    1100,
                  );
                }
              } else if (car.isPlayer) {
                gc.manualBallLock = false;
                this.spawnHitSparks(b.pos.clone(), 0x38bdf8, 20);
                this.sound.playLuckyHit(2);
                this.showBanner(
                  `BALL ${sunkCount} / ${gc.balls.length} SUNK!`,
                  `${gc.balls.length - sunkCount} REMAINING ON HOLE ${hole.holeNumber}`,
                  '#38bdf8',
                  1100,
                );
                this.emitHudSnapshot(true);
              }
              continue;
            }
            lastShadowGroundY[bi] = cupSurfaceY;
            continue;
          } else {
            b.cupSettleTimer = 0;
          }

          // Terrain grounding & surface friction (outside cup drop)
          const bSample = sampleGocarTerrain(
            world.holes,
            cx,
            b.pos.x,
            b.pos.z,
            this.gocarTerrainSample,
          );
          lastShadowGroundY[bi] = bSample.y;
          if (b.pos.y - GOCAR_BALL_R <= bSample.y) {
            b.pos.y = bSample.y + GOCAR_BALL_R;
            _n.set(bSample.nx, bSample.ny, bSample.nz);
            const vn = b.vel.x * _n.x + b.vel.y * _n.y + b.vel.z * _n.z;
            if (vn < 0) {
              const bounce = Math.min(0.98, (bSample.surface === 'bunker' ? 0.16 : 0.54) * surfaceBounceMult + chaos.ball_bounce * 0.82);
              b.vel.x -= (1 + bounce) * vn * _n.x;
              b.vel.y -= (1 + bounce) * vn * _n.y;
              b.vel.z -= (1 + bounce) * vn * _n.z;
            }
            const slopeScale = 26 * sdt;
            b.vel.x += _n.x * _n.y * slopeScale;
            b.vel.z += _n.z * _n.y * slopeScale;

            const baseFric =
              bSample.surface === 'bunker'
                ? hasBallTerrainRoll ? 1.8 : 4.6
                : bSample.surface === 'rough'
                  ? 1.55
                  : bSample.surface === 'ice'
                    ? hasBallIceGrip ? 0.9 : 0.06
                    : bSample.surface === 'green'
                      ? 0.36
                      : 0.62;
            const friction = baseFric * frictionMult;
            const damp = Math.max(0, 1 - friction * sdt);
            b.vel.x *= damp;
            b.vel.z *= damp;

            _rollAxis.set(
              _n.y * b.vel.z - _n.z * b.vel.y,
              _n.z * b.vel.x - _n.x * b.vel.z,
              _n.x * b.vel.y - _n.y * b.vel.x,
            );
            _rollAxis.divideScalar(GOCAR_BALL_R);
            b.angVel.lerp(_rollAxis, Math.min(1, 14 * sdt));

            if (bSample.surface !== 'water' && bSample.surface !== 'bunker') {
              b.lastSafePos.copy(b.pos);
            }

            if (bSample.surface === 'water') {
              if (hasWaterFreeze) {
                // Water is frozen solid into ice: frictionless glide with zero penalty!
                b.vel.x *= Math.max(0, 1 - 0.08 * sdt);
                b.vel.z *= Math.max(0, 1 - 0.08 * sdt);
                b.waterTimer = 0;
                b.lastSafePos.copy(b.pos);
              } else {
                b.waterTimer += sdt;
                if (b.waterTimer >= 0.16) {
                  b.waterTimer = 0;
                  if (isFocus) {
                    this.spawnHitSparks(b.pos.clone(), 0x38bdf8, 14);
                  }
                  b.pos.copy(b.lastSafePos);
                  b.vel.set(0, 0, 0);
                  b.angVel.set(0, 0, 0);
                  if (!hasHazardShield) {
                    gc.strokes += 1;
                    gc.holeStrokes += 1;
                    if (car.isPlayer) {
                      this.sound.playPickup(false);
                      this.showBanner('WATER HAZARD', '+1 PENALTY STROKE', '#38bdf8', 1200);
                    }
                  } else if (car.isPlayer) {
                    this.sound.playPickup(false);
                    this.showBanner('HAZARD SHIELD', 'PENALTY BLOCKED!', '#4ade80', 1200);
                  }
                }
              }
            } else {
              b.waterTimer = 0;
              if (hasSuperAnchor && horizSpd > 0.05 && horizSpd < 4.2) {
                b.vel.x *= Math.max(0, 1 - 4.5 * sdt);
                b.vel.z *= Math.max(0, 1 - 4.5 * sdt);
              }
              if (
                bSample.ny > 0.992 &&
                b.vel.lengthSq() < 0.0025 &&
                b.angVel.lengthSq() < 0.0025
              ) {
                b.vel.set(0, 0, 0);
                b.angVel.set(0, 0, 0);
                b.asleep = true;
              }
            }
          }

          // Fairway boost strips launch ball cleanly
          for (let padIdx = 0; padIdx < hole.boostPads.length; padIdx++) {
            const bp = hole.boostPads[padIdx];
            const bpx = cx + bp.u;
            const bpz = hole.zStart - bp.v;
            const dx = b.pos.x - bpx;
            const dz = b.pos.z - bpz;
            if (dx * dx + dz * dz < (bp.radius + GOCAR_BALL_R) * (bp.radius + GOCAR_BALL_R)) {
              b.vel.x += bp.dirU * 48 * sdt;
              b.vel.z -= bp.dirV * 68 * sdt;
              b.asleep = false;
            }
          }

          // Obstacles + side barriers
          const bObs = world.resolveObstacles(
            gc.laneIdx,
            gc.holeIndex,
            b.pos,
            b.vel,
            GOCAR_BALL_R,
            obsRestitution,
            true,
          );
          if (bObs.hitBumper && isFocus) {
            if (car.isPlayer) this.sound.playHit(0.8);
            this.spawnHitSparks(b.pos.clone(), 0xe879f9, 10);
          }

          if (b.vel.lengthSq() > 125 * 125) {
            b.vel.setLength(125);
          }

          // Lucky Block pickup by rolling ball
          const ballLbHit = world.checkLuckyBlockHit(gc.laneIdx, gc.holeIndex, b.pos, GOCAR_BALL_R);
          if (ballLbHit) {
            this.triggerGocarLuckyBlock(gc, ballLbHit);
          }
        }

        // Elastic ball-to-ball collisions when a contestant has 2 or 3 balls
        if (gc.balls.length > 1) {
          const minD = GOCAR_BALL_R * 2;
          const minDSq = minD * minD;
          for (let i = 0; i < gc.balls.length; i++) {
            const ba = gc.balls[i];
            if (ba.sunk) continue;
            for (let j = i + 1; j < gc.balls.length; j++) {
              const bb = gc.balls[j];
              if (bb.sunk) continue;
              _diff.subVectors(bb.pos, ba.pos);
              const dSq = _diff.lengthSq();
              if (dSq < minDSq && dSq > 1e-6) {
                const d = Math.sqrt(dSq);
                _n.copy(_diff).divideScalar(d);
                const pen = (minD - d) * 0.5;
                ba.pos.addScaledVector(_n, -pen);
                bb.pos.addScaledVector(_n, pen);
                _v1.copy(bb.vel).sub(ba.vel);
                const relVn = _v1.dot(_n);
                if (relVn < 0) {
                  const imp = -0.92 * relVn;
                  ba.vel.addScaledVector(_n, -imp);
                  bb.vel.addScaledVector(_n, imp);
                  ba.asleep = false;
                  bb.asleep = false;
                }
              }
            }
          }
        }
      }

      // Sync visual transforms for every unsunk ball
      for (let bi = 0; bi < gc.balls.length; bi++) {
        const b = gc.balls[bi];
        if (b.sunk) continue;
        const angSpd = b.angVel.length();
        if (angSpd > 0.002) {
          _spinAxis.copy(b.angVel).divideScalar(angSpd);
          _q0.setFromAxisAngle(_spinAxis, angSpd * simDt);
          b.mesh.quaternion.premultiply(_q0).normalize();
        }
        b.mesh.position.copy(b.pos);
        if (chaos.ball_scale > 0) {
          b.mesh.scale.setScalar(1 + Math.sin(simT * 1.3 + gc.laneIdx + bi) * chaos.ball_scale * 0.68);
        }
        b.shadowRing.position.set(b.pos.x, lastShadowGroundY[bi] + 0.14, b.pos.z);
      }
    }
  }

  private triggerGocarLuckyBlock(
    gc: GocarContestantState,
    hitPos: { x: number; y: number; z: number },
  ): void {
    const activeSet = this.gocarActivePowerSet;
    let pool = GOCAR_POWERS.filter((p) => !activeSet.has(p.id));
    if (pool.length === 0) pool = [...GOCAR_POWERS];
    const chosen = pool[Math.floor(Math.random() * pool.length)];

    if (!activeSet.has(chosen.id)) {
      // Powers do NOT disappear: persist throughout match!
      this.gocarHolePowers.push(chosen.id);
      activeSet.add(chosen.id);
    }
    if (chosen.id === 'quake_tremor') {
      this.gocarQuakeTimer = 0.2;
    }
    if (chosen.id === 'stroke_refund') {
      gc.strokes = Math.max(0, gc.strokes - 2);
      gc.holeStrokes = Math.max(0, gc.holeStrokes - 2);
    } else if (chosen.id === 'albatross_blessing') {
      gc.strokes = Math.max(0, gc.strokes - 3);
      gc.holeStrokes = Math.max(0, gc.holeStrokes - 3);
    }

    const focusGc = this.getGocarSpectateTarget() ?? this.gocarContestants[0];
    if (gc.car.isPlayer || gc === focusGc) {
      this.sound.playLuckyHit(3);
      this.spawnHitSparks(
        new THREE.Vector3(hitPos.x, hitPos.y, hitPos.z),
        new THREE.Color(chosen.color).getHex(),
        22,
      );
      this.luckyToastCounter++;
      this.luckyToastTimer = 1.35;
      this.callbacks.onLuckyToast({
        visible: true,
        label: `? ${chosen.name} (${gc.name})`,
        color: chosen.color,
        border: chosen.color,
        key: this.luckyToastCounter,
      });
    }
    this.emitHudSnapshot(true);
  }

  continueGocarMajorityHole(): void {
    if (!this.isGocarMode() || !this.gocarWorld || this.gocarContestants.length === 0) return;
    if (this.phase !== 'play') return;
    const pGc = this.gocarContestants[0];
    // User requirement: Cannot advance if player hasn't sunk all their balls!
    if (!pGc || pGc.finished || !pGc.holeFinished) return;
    const finishedCount = this.gocarContestants.filter((c) => c.holeFinished).length;
    if (finishedCount <= this.gocarContestants.length * 0.5) return;
    this.advanceGocarHole(pGc.holeIndex);
  }

  private advanceGocarHole(curHoleIdx: number): void {
    const world = this.gocarWorld;
    if (!world || this.gocarContestants.length === 0) return;
    const pGc = this.gocarContestants[0];
    // User requirement: Unable to go to next hole if player hasn't completed current hole
    if (pGc && !pGc.holeFinished && !this.gocarContestants.every((c) => c.holeFinished)) return;
    const curPar = world.holes[curHoleIdx].par;

    for (const c of this.gocarContestants) {
      const allSunk = c.balls.every((b) => b.sunk);
      if (!c.holeFinished && !allSunk) {
        const penalty = Math.max(1, curPar + 2 - c.holeStrokes);
        c.strokes += penalty;
        c.holeStrokes += penalty;
      }
      c.parCompleted += curPar;
    }
    this.gocarSpectateLaneIdx = null;
    this.gocarMajorityAnnounced = false;

    if (curHoleIdx >= GOCAR_HOLES - 1) {
      for (const c of this.gocarContestants) {
        c.finished = true;
      }
      this.finishGocarMatch();
      return;
    }

    const nextHoleIdx = curHoleIdx + 1;
    // Powers do NOT disappear: keep this.gocarHolePowers intact across holes!
    this.gocarQuakeTimer = 3.8;
    world.resetLuckyBlocksForHole(nextHoleIdx);

    for (const c of this.gocarContestants) {
      c.holeIndex = nextHoleIdx;
      c.holeStrokes = 0;
      c.holeFinished = false;
      c.celebrationTimer = 0;
      c.aiStuckTimer = 0;
      c.aiUnstuckTimer = 0;
      c.aiPlanTimer = (c.laneIdx % 4) * 0.028;
      const nextBallCount = this.getGocarBallCountForMatch();
      this.setContestantBallCount(c, nextBallCount, nextHoleIdx);
      this.placeGocarContestantOnHole(c, nextHoleIdx);
    }
    const nextH = world.holes[nextHoleIdx];
    if (pGc) {
      this.showBanner(
        `HOLE ${nextH.holeNumber} / ${GOCAR_HOLES}`,
        `${world.theme.name} · ${nextH.name} · ${pGc.balls.length} BALL${pGc.balls.length > 1 ? 'S' : ''} · HIT ? BLOCKS`,
        world.theme.accentCss,
        2300,
      );
    }
    this.emitHudSnapshot(true);
  }

  private finishGocarMatch(): void {
    this.phase = 'over';
    this.matchRunning = false;
    this.sound.setBoost(false);
    this.hideBanner();
    this.hideLuckyToast();
    this.sound.playGoalExplosion();
    const sorted = [...this.gocarContestants].sort((a, b) => a.strokes - b.strokes);
    const winner = sorted[0];
    if (winner) {
      this.scoreBlue = winner.car.isPlayer ? 1 : 0;
      this.scoreOrange = winner.car.isPlayer ? 0 : 1;
    }
    this.emitHudSnapshot(true);
    this.callbacks.onMatchEnd(this.scoreBlue, this.scoreOrange);
  }

  private emitHudSnapshot(force = false): void {
    const now = performance.now();
    if (!force && now - this.lastHudEmit < 34) return;
    this.lastHudEmit = now;

    if (this.isGocarMode()) {
      const world = this.gocarWorld;
      const pGc = this.gocarContestants[0];
      const focusGc = this.getGocarSpectateTarget() ?? pGc;
      let gocarHud: GocarHudState | null = null;
      if (world && pGc) {
        const hole = world.holes[Math.min(world.holes.length - 1, Math.max(0, pGc.holeIndex))];
        const cx = getGocarLaneCenterX(pGc.laneIdx, world.laneCount);
        const cupX = cx + hole.cupU;
        const cupZ = hole.zStart - hole.cupV;
        const pBall = this.getGocarFocusBall(pGc);
        const distCup = Math.round(Math.hypot(cupX - pBall.pos.x, cupZ - pBall.pos.z));
        const pSunkCount = pGc.balls.filter((b) => b.sunk).length;

        const spectating = !!(pGc.holeFinished && !pGc.finished && focusGc && !focusGc.car.isPlayer);
        let spectateDistCup = 0;
        let spectateBallCount = 1;
        let spectateBallsSunk = 0;
        if (spectating && focusGc) {
          const sHole = world.holes[Math.min(world.holes.length - 1, Math.max(0, focusGc.holeIndex))];
          const sCx = getGocarLaneCenterX(focusGc.laneIdx, world.laneCount);
          const sBall = this.getGocarFocusBall(focusGc);
          spectateDistCup = Math.round(
            Math.hypot(sCx + sHole.cupU - sBall.pos.x, sHole.zStart - sHole.cupV - sBall.pos.z),
          );
          spectateBallCount = focusGc.balls.length;
          spectateBallsSunk = focusGc.balls.filter((b) => b.sunk).length;
        }

        const holeFinishedCount = this.gocarContestants.filter((c) => c.holeFinished).length;
        const canSkipMajority =
          holeFinishedCount > this.gocarContestants.length * 0.5 &&
          pGc.holeFinished &&
          !pGc.finished &&
          holeFinishedCount < this.gocarContestants.length;
        const standings: GocarPlayerHud[] = [...this.gocarContestants]
          .sort((a, b) => {
            if (a.finished !== b.finished) return a.finished ? -1 : 1;
            if (b.holeIndex !== a.holeIndex) return b.holeIndex - a.holeIndex;
            if (a.strokes !== b.strokes) return a.strokes - b.strokes;
            return (a.holeFinished ? 0 : 1) - (b.holeFinished ? 0 : 1);
          })
          .map((c) => {
            const cHole = world.holes[Math.min(world.holes.length - 1, c.holeIndex)];
            const activePar = c.parCompleted + (c.holeStrokes > 0 ? cHole.par : 0);
            const cSunk = c.balls.filter((b) => b.sunk).length;
            return {
              laneIdx: c.laneIdx,
              name: c.name,
              color: c.colorCss,
              ballModelLabel: c.ballModelLabel,
              hole: c.holeIndex + 1,
              strokes: c.strokes,
              parDiff: c.strokes - activePar,
              ballCount: c.balls.length,
              ballsSunk: cSunk,
              holeFinished: c.holeFinished,
              finished: c.finished,
              isPlayer: c.car.isPlayer,
            };
          });
        const playerParRef = pGc.parCompleted + (pGc.holeStrokes > 0 ? hole.par : 0);
        const activePowers = this.gocarHolePowers
          .map((pid) => GOCAR_POWERS.find((p) => p.id === pid))
          .filter((p): p is (typeof GOCAR_POWERS)[number] => Boolean(p));
        const visiblePowers = activePowers.slice(-12);

        gocarHud = {
          hole: hole.holeNumber,
          totalHoles: GOCAR_HOLES,
          holeName: hole.name,
          courseName: world.theme.name,
          courseThemeColor: world.theme.accentCss,
          par: hole.par,
          holeStrokes: pGc.holeStrokes,
          totalStrokes: pGc.strokes,
          parDiff: pGc.strokes - playerParRef,
          distanceToCup: distCup,
          playerBallCount: pGc.balls.length,
          playerBallsSunk: pSunkCount,
          activeBallIndex: pGc.activeBallIdx,
          activePowerCount: activePowers.length,
          activePowers: visiblePowers,
          spectating,
          spectateTargetName: spectating && focusGc ? focusGc.name : null,
          spectateTargetColor: spectating && focusGc ? focusGc.colorCss : null,
          spectateTargetBallLabel: spectating && focusGc ? focusGc.ballModelLabel : null,
          spectateTargetHoleStrokes: spectating && focusGc ? focusGc.holeStrokes : 0,
          spectateTargetDistanceToCup: spectateDistCup,
          spectateTargetBallCount: spectateBallCount,
          spectateTargetBallsSunk: spectateBallsSunk,
          holeFinishedCount,
          totalContestants: this.gocarContestants.length,
          canSkipMajority,
          standings,
        };
      }
      const focusBall = focusGc ? this.getGocarFocusBall(focusGc) : null;
      const ballKph = focusBall ? Math.round(focusBall.vel.length() * 2.2) : 0;
      this.callbacks.onHudUpdate({
        difficulty: this.getDifficulty(),
        phase: this.phase,
        matchRunning: this.matchRunning,
        scoreBlue: this.scoreBlue,
        scoreOrange: this.scoreOrange,
        timeLeft: this.playElapsed,
        overtime: false,
        boost: focusGc?.car ? Math.round(focusGc.car.boost) : 100,
        carKph: focusGc?.car ? Math.round(focusGc.car.vel.length() * 2.2) : 0,
        ballKph,
        ballReadout: gocarHud?.spectating
          ? `SPECTATING ${gocarHud.spectateTargetName} · BALLS ${gocarHud.spectateTargetBallsSunk}/${gocarHud.spectateTargetBallCount} · CUP ${gocarHud.spectateTargetDistanceToCup}m`
          : gocarHud
            ? `HOLE ${gocarHud.hole}/${GOCAR_HOLES} · BALLS ${gocarHud.playerBallsSunk}/${gocarHud.playerBallCount} · CUP ${gocarHud.distanceToCup}m · B: ALIGN`
            : 'GOCAR · 20-HOLE CHAMPIONSHIP',
        ballCam: this.ballCam,
        replayInfo: 'GOCAR',
        replayVisible: false,
        engineReady: this.engineReady,
        webglError: this.webglError,
        gocar: gocarHud,
      });
      return;
    }

    const superfast = this.isSuperfastMode();
    const isTower = this.isTowerLikeMode();
    const infBoost = this.hasInfBoostMode();
    const isHoop = this.isHoopMode();
    const isPinball = this.isPinballMode();
    const ballKph = this.ball ? Math.round(this.ball.vel.length() * 2.2) : 0;
    const capKph = Math.round(
      (this.usesRocketSimBallPhysics() ? ROCKETSIM_MAX_BALL_SPEED : superfast ? this.ballMaxSpeed : isPinball ? 220 : isTower ? TOWER_BALL_MAX_SPEED : BASE_BALL_MAX_SPEED) * 2.2,
    );
    let ballReadout = `BALL: ${ballKph} KPH · MAX: ${capKph} KPH`;
    if (this.arenaMode === 'pinch_challenge') {
      ballReadout = `PINCH LAB · ${this.pinchAttemptActive ? `${this.pinchCurrentDistance.toFixed(1)} M RUNNING` : `${this.pinchLastDistance.toFixed(1)} M LAST`} · ${this.pinchBestDistance.toFixed(1)} M BEST · ${ballKph} KPH`;
    } else if (this.arenaMode === 'supergiant' && this.ball) {
      ballReadout = `BALL: ${ballKph} KPH · CAP: ${capKph} KPH · SIZE: ${(this.ball.radius / BASE_BALL_R).toFixed(1)}x (NO LIMIT)`;
    } else if (this.arenaMode === 'quad_chaos' && this.ball) {
      const arenaPct = Math.round((this.arena.HALF_W / 54 - 1) * 100);
      ballReadout = `BALL: ${ballKph} KPH · CAP: ${capKph} KPH · SIZE: ${(this.ball.radius / BASE_BALL_R).toFixed(1)}x · ARENA & GOAL +${arenaPct}% · ∞ BOOST`;
    } else if (this.arenaMode === 'superfast') {
      ballReadout = `BALL: ${ballKph} KPH · CAP: ${capKph} KPH (+1000 / LUCKY x2–x20)`;
    } else if (this.arenaMode === 'superfast_hoops') {
      ballReadout = `BALL: ${ballKph} KPH · CAP: ${capKph} KPH · HOOPS (+1000 / LUCKY x2–x20)`;
    } else if (this.arenaMode === 'hyper_pinball') {
      ballReadout = `BALL: ${ballKph} KPH · MAX: ${capKph} KPH · LOW-G · 6 PINBALL BUMPERS · AUTO BOOST`;
    } else if (this.arenaMode === 'closing') {
      ballReadout = `BALL: ${ballKph} KPH · COVER: BLUE ${this.getEffectiveGoalOpen('blue').pct}% | ORANGE ${this.getEffectiveGoalOpen('orange').pct}%`;
    } else if (this.arenaMode === 'giant' && this.ball) {
      ballReadout = `BALL: ${ballKph} KPH · BALL SIZE: ${(this.ball.radius / BASE_BALL_R).toFixed(1)}x`;
    } else if (this.arenaMode === 'tower') {
      ballReadout = `BALL: ${ballKph} KPH · MAX: ${capKph} KPH (LIGHT) · 50 GOALS (+1 TO +50 PTS) · ∞ BOOST`;
    } else if (this.arenaMode === 'hoops_tower') {
      ballReadout = `BALL: ${ballKph} KPH · MAX: ${capKph} KPH · 50 HOOPS (+1 TO +50 PTS) · ∞ BOOST`;
    } else if (isHoop) {
      ballReadout = `BALL: ${ballKph} KPH · MAX: ${capKph} KPH · HOOPS COURT`;
    }

    this.callbacks.onHudUpdate({
      difficulty: this.getDifficulty(),
      phase: this.phase,
      matchRunning: this.matchRunning,
      scoreBlue: this.scoreBlue,
      scoreOrange: this.scoreOrange,
      timeLeft: this.timeLeft,
      overtime: this.overtime,
      boost: infBoost ? 100 : this.playerCar ? Math.round(this.playerCar.boost) : 34,
      carKph: this.playerCar ? Math.round(this.playerCar.vel.length() * 2.2) : 0,
      ballKph,
      ballReadout,
      ballCam: this.ballCam,
      replayInfo:
        this.arenaMode === 'tower'
          ? `INSTANT REPLAY · ${this.replayGoalTeam.toUpperCase()} (${this.replayScorer}) · ${this.replayPoints}F (+${this.replayPoints} PTS) · ${this.replayKph} KPH`
          : this.arenaMode === 'hoops_tower'
            ? `INSTANT REPLAY · ${this.replayGoalTeam.toUpperCase()} (${this.replayScorer}) · HOOP ${this.replayPoints}F (+${this.replayPoints} PTS) · ${this.replayKph} KPH`
            : isHoop
              ? `SWISH REPLAY · ${this.replayGoalTeam.toUpperCase()} (${this.replayScorer}) · ${this.replayKph} KPH`
              : `INSTANT REPLAY · ${this.replayGoalTeam.toUpperCase()} (${this.replayScorer}) · ${this.replayKph} KPH`,
      replayVisible: this.phase === 'replay',
      engineReady: this.engineReady,
      webglError: this.webglError,
      gocar: null,
      mystery: this.mysteryMatch?.hud() ?? null,
      pinch: this.arenaMode === 'pinch_challenge' ? {
        active: this.pinchAttemptActive,
        currentDistance: Math.round(this.pinchCurrentDistance * 10) / 10,
        bestDistance: this.pinchBestDistance,
        lastDistance: this.pinchLastDistance,
        lastPeakKph: this.pinchLastPeakKph,
        bestPeakKph: this.pinchBestPeakKph,
      } : null,
      batSports: isBatSport(this.arenaMode) ? this.getBatSportsHud() : null,
      sports: isSportsMode(this.arenaMode) ? {
        mode: this.arenaMode,
        serving: this.sportsServing,
        format: this.isSportsFfa() ? '11-player-ffa' : undefined,
        standings: this.isSportsFfa() ? this.getSportsStandings() : undefined,
        winnerIds: this.isSportsFfa() && this.phase === 'over'
          ? this.getSportsStandings().filter((p, _, list) => p.score === list[0].score).map((p) => p.id) : undefined,
        servingName: this.isSportsFfa() ? SPORTS_RIVALS[this.sportsFfaServer] : undefined,
        playerPaused: this.sportsPlayerPaused,
        status: this.sportsPlayerPaused ? 'YOUR LANE IS PAUSED · ALL TEN AIs ARE STILL PLAYING' : this.sportsStatus,
        instruction: this.arenaMode === 'car_bowling'
          ? 'WASD aim & drive · J boost to bowl · Cars stop at the orange foul line · R restart'
          : this.isSportsFfa() ? 'DEFEND CYAN SECTOR 1 · Aim your car toward a rival · K jump · J boost · Other sector +1 / own sector or hub −1'
          : 'Land the ball on the other side · K jump / double jump · J unlimited boost · Stay on your half',
        bowling: this.arenaMode === 'car_bowling' ? {
          frame: this.bowlingGame.frame,
          roll: Math.min(3, this.bowlingGame.roll),
          frames: this.bowlingGame.frames.map((f) => [...f]),
          scores: this.bowlingGame.scores,
          total: this.bowlingGame.total,
          standing: this.sportsWorld?.pins.filter((p) => !p.down && !p.removed).length ?? 10,
          secondsLeft: this.bowlingGame.complete ? 0 : Math.max(0, Math.ceil(30 - this.sportsIdleTime)),
        } : undefined,
      } : null,
    });
  }

  private updatePadsAndToasts(dt: number): void {
    if (this.luckyToastTimer > 0 && (this.luckyToastTimer -= dt) <= 0) {
      this.hideLuckyToast();
    }
    const now = performance.now() * 0.0025;
    for (const pad of this.boostPads) {
      if (pad.cooldown > 0 && (pad.cooldown -= dt) <= 0) pad.orb.visible = true;
      if (pad.orb.visible) {
        pad.orb.rotation.y = now;
        pad.orb.position.y = (pad.big ? 1.85 : 0.75) + Math.sin(now * 2 + pad.pos.x) * 0.2;
      }
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          this.isTimeoutFrame = true;
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.isTimeoutFrame = true;
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.isTimeoutFrame = true;
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.isTimeoutFrame = true;
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  private scheduleNextFrame(): void {
    if (this.disposed || this.contextLost) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.isTimeoutFrame = false;
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private tick(): void {
    if (this.disposed || this.contextLost) return;
    const now = performance.now();
    const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    const accumulated = consumeRocketSimFixedSteps(this.physicsAccumulator ?? 0, rawDt);
    this.physicsAccumulator = accumulated.remainder;
    const simDt = ROCKETSIM_FIXED_DT;
    const fixedSteps = accumulated.steps;
    const frameSimDt = fixedSteps * simDt;

    for (let fixedStep = 0; fixedStep < fixedSteps; fixedStep++) {
        if (this.matchRunning) {
          if (this.phase === 'countdown') {
            if (this.arenaMode === 'car_bowling' && this.isSportsFfa()) this.stepBowlingOpponents(simDt);
            if (this.arenaMode === 'car_baseball') this.stepBaseballOpponents(simDt);
            if (!this.sportsPlayerPaused) this.phaseTimer -= simDt;
            const count = Math.ceil(this.phaseTimer);
            if (!this.sportsPlayerPaused && count !== this.lastCountdownInt && count > 0) {
              this.lastCountdownInt = count;
              this.sound.playBeep(false);
              this.showBanner(String(count), 'GET READY', '#ffffff');
            }
            if (this.phaseTimer <= 0) {
              this.phase = 'play';
              this.sound.playBeep(true);
              this.showBanner('GO!', '', '#55ff99', 650);
              this.emitHudSnapshot(true);
              this.recordReplayFrame(true);
            }
          } else if (this.phase === 'play') {
            if (isBatSport(this.arenaMode)) {
              this.updateBatSportsSimulation(simDt);
            } else if (isSportsMode(this.arenaMode)) {
              this.updateSportsSimulation(simDt);
            } else if (this.isGocarMode()) {
              this.playElapsed += simDt;
              this.simFrameCounter++;
              this.updateGocarSimulation(simDt);
            } else {
              if (this.arenaMode !== 'pinch_challenge') {
                if (this.overtime) {
                  this.timeLeft += simDt;
                } else if ((this.timeLeft -= simDt) <= 0) {
                  this.timeLeft = 0;
                  if (this.scoreBlue === this.scoreOrange) {
                    this.overtime = true;
                    this.showBanner('OVERTIME!', 'NEXT GOAL WINS', '#ffdd55', 1600);
                  } else {
                    this.endMatch();
                  }
                }
              }
              this.playElapsed += simDt;
              this.simFrameCounter++;
              this.rebuildCarSpatialGrid();
              this.precomputeTactics();
              const cars = this.cars;
              const carCount = cars.length;
              const simSlice = carCount > 30000 ? 4 : carCount > 15000 ? 2 : 1;
              const sliceSlot = simSlice > 1 ? this.simFrameCounter & (simSlice - 1) : 0;
              const sliceDt = simDt * simSlice;
              const halfWBound = this.arena.HALF_W - 1.2;
              const halfLBound = this.arena.HALF_L - 1.2;
              for (let i = 0; i < carCount; i++) {
                const c = cars[i];
                if (simSlice > 1 && !c.isPlayer && !c.aiChallengeBall && (i & (simSlice - 1)) !== sliceSlot) {
                  c.pos.x += c.vel.x * simDt;
                  c.pos.y += c.vel.y * simDt;
                  c.pos.z += c.vel.z * simDt;
                  if (c.pos.y < 1.05) {
                    c.pos.y = 1.05;
                    if (c.vel.y < 0) c.vel.y = 0;
                  }
                  if (c.pos.x < -halfWBound) c.pos.x = -halfWBound;
                  else if (c.pos.x > halfWBound) c.pos.x = halfWBound;
                  if (c.pos.z < -halfLBound) c.pos.z = -halfLBound;
                  else if (c.pos.z > halfLBound) c.pos.z = halfLBound;
                  continue;
                }
                const fullDt = c.isPlayer || c.aiChallengeBall ? simDt : sliceDt;
                const targetBall = this.nearestPrivateBallForCar(c);
                this.withBallState(targetBall, () => {
                  this.updateCar(c, c.isPlayer ? this.getPlayerInput() : this.getAIInput(c), fullDt, simDt);
                });
              }
              this.updateBall(simDt);
              this.updatePinchChallenge(simDt);
              this.recordReplayFrame(true);
            }
          } else if (this.phase === 'goal') {
            this.phaseTimer -= simDt;
            this.goalRollElapsed += simDt;
            this.playElapsed += simDt;
            this.simFrameCounter++;
            const cars = this.cars;
            const carCount = cars.length;
            const simSlice = carCount > 30000 ? 4 : carCount > 15000 ? 2 : 1;
            const sliceSlot = simSlice > 1 ? this.simFrameCounter & (simSlice - 1) : 0;
            const sliceDt = simDt * simSlice;
            const halfWBound = this.arena.HALF_W - 1.2;
            const halfLBound = this.arena.HALF_L - 1.2;
            for (let i = 0; i < carCount; i++) {
              const c = cars[i];
              if (simSlice > 1 && !c.isPlayer && !c.aiChallengeBall && (i & (simSlice - 1)) !== sliceSlot) {
                c.pos.x += c.vel.x * simDt;
                c.pos.y += c.vel.y * simDt;
                c.pos.z += c.vel.z * simDt;
                if (c.pos.y < 1.05) {
                  c.pos.y = 1.05;
                  if (c.vel.y < 0) c.vel.y = 0;
                }
                if (c.pos.x < -halfWBound) c.pos.x = -halfWBound;
                else if (c.pos.x > halfWBound) c.pos.x = halfWBound;
                if (c.pos.z < -halfLBound) c.pos.z = -halfLBound;
                else if (c.pos.z > halfLBound) c.pos.z = halfLBound;
                continue;
              }
              this.updateCar(c, IDLE_CAR_INPUT, c.isPlayer || c.aiChallengeBall ? simDt : sliceDt, simDt);
            }
            this.withGoalBall(() => this.updateBall(simDt, true));
            const goalBall = this.goalBallForCelebration ?? this.ball;
            this.goalCamFocus.lerp(goalBall.pos, Math.min(1, simDt * 10));
            if (!this.goalExploded) {
              const netDepthReach =
                this.arena.HALF_L + Math.max(2, this.arena.GOAL_DEPTH - goalBall.radius - 1.5);
              const shouldExplode = this.isHoopMode()
                ? goalBall.pos.y <= this.goalCamFocus.y - 5.5 || this.goalRollElapsed >= 0.48
                : Math.abs(goalBall.pos.z) >= netDepthReach || this.goalRollElapsed >= 0.75;
              if (shouldExplode) {
                this.goalExploded = true;
                this.replayExplosionAt = this.playElapsed;
                this.goalCamFocus.copy(goalBall.pos);
                this.triggerSuperGoalExplosion(goalBall.pos.clone(), this.replayGoalTeam, true);
                this.sound.playGoalExplosion();
                this.cameraShake = 1.85;
              }
            }
            this.withGoalBall(() => this.recordReplayFrame(false));
            if (this.phaseTimer <= 0) this.startReplay();
          } else if (this.phase === 'replay') {
            this.withGoalBall(() => this.updateReplay(simDt));
          }
        }
    }

    if (this.phase === 'play' && frameSimDt > 0) this.updatePrivateExtraBalls(frameSimDt);
    if (this.phase === 'goal' || this.phase === 'replay') this.syncPrivateBallInstances();
    const netBalls = this.netBallStates();
    this.blueNet?.step(frameSimDt, netBalls, this.cars);
    this.orangeNet?.step(frameSimDt, netBalls, this.cars);
    this.hoopsNet?.step(frameSimDt, netBalls, this.cars);
    if (frameSimDt > 0) this.updateEffects(frameSimDt);
    this.withGoalBall(() => this.updateCamera(rawDt));
    this.updatePadsAndToasts(rawDt);
    if (this.phase === 'play' || this.phase === 'goal' || this.phase === 'countdown' && (this.arenaMode === 'car_bowling' && this.isSportsFfa() || this.arenaMode === 'car_baseball')) {
      this.syncCarInstances();
    }
    if (this.phase === 'menu' || this.phase === 'over') {
      const showroomCarModel = this.showroomPreviewCarModel ?? this.selectedCarModel;
      this.menuShowroom ??= new MenuShowroom(showroomCarModel, this.scene.environment, this.selectedWheelStyle);
      this.menuShowroom.update(showroomCarModel, this.camera.aspect, performance.now() / 1000, this.menuReducedMotion, this.selectedWheelStyle);
      this.renderer.render(this.menuShowroom.scene, this.menuShowroom.camera);
    } else {
      this.renderer.render(this.scene, this.camera);
    }
    this.emitHudSnapshot(false);
    this.scheduleNextFrame();
  }

  private updateShutterVisuals(): void {
    (['blue', 'orange'] as const).forEach((key) => {
      const set = this.shutterSets[key];
      if (!set) return;
      const open = this.getEffectiveGoalOpen(key);
      const show = open.pct > 0;
      set.left.visible = set.right.visible = set.top.visible = show;
      if (!show) return;
      const sideW = Math.max(0.1, this.arena.GOAL_HALF_W - open.halfW);
      set.left.scale.set(sideW, this.arena.GOAL_H, 1);
      set.left.position.set(-this.arena.GOAL_HALF_W + sideW * 0.5, this.arena.GOAL_H * 0.5, set.z);
      set.right.scale.set(sideW, this.arena.GOAL_H, 1);
      set.right.position.set(this.arena.GOAL_HALF_W - sideW * 0.5, this.arena.GOAL_H * 0.5, set.z);
      const topH = Math.max(0.1, this.arena.GOAL_H - open.height);
      set.top.scale.set(open.halfW * 2, topH, 1);
      set.top.position.set(0, open.height + topH * 0.5, set.z);
    });
  }

  private disposeGroupResources(group: THREE.Group | null): void {
    if (!group) return;
    group.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      if (mesh.material) {
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => {
          const std = m as THREE.MeshStandardMaterial;
          if (std.map) std.map.dispose();
          m.dispose();
        });
      }
    });
    this.scene.remove(group);
  }

  private rebuildArenaShell(mapKind: 'standard' | 'tower' | 'hoops' | 'hoops_tower' | 'pinball' | 'pinch'): void {
    this.disposeGroupResources(this.arenaShellGroup);
    this.disposeGroupResources(this.boostPadGroup);
    this.arenaShellGroup = new THREE.Group();
    this.boostPadGroup = new THREE.Group();
    this.boostPads = [];
    this.pinballBumpers = [];
    this.towerRingInstanced = null;
    this.towerRingSegCount = 0;
    this.builtMapKind = mapKind;
    const isTower = mapKind === 'tower' || mapKind === 'hoops_tower';
    const isHoop = mapKind === 'hoops' || mapKind === 'hoops_tower';
    const isPinball = mapKind === 'pinball';
    const isPinch = mapKind === 'pinch';

    if (isTower) {
      this.scene.background = new THREE.Color(isHoop ? 0x100806 : 0x060416);
      this.scene.fog = new THREE.FogExp2(isHoop ? 0x120906 : 0x08051c, 0.00019);
      this.mainLight.position.set(55, this.arena.HEIGHT + 120, 65);
      this.mainLight.shadow.camera.far = this.arena.HEIGHT + 420;
      this.mainLight.shadow.camera.left = -160;
      this.mainLight.shadow.camera.right = 160;
      this.mainLight.shadow.camera.top = 175;
      this.mainLight.shadow.camera.bottom = -175;
      this.mainLight.shadow.camera.updateProjectionMatrix();
      this.blueGoalLight.intensity = 6.5;
      this.blueGoalLight.distance = 1280;
      this.blueGoalLight.position.set(0, this.arena.HEIGHT * 0.5, this.arena.HALF_L + 12);
      this.orangeGoalLight.intensity = 6.5;
      this.orangeGoalLight.distance = 1280;
      this.orangeGoalLight.position.set(0, this.arena.HEIGHT * 0.5, -this.arena.HALF_L - 12);
    } else {
      const shW = Math.max(85, this.arena.HALF_W + 30);
      const shL = Math.max(105, this.arena.HALF_L + 28);
      this.scene.background = new THREE.Color(isPinball ? 0x090418 : isPinch ? 0x06121c : isHoop ? 0x0c0914 : 0x040712);
      this.scene.fog = new THREE.FogExp2(
        isPinball ? 0x0b051f : isPinch ? 0x06121c : isHoop ? 0x0f0b18 : 0x050918,
        this.arena.HALF_W > 75 ? 0.0014 : 0.0032,
      );
      this.mainLight.position.set(25, Math.max(68, this.arena.HEIGHT + 30), 30);
      this.mainLight.shadow.camera.far = Math.max(260, this.arena.HEIGHT + 220);
      this.mainLight.shadow.camera.left = -shW;
      this.mainLight.shadow.camera.right = shW;
      this.mainLight.shadow.camera.top = shL;
      this.mainLight.shadow.camera.bottom = -shL;
      this.mainLight.shadow.camera.updateProjectionMatrix();
      this.blueGoalLight.intensity = 2.4;
      this.blueGoalLight.distance = Math.max(65, this.arena.GOAL_HALF_W * 3.5);
      this.blueGoalLight.position.set(0, Math.max(14, this.arena.GOAL_H * 0.8), this.arena.HALF_L + 4);
      this.orangeGoalLight.intensity = 2.4;
      this.orangeGoalLight.distance = Math.max(65, this.arena.GOAL_HALF_W * 3.5);
      this.orangeGoalLight.position.set(0, Math.max(14, this.arena.GOAL_H * 0.8), -this.arena.HALF_L - 4);
    }

    // Procedural floor texture (Hardwood basketball court vs Tower cyber-obsidian vs Standard emerald turf)
    const cPitch = document.createElement('canvas');
    cPitch.width = 1024;
    cPitch.height = 1024;
    const pCtx = cPitch.getContext('2d')!;
    if (isHoop) {
      // Polished basketball court planks
      for (let i = 0; i < 32; i++) {
        pCtx.fillStyle = isTower
          ? i % 2 === 0
            ? '#211524'
            : '#28192c'
          : i % 2 === 0
            ? '#a96c38'
            : '#9b6030';
        pCtx.fillRect((i * 1024) / 32, 0, 1024 / 32, 1024);
      }
      pCtx.strokeStyle = isTower ? 'rgba(251,191,36,0.08)' : 'rgba(60,30,10,0.16)';
      pCtx.lineWidth = 2;
      for (let y = 0; y <= 1024; y += 64) {
        pCtx.beginPath();
        pCtx.moveTo(0, y);
        pCtx.lineTo(1024, y);
        pCtx.stroke();
      }
      // Dark court apron
      pCtx.strokeStyle = isTower ? '#f59e0b' : '#ffffff';
      pCtx.lineWidth = 8;
      pCtx.strokeRect(48, 34, 928, 956);

      // Key paint zones & 3-point arcs
      pCtx.fillStyle = isTower ? 'rgba(251,146,60,0.28)' : 'rgba(234,88,12,0.72)';
      pCtx.fillRect(362, 34, 300, 195);
      pCtx.strokeRect(362, 34, 300, 195);
      pCtx.fillStyle = isTower ? 'rgba(56,189,248,0.28)' : 'rgba(14,116,204,0.72)';
      pCtx.fillRect(362, 795, 300, 195);
      pCtx.strokeRect(362, 795, 300, 195);

      pCtx.strokeStyle = isTower ? 'rgba(253,224,71,0.88)' : '#ffffff';
      pCtx.lineWidth = 6;
      pCtx.beginPath();
      pCtx.arc(512, 229, 95, 0, Math.PI, false);
      pCtx.stroke();
      pCtx.beginPath();
      pCtx.arc(512, 795, 95, Math.PI, Math.PI * 2, false);
      pCtx.stroke();

      // 3-point arcs
      pCtx.beginPath();
      pCtx.arc(512, 130, 310, 0.14 * Math.PI, 0.86 * Math.PI, false);
      pCtx.stroke();
      pCtx.beginPath();
      pCtx.arc(512, 894, 310, 1.14 * Math.PI, 1.86 * Math.PI, false);
      pCtx.stroke();

      // Half-court line & tipoff circle
      pCtx.beginPath();
      pCtx.moveTo(48, 512);
      pCtx.lineTo(976, 512);
      pCtx.stroke();
      pCtx.fillStyle = isTower ? 'rgba(245,158,11,0.3)' : 'rgba(255,140,40,0.45)';
      pCtx.beginPath();
      pCtx.arc(512, 512, 92, 0, Math.PI * 2);
      pCtx.fill();
      pCtx.stroke();
      pCtx.beginPath();
      pCtx.arc(512, 512, 34, 0, Math.PI * 2);
      pCtx.stroke();
    } else if (isTower) {
      for (let i = 0; i < 16; i++) {
        pCtx.fillStyle = i % 2 === 0 ? '#12132e' : '#17193c';
        pCtx.fillRect(0, (i * 1024) / 16, 1024, 1024 / 16);
      }
      pCtx.strokeStyle = 'rgba(168,85,247,0.14)';
      pCtx.lineWidth = 2;
      for (let i = 0; i <= 1024; i += 64) {
        pCtx.beginPath();
        pCtx.moveTo(i, 0);
        pCtx.lineTo(i, 1024);
        pCtx.stroke();
        pCtx.beginPath();
        pCtx.moveTo(0, i);
        pCtx.lineTo(1024, i);
        pCtx.stroke();
      }
      pCtx.strokeStyle = 'rgba(232,121,249,0.72)';
      pCtx.lineWidth = 6;
      pCtx.beginPath();
      pCtx.moveTo(0, 512);
      pCtx.lineTo(1024, 512);
      pCtx.stroke();
      [140, 96, 52].forEach((rad, idx) => {
        pCtx.strokeStyle =
          idx === 0
            ? 'rgba(56,189,248,0.85)'
            : idx === 1
              ? 'rgba(251,191,36,0.78)'
              : 'rgba(232,121,249,0.85)';
        pCtx.beginPath();
        pCtx.arc(512, 512, rad, 0, Math.PI * 2);
        pCtx.stroke();
      });
      pCtx.fillStyle = 'rgba(250,204,21,0.22)';
      pCtx.beginPath();
      pCtx.arc(512, 512, 22, 0, Math.PI * 2);
      pCtx.fill();
      pCtx.strokeStyle = 'rgba(255,150,50,0.9)';
      pCtx.strokeRect(250, 10, 524, 140);
      pCtx.strokeStyle = 'rgba(56,189,248,0.9)';
      pCtx.strokeRect(250, 874, 524, 140);
    } else if (isPinball) {
      for (let i = 0; i < 16; i++) {
        pCtx.fillStyle = i % 2 === 0 ? '#11092b' : '#160b38';
        pCtx.fillRect(0, (i * 1024) / 16, 1024, 1024 / 16);
      }
      pCtx.strokeStyle = 'rgba(217,70,239,0.18)';
      pCtx.lineWidth = 2;
      for (let i = 0; i <= 1024; i += 64) {
        pCtx.beginPath();
        pCtx.moveTo(i, 0);
        pCtx.lineTo(i, 1024);
        pCtx.stroke();
        pCtx.beginPath();
        pCtx.moveTo(0, i);
        pCtx.lineTo(1024, i);
        pCtx.stroke();
      }
      pCtx.strokeStyle = 'rgba(34,211,238,0.85)';
      pCtx.lineWidth = 6;
      pCtx.beginPath();
      pCtx.moveTo(0, 512);
      pCtx.lineTo(1024, 512);
      pCtx.stroke();
      pCtx.beginPath();
      pCtx.arc(512, 512, 130, 0, Math.PI * 2);
      pCtx.stroke();
      pCtx.strokeStyle = 'rgba(232,121,249,0.85)';
      pCtx.beginPath();
      pCtx.arc(512, 512, 72, 0, Math.PI * 2);
      pCtx.stroke();
      pCtx.strokeStyle = 'rgba(255,160,60,0.9)';
      pCtx.strokeRect(280, 10, 464, 130);
      pCtx.strokeStyle = 'rgba(56,189,248,0.9)';
      pCtx.strokeRect(280, 884, 464, 130);
    } else if (isPinch) {
      for (let i = 0; i < 32; i++) {
        pCtx.fillStyle = i % 2 === 0 ? '#102536' : '#112a3c';
        pCtx.fillRect(0, i * 32, 1024, 32);
      }
      pCtx.strokeStyle = 'rgba(125,211,252,0.12)';
      pCtx.lineWidth = 2;
      for (let x = 0; x <= 1024; x += 64) {
        pCtx.beginPath(); pCtx.moveTo(x, 0); pCtx.lineTo(x, 1024); pCtx.stroke();
      }
      pCtx.strokeStyle = 'rgba(255,255,255,0.16)';
      pCtx.setLineDash([12, 14]);
      for (let y = 80; y < 1000; y += 112) {
        pCtx.beginPath(); pCtx.moveTo(90, y); pCtx.lineTo(934, y); pCtx.stroke();
      }
      pCtx.setLineDash([]);
      pCtx.lineWidth = 9;
      pCtx.strokeStyle = 'rgba(56,189,248,0.9)';
      pCtx.beginPath(); pCtx.moveTo(160, 940); pCtx.lineTo(512, 650); pCtx.stroke();
      pCtx.strokeStyle = 'rgba(251,191,36,0.9)';
      pCtx.beginPath(); pCtx.moveTo(864, 940); pCtx.lineTo(512, 650); pCtx.stroke();
      pCtx.strokeStyle = '#ffffff';
      pCtx.lineWidth = 5;
      pCtx.beginPath(); pCtx.arc(512, 650, 72, 0, Math.PI * 2); pCtx.stroke();
      pCtx.fillStyle = 'rgba(251,191,36,0.3)';
      pCtx.beginPath(); pCtx.arc(512, 650, 22, 0, Math.PI * 2); pCtx.fill();
      pCtx.strokeStyle = 'rgba(56,189,248,0.7)';
      pCtx.lineWidth = 5;
      for (let y = 120; y < 970; y += 160) {
        pCtx.beginPath(); pCtx.moveTo(370, y); pCtx.lineTo(654, y); pCtx.stroke();
      }
      pCtx.fillStyle = '#e2e8f0';
      pCtx.font = 'bold 42px sans-serif';
      pCtx.textAlign = 'center';
      pCtx.fillText('PINCH LAB', 512, 94);
      pCtx.font = 'bold 24px sans-serif';
      pCtx.fillStyle = '#7dd3fc';
      pCtx.fillText('YOU', 220, 880);
      pCtx.fillStyle = '#fbbf24';
      pCtx.fillText('AI', 804, 880);
    } else {
      for (let i = 0; i < 16; i++) {
        pCtx.fillStyle = i % 2 === 0 ? '#113a2d' : '#144435';
        pCtx.fillRect(0, (i * 1024) / 16, 1024, 1024 / 16);
      }
      pCtx.strokeStyle = 'rgba(110,255,210,0.06)';
      pCtx.lineWidth = 2;
      for (let i = 0; i <= 1024; i += 64) {
        pCtx.beginPath();
        pCtx.moveTo(i, 0);
        pCtx.lineTo(i, 1024);
        pCtx.stroke();
        pCtx.beginPath();
        pCtx.moveTo(0, i);
        pCtx.lineTo(1024, i);
        pCtx.stroke();
      }
      pCtx.strokeStyle = 'rgba(220,245,255,0.72)';
      pCtx.lineWidth = 6;
      pCtx.beginPath();
      pCtx.moveTo(0, 512);
      pCtx.lineTo(1024, 512);
      pCtx.stroke();
      pCtx.beginPath();
      pCtx.arc(512, 512, 115, 0, Math.PI * 2);
      pCtx.stroke();
      pCtx.fillStyle = 'rgba(120,235,255,0.25)';
      pCtx.beginPath();
      pCtx.arc(512, 512, 18, 0, Math.PI * 2);
      pCtx.fill();
      pCtx.strokeStyle = 'rgba(255,160,60,0.85)';
      pCtx.strokeRect(300, 10, 424, 130);
      pCtx.strokeStyle = 'rgba(60,200,255,0.85)';
      pCtx.strokeRect(300, 884, 424, 130);
    }

    const pTex = new THREE.CanvasTexture(cPitch);
    pTex.colorSpace = THREE.SRGBColorSpace;
    pTex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(this.arena.HALF_W * 2 + 12, this.arena.HALF_L * 2 + 44),
      new THREE.MeshStandardMaterial({
        map: pTex,
        roughness: isHoop ? 0.34 : isTower ? 0.52 : 0.72,
        metalness: isHoop ? 0.14 : isTower ? 0.24 : 0.08,
      }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.arenaShellGroup.add(floor);

    // Curved arena glass walls + neon rails
    const wallPts: THREE.Vector2[] = [];
    const hw = this.arena.HALF_W;
    const hl = this.arena.HALF_L;
    const r = this.arena.CORNER_R;
    const addArc = (cx: number, cz: number, sA: number, eA: number) => {
      for (let i = 0; i <= 10; i++) {
        const a = sA + ((eA - sA) * i) / 10;
        wallPts.push(new THREE.Vector2(cx + Math.cos(a) * r, cz + Math.sin(a) * r));
      }
    };
    addArc(hw - r, -hl + r, -Math.PI / 2, 0);
    addArc(hw - r, hl - r, 0, Math.PI / 2);
    addArc(-hw + r, hl - r, Math.PI / 2, Math.PI);
    addArc(-hw + r, -hl + r, Math.PI, Math.PI * 1.5);

    const railB = new THREE.MeshBasicMaterial({ color: isTower ? 0x38bdf8 : 0x00ccff });
    const railO = new THREE.MeshBasicMaterial({ color: isTower ? 0xf59e0b : 0xff7700 });

    const wallSegs: { mx: number; mz: number; len: number; ang: number }[] = [];

    for (let i = 0; i < wallPts.length; i++) {
      const p1 = wallPts[i];
      const p2 = wallPts[(i + 1) % wallPts.length];
      const mx = (p1.x + p2.x) * 0.5;
      const mz = (p1.y + p2.y) * 0.5;
      const len = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      if (len < 0.01) continue;
      const isEndWall = Math.abs(Math.abs(mz) - hl) < 0.8 && Math.abs(mx) < hw - r - 0.5;
      if (isEndWall) continue;
      const ang = Math.atan2(p2.y - p1.y, p2.x - p1.x);
      wallSegs.push({ mx, mz, len, ang });

      const m = new THREE.Mesh(new THREE.PlaneGeometry(len, this.arena.HEIGHT), this.glassMat);
      m.position.set(mx, this.arena.HEIGHT / 2, mz);
      m.rotation.y = -ang;
      this.arenaShellGroup.add(m);

      const tm = mz > 0 ? railB : railO;
      const br = new THREE.Mesh(new THREE.BoxGeometry(len, 0.45, 0.45), tm);
      const tr = new THREE.Mesh(new THREE.BoxGeometry(len, 0.55, 0.55), tm);
      br.position.set(mx, 0.3, mz);
      br.rotation.y = -ang;
      this.arenaShellGroup.add(br);
      tr.position.set(mx, this.arena.HEIGHT, mz);
      tr.rotation.y = -ang;
      this.arenaShellGroup.add(tr);
    }

    // Batch all 30 illuminated wall elevation rings across all wall segments into 1 GPU InstancedMesh
    if (isTower && wallSegs.length > 0) {
      const ringGeo = new THREE.BoxGeometry(1, 0.44, 0.44);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.72,
      });
      const ringInst = new THREE.InstancedMesh(ringGeo, ringMat, wallSegs.length * TOWER_FLOORS);
      ringInst.frustumCulled = false;
      const dummy = new THREE.Object3D();
      const cTmp = new THREE.Color();
      for (let f = 0; f < TOWER_FLOORS; f++) {
        const fy = f * TOWER_TIER_STEP + TOWER_GOAL_H;
        cTmp.setHex(this.getTowerFloorHex(f));
        if (f + 1 < TOWER_FLOORS) {
          cTmp.multiplyScalar(0.68 + (f / TOWER_FLOORS) * 0.3);
        }
        for (let s = 0; s < wallSegs.length; s++) {
          const seg = wallSegs[s];
          const instIdx = f * wallSegs.length + s;
          dummy.position.set(seg.mx, fy, seg.mz);
          dummy.rotation.set(0, -seg.ang, 0);
          dummy.scale.set(seg.len, 1, 1);
          dummy.updateMatrix();
          ringInst.setMatrixAt(instIdx, dummy.matrix);
          ringInst.setColorAt(instIdx, cTmp);
        }
      }
      ringInst.instanceMatrix.needsUpdate = true;
      if (ringInst.instanceColor) ringInst.instanceColor.needsUpdate = true;
      ringInst.computeBoundingSphere();
      this.towerRingInstanced = ringInst;
      this.towerRingSegCount = wallSegs.length;
      this.arenaShellGroup.add(ringInst);
    }

    if (isTower) {
      // Extremely high 660-unit roof skylight grid + celestial halo rings above Floor 30
      const roofRingOuter = new THREE.Mesh(
        new THREE.TorusGeometry(76, 1.0, 10, 48),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
      );
      roofRingOuter.rotation.x = Math.PI / 2;
      roofRingOuter.position.y = this.arena.HEIGHT;
      this.arenaShellGroup.add(roofRingOuter);

      const roofRingInner = new THREE.Mesh(
        new THREE.TorusGeometry(38, 0.75, 10, 36),
        new THREE.MeshBasicMaterial({ color: 0xffe044 }),
      );
      roofRingInner.rotation.x = Math.PI / 2;
      roofRingInner.position.y = this.arena.HEIGHT;
      this.arenaShellGroup.add(roofRingInner);

      const roofCapGlass = new THREE.Mesh(
        new THREE.PlaneGeometry(this.arena.HALF_W * 2, this.arena.HALF_L * 2),
        new THREE.MeshBasicMaterial({
          color: 0x1e1b4b,
          transparent: true,
          opacity: 0.14,
          side: THREE.DoubleSide,
        }),
      );
      roofCapGlass.rotation.x = Math.PI / 2;
      roofCapGlass.position.y = this.arena.HEIGHT;
      this.arenaShellGroup.add(roofCapGlass);

      // Overhead roof trusses
      const beamMat = new THREE.MeshBasicMaterial({ color: 0x6366f1, transparent: true, opacity: 0.48 });
      [-68, -34, 0, 34, 68].forEach((bz) => {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(this.arena.HALF_W * 2, 0.65, 0.9), beamMat);
        beam.position.set(0, this.arena.HEIGHT, bz);
        this.arenaShellGroup!.add(beam);
      });

      // 12 monumental exterior skyscraper columns reaching the 660-unit roof
      const pilGeo = new THREE.BoxGeometry(4.8, this.arena.HEIGHT + 36, 4.8);
      const pilMat = new THREE.MeshStandardMaterial({
        color: 0x11122a,
        roughness: 0.55,
        metalness: 0.45,
      });
      const pillars = new THREE.InstancedMesh(pilGeo, pilMat, 12);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        dummy.position.set(Math.cos(a) * 114, (this.arena.HEIGHT + 36) * 0.5 - 4, Math.sin(a) * 136);
        dummy.lookAt(0, (this.arena.HEIGHT + 36) * 0.5 - 4, 0);
        dummy.updateMatrix();
        pillars.setMatrixAt(i, dummy.matrix);
      }
      pillars.computeBoundingSphere();
      this.arenaShellGroup.add(pillars);

      // Full-height exterior neon spires framing the 50-goal stack up to the roof
      const buildGoalSpire = (zSign: 1 | -1, hex: number) => {
        const zPos = zSign * (this.arena.HALF_L + this.arena.GOAL_DEPTH + 2);
        const spireH = this.arena.HEIGHT;
        const spireMat = new THREE.MeshBasicMaterial({
          color: hex,
          transparent: true,
          opacity: 0.58,
        });
        [-this.arena.GOAL_HALF_W, this.arena.GOAL_HALF_W].forEach((sx) => {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.05, spireH, 10), spireMat);
          col.position.set(sx, spireH * 0.5, zPos);
          this.arenaShellGroup!.add(col);
        });
      };
      buildGoalSpire(1, 0x38bdf8);
      buildGoalSpire(-1, 0xf59e0b);
    } else {
      // Standard / Quad / Pinball Stadium sky ring & outer floodlight pillars
      const ringRad = Math.max(68, this.arena.HALF_W + 16);
      const skyRing = new THREE.Mesh(
        new THREE.TorusGeometry(ringRad, 0.5, 8, 48),
        new THREE.MeshBasicMaterial({ color: isPinball ? 0xc026d3 : 0x1b3a70 }),
      );
      skyRing.rotation.x = Math.PI / 2;
      skyRing.position.y = this.arena.HEIGHT + 16;
      this.arenaShellGroup.add(skyRing);

      const pilH = Math.max(54, this.arena.HEIGHT + 16);
      const pilGeo = new THREE.BoxGeometry(3, pilH, 3);
      const pilMat = new THREE.MeshStandardMaterial({ color: isPinball ? 0x160a32 : 0x10182b, roughness: 0.7 });
      const pillars = new THREE.InstancedMesh(pilGeo, pilMat, 12);
      const dummy = new THREE.Object3D();
      const pilRadX = Math.max(88, this.arena.HALF_W + 36);
      const pilRadZ = Math.max(108, this.arena.HALF_L + 26);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        dummy.position.set(Math.cos(a) * pilRadX, pilH * 0.45, Math.sin(a) * pilRadZ);
        dummy.lookAt(0, pilH * 0.45, 0);
        dummy.updateMatrix();
        pillars.setMatrixAt(i, dummy.matrix);
      }
      pillars.computeBoundingSphere();
      this.arenaShellGroup.add(pillars);

      if (isPinball) {
        const bumperCoords: ReadonlyArray<readonly [number, number, number, number]> = [
          [-24, 6.2, 0, 0x22d3ee],
          [24, 6.2, 0, 0xe879f9],
          [-26, 6.2, -38, 0xfacc15],
          [26, 6.2, -38, 0xf43f5e],
          [-26, 6.2, 38, 0x38bdf8],
          [26, 6.2, 38, 0xa855f7],
        ];
        const bRadius = 4.6;
        const postMat = new THREE.MeshStandardMaterial({
          color: 0x1b153a,
          roughness: 0.3,
          metalness: 0.85,
        });
        for (const [bx, by, bz, hex] of bumperCoords) {
          const bGroup = new THREE.Group();
          bGroup.position.set(bx, by, bz);

          const colMesh = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.2, by, 14), postMat);
          colMesh.position.y = -by * 0.5;
          const coreMesh = new THREE.Mesh(
            new THREE.SphereGeometry(bRadius * 0.58, 18, 14),
            new THREE.MeshBasicMaterial({ color: hex }),
          );
          const cushionMesh = new THREE.Mesh(
            new THREE.TorusGeometry(bRadius * 0.78, 0.92, 14, 32),
            new THREE.MeshStandardMaterial({
              color: 0xffffff,
              emissive: hex,
              emissiveIntensity: 0.85,
              roughness: 0.2,
              metalness: 0.75,
            }),
          );
          cushionMesh.rotation.x = Math.PI / 2;

          const haloRing = new THREE.Mesh(
            new THREE.TorusGeometry(bRadius * 0.96, 0.22, 8, 28),
            new THREE.MeshBasicMaterial({ color: 0xffffff }),
          );
          haloRing.rotation.x = Math.PI / 3;

          bGroup.add(colMesh, coreMesh, cushionMesh, haloRing);
          this.arenaShellGroup.add(bGroup);
          this.pinballBumpers.push({
            pos: new THREE.Vector3(bx, by, bz),
            radius: bRadius,
            pulse: 0,
            group: bGroup,
            ring: haloRing,
          });
        }
      }
    }

    this.scene.add(this.arenaShellGroup);

    // Boost pads scaled to active map (plus full-altitude aerial boost ladder in 50F Goal Tower!)
    const rGeo = new THREE.RingGeometry(1.1, 1.65, 20);
    const oGeo = new THREE.OctahedronGeometry(1.15, 0);
    const addPad = (x: number, z: number, big: boolean, y = 0.08) => {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      const base = new THREE.Mesh(
        big ? new THREE.RingGeometry(1.5, 2.2, 24) : rGeo,
        new THREE.MeshBasicMaterial({
          color: isTower && big ? 0xe879f9 : big ? 0xffaa00 : 0xffcc44,
          side: THREE.DoubleSide,
        }),
      );
      base.rotation.x = -Math.PI / 2;
      g.add(base);
      const orb = new THREE.Mesh(
        big ? oGeo : new THREE.SphereGeometry(0.55, 10, 10),
        new THREE.MeshBasicMaterial({
          color: isTower && big ? 0x38bdf8 : big ? 0xffdd44 : 0xffaa22,
        }),
      );
      orb.position.y = big ? 1.85 : 0.75;
      g.add(orb);
      this.boostPadGroup!.add(g);
      this.boostPads.push({
        pos: new THREE.Vector3(x, y + (big ? 1.8 : 0.9), z),
        big,
        amount: big ? 100 : 18,
        cooldown: 0,
        maxCooldown: big ? 8 : 3.5,
        orb,
        base,
      });
    };

    const sx = this.arenaMode === 'quad_chaos' ? this.arena.HALF_W / 52 : 1;
    const sz = this.arenaMode === 'quad_chaos' ? this.arena.HALF_L / 82 : 1;
    const bigCoords = isTower
      ? ([
          [-54, -80, 0.08],
          [54, -80, 0.08],
          [-56, 0, 0.08],
          [56, 0, 0.08],
          [-54, 80, 0.08],
          [54, 80, 0.08],
          [-38, 0, 45],
          [38, 0, 45],
          [-42, -48, 150],
          [42, -48, 150],
          [-42, 48, 150],
          [42, 48, 150],
          [-34, 0, 260],
          [34, 0, 260],
          [-38, -44, 375],
          [38, -44, 375],
          [-38, 44, 375],
          [38, 44, 375],
          [-32, 0, 490],
          [32, 0, 490],
          [-34, -42, 605],
          [34, -42, 605],
          [-34, 42, 605],
          [34, 42, 605],
          [-28, 0, 720],
          [28, 0, 720],
          [-32, -40, 835],
          [32, -40, 835],
          [-32, 40, 835],
          [32, 40, 835],
          [-26, 0, 950],
          [26, 0, 950],
          [-28, -36, 1070],
          [28, -36, 1070],
          [-28, 36, 1070],
          [28, 36, 1070],
          [-24, 0, 1190],
          [24, 0, 1190],
          [-22, 0, 1315],
          [22, 0, 1315],
          [-20, 0, 1425],
          [20, 0, 1425],
        ] as const)
      : ([
          [-40 * sx, -64 * sz, 0.08],
          [40 * sx, -64 * sz, 0.08],
          [-42 * sx, 0, 0.08],
          [42 * sx, 0, 0.08],
          [-40 * sx, 64 * sz, 0.08],
          [40 * sx, 64 * sz, 0.08],
        ] as const);
    bigCoords.forEach(([x, z, y]) => addPad(x, z, true, y));

    (
      [
        [-22 * sx, -45 * sz],
        [0, -48 * sz],
        [22 * sx, -45 * sz],
        [-16 * sx, -20 * sz],
        [16 * sx, -20 * sz],
        [-18 * sx, 0],
        [18 * sx, 0],
        [-16 * sx, 20 * sz],
        [16 * sx, 20 * sz],
        [-22 * sx, 45 * sz],
        [0, 48 * sz],
        [22 * sx, 45 * sz],
      ] as const
    ).forEach(([x, z]) => addPad(x, z, false));

    this.scene.add(this.boostPadGroup);
  }

  private createTowerFloorBadgeAtlas(): {
    texture: THREE.CanvasTexture;
    cols: number;
    rows: number;
  } {
    const cols = 10;
    const rows = 10;
    const texW = 2048;
    const texH = 1024;
    const cellW = texW / cols;
    const cellH = texH / rows;
    const c = document.createElement('canvas');
    c.width = texW;
    c.height = texH;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, texW, texH);

    const drawCell = (cellIdx: number, floorNum: number, teamHexStr: string) => {
      const col = cellIdx % cols;
      const row = Math.floor(cellIdx / cols);
      const x = col * cellW;
      const y = row * cellH;
      const isTop = floorNum === TOWER_FLOORS;
      const isHigh = floorNum >= 35;
      ctx.fillStyle = isTop ? '#2a1804' : '#080e24';
      ctx.fillRect(x + 2, y + 2, cellW - 4, cellH - 4);
      ctx.strokeStyle = isTop ? '#ffe044' : isHigh ? '#e879f9' : teamHexStr;
      ctx.lineWidth = 4;
      ctx.strokeRect(x + 4, y + 4, cellW - 8, cellH - 8);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = isTop ? '#ffe044' : '#ffffff';
      ctx.font = 'bold 34px sans-serif';
      ctx.fillText(`${floorNum}F · +${floorNum}`, x + cellW * 0.5, y + cellH * 0.52);
    };

    for (let floor = 1; floor <= TOWER_FLOORS; floor++) {
      drawCell(floor - 1, floor, '#38bdf8');
      drawCell(TOWER_FLOORS + floor - 1, floor, '#fb923c');
    }

    const texture = new THREE.CanvasTexture(c);
    texture.colorSpace = THREE.SRGBColorSpace;
    return { texture, cols, rows };
  }

  private rebuildArenaGoals(): void {
    this.disposeGroupResources(this.goalStaticGroup);
    this.blueNet?.dispose();
    this.orangeNet?.dispose();
    this.hoopsNet?.dispose();
    this.blueNet = null;
    this.orangeNet = null;
    this.hoopsNet = null;

    this.goalStaticGroup = new THREE.Group();
    const hw = this.arena.HALF_W;
    const hl = this.arena.HALF_L;
    const r = this.arena.CORNER_R;
    const endHalf = hw - r;
    const isTower = this.arenaMode === 'tower';
    const isHoop = this.isHoopMode();
    const endGlassMat = this.glassMat.clone();

    if (isHoop) {
      this.shutterSets = { blue: null, orange: null };
      const ends: readonly (1 | -1)[] = [1, -1];

      // Sealed glass end walls + neon floor/roof rails for Basketball Hoops & Hoops Tower
      ends.forEach((zSign) => {
        const zF = zSign * hl;
        const hex = zSign > 0 ? 0x00aaff : 0xff7700;
        const wallMesh = new THREE.Mesh(new THREE.PlaneGeometry(endHalf * 2, this.arena.HEIGHT), endGlassMat);
        wallMesh.position.set(0, this.arena.HEIGHT * 0.5, zF);
        this.goalStaticGroup!.add(wallMesh);

        const railMat = new THREE.MeshBasicMaterial({ color: hex });
        const botRail = new THREE.Mesh(new THREE.BoxGeometry(endHalf * 2, 0.45, 0.45), railMat);
        botRail.position.set(0, 0.3, zF);
        const topRail = new THREE.Mesh(new THREE.BoxGeometry(endHalf * 2, 0.55, 0.55), railMat);
        topRail.position.set(0, this.arena.HEIGHT, zF);
        this.goalStaticGroup!.add(botRail, topRail);
      });

      // Procedural diamond-mesh basketball net texture
      const cNet = document.createElement('canvas');
      cNet.width = 256;
      cNet.height = 128;
      const nCtx = cNet.getContext('2d')!;
      nCtx.clearRect(0, 0, 256, 128);
      nCtx.strokeStyle = 'rgba(255,255,255,0.95)';
      nCtx.lineWidth = 5;
      for (let x = -128; x <= 384; x += 28) {
        nCtx.beginPath();
        nCtx.moveTo(x, 0);
        nCtx.lineTo(x + 128, 128);
        nCtx.stroke();
        nCtx.beginPath();
        nCtx.moveTo(x, 0);
        nCtx.lineTo(x - 128, 128);
        nCtx.stroke();
      }
      nCtx.lineWidth = 7;
      nCtx.beginPath();
      nCtx.moveTo(0, 4);
      nCtx.lineTo(256, 4);
      nCtx.stroke();
      const netTex = new THREE.CanvasTexture(cNet);
      netTex.wrapS = THREE.RepeatWrapping;
      netTex.repeat.set(3, 1);
      netTex.colorSpace = THREE.SRGBColorSpace;

      // Procedural tempered-glass backboard texture with shooter's square
      const cBb = document.createElement('canvas');
      cBb.width = 512;
      cBb.height = 256;
      const bCtx = cBb.getContext('2d')!;
      bCtx.fillStyle = 'rgba(210,235,255,0.18)';
      bCtx.fillRect(0, 0, 512, 256);
      bCtx.strokeStyle = '#ffffff';
      bCtx.lineWidth = 14;
      bCtx.strokeRect(7, 7, 498, 242);
      bCtx.lineWidth = 10;
      bCtx.strokeRect(182, 108, 148, 110);
      const bbTex = new THREE.CanvasTexture(cBb);
      bbTex.colorSpace = THREE.SRGBColorSpace;

      const isHoopsTower = this.arenaMode === 'hoops_tower';
      const hoop = this.getHoopConfig();
      const netH = isHoopsTower ? 7.8 : 7.4;
      const rimGeo = new THREE.TorusGeometry(hoop.rimR, hoop.tubeR, isHoop && hoop.count > 1 ? 10 : 16, hoop.count > 1 ? 28 : 44);
      const bbGeo = new THREE.BoxGeometry(hoop.bbHalfW * 2, hoop.bbHalfH * 2, 0.9);
      const wallGap = Math.max(2, hl - hoop.bbCenterZAbs);
      const stanchionGeo = new THREE.BoxGeometry(2.6, 2.2, wallGap + 0.6);

      const totalHoops = ends.length * hoop.count;
      const rimInst = new THREE.InstancedMesh(
        rimGeo,
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          roughness: 0.25,
          metalness: 0.75,
        }),
        totalHoops,
      );
      const bbInst = new THREE.InstancedMesh(
        bbGeo,
        new THREE.MeshBasicMaterial({
          map: bbTex,
          color: 0xffffff,
          transparent: true,
          opacity: 0.75,
          depthWrite: false,
        }),
        totalHoops,
      );
      const stanchionInst = new THREE.InstancedMesh(
        stanchionGeo,
        new THREE.MeshStandardMaterial({
          color: 0x334155,
          roughness: 0.45,
          metalness: 0.85,
        }),
        totalHoops,
      );
      [rimInst, bbInst, stanchionInst].forEach((inst) => {
        inst.frustumCulled = false;
      });

      const dummy = new THREE.Object3D();
      const cTmp = new THREE.Color();
      let idx = 0;

      let badgePositions: Float32Array | null = null;
      let badgeUvs: Float32Array | null = null;
      let badgeIndices: Uint16Array | null = null;
      let atlasTex: THREE.CanvasTexture | null = null;
      let cols = 10;
      let rows = 10;
      let bi = 0;

      if (isHoopsTower) {
        const atlas = this.createTowerFloorBadgeAtlas();
        atlasTex = atlas.texture;
        cols = atlas.cols;
        rows = atlas.rows;
        const totalBadges = ends.length * TOWER_FLOORS * 2;
        badgePositions = new Float32Array(totalBadges * 4 * 3);
        badgeUvs = new Float32Array(totalBadges * 4 * 2);
        badgeIndices = new Uint16Array(totalBadges * 6);
      }

      ends.forEach((zSign, endIdx) => {
        const zRim = zSign * hoop.rimZAbs;
        const zBb = zSign * hoop.bbCenterZAbs;
        const zStan = zSign * (hoop.bbCenterZAbs + wallGap * 0.5);
        const signFaceOffset = zSign > 0 ? -0.6 : 0.6;
        const xDir = zSign > 0 ? -1 : 1;

        for (let floor = 1; floor <= hoop.count; floor++) {
          const rimY = hoop.rimYBase + (floor - 1) * hoop.stepY;
          const bbY = rimY + hoop.bbOffsetY;
          const tierHex = isHoopsTower
            ? floor === TOWER_FLOORS
              ? 0xffe044
              : this.getTowerFloorHex(floor - 1)
            : zSign > 0
              ? 0x00aaff
              : 0xff6b00;
          cTmp.setHex(isHoopsTower ? tierHex : 0xff5a00);

          // Torus rim
          dummy.rotation.set(Math.PI / 2, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.position.set(0, rimY, zRim);
          dummy.updateMatrix();
          rimInst.setMatrixAt(idx, dummy.matrix);
          rimInst.setColorAt(idx, cTmp);

          // Tempered glass backboard
          dummy.rotation.set(0, 0, 0);
          dummy.position.set(0, bbY, zBb);
          dummy.updateMatrix();
          bbInst.setMatrixAt(idx, dummy.matrix);
          cTmp.setHex(isHoopsTower ? tierHex : zSign > 0 ? 0x7dd3fc : 0xfdba74);
          bbInst.setColorAt(idx, cTmp);

          // Wall stanchion
          dummy.position.set(0, bbY - 0.8, zStan);
          dummy.updateMatrix();
          stanchionInst.setMatrixAt(idx, dummy.matrix);
          idx++;

          if (isHoopsTower && badgePositions && badgeUvs && badgeIndices) {
            const cellIdx = endIdx * TOWER_FLOORS + (floor - 1);
            const col = cellIdx % cols;
            const row = Math.floor(cellIdx / cols);
            const padU = 0.025;
            const padV = 0.04;
            const u0 = (col + padU) / cols;
            const u1 = (col + 1 - padU) / cols;
            const vTop = 1 - (row + padV) / rows;
            const vBot = 1 - (row + 1 - padV) / rows;
            const badgeHalfW = 3.9;
            const badgeHalfH = 1.45;

            [-hoop.bbHalfW - 4.5, hoop.bbHalfW + 4.5].forEach((bx) => {
              const leftX = bx - xDir * badgeHalfW;
              const rightX = bx + xDir * badgeHalfW;
              const yBot = bbY - badgeHalfH;
              const yTop = bbY + badgeHalfH;
              const bz = zBb + signFaceOffset;
              const vBase = bi * 4;
              const pOff = vBase * 3;
              const uOff = vBase * 2;
              const iOff = bi * 6;

              badgePositions[pOff] = leftX;
              badgePositions[pOff + 1] = yBot;
              badgePositions[pOff + 2] = bz;
              badgePositions[pOff + 3] = rightX;
              badgePositions[pOff + 4] = yBot;
              badgePositions[pOff + 5] = bz;
              badgePositions[pOff + 6] = rightX;
              badgePositions[pOff + 7] = yTop;
              badgePositions[pOff + 8] = bz;
              badgePositions[pOff + 9] = leftX;
              badgePositions[pOff + 10] = yTop;
              badgePositions[pOff + 11] = bz;

              badgeUvs[uOff] = u0;
              badgeUvs[uOff + 1] = vBot;
              badgeUvs[uOff + 2] = u1;
              badgeUvs[uOff + 3] = vBot;
              badgeUvs[uOff + 4] = u1;
              badgeUvs[uOff + 5] = vTop;
              badgeUvs[uOff + 6] = u0;
              badgeUvs[uOff + 7] = vTop;

              badgeIndices[iOff] = vBase;
              badgeIndices[iOff + 1] = vBase + 1;
              badgeIndices[iOff + 2] = vBase + 2;
              badgeIndices[iOff + 3] = vBase;
              badgeIndices[iOff + 4] = vBase + 2;
              badgeIndices[iOff + 5] = vBase + 3;
              bi++;
            });
          }
        }
      });

      [rimInst, bbInst, stanchionInst].forEach((inst) => {
        inst.instanceMatrix.needsUpdate = true;
        if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
        inst.computeBoundingSphere();
        this.goalStaticGroup!.add(inst);
      });

      if (isHoopsTower && atlasTex && badgePositions && badgeUvs && badgeIndices) {
        const badgeMergedGeo = new THREE.BufferGeometry();
        badgeMergedGeo.setAttribute('position', new THREE.BufferAttribute(badgePositions, 3));
        badgeMergedGeo.setAttribute('uv', new THREE.BufferAttribute(badgeUvs, 2));
        badgeMergedGeo.setIndex(new THREE.BufferAttribute(badgeIndices, 1));
        badgeMergedGeo.computeBoundingSphere();
        const badgeMergedMesh = new THREE.Mesh(
          badgeMergedGeo,
          new THREE.MeshBasicMaterial({ map: atlasTex, side: THREE.DoubleSide }),
        );
        badgeMergedMesh.frustumCulled = false;
        this.goalStaticGroup.add(badgeMergedMesh);
      }

      this.hoopsNet = new HoopsNetSystem(
        this.scene,
        {
          rimR: hoop.rimR,
          rimZAbs: hoop.rimZAbs,
          rimYBase: hoop.rimYBase,
          stepY: hoop.stepY,
          count: hoop.count,
          isTower: isHoopsTower,
          netH,
        },
        netTex,
        (f) => this.getTowerFloorHex(f),
      );

      this.scene.add(this.goalStaticGroup);
      return;
    }

    const pg = new THREE.CylinderGeometry(0.65, 0.65, this.arena.GOAL_H, 12);
    const cg = new THREE.CylinderGeometry(0.65, 0.65, this.arena.GOAL_HALF_W * 2, isTower ? 8 : 12);
    const sbGeo = new THREE.CylinderGeometry(0.45, 0.45, this.arena.GOAL_DEPTH, isTower ? 8 : 10);

    const buildGoalVisual = (zSign: 1 | -1, hex: number, key: TeamId) => {
      const zF = zSign * hl;
      const zB = zSign * (hl + this.arena.GOAL_DEPTH);
      const fm = new THREE.MeshStandardMaterial({
        color: 0xdde8ff,
        emissive: hex,
        emissiveIntensity: 0.45,
        roughness: 0.3,
        metalness: 0.8,
      });
      [-this.arena.GOAL_HALF_W, this.arena.GOAL_HALF_W].forEach((x) => {
        const fp = new THREE.Mesh(pg, fm);
        const bp = new THREE.Mesh(pg, fm);
        fp.position.set(x, this.arena.GOAL_H / 2, zF);
        bp.position.set(x, this.arena.GOAL_H / 2, zB);
        this.goalStaticGroup!.add(fp, bp);
        if (!isTower) {
          const sb = new THREE.Mesh(sbGeo, fm);
          sb.rotation.x = Math.PI / 2;
          sb.position.set(x, this.arena.GOAL_H, (zF + zB) / 2);
          this.goalStaticGroup!.add(sb);
        }
      });

      if (!isTower) {
        const fc = new THREE.Mesh(cg, fm);
        const bc = new THREE.Mesh(cg, fm);
        fc.rotation.z = bc.rotation.z = Math.PI / 2;
        fc.position.set(0, this.arena.GOAL_H, zF);
        bc.position.set(0, this.arena.GOAL_H, zB);
        this.goalStaticGroup!.add(fc, bc);
      }

      const gl = new THREE.Mesh(
        new THREE.BoxGeometry(this.arena.GOAL_HALF_W * 2, 0.12, 0.5),
        new THREE.MeshBasicMaterial({ color: hex }),
      );
      gl.position.set(0, 0.06, zF);
      this.goalStaticGroup!.add(gl);

      const sideW = endHalf - this.arena.GOAL_HALF_W;
      if (sideW > 0.1) {
        const sideG = new THREE.PlaneGeometry(sideW, this.arena.HEIGHT);
        const railMat = new THREE.MeshBasicMaterial({ color: hex });
        const railGeo = new THREE.BoxGeometry(sideW, 0.45, 0.45);
        [-1, 1].forEach((sx) => {
          const sp = new THREE.Mesh(sideG, endGlassMat);
          sp.position.set(sx * (this.arena.GOAL_HALF_W + sideW / 2), this.arena.HEIGHT / 2, zF);
          this.goalStaticGroup!.add(sp);
          const rail = new THREE.Mesh(railGeo, railMat);
          rail.position.set(sx * (this.arena.GOAL_HALF_W + sideW / 2), 0.3, zF);
          this.goalStaticGroup!.add(rail);
        });
      }

      const topH = this.arena.HEIGHT - this.arena.GOAL_H;
      if (topH > 0.1) {
        const tp = new THREE.Mesh(
          new THREE.PlaneGeometry(this.arena.GOAL_HALF_W * 2, topH),
          endGlassMat,
        );
        tp.position.set(0, this.arena.GOAL_H + topH / 2, zF);
        this.goalStaticGroup!.add(tp);
      }

      const topRail = new THREE.Mesh(
        new THREE.BoxGeometry(endHalf * 2, 0.4, 0.4),
        new THREE.MeshBasicMaterial({ color: hex }),
      );
      topRail.position.set(0, this.arena.HEIGHT, zF);
      this.goalStaticGroup!.add(topRail);

      const shutterMat = new THREE.MeshStandardMaterial({
        color: 0x16223d,
        emissive: hex,
        emissiveIntensity: 0.48,
        roughness: 0.35,
        metalness: 0.8,
        transparent: true,
        opacity: 0.92,
      });
      const shGeo = new THREE.BoxGeometry(1, 1, 0.7);
      const left = new THREE.Mesh(shGeo, shutterMat);
      const right = new THREE.Mesh(shGeo, shutterMat);
      const top = new THREE.Mesh(shGeo, shutterMat);
      left.visible = right.visible = top.visible = false;
      this.goalStaticGroup!.add(left, right, top);
      this.shutterSets[key] = { left, right, top, z: zF };
    };

    buildGoalVisual(1, 0x00aaff, 'blue');
    buildGoalVisual(-1, 0xff7700, 'orange');

    // GPU-batched 30-floor spaced Goal Tower frames, dividers, decks & single-atlas floor badges (5 draw calls total)
    if (isTower) {
      const ends: readonly (1 | -1)[] = [1, -1];
      const crossCount = ends.length * (TOWER_FLOORS * 2 - 1) * 2;
      const sideCount = ends.length * (TOWER_FLOORS * 2 - 1) * 2;
      const gapCount = ends.length * (TOWER_FLOORS - 1);
      const deckCount = ends.length * TOWER_FLOORS;

      const crossInst = new THREE.InstancedMesh(
        cg,
        new THREE.MeshBasicMaterial({ color: 0xffffff }),
        crossCount,
      );
      const sideInst = new THREE.InstancedMesh(
        sbGeo,
        new THREE.MeshBasicMaterial({ color: 0xffffff }),
        sideCount,
      );
      const gapWallInst = new THREE.InstancedMesh(
        new THREE.BoxGeometry(this.arena.GOAL_HALF_W * 2, TOWER_GOAL_GAP, 1.1),
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          roughness: 0.42,
          metalness: 0.18,
        }),
        gapCount,
      );
      const deckInst = new THREE.InstancedMesh(
        new THREE.PlaneGeometry(this.arena.GOAL_HALF_W * 2 - 0.5, this.arena.GOAL_DEPTH - 0.8),
        new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.14,
          side: THREE.DoubleSide,
        }),
        deckCount,
      );
      crossInst.frustumCulled = false;
      sideInst.frustumCulled = false;
      gapWallInst.frustumCulled = false;
      deckInst.frustumCulled = false;

      const dummy = new THREE.Object3D();
      const cTmp = new THREE.Color();
      const gapColor = new THREE.Color();
      let ci = 0;
      let si = 0;
      let gi = 0;
      let di = 0;

      // Single merged BufferGeometry + CanvasTexture atlas for all 120 floor badges
      const { texture: atlasTex, cols, rows } = this.createTowerFloorBadgeAtlas();
      const totalBadges = ends.length * TOWER_FLOORS * 2;
      const positions = new Float32Array(totalBadges * 4 * 3);
      const uvs = new Float32Array(totalBadges * 4 * 2);
      const indices = new Uint16Array(totalBadges * 6);
      const badgeHalfW = 3.9;
      const badgeHalfH = 1.45;
      const padU = 0.025;
      const padV = 0.04;
      let bi = 0;

      ends.forEach((zSign, endIdx) => {
        const zF = zSign * hl;
        const zB = zSign * (hl + this.arena.GOAL_DEPTH);
        const zMid = (zF + zB) * 0.5;
        const signFaceOffset = zSign > 0 ? -0.8 : 0.8;
        const xDir = zSign > 0 ? -1 : 1;

        for (let floor = 1; floor <= TOWER_FLOORS; floor++) {
          const baseY = (floor - 1) * TOWER_TIER_STEP;
          const topY = baseY + TOWER_GOAL_H;
          const midY = baseY + TOWER_GOAL_H * 0.5;
          const tierHex = floor === TOWER_FLOORS ? 0xffe044 : this.getTowerFloorHex(floor - 1);
          cTmp.setHex(tierHex);

          // Top crossbar (front & back)
          dummy.rotation.set(0, 0, Math.PI / 2);
          dummy.scale.set(1, 1, 1);
          dummy.position.set(0, topY, zF);
          dummy.updateMatrix();
          crossInst.setMatrixAt(ci, dummy.matrix);
          crossInst.setColorAt(ci++, cTmp);
          dummy.position.set(0, topY, zB);
          dummy.updateMatrix();
          crossInst.setMatrixAt(ci, dummy.matrix);
          crossInst.setColorAt(ci++, cTmp);

          // Bottom sill crossbar for upper goals (floors 2..30)
          if (floor > 1) {
            dummy.position.set(0, baseY, zF);
            dummy.updateMatrix();
            crossInst.setMatrixAt(ci, dummy.matrix);
            crossInst.setColorAt(ci++, cTmp);
            dummy.position.set(0, baseY, zB);
            dummy.updateMatrix();
            crossInst.setMatrixAt(ci, dummy.matrix);
            crossInst.setColorAt(ci++, cTmp);
          }

          // Depth sidebars (top + bottom sill)
          dummy.rotation.set(Math.PI / 2, 0, 0);
          [-this.arena.GOAL_HALF_W, this.arena.GOAL_HALF_W].forEach((sx) => {
            dummy.position.set(sx, topY, zMid);
            dummy.updateMatrix();
            sideInst.setMatrixAt(si, dummy.matrix);
            sideInst.setColorAt(si++, cTmp);
            if (floor > 1) {
              dummy.position.set(sx, baseY, zMid);
              dummy.updateMatrix();
              sideInst.setMatrixAt(si, dummy.matrix);
              sideInst.setColorAt(si++, cTmp);
            }
          });

          // Solid tinted spacer wall between goals
          if (floor < TOWER_FLOORS) {
            dummy.rotation.set(0, 0, 0);
            dummy.position.set(0, topY + TOWER_GOAL_GAP * 0.5, zF);
            dummy.updateMatrix();
            gapWallInst.setMatrixAt(gi, dummy.matrix);
            gapColor.setHex(tierHex).multiplyScalar(0.38);
            gapWallInst.setColorAt(gi++, gapColor);
          }

          // Pocket floor deck
          dummy.rotation.set(Math.PI / 2, 0, 0);
          dummy.position.set(0, baseY + 0.08, zMid);
          dummy.updateMatrix();
          deckInst.setMatrixAt(di, dummy.matrix);
          deckInst.setColorAt(di++, cTmp);

          // Merged badge quads flanking left & right goalposts
          const cellIdx = endIdx * TOWER_FLOORS + (floor - 1);
          const col = cellIdx % cols;
          const row = Math.floor(cellIdx / cols);
          const u0 = (col + padU) / cols;
          const u1 = (col + 1 - padU) / cols;
          const vTop = 1 - (row + padV) / rows;
          const vBot = 1 - (row + 1 - padV) / rows;

          [-this.arena.GOAL_HALF_W - 4.7, this.arena.GOAL_HALF_W + 4.7].forEach((bx) => {
            const leftX = bx - xDir * badgeHalfW;
            const rightX = bx + xDir * badgeHalfW;
            const yBot = midY - badgeHalfH;
            const yTop = midY + badgeHalfH;
            const bz = zF + signFaceOffset;
            const vBase = bi * 4;
            const pOff = vBase * 3;
            const uOff = vBase * 2;
            const iOff = bi * 6;

            positions[pOff] = leftX;
            positions[pOff + 1] = yBot;
            positions[pOff + 2] = bz;
            positions[pOff + 3] = rightX;
            positions[pOff + 4] = yBot;
            positions[pOff + 5] = bz;
            positions[pOff + 6] = rightX;
            positions[pOff + 7] = yTop;
            positions[pOff + 8] = bz;
            positions[pOff + 9] = leftX;
            positions[pOff + 10] = yTop;
            positions[pOff + 11] = bz;

            uvs[uOff] = u0;
            uvs[uOff + 1] = vBot;
            uvs[uOff + 2] = u1;
            uvs[uOff + 3] = vBot;
            uvs[uOff + 4] = u1;
            uvs[uOff + 5] = vTop;
            uvs[uOff + 6] = u0;
            uvs[uOff + 7] = vTop;

            indices[iOff] = vBase;
            indices[iOff + 1] = vBase + 1;
            indices[iOff + 2] = vBase + 2;
            indices[iOff + 3] = vBase;
            indices[iOff + 4] = vBase + 2;
            indices[iOff + 5] = vBase + 3;
            bi++;
          });
        }
      });

      [crossInst, sideInst, gapWallInst, deckInst].forEach((inst) => {
        inst.instanceMatrix.needsUpdate = true;
        if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
        inst.computeBoundingSphere();
        this.goalStaticGroup!.add(inst);
      });

      const badgeMergedGeo = new THREE.BufferGeometry();
      badgeMergedGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      badgeMergedGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      badgeMergedGeo.setIndex(new THREE.BufferAttribute(indices, 1));
      badgeMergedGeo.computeBoundingSphere();
      const badgeMergedMesh = new THREE.Mesh(
        badgeMergedGeo,
        new THREE.MeshBasicMaterial({ map: atlasTex, side: THREE.DoubleSide }),
      );
      badgeMergedMesh.frustumCulled = false;
      this.goalStaticGroup.add(badgeMergedMesh);
    }

    this.scene.add(this.goalStaticGroup);

    this.blueNet = new GoalNet(this.scene, this.arena, 1, 0x00bbff);
    this.orangeNet = new GoalNet(this.scene, this.arena, -1, 0xff7700);
    this.updateShutterVisuals();
  }

  private init3D(): void {
    try {
      this.isSoftwareGl = detectSoftwareWebGL();

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x040712);
      this.scene.fog = new THREE.FogExp2(0x050918, 0.0032);

      const width = this.container.clientWidth || window.innerWidth;
      const height = this.container.clientHeight || window.innerHeight;
      this.camera = new THREE.PerspectiveCamera(64, width / height, 0.3, 450);

      try {
        this.renderer = new THREE.WebGLRenderer({
          antialias: !this.isSoftwareGl,
          powerPreference: 'high-performance',
          failIfMajorPerformanceCaveat: false,
        });
      } catch {
        try {
          this.renderer = new THREE.WebGLRenderer({ antialias: false });
        } catch {
          throw new Error('WebGL context creation failed');
        }
      }
      if (!this.renderer || !this.renderer.getContext()) {
        throw new Error('WebGL context could not be created');
      }
      this.renderer.setSize(width, height);
      this.renderer.setPixelRatio(
        this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
      );
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.shadowMap.enabled = !this.isSoftwareGl;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.15;

      this.renderer.domElement.style.display = 'block';
      this.renderer.domElement.style.width = '100%';
      this.renderer.domElement.style.height = '100%';
      this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLostBound);
      this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestoredBound);
      this.container.appendChild(this.renderer.domElement);

      // Studio PBR Environment reflection
      const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
      const roomEnv = new RoomEnvironment();
      this.envRenderTarget = pmremGenerator.fromScene(roomEnv, 0.03);
      this.scene.environment = this.envRenderTarget.texture;
      this.scene.environmentIntensity = 1.15;
      roomEnv.dispose();
      pmremGenerator.dispose();

      // 3-point + stadium rim + goal + explosion lighting rig
      this.scene.add(new THREE.HemisphereLight(0x9ac6ff, 0x18253d, 0.9));
      this.mainLight = new THREE.DirectionalLight(0xfff5e8, 1.25);
      this.mainLight.position.set(25, 68, 30);
      this.mainLight.castShadow = !this.isSoftwareGl;
      this.mainLight.shadow.mapSize.set(2048, 2048);
      this.mainLight.shadow.camera.near = 10;
      this.mainLight.shadow.camera.far = 260;
      this.mainLight.shadow.camera.left = -85;
      this.mainLight.shadow.camera.right = 85;
      this.mainLight.shadow.camera.top = 105;
      this.mainLight.shadow.camera.bottom = -105;
      this.mainLight.shadow.bias = -0.0005;
      this.mainLight.shadow.normalBias = 0.02;
      this.scene.add(this.mainLight);
      this.scene.add(this.mainLight.target);

      const rimLight = new THREE.DirectionalLight(0xd8ecff, 0.6);
      rimLight.position.set(-32, 42, -36);
      this.scene.add(rimLight);

      this.blueGoalLight = new THREE.PointLight(0x00aaff, 2.2, 65);
      this.blueGoalLight.position.set(0, 12, this.arena.HALF_L + 4);
      this.scene.add(this.blueGoalLight);

      this.orangeGoalLight = new THREE.PointLight(0xff7700, 2.2, 65);
      this.orangeGoalLight.position.set(0, 12, -this.arena.HALF_L - 4);
      this.scene.add(this.orangeGoalLight);

      this.explosionLight = new THREE.PointLight(0xffffff, 0, 130);
      this.scene.add(this.explosionLight);

      this.glassMat = new THREE.MeshPhysicalMaterial({
        color: 0x224477,
        transparent: true,
        opacity: 0.16,
        roughness: 0.15,
        metalness: 0.3,
        side: THREE.DoubleSide,
        depthWrite: false,
      });

      this.rebuildArenaShell(
        this.arenaMode === 'tower'
          ? 'tower'
          : this.arenaMode === 'hoops' || this.arenaMode === 'superfast_hoops'
            ? 'hoops'
            : this.arenaMode === 'hoops_tower'
              ? 'hoops_tower'
              : this.arenaMode === 'hyper_pinball'
                ? 'pinball'
                : 'standard',
      );
      this.rebuildArenaGoals();

      // Procedural 32-panel geodesic PBR ball sphere
      const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
      this.proBallTextures = createProBallTextures(maxAniso);
      this.microDetailMaps = createMicroDetailMaps(maxAniso);
      const defaultTex = this.proBallTextures.map;

      const defaultSphere = new THREE.Mesh(
        new THREE.SphereGeometry(BASE_BALL_R, 48, 36),
        new THREE.MeshStandardMaterial({
          map: this.proBallTextures.map,
          bumpMap: this.proBallTextures.bumpMap,
          bumpScale: 0.065,
          roughnessMap: this.proBallTextures.roughnessMap,
          roughness: 0.92,
          metalnessMap: this.proBallTextures.metalnessMap,
          metalness: 0.85,
          emissiveMap: this.proBallTextures.emissiveMap,
          emissive: 0xffffff,
          emissiveIntensity: 0.65,
          envMapIntensity: 1.35,
        }),
      );
      defaultSphere.castShadow = !this.isSoftwareGl;
      const ballGroup = new THREE.Group();
      ballGroup.add(defaultSphere);
      this.scene.add(ballGroup);

      const shadowRing = new THREE.Mesh(
        new THREE.RingGeometry(BASE_BALL_R * 0.72, BASE_BALL_R * 1.05, 32),
        new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.5,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      shadowRing.rotation.x = -Math.PI / 2;
      shadowRing.position.y = 0.09;
      this.scene.add(shadowRing);

      this.ball = {
        radius: BASE_BALL_R,
        pos: new THREE.Vector3(0, BASE_BALL_R, 0),
        vel: new THREE.Vector3(),
        angVel: new THREE.Vector3(),
        lastTouchTeam: null,
        lastTouchName: 'STRIKER',
        mesh: ballGroup,
        defaultMesh: defaultSphere,
        defaultTextureBackup: defaultTex,
        customModel: null,
        shadowRing,
      };
      this.primaryBall = this.ball;
      this.privateBallInstances = [];
      this.privateExtraBalls = Array.from({ length: PRIVATE_MATCH_MAX_BALLS - 1 }, (_, index) => {
        const mesh = new THREE.Group();
        mesh.name = `PRIVATE-EXTRA-BALL-${index + 2}`;
        const tint = new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL((index * 0.61803398875) % 1, 0.72, 0.62), roughness: 0.25, metalness: 0.42 });
        const sphere = new THREE.Mesh(defaultSphere.geometry, tint);
        sphere.castShadow = !this.isSoftwareGl;
        sphere.receiveShadow = !this.isSoftwareGl;
        mesh.add(sphere);
        const shadowRing = new THREE.Mesh(this.privateBallShadowGeometry, new THREE.MeshBasicMaterial({
          color: 0xffffff, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false,
        }));
        shadowRing.rotation.x = -Math.PI / 2;
        this.scene.add(mesh, shadowRing);
        this.privateBallInstances!.push(mesh);
        const pos = new THREE.Vector3(0, BASE_BALL_R, 0);
        const vel = new THREE.Vector3();
        const angVel = new THREE.Vector3();
        const state: BallState = {
          radius: BASE_BALL_R, pos, vel, angVel, lastTouchTeam: null, lastTouchName: 'STRIKER',
          mesh, defaultMesh: sphere, defaultTextureBackup: defaultTex, customModel: null, shadowRing,
        };
        return {
          state, mesh, defaultMesh: sphere, shadowRing,
          modelId: null, loadingModel: false, modelVersion: 0, scored: false, released: false,
          pinsKnocked: 0, lastTouchTeam: null, replayFrames: [],
          pos, prevPos: new THREE.Vector3(), vel, angVel, radius: BASE_BALL_R,
          spinAxis: new THREE.Vector3(0, 1, 0), spinSpeed: 0,
        };
      });
      this.resetPrivateExtraBalls();

      this.shardGeo = new THREE.OctahedronGeometry(0.6, 0);
      this.sparkGeo = new THREE.SphereGeometry(0.45, 8, 8);

      this.setupRoster(true);
      this.engineReady = true;

      if (!this.isSoftwareGl) {
        this.renderer.compile(this.scene, this.camera);
      }

      this.lastTime = performance.now();
      this.emitHudSnapshot(true);
      this.scheduleNextFrame();

      void this.loadBallFromUrl(DEFAULT_BALL_DRIVE_URL, true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'WebGL unavailable';
      this.webglError = `3D/WebGL failed (${msg}). Try refreshing or enabling hardware acceleration.`;
      this.emitHudSnapshot(true);
    }
  }

  dispose(): void {
    this.menuShowroom?.dispose();
    this.menuShowroom = null;
    this.disposed = true;
    if (this.isTimeoutFrame) {
      window.clearTimeout(this.frameId);
    } else {
      cancelAnimationFrame(this.frameId);
    }
    if (this.bannerTimeout !== null) {
      window.clearTimeout(this.bannerTimeout);
    }

    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    window.removeEventListener('blur', this.onWindowBlurBound);
    window.removeEventListener('resize', this.onResizeBound);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;

    this.sound.dispose();
    this.mysteryWorld?.dispose(); this.mysteryWorld = null; this.mysteryMatch = null;
    this.disposeBaseballContestants(); this.batSportsWorld?.dispose(); this.batSportsWorld = null;
    this.disposeBowlingRivals();
    this.sportsWorld?.dispose();
    this.sportsWorld = null;
    this.clearEffects();
    this.clearPendingKickoffModel();
    this.blueNet?.dispose();
    this.orangeNet?.dispose();
    this.hoopsNet?.dispose();
    this.disposeGocarWorld();
    this.gocarDriveTemplates.dispose();
    this.gocarBallModels.dispose();
    this.gocarBallShadowGeometry.dispose();
    this.gocarBallShadowMaterials.forEach((material) => material.dispose());
    this.gocarBallShadowMaterials.clear();

    this.disposeCarInstances();
    if (this.scene) {
      this.scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach((m) => m.dispose());
        }
      });
    }
    if (this.sharedCarAssets) {
      const a = this.sharedCarAssets;
      a.bodyMat.dispose();
      a.darkMat.dispose();
      a.carGlassMat.dispose();
      a.carRimMat.dispose();
      a.glowMat.dispose();
      a.headlightMat.dispose();
      a.swarmGeo.dispose();
      a.swarmMat.dispose();
      a.ultraGeo.dispose();
      a.ultraMat.dispose();
      a.hyperGeo.dispose();
      this.sharedCarAssets = null;
    }
    this.proBallTextures?.dispose();
    this.proBallTextures = null;
    this.microDetailMaps?.dispose();
    this.microDetailMaps = null;
    this.envRenderTarget?.dispose();
    if (this.renderer) {
      this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLostBound);
      this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestoredBound);
      this.renderer.dispose();
      this.renderer.domElement.remove();
    }
    this.replayFrames = [];
    this.ballReplayFrames = [];
    this.replaySounds = [];
    this.carReplayPool = [];
  }
}

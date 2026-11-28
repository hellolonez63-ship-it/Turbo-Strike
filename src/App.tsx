import { DifficultySelector } from './components/DifficultySelector';
import { DIFFICULTIES, DIFFICULTY_STORAGE_KEY, parseDifficulty, type AiDifficulty } from './game/difficulty';
import { type User } from 'firebase/auth';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArenaMusicPlayer } from './components/ArenaMusicPlayer';
import { MenuVersion } from './components/MenuVersion';
import { SportsStandings } from './components/SportsStandings';
import { SportsScoreboard } from './components/SportsScoreboard';
import { BatSportsScoreboard } from './components/BatSportsScoreboard';
import { isBatSport, TENNIS_FORMATS } from './game/batSports';
import { MysteryHud } from './components/MysteryHud';
import { isMysteryMode, MYSTERY_MODES } from './game/mysteryModes';
import { isSportsMode } from './game/sportsWorld';
import { ArenaEngine } from './game/arenaEngine';
import { applyCustomFontFiles, resetCustomFonts } from './game/assetLoader';
import { CAR_CATALOG } from './game/carModels';
import { getAccessToken, googleAuthErrorMessage, googleSignIn, googleSignOut, initGoogleAuth } from './game/googleAuth';
import {
  extractDriveFolderId,
  pickBallsFromConvertedGlb,
  pickBallsFromPublicFolder,
  pickRandomBallFromInventory,
  type DriveInventoryItem,
  type DrivePickedBall,
} from './game/googleDriveBalls';
import {
  DEFAULT_BALL_DRIVE_FOLDER_URL,
  MATCH_DURATION,
  type ArenaMode,
  type BannerState,
  type CarModelId,
  type HudSnapshot,
  type LuckyToastState,
  type TeamSize,
} from './game/types';

const INITIAL_HUD: HudSnapshot = {
  phase: 'menu',
  matchRunning: false,
  scoreBlue: 0,
  scoreOrange: 0,
  timeLeft: MATCH_DURATION,
  overtime: false,
  boost: 34,
  carKph: 0,
  ballKph: 0,
  ballReadout: 'BALL: 0 KPH · MAX: 253 KPH',
  ballCam: true,
  replayInfo: 'INSTANT REPLAY',
  replayVisible: false,
  engineReady: false,
  webglError: null,
  gocar: null,
};

const ARENA_MODES: Array<{
  id: ArenaMode;
  name: string;
  sub: string;
  tag: string;
  activeClass: string;
  tagActiveClass: string;
}> = [
  {
    id: 'normal',
    name: 'STANDARD',
    sub: 'Classic 3D Arena with spring-mass net physics',
    tag: 'CLASSIC',
    activeClass: 'border-sky-400 bg-sky-500/20 text-white',
    tagActiveClass: 'bg-sky-500/25 text-sky-200',
  },
  {
    id: 'superfast',
    name: 'SUPERFAST BALL',
    sub: 'Unlimited +1000 KPH/hit + Lucky x2 to x20',
    tag: 'NO LIMIT',
    activeClass: 'border-amber-400 bg-amber-500/20 text-white',
    tagActiveClass: 'bg-amber-500/30 text-amber-200',
  },
  {
    id: 'closing',
    name: 'CLOSING GOAL',
    sub: 'Huge goals get more covered after every goal',
    tag: 'MEGA GOAL',
    activeClass: 'border-purple-400 bg-purple-500/20 text-white',
    tagActiveClass: 'bg-purple-500/30 text-purple-200',
  },
  {
    id: 'giant',
    name: 'GIANT BALL',
    sub: 'Huge goals + ball grows bigger after every goal',
    tag: 'MEGA GOAL',
    activeClass: 'border-emerald-400 bg-emerald-500/20 text-white',
    tagActiveClass: 'bg-emerald-500/30 text-emerald-200',
  },
  {
    id: 'supergiant',
    name: 'SUPER GIANT BALL',
    sub: 'Superfast +1000 KPH/hit & Lucky x2–x20 + ball grows every goal (no limit)',
    tag: 'NO LIMIT',
    activeClass: 'border-rose-400 bg-rose-500/20 text-white',
    tagActiveClass: 'bg-rose-500/30 text-rose-200',
  },
  {
    id: 'tower',
    name: 'GOAL TOWER',
    sub: '50 giant goals · 6-unit barriers · 1,494 roof · ∞ boost & super flight',
    tag: '50 STACK',
    activeClass: 'border-fuchsia-400 bg-fuchsia-500/20 text-white',
    tagActiveClass: 'bg-fuchsia-500/30 text-fuchsia-200',
  },
  {
    id: 'hoops',
    name: 'HOOPS',
    sub: 'Elevated basketball hoops, steel rims & glass backboards',
    tag: 'BASKETBALL',
    activeClass: 'border-orange-400 bg-orange-500/20 text-white',
    tagActiveClass: 'bg-orange-500/30 text-orange-200',
  },
  {
    id: 'hoops_tower',
    name: 'HOOPS TOWER',
    sub: '50 stacked basketball hoops · 1,494 roof · ∞ boost & super flight',
    tag: '50 HOOPS',
    activeClass: 'border-amber-300 bg-amber-500/20 text-white',
    tagActiveClass: 'bg-amber-500/30 text-amber-200',
  },
  {
    id: 'superfast_hoops',
    name: 'SUPERFAST HOOPS',
    sub: 'Basketball hoops + +1000 KPH/hit & Lucky x2–x20 (no limit)',
    tag: 'HOOPS X',
    activeClass: 'border-orange-300 bg-orange-500/25 text-white',
    tagActiveClass: 'bg-orange-500/35 text-orange-200',
  },
  {
    id: 'quad_chaos',
    name: 'QUAD MUTATION',
    sub: 'Superfast + Giant Ball + ∞ Boost/Flight + Goal & Arena grow every goal',
    tag: '4 MUTATIONS',
    activeClass: 'border-lime-400 bg-lime-500/20 text-white',
    tagActiveClass: 'bg-lime-500/30 text-lime-200',
  },
  {
    id: 'hyper_pinball',
    name: 'SUPERNOVA PINBALL',
    sub: 'Low-gravity + 6 neon pinball bumpers + hyper-bouncy walls + auto overdrive',
    tag: 'COSMIC',
    activeClass: 'border-cyan-300 bg-cyan-500/20 text-white',
    tagActiveClass: 'bg-cyan-500/30 text-cyan-200',
  },
  ...MYSTERY_MODES.map((id, i) => ({
    id, name: `MYSTERY ${i + 1}`,
    sub: 'Secret rules revealed when you play · 1v1, 2v2 & all team sizes · Event-driven Drive balls',
    tag: 'SURPRISE', activeClass: 'border-violet-300 bg-violet-500/25 text-white', tagActiveClass: 'bg-violet-500/35 text-violet-200',
  })),
  {
    id: 'car_bowling',
    name: 'CAR BOWLING',
    sub: 'Solo or 11-player FFA · Separate lanes · 10 frames · Drive 3D balls',
    tag: 'TEN-PIN',
    activeClass: 'border-amber-300 bg-amber-500/20 text-white',
    tagActiveClass: 'bg-amber-500/30 text-amber-200',
  },
  {
    id: 'volleycar',
    name: 'VOLLEYCAR',
    sub: '1v1 or 11-player FFA · Defend your sector · First to 11, win by 2 · Drive 3D balls',
    tag: 'AIR RALLY',
    activeClass: 'border-cyan-300 bg-cyan-500/20 text-white',
    tagActiveClass: 'bg-cyan-500/30 text-cyan-200',
  },
  { id: 'car_tennis', name: 'CAR TENNIS', sub: 'ONE shared court · 1v1 to 11v11 · One bounce · Drive balls after points', tag: 'TEAM TENNIS', activeClass: 'border-lime-300 bg-lime-500/20 text-white', tagActiveClass: 'bg-lime-500/30 text-lime-200' },
  { id: 'car_baseball', name: 'CAR BASEBALL', sub: 'You + 10 AIs · 11 PRIVATE fields · Time your swing · 12 pitches · Drive balls after plays', tag: 'BATTING', activeClass: 'border-red-300 bg-red-500/20 text-white', tagActiveClass: 'bg-red-500/30 text-red-200' },
  {
    id: 'gocar',
    name: 'GOCAR (GOLF + CAR)',
    sub: '20 progressive holes · Own course per AI · Unique AI ball models · Full barriers',
    tag: '20 HOLES',
    activeClass: 'border-emerald-400 bg-emerald-500/25 text-white',
    tagActiveClass: 'bg-emerald-500/35 text-emerald-200',
  },
];

function formatParDiff(diff: number): string {
  if (diff === 0) return 'E';
  return diff > 0 ? `+${diff}` : `${diff}`;
}

function formatClock(timeLeft: number, overtime: boolean): string {
  if (overtime) {
    const mins = Math.floor(timeLeft / 60);
    const secs = String(Math.floor(timeLeft % 60)).padStart(2, '0');
    return `+${mins}:${secs}`;
  }
  const t = Math.max(0, Math.ceil(timeLeft));
  const mins = Math.floor(t / 60);
  const secs = String(t % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

function getArenaButtonLabel(mode: ArenaMode): string {
  if (isMysteryMode(mode)) return `Arena: Mystery ${MYSTERY_MODES.indexOf(mode) + 1}`;
  switch (mode) {
    case 'superfast':
      return 'Arena: Superfast';
    case 'closing':
      return 'Arena: Closing Goal';
    case 'giant':
      return 'Arena: Giant Ball';
    case 'supergiant':
      return 'Arena: Super Giant';
    case 'tower':
      return 'Arena: Goal Tower';
    case 'hoops':
      return 'Arena: Hoops';
    case 'hoops_tower':
      return 'Arena: Hoops Tower';
    case 'superfast_hoops':
      return 'Arena: Superfast Hoops';
    case 'quad_chaos':
      return 'Arena: Quad Mutation';
    case 'hyper_pinball':
      return 'Arena: Supernova Pinball';
    case 'car_bowling':
      return 'Arena: Car Bowling';
    case 'volleycar':
      return 'Arena: Volleycar';
    case 'car_tennis': return 'Arena: Car Tennis';
    case 'car_baseball': return 'Arena: Car Baseball';
    case 'gocar':
      return 'Arena: GOCAR Golf';
    default:
      return 'Arena: Standard';
  }
}

export default function App() {
  const appRootRef = useRef<HTMLDivElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<ArenaEngine | null>(null);
  const ballFileInputRef = useRef<HTMLInputElement | null>(null);
  const fontFileInputRef = useRef<HTMLInputElement | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [banner, setBanner] = useState<BannerState>({
    visible: false,
    title: 'GOAL!',
    sub: '',
    color: '#ffffff',
  });
  const [luckyToast, setLuckyToast] = useState<LuckyToastState>({
    visible: false,
    label: '',
    color: '#ffdd44',
    border: '#ffbb00',
    key: 0,
  });
  const [menuOpen, setMenuOpen] = useState(true);
  const [matchResult, setMatchResult] = useState<{
    title: string;
    scoreBlue: number;
    scoreOrange: number;
  } | null>(null);

  const [difficulty, setDifficulty] = useState<AiDifficulty>(() => {
    try { return parseDifficulty(localStorage.getItem(DIFFICULTY_STORAGE_KEY)); }
    catch { return 'normal'; }
  });
  const difficultyRef = useRef(difficulty);
  const handleDifficultyChange = (level: AiDifficulty) => {
    difficultyRef.current = level;
    setDifficulty(level);
    engineRef.current?.setDifficulty(level);
    try { localStorage.setItem(DIFFICULTY_STORAGE_KEY, level); } catch { /* Playable when storage is blocked. */ }
  };
  const [teamSize, setTeamSize] = useState<TeamSize>('1v1');
  const [arenaMode, setArenaMode] = useState<ArenaMode>('normal');
  const [carModel, setCarModel] = useState<CarModelId>('apex_gt');
  const [uiHidden, setUiHidden] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [fsNotice, setFsNotice] = useState<string | null>(null);
  const fsNoticeTimerRef = useRef<number | null>(null);

  const [ballUrl, setBallUrl] = useState('');
  const [ballStatus, setBallStatus] = useState({
    text: 'Loading default ball model...',
    color: '#8ee5ff',
  });
  const [fontLabel, setFontLabel] = useState<string | null>(null);

  const PUBLIC_FOLDER_STORAGE_KEY = 'ts3d_public_drive_folder_url';
  const [publicFolderUrl, setPublicFolderUrl] = useState<string>(() => {
    try {
      // Keep saved overrides (including an explicitly cleared folder).
      return localStorage.getItem(PUBLIC_FOLDER_STORAGE_KEY) ?? DEFAULT_BALL_DRIVE_FOLDER_URL;
    } catch {
      return DEFAULT_BALL_DRIVE_FOLDER_URL;
    }
  });
  const [driveMode, setDriveMode] = useState<'none' | 'public' | 'oauth'>('none');
  const [driveUser, setDriveUser] = useState<User | null>(null);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authRestoring, setAuthRestoring] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  // Memory only; a Firebase user without a Drive OAuth token cannot read the library.
  const [driveAccessToken, setDriveAccessToken] = useState<string | null>(null);
  const [driveScanning, setDriveScanning] = useState(false);
  const [driveStatus, setDriveStatus] = useState('');
  const [driveBalls, setDriveBalls] = useState<DrivePickedBall[]>([]);
  const [selectedDriveBallId, setSelectedDriveBallId] = useState<string | null>(null);
  const [musicPlayTrigger, setMusicPlayTrigger] = useState(0);
  const driveInventoryRef = useRef<DriveInventoryItem[]>([]);
  const selectedDriveBallIdRef = useRef<string | null>(null);
  const driveModeRef = useRef<'none' | 'public' | 'oauth'>('none');
  const autoLoadedPublicRef = useRef(false);

  useEffect(() => {
    selectedDriveBallIdRef.current = selectedDriveBallId;
  }, [selectedDriveBallId]);

  useEffect(() => {
    driveModeRef.current = driveMode;
  }, [driveMode]);

  const scheduleResizeSync = useCallback(() => {
    engineRef.current?.handleResize();
    requestAnimationFrame(() => engineRef.current?.handleResize());
    window.setTimeout(() => engineRef.current?.handleResize(), 120);
  }, []);

  const showFsNotice = useCallback((msg: string) => {
    setFsNotice(msg);
    if (fsNoticeTimerRef.current !== null) {
      window.clearTimeout(fsNoticeTimerRef.current);
    }
    fsNoticeTimerRef.current = window.setTimeout(() => {
      setFsNotice(null);
      fsNoticeTimerRef.current = null;
    }, 8000);
  }, []);

  const toggleFullscreen = useCallback(() => {
    const doc = document as Document & {
      webkitFullscreenElement?: Element;
      mozFullScreenElement?: Element;
      msFullscreenElement?: Element;
      webkitFullscreenEnabled?: boolean;
      webkitExitFullscreen?: () => Promise<void>;
      mozCancelFullScreen?: () => Promise<void>;
      msExitFullscreen?: () => Promise<void>;
    };
    const getNativeFsEl = () =>
      doc.fullscreenElement ||
      doc.webkitFullscreenElement ||
      doc.mozFullScreenElement ||
      doc.msFullscreenElement ||
      null;

    if (!getNativeFsEl()) {
      const el = (document.documentElement || appRootRef.current) as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void>;
        mozRequestFullScreen?: () => Promise<void>;
        msRequestFullscreen?: () => Promise<void>;
      };
      const req =
        el?.requestFullscreen ||
        el?.webkitRequestFullscreen ||
        el?.mozRequestFullScreen ||
        el?.msRequestFullscreen;

      if (!req) {
        setFullscreen(false);
        showFsNotice('Fullscreen API unavailable here — press F11 or open in a new tab.');
        return;
      }

      const inIframe = (() => {
        try {
          return window.self !== window.top;
        } catch {
          return true;
        }
      })();

      const blockedMsg = inIframe
        ? 'This preview iframe blocks browser fullscreen — open the game in a new tab to use Fullscreen (F)'
        : 'Browser blocked fullscreen — press F11 or allow fullscreen in site settings';

      try {
        const res = req.call(el) as Promise<void> | undefined;
        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
        if (res && typeof res.then === 'function') {
          res
            .then(() => {
              const active = !!getNativeFsEl();
              setFullscreen(active);
              if (active) {
                setFsNotice(null);
                scheduleResizeSync();
              } else {
                showFsNotice(blockedMsg);
              }
            })
            .catch(() => {
              setFullscreen(false);
              showFsNotice(blockedMsg);
            });
        } else {
          window.setTimeout(() => {
            const active = !!getNativeFsEl();
            setFullscreen(active);
            if (active) {
              setFsNotice(null);
              scheduleResizeSync();
            } else {
              showFsNotice(blockedMsg);
            }
          }, 180);
        }
      } catch {
        setFullscreen(false);
        showFsNotice(blockedMsg);
      }
    } else {
      const exit =
        doc.exitFullscreen ||
        doc.webkitExitFullscreen ||
        doc.mozCancelFullScreen ||
        doc.msExitFullscreen;
      if (exit) {
        try {
          const res = exit.call(doc) as Promise<void> | undefined;
          if (res && typeof res.then === 'function') {
            res
              .then(() => {
                setFullscreen(!!getNativeFsEl());
                scheduleResizeSync();
              })
              .catch(() => {});
          }
        } catch {
          // ignore
        }
      }
    }
  }, [scheduleResizeSync, showFsNotice]);

  useEffect(() => {
    try {
      localStorage.removeItem('ts3d_custom_fonts');
    } catch {
      // ignore storage errors
    }

    const onFsChange = () => {
      const doc = document as Document & {
        webkitFullscreenElement?: Element;
        mozFullScreenElement?: Element;
        msFullscreenElement?: Element;
      };
      const nativeActive = !!(
        doc.fullscreenElement ||
        doc.webkitFullscreenElement ||
        doc.mozFullScreenElement ||
        doc.msFullscreenElement
      );
      setFullscreen(nativeActive);
      scheduleResizeSync();
    };

    const fsEvents = [
      'fullscreenchange',
      'webkitfullscreenchange',
      'mozfullscreenchange',
      'MSFullscreenChange',
    ];
    fsEvents.forEach((evt) => document.addEventListener(evt, onFsChange));

    const container = mountRef.current;
    if (!container) return;

    let rotatingBall = false;
    const rotateDriveBall = (reason: string) => {
      const inventory = driveInventoryRef.current;
      const instance = engineRef.current;
      if (!inventory.length || !instance || rotatingBall) return;
      const epoch = instance.getBallRotationEpoch();
      rotatingBall = true;
      void (async () => {
        try {
          const isPublic = driveModeRef.current === 'public';
          const token = isPublic ? null : await getAccessToken();
          if (!isPublic && !token) return;
          const nextBall = await pickRandomBallFromInventory(token, inventory, selectedDriveBallIdRef.current ?? undefined);
          if (!nextBall || engineRef.current !== instance || instance.getBallRotationEpoch() !== epoch) return;
          setSelectedDriveBallId(nextBall.id);
          setDriveStatus(`${reason} · Ball rotation (${inventory.length} inventory): ${nextBall.folderName}/${nextBall.name}`);
          await instance.preloadDriveBallForKickoff(nextBall, token, epoch);
        } catch { /* Keep the playable current ball when an inventory request fails. */ }
        finally { rotatingBall = false; }
      })();
    };

    const engine = new ArenaEngine(
      container,
      {
        onHudUpdate: (snapshot) => setHud(snapshot),
        onBanner: (b) => setBanner(b),
        onLuckyToast: (t) => setLuckyToast(t),
        onBallStatus: (text, color) => setBallStatus({ text, color }),
        onMatchEnd: (scoreBlue, scoreOrange) => {
          setMatchResult({
            title: scoreBlue > scoreOrange ? 'BLUE VICTORY!' : 'ORANGE VICTORY!',
            scoreBlue,
            scoreOrange,
          });
          setMenuOpen(true);
        },
        onMenuOpened: () => {
          setMatchResult(null);
          setMenuOpen(true);
        },
        onGoalScored: () => rotateDriveBall('POINT'),
        onBallEvent: (event) => rotateDriveBall(event),
      },
      (action) => {
        if (action === 'hideUi') setUiHidden((prev) => !prev);
        if (action === 'fullscreen') toggleFullscreen();
      },
    );
    engineRef.current = engine;
    engine.setDifficulty(difficultyRef.current);

    const onDragOver = (e: DragEvent) => e.preventDefault();
    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      if (!e.dataTransfer?.files?.length) return;
      const files = Array.from(e.dataTransfer.files);
      const glFile = files.find((f) => /\.(glb|gltf|obj)$/i.test(f.name));
      if (glFile) engine.handleBallFile(glFile);
      const applied = applyCustomFontFiles(files);
      if (applied) setFontLabel(applied);
    };
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('drop', onDrop);

    const unsubscribeAuth = initGoogleAuth(
      (user, token) => {
        autoLoadedPublicRef.current = true;
        setDriveUser(user);
        setDriveAccessToken(token);
        setNeedsAuth(false);
        setAuthError(null);
        setAuthRestoring(false);
      },
      () => {
        setDriveUser(null);
        setDriveAccessToken(null);
        setNeedsAuth(true);
        setAuthRestoring(false);
      },
      (error) => {
        autoLoadedPublicRef.current = true;
        setAuthError(googleAuthErrorMessage(error));
        setAuthRestoring(false);
      },
    );

    return () => {
      unsubscribeAuth();
      fsEvents.forEach((evt) => document.removeEventListener(evt, onFsChange));
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('drop', onDrop);
      if (fsNoticeTimerRef.current !== null) {
        window.clearTimeout(fsNoticeTimerRef.current);
      }
      engine.dispose();
      engineRef.current = null;
    };
  }, [scheduleResizeSync, toggleFullscreen]);

  const handlePlay = () => {
    if (!hud.engineReady) return;
    setMatchResult(null);
    setMenuOpen(false);
    setMusicPlayTrigger((prev) => prev + 1);
    engineRef.current?.startMatch();
  };

  const handleSelectTeamSize = (size: TeamSize) => {
    if (isSportsMode(arenaMode) || arenaMode === 'car_baseball' || arenaMode === 'car_tennis' && !TENNIS_FORMATS.includes(size)) return;
    const isGocarFormat =
      size === '1v1v1v1' ||
      size === '1v1v1v1v1' ||
      size === '1v1v1v1v1v1v1v1v1v1' ||
      size === '15p' ||
      size === '20p';
    if (isGocarFormat) {
      setArenaMode('gocar');
      setTeamSize(size);
    } else if (arenaMode === 'gocar' && size !== '1v1') {
      setTeamSize('1v1');
    } else {
      setTeamSize(size);
    }
    engineRef.current?.setTeamSize(size);
  };

  const handleSelectArenaMode = (mode: ArenaMode) => {
    setArenaMode(mode);
    if (mode === 'car_baseball') setTeamSize('11p');
    else if (mode === 'car_tennis') setTeamSize(TENNIS_FORMATS.includes(teamSize) ? teamSize : '1v1');
    else if (isSportsMode(mode)) setTeamSize(isSportsMode(arenaMode) ? (teamSize === '11p' ? '11p' : '1v1') : '11p');
    else if (teamSize === '11p') setTeamSize('1v1');
    const isGocarFormat =
      teamSize === '1v1v1v1' ||
      teamSize === '1v1v1v1v1' ||
      teamSize === '1v1v1v1v1v1v1v1v1v1' ||
      teamSize === '15p' ||
      teamSize === '20p';
    if (mode === 'gocar') {
      if (teamSize !== '1v1' && !isGocarFormat) {
        setTeamSize('1v1');
      }
    } else if (isGocarFormat && !isSportsMode(mode) && !isBatSport(mode)) {
      setTeamSize('1v1');
    }
    engineRef.current?.setArenaMode(mode, false);
  };

  const handleCycleArenaMode = () => {
    const next = engineRef.current?.cycleArenaMode();
    if (next) {
      setArenaMode(next);
      if (next === 'car_baseball') setTeamSize('11p');
      else if (next === 'car_tennis') setTeamSize(TENNIS_FORMATS.includes(teamSize) ? teamSize : '1v1');
      else if (isSportsMode(next)) setTeamSize(isSportsMode(arenaMode) ? (teamSize === '11p' ? '11p' : '1v1') : '11p');
      else if (teamSize === '11p') setTeamSize('1v1');
      const isGocarFormat =
        teamSize === '1v1v1v1' ||
        teamSize === '1v1v1v1v1' ||
        teamSize === '1v1v1v1v1v1v1v1v1v1' ||
        teamSize === '15p' ||
        teamSize === '20p';
      if (next === 'gocar') {
        if (teamSize !== '1v1' && !isGocarFormat) {
          setTeamSize('1v1');
        }
      } else if (isGocarFormat && !isSportsMode(next) && !isBatSport(next)) {
        setTeamSize('1v1');
      }
    }
  };

  const handleToggleTeamMode = () => {
    const next = engineRef.current?.toggleTeamSize();
    if (next) setTeamSize(next);
  };

  const handleSelectCarModel = (id: CarModelId) => {
    setCarModel(id);
    engineRef.current?.setCarModel(id);
  };

  const handleCycleCarModel = () => {
    const idx = CAR_CATALOG.findIndex((c) => c.id === carModel);
    const next = CAR_CATALOG[(idx + 1) % CAR_CATALOG.length].id;
    handleSelectCarModel(next);
  };

  const scanPublicFolderBalls = useCallback(
    async (rawFolderUrl: string) => {
      const trimmed = rawFolderUrl.trim();
      if (!trimmed) {
        setDriveStatus('Paste a public Google Drive folder link first');
        return;
      }
      setDriveScanning(true);
      setDriveStatus('Reading public Google Drive folder...');
      try {
        const { balls, inventory } = await pickBallsFromPublicFolder(trimmed, (msg) =>
          setDriveStatus(msg),
        );
        try {
          localStorage.setItem(PUBLIC_FOLDER_STORAGE_KEY, trimmed);
        } catch {
          // ignore storage errors
        }
        setPublicFolderUrl(trimmed);
        setDriveMode('public');
        driveModeRef.current = 'public';
        driveInventoryRef.current = inventory;
        setDriveBalls(balls);
        setDriveStatus(
          `Loaded ${balls.length} public balls · ${inventory.length} in inventory (rotates after goals, mystery events, bowling rolls, tennis points, baseball plays & volley points)`,
        );
        engineRef.current?.setGocarDrivePool(balls, inventory, null);
        if (balls.length > 0 && engineRef.current) {
          setSelectedDriveBallId(balls[0].id);
          await engineRef.current.loadDriveBall(balls[0], null);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to load public folder';
        setDriveStatus(msg);
      } finally {
        setDriveScanning(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (!hud.engineReady || authRestoring || driveUser || authError || isLoggingIn || autoLoadedPublicRef.current) return;
    if (!publicFolderUrl.trim()) return;
    autoLoadedPublicRef.current = true;
    void scanPublicFolderBalls(publicFolderUrl);
  }, [hud.engineReady, authRestoring, driveUser, authError, isLoggingIn, publicFolderUrl, scanPublicFolderBalls]);

  const handleLoadBallUrl = () => {
    const folderId = extractDriveFolderId(ballUrl, false);
    if (folderId) {
      void scanPublicFolderBalls(ballUrl);
      return;
    }
    void engineRef.current?.loadBallFromUrl(ballUrl, false);
  };

  const handleBallFileChange = (files: FileList | null) => {
    if (files && files[0]) {
      engineRef.current?.handleBallFile(files[0]);
    }
  };

  const handleFontFileChange = (files: FileList | null) => {
    if (!files?.length) return;
    const applied = applyCustomFontFiles(files);
    if (applied) setFontLabel(applied);
  };

  const handleClearFont = () => {
    resetCustomFonts();
    setFontLabel(null);
  };

  const scanAndPickDriveBalls = useCallback(async (token: string) => {
    setDriveScanning(true);
    setDriveStatus('Searching Google Drive for converted_glb...');
    try {
      const { balls, inventory } = await pickBallsFromConvertedGlb(token, (msg) =>
        setDriveStatus(msg),
      );
      setDriveMode('oauth');
      driveModeRef.current = 'oauth';
      driveInventoryRef.current = inventory;
      setDriveBalls(balls);
      setDriveStatus(
        `Picked ${balls.length} balls · ${inventory.length} in inventory (rotates after goals, mystery events, bowling rolls, tennis points, baseball plays & volley points)`,
      );
      engineRef.current?.setGocarDrivePool(balls, inventory, token);
      if (balls.length > 0 && engineRef.current) {
        setSelectedDriveBallId(balls[0].id);
        await engineRef.current.loadDriveBall(balls[0], token);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Drive scan failed';
      setDriveStatus(msg);
      if (msg.toLowerCase().includes('session expired')) {
        setNeedsAuth(true);
      }
    } finally {
      setDriveScanning(false);
    }
  }, []);

  // A redirect reloads the page. Resume Drive loading only after both auth
  // restoration and the new game engine are ready; do not start the public reader.
  useEffect(() => {
    if (!hud.engineReady || !driveUser || !driveAccessToken) return;
    void scanAndPickDriveBalls(driveAccessToken);
  }, [hud.engineReady, driveUser, driveAccessToken, scanAndPickDriveBalls]);

  const handleGoogleLogin = async () => {
    autoLoadedPublicRef.current = true;
    setIsLoggingIn(true);
    setAuthError(null);
    setDriveStatus('Opening Google in this tab. The game will reload when you return.');
    try {
      await googleSignIn();
    } catch (err) {
      setDriveStatus('');
      setAuthError(googleAuthErrorMessage(err));
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleResampleDriveBalls = async () => {
    if (driveMode === 'public' || (publicFolderUrl.trim() && driveMode !== 'oauth')) {
      await scanPublicFolderBalls(publicFolderUrl);
      return;
    }
    const token = await getAccessToken();
    if (!token) {
      setNeedsAuth(true);
      setDriveStatus('Session expired — paste a public folder URL or sign in with Google');
      return;
    }
    await scanAndPickDriveBalls(token);
  };

  const handleSelectDriveBall = async (ball: DrivePickedBall) => {
    if (driveMode === 'public') {
      setSelectedDriveBallId(ball.id);
      await engineRef.current?.loadDriveBall(ball, null);
      return;
    }
    const token = await getAccessToken();
    if (!token) {
      setNeedsAuth(true);
      setDriveStatus('Session expired — paste a public folder URL or sign in with Google');
      return;
    }
    setSelectedDriveBallId(ball.id);
    await engineRef.current?.loadDriveBall(ball, token);
  };

  const handleClearPublicFolder = () => {
    try {
      // Persist an opt-out so clearing does not restore the default on reload.
      localStorage.setItem(PUBLIC_FOLDER_STORAGE_KEY, '');
    } catch {
      // ignore
    }
    setPublicFolderUrl('');
    if (driveMode === 'public') {
      setDriveMode('none');
      driveModeRef.current = 'none';
      setDriveBalls([]);
      driveInventoryRef.current = [];
      setSelectedDriveBallId(null);
      setDriveStatus('');
      engineRef.current?.setGocarDrivePool([], [], null);
    }
  };

  const handleGoogleLogout = async () => {
    await googleSignOut();
    setDriveUser(null);
    setDriveAccessToken(null);
    setNeedsAuth(true);
    if (driveMode === 'oauth') {
      setDriveMode('none');
      driveModeRef.current = 'none';
      setDriveBalls([]);
      driveInventoryRef.current = [];
      setSelectedDriveBallId(null);
      setDriveStatus('');
      engineRef.current?.setGocarDrivePool([], [], null);
    }
  };

  const boostArcOffset = 292 * (1 - hud.boost / 100);

  return (
    <div
      ref={appRootRef}
      className="relative h-dvh w-dvw overflow-hidden bg-[#050811] text-white"
    >
      {/* Isolated WebGL Viewport */}
      <div ref={mountRef} className="fixed inset-0 z-1" />

      {fsNotice && (
        <div className="pointer-events-auto fixed bottom-6 left-1/2 z-[120] flex max-w-[92vw] -translate-x-1/2 flex-wrap items-center justify-center gap-3 rounded-2xl border border-sky-400/50 bg-[#0a1022]/95 px-4 py-2.5 text-center text-xs font-semibold tracking-wide text-sky-100 shadow-2xl">
          <span>{fsNotice}</span>
          {typeof window !== 'undefined' && window.self !== window.top && (
            <a
              href={window.location.href}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg bg-sky-500 px-3 py-1 text-[11px] font-bold tracking-wider whitespace-nowrap text-slate-950 uppercase transition-colors hover:bg-sky-400"
            >
              Open in New Tab ↗
            </a>
          )}
          <button
            type="button"
            onClick={() => setFsNotice(null)}
            className="cursor-pointer px-1 text-slate-400 hover:text-white"
          >
            ✕
          </button>
        </div>
      )}

      {/* Show UI escape hatch when UI is hidden */}
      {!menuOpen && uiHidden && (
        <button
          type="button"
          onClick={() => setUiHidden(false)}
          className="fixed top-4 right-6 z-25 cursor-pointer rounded-lg border border-white/25 bg-[#0f162a]/85 px-3.5 py-2 text-xs font-semibold tracking-wider text-slate-200 uppercase opacity-35 transition-opacity hover:border-sky-400 hover:text-white hover:opacity-100"
        >
          Show UI (H)
        </button>
      )}

      {/* In-Game HUD */}
      {!menuOpen && (
        <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between px-6 py-4">
          <div className="absolute right-4 bottom-44 rounded border border-violet-300/25 bg-slate-950/85 px-2 py-1 text-[10px] font-bold text-violet-200" aria-label="Current AI difficulty">AI: {DIFFICULTIES[hud.difficulty ?? difficulty].label.toUpperCase()}</div>
          {/* Scoreboard */}
          <div className={`flex items-start justify-center ${hud.sports || hud.batSports ? 'pt-14 md:pt-0' : ''}`}>
            {hud.batSports ? (
              <BatSportsScoreboard state={hud.batSports} blue={hud.scoreBlue} orange={hud.scoreOrange} onMenu={() => engineRef.current?.openMenu()} onReset={() => engineRef.current?.resetMatch()} onExit={() => engineRef.current?.exitToMenu()} />
            ) : hud.sports ? (
              <SportsScoreboard sports={hud.sports} blue={hud.scoreBlue} orange={hud.scoreOrange}
                onMenu={() => engineRef.current?.openMenu()} onReset={() => engineRef.current?.resetMatch()} onExit={() => engineRef.current?.exitToMenu()} />
            ) : hud.gocar ? (
              <div className="flex items-center overflow-hidden rounded-xl border border-emerald-400/35 bg-[#0a131c]/92 shadow-2xl">
                <div className="font-display flex items-center gap-3 border-r-2 border-emerald-400/45 bg-gradient-to-br from-emerald-500/35 to-teal-900/30 px-4 py-2 text-emerald-200">
                  <div>
                    <div className="text-[10px] font-bold tracking-widest text-emerald-300 uppercase">
                      HOLE {hud.gocar.hole}/{hud.gocar.totalHoles}
                    </div>
                    <div className="font-mono-num text-xl leading-tight font-bold text-white">
                      PAR {hud.gocar.par}
                    </div>
                  </div>
                </div>
                <div className="px-5 py-2 text-center">
                  <div className="flex flex-wrap items-center justify-center gap-1.5 text-[10px] font-bold tracking-[0.18em] text-amber-300 uppercase">
                    <span style={{ color: hud.gocar.courseThemeColor }}>
                      {hud.gocar.courseName}
                    </span>
                    <span className="text-white/30">·</span>
                    <span>{hud.gocar.holeName}</span>
                    {hud.gocar.totalContestants > 1 && (
                      <span className="ml-1 text-emerald-300">
                        · {hud.gocar.holeFinishedCount}/{hud.gocar.totalContestants} SUNK (
                        {Math.floor(hud.gocar.totalContestants * 0.5) + 1}+ TO ADVANCE)
                      </span>
                    )}
                  </div>
                  <div className="font-display font-mono-num mt-0.5 flex items-center justify-center gap-3 text-lg leading-tight font-bold text-white">
                    <span>
                      {hud.gocar.spectating ? 'YOUR ' : ''}SHOT {hud.gocar.holeStrokes}
                    </span>
                    <span className="text-white/30">·</span>
                    <span>
                      TOTAL {hud.gocar.totalStrokes} ({formatParDiff(hud.gocar.parDiff)})
                    </span>
                    {hud.gocar.playerBallCount > 1 && (
                      <>
                        <span className="text-white/30">·</span>
                        <span className="text-cyan-300 font-semibold">
                          BALLS {hud.gocar.playerBallsSunk}/{hud.gocar.playerBallCount}
                        </span>
                        <span className="text-amber-300 text-[11px] font-mono">
                          (ACTIVE #{hud.gocar.activeBallIndex + 1})
                        </span>
                      </>
                    )}
                  </div>
                </div>
                <div className="font-display flex items-center gap-3 border-l-2 border-cyan-400/45 bg-gradient-to-br from-sky-500/20 to-slate-900/45 px-4 py-2 text-right">
                  <div>
                    <div className="text-[10px] font-bold tracking-widest text-cyan-300 uppercase">
                      {hud.gocar.spectating ? 'HOLE SUNK ✓' : `CUP ${hud.gocar.distanceToCup}m`}
                    </div>
                    <div className="font-mono-num text-xl leading-tight font-bold text-slate-100">
                      {formatClock(hud.timeLeft, false)}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center overflow-hidden rounded-xl border border-white/15 bg-[#0a0e1c]/90 shadow-2xl">
                <div className="font-display flex items-center gap-3 border-r-2 border-sky-400/55 bg-gradient-to-br from-sky-500/40 to-blue-800/25 px-5 py-2.5 text-[26px] font-bold tracking-wide text-sky-200">
                  <span className="text-xs font-semibold tracking-widest opacity-90">BLUE</span>
                  <span className="font-mono-num">{hud.scoreBlue}</span>
                </div>
                <div
                  className={`font-display font-mono-num px-6 py-2.5 text-[26px] font-bold tracking-wider ${
                    hud.overtime ? 'text-amber-300' : 'text-white'
                  }`}
                >
                  {formatClock(hud.timeLeft, hud.overtime)}
                </div>
                <div className="font-display flex items-center gap-3 border-l-2 border-orange-400/55 bg-gradient-to-br from-orange-500/25 to-orange-700/45 px-5 py-2.5 text-[26px] font-bold tracking-wide text-orange-200">
                  <span className="text-xs font-semibold tracking-widest opacity-90">ORANGE</span>
                  <span className="font-mono-num">{hud.scoreOrange}</span>
                </div>
              </div>
            )}
          </div>

          {!uiHidden && hud.mystery && <MysteryHud state={hud.mystery} />}

          {/* GOCAR Active Powers Strip (Clean, Horizontal Scroll, Never Clutters Screen) */}
          {!uiHidden && hud.gocar && (
            <div className="pointer-events-auto fixed top-20 left-1/2 flex -translate-x-1/2 max-w-[94vw] items-center justify-center">
              {hud.gocar.activePowers.length > 0 ? (
                <div className="flex max-w-full items-center gap-2 overflow-x-auto rounded-xl border border-white/15 bg-[#08121f]/90 px-3 py-1.5 shadow-2xl backdrop-blur-md">
                  <div className="flex shrink-0 items-center gap-1.5 border-r border-white/15 pr-2.5">
                    <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-black text-slate-950">
                      ?
                    </span>
                    <span className="text-[11px] font-extrabold tracking-wider text-amber-200 uppercase">
                      POWERS ({hud.gocar.activePowers.length})
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {hud.gocar.activePowers.map((pwr) => (
                      <div
                        key={pwr.id}
                        style={{ borderColor: `${pwr.color}88` }}
                        className="flex shrink-0 items-center gap-1.5 rounded-lg border bg-[#0b1626]/90 px-2.5 py-1 text-[11px] shadow-sm"
                        title={pwr.desc}
                      >
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: pwr.color }}
                        />
                        <span className="font-bold tracking-wider uppercase" style={{ color: pwr.color }}>
                          {pwr.name}
                        </span>
                        <span className="text-slate-300 hidden md:inline">· {pwr.desc}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2 rounded-lg border border-amber-400/45 bg-[#1a1306]/88 px-3 py-1 text-[11px] font-bold tracking-wider text-amber-200 uppercase shadow-xl">
                  <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-black text-slate-950">
                    ?
                  </span>
                  <span>Hit Lucky Blocks to Unlock Super Powers (Permanent for Match)</span>
                </div>
              )}
            </div>
          )}

          {/* GOCAR >50% Majority Continue Button */}
          {!uiHidden && hud.gocar?.canSkipMajority && (
            <div className="pointer-events-auto fixed top-30 left-1/2 -translate-x-1/2">
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  engineRef.current?.continueGocarMajorityHole();
                }}
                className="cursor-pointer rounded-lg border border-amber-300/80 bg-gradient-to-r from-amber-500/90 to-orange-600/90 px-4 py-1.5 text-xs font-extrabold tracking-widest whitespace-nowrap text-slate-950 uppercase shadow-2xl transition-all hover:brightness-110"
              >
                50%+ Done · Continue to Next Hole (N) ▶
              </button>
            </div>
          )}

          {/* GOCAR AI Spectating Control Bar */}
          {!uiHidden && hud.gocar?.spectating && hud.gocar.spectateTargetName && (
            <div className="pointer-events-auto fixed top-30 left-1/2 flex -translate-x-1/2 items-center gap-3 rounded-xl border border-cyan-400/45 bg-[#081322]/94 px-3.5 py-2 shadow-2xl">
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  engineRef.current?.cycleGocarSpectate(-1);
                }}
                className="cursor-pointer rounded-md border border-white/20 bg-[#12203a] px-2.5 py-1 text-[11px] font-bold tracking-wider whitespace-nowrap text-slate-100 uppercase transition-colors hover:border-cyan-400 hover:bg-[#1c3258]"
              >
                ◀ Prev (A)
              </button>
              <div className="flex items-center gap-2.5 px-1 text-center">
                <span
                  className="h-3 w-3 shrink-0 rounded-full ring-2 ring-white/40"
                  style={{ backgroundColor: hud.gocar.spectateTargetColor ?? '#38bdf8' }}
                />
                <div className="text-left">
                  <div className="flex items-center gap-2 text-[10px] font-bold tracking-[0.18em] text-cyan-300 uppercase">
                    <span>SPECTATING AI</span>
                    <span className="text-emerald-300">
                      · {hud.gocar.holeFinishedCount}/{hud.gocar.totalContestants} SUNK
                    </span>
                    {hud.gocar.spectateTargetBallCount > 1 && (
                      <span className="text-amber-300">
                        · BALLS {hud.gocar.spectateTargetBallsSunk}/{hud.gocar.spectateTargetBallCount}
                      </span>
                    )}
                  </div>
                  <div className="font-display flex items-center gap-2 text-sm leading-tight font-bold text-white uppercase">
                    <span>{hud.gocar.spectateTargetName}</span>
                    {hud.gocar.spectateTargetBallLabel && (
                      <span className="max-w-[200px] truncate text-[10px] font-semibold tracking-wider text-slate-400">
                        ({hud.gocar.spectateTargetBallLabel})
                      </span>
                    )}
                    <span className="text-white/30">·</span>
                    <span className="font-mono-num text-xs text-amber-300">
                      SHOT {hud.gocar.spectateTargetHoleStrokes}
                    </span>
                    <span className="text-white/30">·</span>
                    <span className="font-mono-num text-xs text-cyan-200">
                      CUP {hud.gocar.spectateTargetDistanceToCup}m
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  engineRef.current?.cycleGocarSpectate(1);
                }}
                className="cursor-pointer rounded-md border border-white/20 bg-[#12203a] px-2.5 py-1 text-[11px] font-bold tracking-wider whitespace-nowrap text-slate-100 uppercase transition-colors hover:border-cyan-400 hover:bg-[#1c3258]"
              >
                Next (D) ▶
              </button>
            </div>
          )}

          {/* GOCAR Dedicated Lanes & Unique Ball Standings */}
          {!uiHidden && hud.gocar && hud.gocar.standings.length > 0 && (
            <div className="pointer-events-auto fixed top-4 left-6 w-[305px] rounded-xl border border-emerald-400/30 bg-[#08111c]/90 px-3.5 py-2.5 shadow-2xl">
              <div className="mb-1.5 flex items-center justify-between text-[10px] font-bold tracking-[0.18em] text-emerald-300 uppercase">
                <span>GOCAR Standings</span>
                <span className="text-slate-400">
                  {hud.gocar.spectating ? 'Click AI to Watch' : teamSize}
                </span>
              </div>
              <div className="ts-panel-scroll flex max-h-[340px] flex-col gap-1 overflow-y-auto pr-0.5">
                {hud.gocar.standings.map((entry, idx) => {
                  const isSpectated =
                    !entry.isPlayer &&
                    Boolean(hud.gocar?.spectating) &&
                    hud.gocar?.spectateTargetName === entry.name;
                  const canSpectate =
                    Boolean(hud.gocar?.spectating) && !entry.isPlayer && !entry.holeFinished;
                  return (
                    <button
                      key={entry.name}
                      type="button"
                      disabled={!canSpectate}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        if (canSpectate) {
                          engineRef.current?.setGocarSpectateLane(entry.laneIdx);
                        }
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-md border px-2 py-1 text-left text-[11px] transition-colors ${
                        isSpectated
                          ? 'border-amber-400/75 bg-amber-500/20 text-white'
                          : entry.isPlayer
                            ? 'border-cyan-400/45 bg-cyan-500/15 text-white'
                            : canSpectate
                              ? 'cursor-pointer border-white/15 bg-white/5 text-slate-200 hover:border-cyan-400/50 hover:bg-cyan-500/10'
                              : 'border-white/10 bg-white/5 text-slate-200'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span className="font-mono-num w-4 text-[10px] font-bold text-slate-400">
                          {idx + 1}
                        </span>
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: entry.color }}
                        />
                        <div className="min-w-0">
                          <div className="truncate leading-tight font-bold tracking-wide uppercase">
                            {entry.name}
                            {isSpectated && (
                              <span className="ml-1.5 text-[9px] text-amber-300">● CAM</span>
                            )}
                          </div>
                          <div className="truncate text-[9px] tracking-wider text-slate-400 uppercase">
                            {entry.ballModelLabel}
                          </div>
                        </div>
                      </div>
                      <div className="font-mono-num shrink-0 text-right">
                        <div
                          className={`text-[10px] font-bold ${
                            entry.finished || entry.holeFinished
                              ? 'text-emerald-300'
                              : 'text-amber-300'
                          }`}
                        >
                          {entry.finished
                            ? 'DONE'
                            : entry.holeFinished
                              ? '✓ SUNK'
                              : entry.ballCount > 1
                                ? `H${entry.hole} · ${entry.ballsSunk}/${entry.ballCount}B`
                                : `H${entry.hole}`}
                        </div>
                        <div className="text-[10px] font-semibold text-slate-300">
                          {entry.strokes} ({formatParDiff(entry.parDiff)})
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Sports modes keep their compact menu/restart buttons in their scoreboard. */}
          {!uiHidden && !hud.sports && !hud.batSports && (
            <div className="pointer-events-auto fixed top-4 right-6 flex max-w-[460px] flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  engineRef.current?.toggleBallCam();
                }}
                className="cursor-pointer rounded-lg border border-white/20 bg-[#0f162a]/90 px-3 py-2 text-xs font-semibold tracking-wide whitespace-nowrap text-slate-200 uppercase transition-colors hover:border-sky-400 hover:bg-[#1e3159] hover:text-white"
              >
                {hud.ballCam ? 'Cam: Ball (C)' : 'Cam: Car (C)'}
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  handleToggleTeamMode();
                }}
                className="cursor-pointer rounded-lg border border-white/20 bg-[#0f162a]/90 px-3 py-2 text-xs font-semibold tracking-wide whitespace-nowrap text-slate-200 uppercase transition-colors hover:border-sky-400 hover:bg-[#1e3159] hover:text-white"
              >
                Mode: {teamSize}
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  handleCycleArenaMode();
                }}
                className={`cursor-pointer rounded-lg border px-3 py-2 text-xs font-semibold tracking-wide whitespace-nowrap uppercase transition-colors ${
                  arenaMode === 'superfast'
                    ? 'border-amber-300 bg-gradient-to-br from-orange-600/90 to-amber-500/85 text-white'
                    : arenaMode === 'closing'
                      ? 'border-purple-300 bg-gradient-to-br from-purple-700/90 to-indigo-800/90 text-white'
                      : arenaMode === 'giant'
                        ? 'border-emerald-300 bg-gradient-to-br from-emerald-600/90 to-sky-700/90 text-white'
                        : arenaMode === 'supergiant'
                          ? 'border-rose-300 bg-gradient-to-br from-rose-600/90 to-amber-500/85 text-white'
                          : arenaMode === 'tower'
                            ? 'border-fuchsia-300 bg-gradient-to-br from-fuchsia-600/90 to-indigo-700/90 text-white'
                            : arenaMode === 'hoops'
                              ? 'border-orange-300 bg-gradient-to-br from-orange-600/90 to-red-600/90 text-white'
                              : arenaMode === 'hoops_tower'
                                ? 'border-amber-300 bg-gradient-to-br from-amber-500/90 to-orange-700/90 text-white'
                                : arenaMode === 'superfast_hoops'
                                  ? 'border-orange-300 bg-gradient-to-br from-orange-500/90 to-rose-600/90 text-white'
                                  : arenaMode === 'quad_chaos'
                                    ? 'border-lime-300 bg-gradient-to-br from-lime-600/90 to-emerald-700/90 text-white'
                                    : arenaMode === 'hyper_pinball'
                                      ? 'border-cyan-300 bg-gradient-to-br from-cyan-600/90 to-fuchsia-700/90 text-white'
                                      : arenaMode === 'gocar'
                                        ? 'border-emerald-300 bg-gradient-to-br from-emerald-600/90 to-teal-700/90 text-white'
                                        : 'border-white/20 bg-[#0f162a]/90 text-slate-200 hover:border-sky-400 hover:bg-[#1e3159] hover:text-white'
                }`}
              >
                {getArenaButtonLabel(arenaMode)}
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  handleCycleCarModel();
                }}
                className="cursor-pointer rounded-lg border border-cyan-400/35 bg-[#0f162a]/90 px-3 py-2 text-xs font-semibold tracking-wide whitespace-nowrap text-cyan-200 uppercase transition-colors hover:border-cyan-300 hover:bg-[#1e3159] hover:text-white"
              >
                Car: {CAR_CATALOG.find((c) => c.id === carModel)?.name ?? 'APEX GT'}
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  setUiHidden(true);
                }}
                className="cursor-pointer rounded-lg border border-white/20 bg-[#0f162a]/90 px-3 py-2 text-xs font-semibold tracking-wide whitespace-nowrap text-slate-200 uppercase transition-colors hover:border-sky-400 hover:bg-[#1e3159] hover:text-white"
              >
                Hide UI (H)
              </button>
              <button
                type="button"
                onClick={(e) => {
                  toggleFullscreen();
                  e.currentTarget.blur();
                }}
                className="cursor-pointer rounded-lg border border-white/20 bg-[#0f162a]/90 px-3 py-2 text-xs font-semibold tracking-wide whitespace-nowrap text-slate-200 uppercase transition-colors hover:border-sky-400 hover:bg-[#1e3159] hover:text-white"
              >
                {fullscreen ? 'Exit Full (F)' : 'Fullscreen (F)'}
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  engineRef.current?.openMenu();
                }}
                className="cursor-pointer rounded-lg border border-white/20 bg-[#0f162a]/90 px-3 py-2 text-xs font-semibold tracking-wide whitespace-nowrap text-slate-200 uppercase transition-colors hover:border-sky-400 hover:bg-[#1e3159] hover:text-white"
              >
                Menu (M)
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  engineRef.current?.resetMatch();
                }}
                className="cursor-pointer rounded-lg border border-white/20 bg-[#0f162a]/90 px-3 py-2 text-xs font-semibold tracking-wide whitespace-nowrap text-slate-200 uppercase transition-colors hover:border-sky-400 hover:bg-[#1e3159] hover:text-white"
              >
                Reset (R)
              </button>
            </div>
          )}

          {/* Instant Replay Bar */}
          {!uiHidden && hud.replayVisible && (
            <div className="pointer-events-auto fixed top-20 left-1/2 flex -translate-x-1/2 items-center gap-3.5 rounded-full border border-rose-400/45 bg-[#0c1020]/92 py-1.5 pr-3.5 pl-4 shadow-xl">
              <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-bold tracking-widest text-rose-300 uppercase">
                REC
              </span>
              <span className="text-xs font-semibold tracking-wider whitespace-nowrap text-slate-100 uppercase">
                {hud.replayInfo}
              </span>
              <button
                type="button"
                onClick={() => engineRef.current?.skipReplay()}
                className="cursor-pointer rounded-full border border-white/25 bg-[#151e38] px-3 py-1 text-[11px] font-semibold tracking-wide whitespace-nowrap text-slate-100 uppercase hover:border-sky-400 hover:bg-[#233764]"
              >
                Skip (K / Space)
              </button>
            </div>
          )}

          {/* Lucky Multiplier / Lucky Block Toast */}
          {!uiHidden && luckyToast.visible && (
            <div
              key={luckyToast.key}
              style={{
                color: luckyToast.color,
                borderColor: luckyToast.border,
                textShadow: `0 0 12px ${luckyToast.border}`,
              }}
              className={`font-display lucky-toast-active fixed left-1/2 rounded-full bg-[#0a0e1c]/92 font-bold tracking-wider whitespace-nowrap uppercase italic shadow-xl ${
                hud.gocar
                  ? 'bottom-20 border px-3.5 py-1 text-xs'
                  : 'bottom-46 border-2 px-5 py-2 text-lg'
              }`}
            >
              {luckyToast.label}
            </div>
          )}

          {/* Center Event Banner (Countdown / Goal / Overtime) */}
          <div
            className={`pointer-events-none fixed top-[34%] left-1/2 -translate-x-1/2 -translate-y-1/2 text-center transition-all duration-200 ${
              banner.visible ? 'scale-100 opacity-100' : 'scale-90 opacity-0'
            }`}
          >
            <div
              style={{ color: banner.color }}
              className="font-display text-[72px] leading-none font-bold tracking-wider uppercase italic drop-shadow-[0_6px_32px_rgba(0,0,0,0.85)]"
            >
              {banner.title}
            </div>
            {banner.sub && (
              <div className="mt-2 text-xl font-semibold tracking-widest text-slate-100 uppercase drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)]">
                {banner.sub}
              </div>
            )}
          </div>

          {/* Camera Mode Badge */}
          {!uiHidden && (
            <div className="fixed right-9 bottom-45 rounded-md border border-sky-400/40 bg-[#0a0e1c]/88 px-2.5 py-1 text-[11px] font-semibold tracking-widest text-sky-300 uppercase">
              {hud.ballCam ? 'BALL CAM' : 'CAR CAM'}
            </div>
          )}

          {/* Bottom Telemetry + Controls & Boost Gauge */}
          {!uiHidden && (
            <div className="flex items-end justify-between">
              <div className="rounded-xl border border-white/12 bg-[#0a0e1c]/88 px-4 py-3 text-xs leading-relaxed text-slate-300">
                <div>
                  <kbd className="mx-0.5 inline-block rounded border border-white/25 bg-white/12 px-1.5 py-0.5 text-[11px] font-semibold text-white">
                    W
                  </kbd>
                  <kbd className="mx-0.5 inline-block rounded border border-white/25 bg-white/12 px-1.5 py-0.5 text-[11px] font-semibold text-white">
                    A
                  </kbd>
                  <kbd className="mx-0.5 inline-block rounded border border-white/25 bg-white/12 px-1.5 py-0.5 text-[11px] font-semibold text-white">
                    S
                  </kbd>
                  <kbd className="mx-0.5 inline-block rounded border border-white/25 bg-white/12 px-1.5 py-0.5 text-[11px] font-semibold text-white">
                    D
                  </kbd>{' '}
                  Drive / Air Pitch &amp; Steer
                </div>
                <div>
                  <kbd className="mx-0.5 inline-block rounded border border-white/25 bg-white/12 px-1.5 py-0.5 text-[11px] font-semibold text-white">
                    K
                  </kbd>{' '}
                  {hud.batSports?.baseball ? 'Swing at the pitch' : 'Jump & Double-Jump Flip'} &nbsp;
                  <kbd className="mx-0.5 inline-block rounded border border-white/25 bg-white/12 px-1.5 py-0.5 text-[11px] font-semibold text-white">
                    J
                  </kbd>{' '}
                  Rocket Boost
                </div>
                <div>
                  <kbd className="mx-0.5 inline-block rounded border border-white/25 bg-white/12 px-1.5 py-0.5 text-[11px] font-semibold text-white">
                    Shift
                  </kbd>{' '}
                  Drift &nbsp;
                  <kbd className="mx-0.5 inline-block rounded border border-white/25 bg-white/12 px-1.5 py-0.5 text-[11px] font-semibold text-white">
                    C
                  </kbd>{' '}
                  Ball Cam &nbsp;
                  <kbd className="mx-0.5 inline-block rounded border border-white/25 bg-white/12 px-1.5 py-0.5 text-[11px] font-semibold text-white">
                    H
                  </kbd>{' '}
                  Hide UI &nbsp;
                  <kbd className="mx-0.5 inline-block rounded border border-white/25 bg-white/12 px-1.5 py-0.5 text-[11px] font-semibold text-white">
                    M
                  </kbd>{' '}
                  Menu &nbsp;
                  <kbd className="mx-0.5 inline-block rounded border border-white/25 bg-white/12 px-1.5 py-0.5 text-[11px] font-semibold text-white">
                    F
                  </kbd>{' '}
                  Fullscreen
                  {arenaMode === 'gocar' && (
                    <>
                      {' '}
                      &nbsp;
                      <kbd className="mx-0.5 inline-block rounded border border-emerald-300/45 bg-emerald-500/20 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-200">
                        B
                      </kbd>{' '}
                      Align to Ball
                      {hud.gocar && hud.gocar.playerBallCount > 1 && (
                        <>
                          {' '}
                          &nbsp;
                          <kbd className="mx-0.5 inline-block rounded border border-cyan-300/45 bg-cyan-500/20 px-1.5 py-0.5 text-[11px] font-semibold text-cyan-200">
                            E / Tab
                          </kbd>{' '}
                          Ball #{hud.gocar.activeBallIndex + 1}
                        </>
                      )}
                      {hud.gocar?.canSkipMajority && (
                        <>
                          {' '}
                          &nbsp;
                          <kbd className="mx-0.5 inline-block rounded border border-amber-300/65 bg-amber-500/25 px-1.5 py-0.5 text-[11px] font-semibold text-amber-200">
                            N
                          </kbd>{' '}
                          Next Hole
                        </>
                      )}
                    </>
                  )}
                </div>
                <div className="font-mono-num mt-1.5 text-xs font-semibold tracking-wider text-slate-300">
                  CAR: {hud.carKph} KPH
                </div>
                <div className="font-mono-num text-xs font-semibold tracking-wider text-amber-300">
                  {hud.ballReadout}
                </div>
              </div>

              {/* Radial Boost Gauge */}
              <div className="relative flex h-[152px] w-[152px] items-center justify-center">
                <svg
                  className="absolute inset-0 rotate-[135deg]"
                  width="152"
                  height="152"
                  viewBox="0 0 152 152"
                >
                  <defs>
                    <linearGradient id="boostGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#ff5500" />
                      <stop offset="60%" stopColor="#ffaa00" />
                      <stop offset="100%" stopColor="#fff077" />
                    </linearGradient>
                  </defs>
                  <circle
                    cx="76"
                    cy="76"
                    r="62"
                    fill="rgba(8,12,24,0.85)"
                    stroke="rgba(255,255,255,0.12)"
                    strokeWidth="12"
                    strokeDasharray="292 390"
                    strokeLinecap="round"
                  />
                  <circle
                    cx="76"
                    cy="76"
                    r="62"
                    fill="none"
                    stroke="url(#boostGrad)"
                    strokeWidth="12"
                    strokeDasharray="292 390"
                    strokeDashoffset={boostArcOffset}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="z-10 text-center">
                  <div className="font-display font-mono-num text-[40px] leading-none font-bold text-white drop-shadow-[0_0_16px_rgba(255,165,0,0.65)]">
                    {arenaMode === 'tower' ||
                    arenaMode === 'hoops_tower' ||
                    arenaMode === 'quad_chaos'
                      ? '∞'
                      : hud.boost}
                  </div>
                  <div className="mt-0.5 text-[11px] font-semibold tracking-[0.2em] text-amber-300">
                    {arenaMode === 'tower' ||
                    arenaMode === 'hoops_tower' ||
                    arenaMode === 'quad_chaos'
                      ? 'INF BOOST'
                      : 'BOOST'}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Main Menu / Match Over Overlay */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-100 flex items-center justify-start p-4 md:px-11"
          style={{
            background:
              'linear-gradient(95deg, rgba(4,9,22,0.94) 0%, rgba(6,13,32,0.78) 38%, rgba(5,10,24,0.22) 70%, rgba(0,0,0,0) 100%)',
          }}
        >
          <div className="ts-panel-scroll relative z-101 flex max-h-[95vh] w-full max-w-[408px] flex-col gap-3 overflow-y-auto pr-1">
            {/* Brand Header */}
            <div className="border-b border-white/12 pb-2.5">
              <div className="text-[11px] font-bold tracking-[0.22em] text-sky-300 uppercase">
                Soccar Arena · Season Live
              </div>
              <h1 className="font-display mt-0.5 bg-gradient-to-r from-white via-sky-300 to-orange-400 bg-clip-text text-[38px] leading-[1.04] font-bold tracking-wide text-transparent uppercase italic">
                TURBO STRIKE 3D
              </h1>
            </div>

            {/* Post-Match Result Card */}
            {matchResult && (
              <div className="rounded-lg border border-amber-400/45 bg-[#101c3e]/95 px-3.5 py-2.5">
                {hud.gocar && hud.gocar.standings.length > 0 ? (
                  <>
                    <h2 className="font-display text-lg font-bold tracking-wider text-emerald-300 uppercase italic">
                      {hud.gocar.standings[0].isPlayer
                        ? 'YOU WIN GOCAR CHAMPIONSHIP!'
                        : `${hud.gocar.standings[0].name} WINS GOCAR!`}
                    </h2>
                    <div className="ts-panel-scroll mt-1.5 flex max-h-[180px] flex-col gap-1 overflow-y-auto pr-1">
                      {hud.gocar.standings.map((entry, idx) => (
                        <div
                          key={entry.name}
                          className="flex items-center justify-between text-xs text-slate-200"
                        >
                          <span className="truncate font-semibold">
                            #{idx + 1} {entry.name}{' '}
                            <span className="text-[10px] text-slate-400">
                              ({entry.ballModelLabel})
                            </span>
                          </span>
                          <span className="font-mono-num shrink-0 font-bold text-amber-300">
                            {entry.strokes} ({formatParDiff(entry.parDiff)})
                          </span>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <>
                    <h2 className="font-display text-lg font-bold tracking-wider text-amber-300 uppercase italic">
                      {hud.batSports?.baseball ? (hud.batSports.winnerIds?.includes(0) ? (hud.batSports.winnerIds.length > 1 ? 'TIED BASEBALL CHAMPIONS!' : 'BASEBALL CHAMPION!') : `${hud.batSports.standings?.[0]?.name} WINS!`) : hud.sports?.format ? (hud.sports.winnerIds?.includes(0) ? hud.sports.winnerIds.length > 1 ? 'TIED FOR FIRST!' : 'YOU WIN!' : `${hud.sports.standings?.[0]?.name} WINS!`) : hud.sports?.bowling ? 'BOWLING COMPLETE!' : matchResult.title}
                    </h2>
                    <p className="mt-0.5 text-[13px] text-slate-200">
                      {hud.batSports?.baseball ? '12-PITCH CHALLENGE · YOUR RUNS: ' : hud.sports?.format ? '11-PLAYER FREE-FOR-ALL · YOUR SCORE: ' : 'Final Score: '}
                      <strong className="font-mono-num">
                        {hud.batSports?.baseball ? `${matchResult.scoreBlue} RUNS · ${hud.batSports.baseball.hits} HITS` : hud.sports?.format
                          ? `${matchResult.scoreBlue}${hud.sports.bowling ? ' / 300 · TEN FRAMES' : ' PTS'}`
                          : hud.sports?.bowling
                          ? `${matchResult.scoreBlue} / 300 · TEN FRAMES`
                          : `BLUE ${matchResult.scoreBlue} — ${matchResult.scoreOrange} ORANGE`}
                      </strong>
                    </p>
                    {hud.batSports?.standings && <SportsStandings standings={hud.batSports.standings} winnerIds={hud.batSports.winnerIds} />}
                    {hud.sports?.standings && <SportsStandings standings={hud.sports.standings} winnerIds={hud.sports.winnerIds} />}
                  </>
                )}
              </div>
            )}

            {/* Primary Play CTA */}
            <button
              type="button"
              disabled={!hud.engineReady && !hud.webglError}
              onClick={handlePlay}
              className="font-display w-full -skew-x-6 cursor-pointer rounded-md bg-gradient-to-r from-sky-400 via-blue-600 to-blue-800 px-5 py-3 text-[22px] font-bold tracking-[0.16em] text-white uppercase italic shadow-[0_8px_26px_rgba(0,145,255,0.45)] transition-all hover:translate-x-1.5 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span className="inline-block skew-x-6">
                {hud.webglError
                  ? '3D UNAVAILABLE'
                  : !hud.engineReady
                    ? 'LOADING 3D...'
                    : matchResult
                      ? 'PLAY AGAIN'
                      : 'PLAY'}
              </span>
            </button>

            {/* Garage · 7 Super High-Quality Cars */}
            <div>
              <div className="mb-1.5 flex items-center justify-between text-[10px] font-bold tracking-[0.18em] text-slate-400 uppercase">
                <span>Garage · 7 Super Cars</span>
                <span className="text-sky-300">
                  {CAR_CATALOG.find((c) => c.id === carModel)?.name}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {CAR_CATALOG.map((car, idx) => {
                  const active = carModel === car.id;
                  const isFullSpan = idx === CAR_CATALOG.length - 1 && CAR_CATALOG.length % 2 === 1;
                  return (
                    <button
                      key={car.id}
                      type="button"
                      onClick={() => handleSelectCarModel(car.id)}
                      className={`flex cursor-pointer flex-col justify-between rounded-md border px-2.5 py-2 text-left transition-all ${
                        isFullSpan ? 'col-span-2' : ''
                      } ${
                        active
                          ? 'border-cyan-400 bg-cyan-500/20 text-white shadow-[0_0_16px_rgba(34,211,238,0.22)]'
                          : 'border-white/15 bg-[#0b1226]/85 text-slate-300 hover:border-cyan-400/50 hover:bg-[#182850]/90 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-[12px] font-bold tracking-wider uppercase">
                          {car.name}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[9px] font-bold tracking-wider uppercase ${
                            active ? 'bg-cyan-400/25 text-cyan-200' : 'bg-white/8 text-slate-400'
                          }`}
                        >
                          {car.tag}
                        </span>
                      </div>
                      <div className="mt-0.5 truncate text-[10px] text-slate-400">
                        {car.subtitle}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* GOCAR Golf Match Formats */}
            <div>
              <div className="mb-1.5 flex items-center justify-between text-[10px] font-bold tracking-[0.18em] text-emerald-300 uppercase">
                <span>GOCAR Golf Formats (20 Holes)</span>
                <span className="text-slate-400">10 Powers · 1–3 Balls</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: '1v1', label: '1v1 Golf', sub: 'You vs 1 AI' },
                    { id: '1v1v1v1', label: '1v1v1v1', sub: 'You vs 3 AIs' },
                    { id: '1v1v1v1v1', label: '1v1v1v1v1', sub: 'You vs 4 AIs' },
                    { id: '1v1v1v1v1v1v1v1v1v1', label: '1v1v1v1v1v1v1v1v1v1', sub: 'You vs 9 AIs' },
                    { id: '15p', label: '15 People', sub: 'You vs 14 AIs' },
                    { id: '20p', label: '20 People', sub: 'You vs 19 AIs' },
                  ] as const
                ).map((item) => {
                  const active = arenaMode === 'gocar' && teamSize === item.id;
                  return (
                    <button
                      key={`gocar-${item.id}`}
                      type="button"
                      onClick={() => {
                        setArenaMode('gocar');
                        setTeamSize(item.id);
                        engineRef.current?.setArenaMode('gocar', false);
                        engineRef.current?.setTeamSize(item.id);
                      }}
                      className={`cursor-pointer rounded-md border px-2 py-1.5 text-center transition-all ${
                        active
                          ? 'border-emerald-400 bg-emerald-500/25 text-white shadow-[0_0_16px_rgba(16,185,129,0.28)]'
                          : 'border-white/15 bg-[#0b1822]/85 text-slate-300 hover:border-emerald-400/50 hover:bg-[#122b2e]/90 hover:text-white'
                      }`}
                    >
                      <div className="truncate text-[10px] font-bold tracking-wider uppercase">
                        {item.label}
                      </div>
                      <div className="text-[9px] text-slate-400">{item.sub}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {isSportsMode(arenaMode) && (
              <div role="group" aria-label="Sports format">
                <div className="mb-1.5 text-[10px] font-bold tracking-[0.18em] text-cyan-300 uppercase">Sports Format</div>
                <div className="grid grid-cols-2 gap-2">
                  {(['1v1', '11p'] as const).map((format) => (
                    <button key={format} type="button"
                      onClick={() => { setTeamSize(format); engineRef.current?.setTeamSize(format); }}
                      aria-pressed={teamSize === format}
                      className={`cursor-pointer rounded-md border px-2 py-2 text-xs font-bold ${teamSize === format ? 'border-cyan-300 bg-cyan-500/25 text-white' : 'border-white/20 text-slate-300 hover:bg-white/10'}`}>
                      {format === '11p' ? '11-PLAYER FREE-FOR-ALL' : arenaMode === 'car_bowling' ? 'SOLO BOWLING' : '1v1 VOLLEYCAR'}
                    </button>
                  ))}
                </div>
                {teamSize === '11p' && <p className="mt-1 text-[10px] leading-relaxed text-slate-300">YOU + 10 AIs · 1v1v1v1v1v1v1v1v1v1v1 · {arenaMode === 'car_bowling' ? '11 separate lanes, one championship leaderboard.' : '11 colored sectors, individual scores. No teams.'}</p>}
              </div>
            )}

            {arenaMode === 'car_baseball' && <div className="rounded border border-red-300/30 bg-red-500/10 p-2 text-xs text-red-100">11 contestants · 11 separate baseball fields · You + 10 AIs · One runs leaderboard. Your personal pause never stops rivals.</div>}
            {arenaMode === 'car_tennis' && <div className="rounded border border-lime-300/30 bg-lime-500/10 p-2 text-xs text-lime-100">ONE shared tennis court. Choose 1v1, 2v2, 3v3, 4v4, 5v5, 10v10, or 11v11 below. Teams share their half; no private courts.</div>}
            {/* Team Size */}
            <div>
              <div className="mb-1.5 text-[10px] font-bold tracking-[0.18em] text-slate-400 uppercase">
                Team Size {arenaMode === 'car_baseball' ? '(Fixed 11-player championship)' : isSportsMode(arenaMode) ? '(Use Sports Format above)' : arenaMode === 'gocar' ? '(Switch to 1v1 or Arena Mode)' : ''}
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {(
                  [
                    { id: '1v1', label: '1v1' },
                    { id: '2v2', label: '2v2' },
                    { id: '3v3', label: '3v3' },
                    { id: '4v4', label: '4v4' },
                    { id: '5v5', label: '5v5' },
                    { id: '10v10', label: '10v10' },
                    { id: '11v11', label: '11v11' },
                    { id: '20v20', label: '20v20' },
                    { id: '30v30', label: '30v30' },
                    { id: '40v40', label: '40v40' },
                    { id: '50v50', label: '50v50' },
                    { id: '100v100', label: '100v100' },
                    { id: '200v200', label: '200v200' },
                    { id: '300v300', label: '300v300' },
                    { id: '400v400', label: '400v400' },
                    { id: '500v500', label: '500v500' },
                    { id: '1000v1000', label: '1000v1000' },
                    { id: '1500v1500', label: '1500v1500' },
                    { id: '2000v2000', label: '2000v2000' },
                    { id: '5000v5000', label: '5000v5000' },
                    { id: '10000v10000', label: '10000v10000' },
                    { id: '20000v20000', label: '20000v20000' },
                    { id: '35000v35000', label: '35000v35000' },
                  ] as const
                ).map((item) => {
                  const active = teamSize === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectTeamSize(item.id)}
                      disabled={isSportsMode(arenaMode) || arenaMode === 'car_baseball' || arenaMode === 'car_tennis' && !TENNIS_FORMATS.includes(item.id)}
                      className={`disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer rounded-md border px-1.5 py-1.5 text-center text-[11px] font-semibold tracking-wider whitespace-nowrap uppercase transition-all ${
                        active
                          ? 'border-sky-400 bg-sky-500/25 font-bold text-white shadow-[0_0_16px_rgba(0,175,255,0.22)]'
                          : 'border-white/15 bg-[#0b1226]/85 text-slate-300 hover:border-sky-400/50 hover:bg-[#182850]/90 hover:text-white'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <DifficultySelector value={difficulty} onChange={handleDifficultyChange} />

            {/* Arena Mode */}
            <div>
              <div className="mb-1.5 text-[10px] font-bold tracking-[0.18em] text-slate-400 uppercase">
                Arena Mode
              </div>
              <div className="flex flex-col gap-1.5">
                {ARENA_MODES.map((m) => {
                  const active = arenaMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleSelectArenaMode(m.id)}
                      className={`flex cursor-pointer items-center justify-between gap-2 rounded-md border px-3 py-2 text-left transition-all hover:translate-x-1 ${
                        active
                          ? m.activeClass
                          : 'border-white/12 bg-[#0a1022]/85 text-slate-200 hover:border-sky-400/40 hover:bg-[#142246]/90 hover:text-white'
                      }`}
                    >
                      <div>
                        <div className="text-[13px] font-bold tracking-wider uppercase">
                          {m.name}
                        </div>
                        <div className="mt-0.5 text-[11px] font-normal text-slate-400">
                          {m.sub}
                        </div>
                      </div>
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-bold tracking-wider whitespace-nowrap uppercase ${
                          active ? m.tagActiveClass : 'bg-white/8 text-slate-300'
                        }`}
                      >
                        {m.tag}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Google Drive Public Folder / 30-Ball Picker */}
            <div className="rounded-lg border border-sky-400/25 bg-[#081024]/85 p-2.5">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <div className="text-[10px] font-bold tracking-[0.18em] text-sky-300 uppercase">
                  Google Drive · Custom Balls (30 Balls)
                </div>
                <div className="flex items-center gap-2">
                  {publicFolderUrl && (
                    <button
                      type="button"
                      onClick={handleClearPublicFolder}
                      className="cursor-pointer text-[10px] font-semibold tracking-wider text-slate-400 uppercase hover:text-white"
                    >
                      Clear
                    </button>
                  )}
                  {!needsAuth && driveUser && (
                    <button
                      type="button"
                      onClick={handleGoogleLogout}
                      className="cursor-pointer text-[10px] font-semibold tracking-wider text-slate-400 uppercase hover:text-white"
                    >
                      Sign out
                    </button>
                  )}
                </div>
              </div>

              {/* Public Google Drive Folder Input (No Sign-In Needed) */}
              <div className="mb-2 flex gap-1.5">
                <input
                  type="text"
                  value={publicFolderUrl}
                  onChange={(e) => setPublicFolderUrl(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void scanPublicFolderBalls(publicFolderUrl);
                  }}
                  placeholder="Paste public Drive folder URL (no sign-in)..."
                  className="min-w-0 flex-1 rounded-md border border-sky-400/30 bg-[#070c1a]/90 px-2.5 py-1.5 text-[11px] text-slate-100 outline-none focus:border-sky-400"
                />
                <button
                  type="button"
                  disabled={driveScanning || !publicFolderUrl.trim()}
                  onClick={() => void scanPublicFolderBalls(publicFolderUrl)}
                  className="cursor-pointer rounded-md border border-sky-400/40 bg-sky-600/35 px-2.5 py-1.5 text-[10px] font-bold tracking-wider whitespace-nowrap text-white uppercase hover:bg-sky-500/55 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {driveScanning ? 'Loading...' : 'Load Folder'}
                </button>
              </div>

              {(driveBalls.length > 0 || driveMode === 'public' || (!needsAuth && driveUser)) && (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[11px] text-slate-300">
                      {driveMode === 'public'
                        ? 'Public Folder Active (No Sign-In)'
                        : driveUser?.email ?? driveUser?.displayName ?? 'Connected'}
                    </span>
                    <button
                      type="button"
                      disabled={driveScanning}
                      onClick={handleResampleDriveBalls}
                      className="cursor-pointer rounded border border-sky-400/40 bg-sky-600/30 px-2.5 py-1 text-[10px] font-bold tracking-wider whitespace-nowrap text-white uppercase hover:bg-sky-500/50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {driveScanning ? 'Scanning...' : 'Pick 30 New'}
                    </button>
                  </div>

                  {driveBalls.length > 0 && (
                    <div className="ts-panel-scroll grid max-h-[210px] grid-cols-2 gap-1.5 overflow-y-auto pr-0.5">
                      {driveBalls.map((b, idx) => {
                        const selected = selectedDriveBallId === b.id;
                        return (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => void handleSelectDriveBall(b)}
                            title={`${b.folderName}/${b.name}`}
                            className={`flex cursor-pointer flex-col rounded border px-2 py-1.5 text-left transition-colors ${
                              selected
                                ? 'border-emerald-400 bg-emerald-500/20 text-white'
                                : 'border-white/12 bg-[#0b1328] text-slate-200 hover:border-sky-400/50 hover:bg-[#132040]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-mono-num text-[10px] font-bold text-sky-300">
                                #{idx + 1}
                              </span>
                              <span className="rounded bg-white/10 px-1 py-0.5 text-[9px] font-bold uppercase">
                                {b.ext}
                              </span>
                            </div>
                            <span className="mt-0.5 truncate text-[11px] font-semibold">
                              {b.folderName}
                            </span>
                            <span className="truncate text-[10px] text-slate-400">{b.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {(needsAuth || !driveUser) && driveMode !== 'public' && (
                <div className="mt-1">
                  <button
                    type="button"
                    disabled={isLoggingIn || authRestoring}
                    onClick={handleGoogleLogin}
                    className="w-full cursor-pointer rounded border border-white/15 bg-[#0b1328] px-2.5 py-1.5 text-[10px] font-semibold tracking-wider text-slate-300 uppercase transition-colors hover:border-sky-400/50 hover:text-white disabled:opacity-50"
                  >
                    {authRestoring ? 'Checking Google sign-in...' : isLoggingIn ? 'Opening Google...' : 'Sign in with Google — Same Tab (No Popup)'}
                  </button>
                  <p className="mt-1 text-[11px] text-slate-400">
                    Opens Google in this tab, then returns to the game. Sign in before starting a match.
                    {' '}In the embedded preview,{' '}
                    <a href={window.location.href} target="_blank" rel="noopener noreferrer" className="text-sky-300 underline">
                      open the game in a new tab
                    </a>{' '}first.
                  </p>
                </div>
              )}

              {authError && (
                <div role="alert" className="mt-1.5 text-[11px] text-amber-200">{authError}</div>
              )}
              {driveStatus && (
                <div className="mt-1.5 text-[11px] text-sky-200">{driveStatus}</div>
              )}
            </div>

            {/* Custom Ball Loader */}
            <div>
              <div className="mb-1.5 text-[10px] font-bold tracking-[0.18em] text-slate-400 uppercase">
                Custom Ball (.GLB / .GLTF / .OBJ or URL)
              </div>
              <div className="mb-1.5 flex gap-2">
                <input
                  type="text"
                  value={ballUrl}
                  onChange={(e) => setBallUrl(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleLoadBallUrl();
                  }}
                  placeholder="Paste Drive file/folder link or .glb/.gltf/.obj URL..."
                  className="min-w-0 flex-1 rounded-md border border-sky-400/30 bg-[#070c1a]/90 px-2.5 py-2 text-[11px] text-slate-100 outline-none focus:border-sky-400"
                />
                <button
                  type="button"
                  onClick={handleLoadBallUrl}
                  className="cursor-pointer rounded-md border border-sky-400/35 bg-sky-600/30 px-3 py-2 text-[11px] font-bold tracking-wider whitespace-nowrap text-white uppercase hover:bg-sky-500/50"
                >
                  LOAD URL
                </button>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => ballFileInputRef.current?.click()}
                  className="flex-1 cursor-pointer rounded-md border border-dashed border-emerald-400/35 bg-[#0a1022]/80 px-2.5 py-2 text-[11px] font-semibold tracking-wider whitespace-nowrap text-emerald-200 uppercase transition-colors hover:border-emerald-400 hover:bg-emerald-950/60 hover:text-white"
                >
                  LOAD .GLB / .GLTF / .OBJ
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDriveBallId(null);
                    engineRef.current?.resetBallToDefault();
                  }}
                  className="cursor-pointer rounded-md border border-dashed border-emerald-400/35 bg-[#0a1022]/80 px-3 py-2 text-[11px] font-semibold tracking-wider whitespace-nowrap text-emerald-200 uppercase transition-colors hover:border-emerald-400 hover:bg-emerald-950/60 hover:text-white"
                >
                  DEFAULT SPHERE
                </button>
              </div>
              <div
                style={{ color: ballStatus.color }}
                className="mt-1 min-h-[15px] text-[11px]"
              >
                {ballStatus.text}
              </div>
              <input
                ref={ballFileInputRef}
                type="file"
                accept=".glb,.gltf,.obj"
                className="hidden"
                onChange={(e) => {
                  handleBallFileChange(e.target.files);
                  e.target.value = '';
                }}
              />
            </div>

            {/* Custom Font Loader */}
            <div>
              <div className="mb-1.5 text-[10px] font-bold tracking-[0.18em] text-slate-400 uppercase">
                Custom Font (.TTF / Drag &amp; Drop)
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => fontFileInputRef.current?.click()}
                  className={`flex-1 cursor-pointer rounded-md px-2.5 py-2 text-[11px] font-semibold tracking-wider whitespace-nowrap uppercase transition-colors ${
                    fontLabel
                      ? 'border border-emerald-400 bg-emerald-500/25 text-white'
                      : 'border border-dashed border-emerald-400/35 bg-[#0a1022]/80 text-emerald-200 hover:border-emerald-400 hover:bg-emerald-950/60 hover:text-white'
                  }`}
                >
                  {fontLabel ?? 'LOAD FONT (.TTF / DRAG & DROP)'}
                </button>
                {fontLabel && (
                  <button
                    type="button"
                    onClick={handleClearFont}
                    className="cursor-pointer rounded-md border border-emerald-400/35 bg-[#0a1022]/80 px-3 py-2 text-[11px] font-semibold tracking-wider whitespace-nowrap text-emerald-200 uppercase hover:border-emerald-400 hover:text-white"
                  >
                    RESET
                  </button>
                )}
              </div>
              <input
                ref={fontFileInputRef}
                type="file"
                accept=".ttf,.otf,.woff,.woff2"
                multiple
                className="hidden"
                onChange={(e) => {
                  handleFontFileChange(e.target.files);
                  e.target.value = '';
                }}
              />
            </div>

            {/* Footer Controls Hint or WebGL Error */}
            <div className="rounded-md border border-white/10 bg-[#080d1c]/75 px-3 py-2 text-[11px] leading-snug text-slate-300">
              {hud.webglError ? (
                <span className="text-rose-300">{hud.webglError}</span>
              ) : (
                <>
                  <strong className="text-white">Controls:</strong> WASD Drive · K {arenaMode === 'car_baseball' ? 'Swing' : 'Jump/Flip'} · J
                  Boost · Shift Drift · C Ball Cam · H Hide UI · M Menu
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <MenuVersion visible={menuOpen && !matchResult} />

      {/* Persistent Arena Music Player (CHECK THE SNAILS FUNK - prodMXko) */}
      <ArenaMusicPlayer
        menuOpen={menuOpen}
        uiHidden={uiHidden}
        autoPlayTrigger={musicPlayTrigger}
      />
    </div>
  );
}

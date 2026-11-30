import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { CarModelId, TeamId } from './types';
import { WHEEL_STYLES } from './garageCatalog';

export interface CarModelInfo {
  id: CarModelId;
  name: string;
  subtitle: string;
  tag: string;
  shopPrice?: number;
}

export const CAR_CATALOG: ReadonlyArray<CarModelInfo> = [
  {
    id: 'apex_gt',
    name: 'APEX GT',
    subtitle: 'Beveled carbon hypercar · swan-neck dual wing',
    tag: 'HYPERCAR',
  },
  {
    id: 'dominus_v8',
    name: 'DOMINUS V8',
    subtitle: 'Widebody muscle · exposed chrome supercharger',
    tag: 'MUSCLE',
  },
  {
    id: 'octane_x',
    name: 'TURBO BUGGY',
    subtitle: 'Open-wheel stunt racer · twin-turbo megaphone block',
    tag: 'PRO RACER',
  },
  {
    id: 'f1_nitro',
    name: 'FORMULA X',
    subtitle: 'Grand Prix aero monocoque · titanium halo & DRS wing',
    tag: 'FORMULA',
  },
  {
    id: 'cyber_wedge',
    name: 'CYBER BLADE',
    subtitle: 'Faceted stealth wedge · wrap-around plasma blades',
    tag: 'STEALTH',
  },
  {
    id: 'drift_coupe',
    name: 'JDM DRIFT',
    subtitle: 'Overfender fastback · tall chassis wing & quad tails',
    tag: 'TUNER',
  },
  {
    id: 'titan_6x6',
    name: 'TITAN MONSTER',
    subtitle: 'Armored raid truck · bull-bar & beadlock tires',
    tag: 'MONSTER',
  },
  { id: 'stinger_x', name: 'STINGER X', subtitle: 'Razor-nose street coupe · twin blade aero', tag: 'STREET', shopPrice: 2400 },
  { id: 'aurora_gt', name: 'AURORA GT', subtitle: 'Long-tail grand tourer · active aero spine', tag: 'GT', shopPrice: 3600 },
  { id: 'volt_coupe', name: 'VOLT COUPE', subtitle: 'Electric widebody · illuminated side channels', tag: 'ELECTRIC', shopPrice: 3200 },
  { id: 'phantom_r', name: 'PHANTOM R', subtitle: 'Mid-engine track weapon · twin-deck wing', tag: 'TRACK', shopPrice: 4200 },
  { id: 'dune_howler', name: 'DUNE HOWLER', subtitle: 'Desert rally buggy · long-travel stance', tag: 'RALLY', shopPrice: 2800 },
  { id: 'ion_sprinter', name: 'ION SPRINTER', subtitle: 'Compact boost kart · exposed turbine pods', tag: 'SPRINT', shopPrice: 2200 },
  { id: 'vortex_rs', name: 'VORTEX RS', subtitle: 'Aerocharged fastback · vortex rear diffuser', tag: 'FASTBACK', shopPrice: 3400 },
  { id: 'thunderclap', name: 'THUNDERCLAP', subtitle: 'Supercharged street muscle · vented power dome', tag: 'MUSCLE', shopPrice: 3800 },
  { id: 'wraith_neo', name: 'WRAITH NEO', subtitle: 'Low-slung stealth interceptor · razor canopy', tag: 'STEALTH', shopPrice: 4600 },
  { id: 'comet_rally', name: 'COMET RALLY', subtitle: 'Gravel-stage homologation special · lamp bank', tag: 'RALLY', shopPrice: 3000 },
  { id: 'titan_scout', name: 'TITAN SCOUT', subtitle: 'Lightweight trail truck · armored exo-cage', tag: 'TRAIL', shopPrice: 2600 },
  { id: 'solaris_lm', name: 'SOLARIS LM', subtitle: 'Endurance prototype · sculpted wheel pods', tag: 'ENDURANCE', shopPrice: 4400 },
  { id: 'nightfall', name: 'NIGHTFALL', subtitle: 'Midnight grand coupe · floating rear aero', tag: 'LUXE', shopPrice: 4000 },
  { id: 'atlas_xr', name: 'ATLAS XR', subtitle: 'Six-wheel expedition rig · modular cargo deck', tag: 'EXPEDITION', shopPrice: 3600 },
  { id: 'pulse_interceptor', name: 'PULSE INTERCEPTOR', subtitle: 'Formula-derived pursuit car · active fin kit', tag: 'ELITE', shopPrice: 5200 },
  { id: 'octane', name: 'OCTANE', subtitle: 'Classic rally coupe · sculpted canopy, flared fenders & rear wing', tag: 'CLASSIC', shopPrice: 3600 },
  { id: 'fennec', name: 'FENNEC', subtitle: 'Boxy rally hatch · broad grille, squared glass & flared arches', tag: 'STRIKER', shopPrice: 6200 },
  { id: 'breakout', name: 'BREAKOUT', subtitle: 'Long-nose muscle racer · low roof and wide stance', tag: 'STRIKER', shopPrice: 4800 },
  { id: 'merc', name: 'MERC', subtitle: 'Tall armored van · upright cab and heavy bumpers', tag: 'BATTLE-CAR', shopPrice: 5200 },
  { id: 'scarab', name: 'SCARAB', subtitle: 'Rounded retro pod · bubble canopy and compact frame', tag: 'BATTLE-CAR', shopPrice: 4400 },
  { id: 'takumi', name: 'TAKUMI', subtitle: 'Tuner coupe · low roof, sloped glass and street aero', tag: 'STRIKER', shopPrice: 4900 },
  { id: 'aftershock', name: 'AFTERSHOCK', subtitle: 'Angular concept racer · faceted nose and raised rear deck', tag: 'BATTLE-CAR', shopPrice: 5400 },
  { id: 'gizmo', name: 'GIZMO', subtitle: 'Compact stunt car · short wheelbase and rally wing', tag: 'BATTLE-CAR', shopPrice: 4200 },
  { id: 'xdevil', name: 'X-DEVIL', subtitle: 'Aggressive street coupe · sharp wedge and dark aero', tag: 'BATTLE-CAR', shopPrice: 5100 },
  { id: 'paladin', name: 'PALADIN', subtitle: 'Classic grand tourer · broad shoulders and clean fastback', tag: 'BATTLE-CAR', shopPrice: 4700 },
  { id: 'venom', name: 'VENOM', subtitle: 'Compact tuner · rounded fastback with side skirts', tag: 'BATTLE-CAR', shopPrice: 4600 },
  { id: 'masamune', name: 'MASAMUNE', subtitle: 'Japanese drift coupe · long hood and sculpted tail', tag: 'BATTLE-CAR', shopPrice: 5300 },
  { id: 'backfire', name: 'BACKFIRE', subtitle: 'Retro rally buggy · compact cabin and exposed stance', tag: 'BATTLE-CAR', shopPrice: 4300 },
  { id: 'hotshot', name: 'HOTSHOT', subtitle: 'Vintage muscle car · wide nose and fastback roof', tag: 'BATTLE-CAR', shopPrice: 5000 },
  { id: 'road_hog', name: 'ROAD HOG', subtitle: 'Heavy utility truck · squared cabin and reinforced chassis', tag: 'BATTLE-CAR', shopPrice: 5800 },
  { id: 'endo', name: 'ENDO', subtitle: 'Exotic supercar · sculpted mid-engine body and low canopy', tag: 'BATTLE-CAR', shopPrice: 6100 },
  { id: 'jager_619', name: 'JÄGER 619', subtitle: 'European track coupe · precision aero and long wheelbase', tag: 'BATTLE-CAR', shopPrice: 5900 },
  { id: 'mantis', name: 'MANTIS', subtitle: 'Low-profile interceptor · narrow cockpit and blade nose', tag: 'BATTLE-CAR', shopPrice: 5600 },
  { id: 'twinzer', name: 'TWINZER', subtitle: 'Twin-turbo hatch · wide bodywork and touring wing', tag: 'BATTLE-CAR', shopPrice: 5700 },
  { id: 'cyclone', name: 'CYCLONE', subtitle: 'Modern super coupe · sweeping roof and powered aero', tag: 'BATTLE-CAR', shopPrice: 6000 },
  { id: 'dingo', name: 'DINGO', subtitle: 'Rally hatchback · squared shoulders and compact profile', tag: 'BATTLE-CAR', shopPrice: 5500 },
];

export interface WheelPlacement {
  x: number;
  y: number;
  z: number;
  radius: number;
  width: number;
  isFront: boolean;
}

export interface CarModelGeometries {
  id: CarModelId;
  bodyGeo: THREE.BufferGeometry;
  darkGeo: THREE.BufferGeometry;
  glassGeo: THREE.BufferGeometry;
  rimGeo: THREE.BufferGeometry;
  glowGeo: THREE.BufferGeometry;
  headlightGeo: THREE.BufferGeometry;
  // Merged with wheels included (for single-draw instanced AI cars)
  darkWithWheelsGeo: THREE.BufferGeometry;
  rimWithWheelsGeo: THREE.BufferGeometry;
  glowWithWheelsGeo: THREE.BufferGeometry;
  // Single wheel centered at (0,0,0) for spinning hero car wheels
  wheelTireGeo: THREE.BufferGeometry;
  wheelRimGeo: THREE.BufferGeometry;
  wheelGlowGeo: THREE.BufferGeometry;
  wheels: WheelPlacement[];
}

export interface HeroCarVisual {
  modelId: CarModelId;
  group: THREE.Group;
  bodyMat: THREE.MeshPhysicalMaterial;
  glowMat: THREE.MeshBasicMaterial;
  steerPivots: THREE.Group[];
  spinGroups: THREE.Group[];
  wheelRadii: number[];
  dispose: () => void;
}

function normAttr(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.uv) {
    const cnt = g.attributes.position.count;
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(cnt * 2), 2));
  }
  for (const key of Object.keys(g.attributes)) {
    if (key !== 'position' && key !== 'normal' && key !== 'uv') {
      g.deleteAttribute(key);
    }
  }
  return g;
}

function mergeSafe(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  if (parts.length === 0) {
    return normAttr(new THREE.BoxGeometry(0.001, 0.001, 0.001));
  }
  const normalized = parts.map((p) => normAttr(p));
  const merged = mergeGeometries(normalized, false);
  normalized.forEach((p) => p.dispose());
  return merged ?? normAttr(new THREE.BoxGeometry(0.001, 0.001, 0.001));
}

function place(
  geo: THREE.BufferGeometry,
  x: number,
  y: number,
  z: number,
  rx = 0,
  ry = 0,
  rz = 0,
): THREE.BufferGeometry {
  if (rx !== 0) geo.rotateX(rx);
  if (ry !== 0) geo.rotateY(ry);
  if (rz !== 0) geo.rotateZ(rz);
  geo.translate(x, y, z);
  return geo;
}

// Extrudes a 2D automotive side profile (x = +front / -rear, y = height) across car width `w`
function extrudeSideProfile(
  pts: Array<[number, number]>,
  width: number,
  bevelThickness = 0.12,
  bevelSize = 0.08,
  bevelSegments = 2,
  xOffset = 0,
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    shape.lineTo(pts[i][0], pts[i][1]);
  }
  shape.closePath();
  const innerDepth = Math.max(0.05, width - bevelThickness * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerDepth,
    bevelEnabled: bevelThickness > 0 && bevelSize > 0,
    bevelThickness,
    bevelSize,
    bevelSegments,
    curveSegments: 8,
  });
  geo.translate(0, 0, -innerDepth * 0.5);
  geo.rotateY(Math.PI / 2); // +x_shape -> -Z (front), extrude depth -> X (width)
  if (xOffset !== 0) geo.translate(xOffset, 0, 0);
  geo.computeVertexNormals();
  return geo;
}

function extrudeSmoothProfile(
  buildPath: (shape: THREE.Shape) => void,
  width: number,
  bevelThickness = 0.12,
  bevelSize = 0.09,
  bevelSegments = 3,
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  buildPath(shape);
  const innerDepth = Math.max(0.05, width - bevelThickness * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerDepth,
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelSegments,
    curveSegments: 12,
  });
  geo.translate(0, 0, -innerDepth * 0.5);
  geo.rotateY(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function buildDetailedWheel(
  radius: number,
  width: number,
  spokes: number,
  knobby = false,
  motif = 0,
): {
  tire: THREE.BufferGeometry;
  rim: THREE.BufferGeometry;
  glow: THREE.BufferGeometry;
} {
  const tireParts: THREE.BufferGeometry[] = [
    place(new THREE.CylinderGeometry(radius, radius, width * 0.88, 22), 0, 0, 0, 0, 0, Math.PI / 2),
    // Sidewall bevel shoulders
    place(
      new THREE.TorusGeometry(radius * 0.78, radius * 0.2, 8, 22),
      width * 0.3,
      0,
      0,
      0,
      Math.PI / 2,
      0,
    ),
    place(
      new THREE.TorusGeometry(radius * 0.78, radius * 0.2, 8, 22),
      -width * 0.3,
      0,
      0,
      0,
      Math.PI / 2,
      0,
    ),
  ];
  if (knobby) {
    for (let t = 0; t < 12; t++) {
      const ang = (t / 12) * Math.PI * 2;
      const ty = Math.cos(ang) * (radius * 0.99);
      const tz = Math.sin(ang) * (radius * 0.99);
      tireParts.push(place(new THREE.BoxGeometry(width * 0.84, 0.09, 0.14), 0, ty, tz, -ang));
    }
  }

  const rimR = radius * 0.62;
  const rimParts: THREE.BufferGeometry[] = [
    // Inner barrel + brake rotor disc
    place(new THREE.CylinderGeometry(rimR, rimR, width * 0.68, 18), 0, 0, 0, 0, 0, Math.PI / 2),
    // Outer alloy lip rings
    place(
      new THREE.TorusGeometry(rimR * 0.96, 0.045, 8, 20),
      width * 0.42,
      0,
      0,
      0,
      Math.PI / 2,
      0,
    ),
    place(
      new THREE.TorusGeometry(rimR * 0.96, 0.045, 8, 20),
      -width * 0.42,
      0,
      0,
      0,
      Math.PI / 2,
      0,
    ),
    // Center lug hub
    place(new THREE.CylinderGeometry(rimR * 0.26, rimR * 0.3, width * 0.96, 10), 0, 0, 0, 0, 0, Math.PI / 2),
  ];
  for (let s = 0; s < spokes; s++) {
    const a = (s / spokes) * Math.PI * 2 + (motif % 5) * 0.045;
    const cy = Math.cos(a) * (rimR * 0.48);
    const cz = Math.sin(a) * (rimR * 0.48);
    const spokeWidth = width * (motif % 4 === 0 ? 0.9 : motif % 4 === 1 ? 0.64 : 0.78);
    const spokeDepth = motif % 4 === 3 ? 0.12 : 0.075;
    rimParts.push(place(new THREE.BoxGeometry(spokeWidth, rimR * 0.86, spokeDepth), 0, cy, cz, -a + (motif % 3) * 0.08));
  }

  const glowParts: THREE.BufferGeometry[] = [
    place(
      new THREE.TorusGeometry(rimR * 0.78, 0.032, 6, 20),
      width * 0.44,
      0,
      0,
      0,
      Math.PI / 2,
      0,
    ),
    place(
      new THREE.TorusGeometry(rimR * 0.78, 0.032, 6, 20),
      -width * 0.44,
      0,
      0,
      0,
      Math.PI / 2,
      0,
    ),
    place(new THREE.CylinderGeometry(rimR * 0.16, rimR * 0.16, width * 0.99, 10), 0, 0, 0, 0, 0, Math.PI / 2),
  ];

  return {
    tire: mergeSafe(tireParts),
    rim: mergeSafe(rimParts),
    glow: mergeSafe(glowParts),
  };
}

type BodyVariant = { template: CarModelId; width: number; height: number; length: number; kit: number };
const BODY_VARIANTS: Partial<Record<CarModelId, BodyVariant>> = {
  stinger_x: { template: 'drift_coupe', width: 1.06, height: 0.96, length: 1.05, kit: 0 },
  aurora_gt: { template: 'apex_gt', width: 1.08, height: 0.96, length: 1.16, kit: 1 },
  volt_coupe: { template: 'dominus_v8', width: 1.06, height: 0.98, length: 1.04, kit: 2 },
  phantom_r: { template: 'f1_nitro', width: 1.12, height: 0.94, length: 1.04, kit: 3 },
  dune_howler: { template: 'octane_x', width: 1.08, height: 0.98, length: 1.12, kit: 4 },
  ion_sprinter: { template: 'octane_x', width: 0.91, height: 0.94, length: 0.92, kit: 0 },
  vortex_rs: { template: 'cyber_wedge', width: 1.02, height: 1.03, length: 1.1, kit: 1 },
  thunderclap: { template: 'dominus_v8', width: 1.12, height: 1.08, length: 0.99, kit: 2 },
  wraith_neo: { template: 'cyber_wedge', width: 0.94, height: 0.9, length: 1.13, kit: 3 },
  comet_rally: { template: 'f1_nitro', width: 0.98, height: 1.08, length: 1.1, kit: 4 },
  titan_scout: { template: 'titan_6x6', width: 0.93, height: 0.94, length: 1.04, kit: 0 },
  solaris_lm: { template: 'apex_gt', width: 0.98, height: 0.95, length: 1.13, kit: 2 },
  nightfall: { template: 'drift_coupe', width: 1.04, height: 0.92, length: 1.1, kit: 3 },
  atlas_xr: { template: 'titan_6x6', width: 1.1, height: 1.04, length: 1.12, kit: 4 },
  pulse_interceptor: { template: 'f1_nitro', width: 1.04, height: 1.04, length: 1.07, kit: 1 },
  breakout: { template: 'f1_nitro', width: 1.08, height: 0.9, length: 1.15, kit: 0 },
  takumi: { template: 'drift_coupe', width: 0.94, height: 0.88, length: 0.98, kit: 0 },
  aftershock: { template: 'cyber_wedge', width: 1.1, height: 1.0, length: 1.04, kit: 1 },
  gizmo: { template: 'octane_x', width: 0.9, height: 0.9, length: 0.93, kit: 0 },
  xdevil: { template: 'cyber_wedge', width: 1.08, height: 0.94, length: 1.12, kit: 3 },
  paladin: { template: 'dominus_v8', width: 0.98, height: 0.98, length: 1.02, kit: 1 },
  venom: { template: 'drift_coupe', width: 0.9, height: 0.89, length: 0.94, kit: 3 },
  masamune: { template: 'drift_coupe', width: 1.06, height: 0.93, length: 1.12, kit: 1 },
  backfire: { template: 'octane_x', width: 0.9, height: 0.92, length: 0.93, kit: 4 },
  hotshot: { template: 'dominus_v8', width: 1.08, height: 0.95, length: 0.98, kit: 2 },
  road_hog: { template: 'merc', width: 1.14, height: 1.03, length: 1.12, kit: 4 },
  endo: { template: 'apex_gt', width: 1.0, height: 0.91, length: 1.04, kit: 3 },
  jager_619: { template: 'f1_nitro', width: 1.0, height: 0.91, length: 1.12, kit: 4 },
  mantis: { template: 'cyber_wedge', width: 0.9, height: 0.84, length: 1.16, kit: 0 },
  twinzer: { template: 'fennec', width: 1.08, height: 0.94, length: 1.07, kit: 1 },
  cyclone: { template: 'cyber_wedge', width: 1.06, height: 0.97, length: 1.12, kit: 2 },
  dingo: { template: 'fennec', width: 1.03, height: 0.99, length: 1.04, kit: 4 },
};

function stableModelStyle(id: CarModelId): number {
  let hash = 2166136261;
  for (let i = 0; i < id.length; i++) hash = Math.imul(hash ^ id.charCodeAt(i), 16777619);
  return (hash >>> 0) % 5;
}

/** Add a coherent, model-specific coachwork pass to every catalog body. */
function addBodyCraftDetails(
  id: CarModelId,
  wheels: WheelPlacement[],
  body: THREE.BufferGeometry[],
  dark: THREE.BufferGeometry[],
  rim: THREE.BufferGeometry[],
  glow: THREE.BufferGeometry[],
  head: THREE.BufferGeometry[],
  style: number,
  variant?: BodyVariant,
): void {
  const sx = variant?.width ?? 1;
  const sy = variant?.height ?? 1;
  const sz = variant?.length ?? 1;
  const sideX = Math.max(0.92, ...wheels.map((wheel) => Math.abs(wheel.x) - wheel.width * 0.42));
  const sideDetailX = sideX + 0.08 * sx;
  const frontWheels = wheels.filter((wheel) => wheel.isFront);
  const rearWheels = wheels.filter((wheel) => !wheel.isFront);
  const frontZ = Math.min(-2.32 * sz, ...frontWheels.map((wheel) => wheel.z - wheel.radius * 0.9));
  const rearZ = Math.max(2.32 * sz, ...rearWheels.map((wheel) => wheel.z + wheel.radius * 0.9));

  // Sculpted painted arch lips follow each actual wheel instead of using one
  // rectangular flare for every chassis. Small alloy fasteners finish the edge.
  for (const wheel of wheels) {
    for (const side of [-1, 1]) {
      const archX = side * (Math.abs(wheel.x) + wheel.width * 0.39);
      const archRadius = wheel.radius + 0.1;
      body.push(place(new THREE.TorusGeometry(archRadius, 0.075, 6, 24, Math.PI), archX, wheel.y + 0.015, wheel.z, 0, Math.PI / 2));
      for (const angle of [0.48, 1.18, 1.96, 2.66]) {
        const bolt = new THREE.SphereGeometry(0.035, 6, 4);
        rim.push(place(
          bolt,
          archX + side * 0.03,
          wheel.y + Math.sin(angle) * (archRadius + 0.025),
          wheel.z - Math.cos(angle) * (archRadius + 0.025),
        ));
      }
    }
  }

  // Door skins, pressed shoulder lines, recessed handles, mirrors, and deep
  // rocker blades give even the smallest shop chassis a finished side profile.
  for (const side of [-1, 1]) {
    body.push(
      place(new THREE.BoxGeometry(0.12 * sx, 0.16 * sy, 2.18 * sz), side * (sideDetailX - 0.015 * sx), -0.22 * sy, 0.03),
      place(new THREE.BoxGeometry(0.075 * sx, 0.075 * sy, 1.78 * sz), side * (sideDetailX - 0.01 * sx), 0.17 * sy, 0.02),
      place(new THREE.BoxGeometry(0.24 * sx, 0.12 * sy, 0.22 * sz), side * (sideX + 0.12 * sx), 0.68 * sy, -0.74 * sz),
    );
    dark.push(
      place(new THREE.BoxGeometry(0.045 * sx, 0.26 * sy, 0.78 * sz), side * sideDetailX, 0.26 * sy, 0.16 * sz),
      place(new THREE.BoxGeometry(0.035 * sx, 0.055 * sy, 0.18 * sz), side * (sideDetailX + 0.02 * sx), 0.43 * sy, 0.22 * sz),
      place(new THREE.BoxGeometry(0.1 * sx, 0.075 * sy, 2.36 * sz), side * (sideDetailX + 0.025 * sx), -0.31 * sy, 0.02),
      place(new THREE.BoxGeometry(0.055 * sx, 0.12 * sy, 0.28 * sz), side * (sideX + 0.1 * sx), 0.65 * sy, -0.74 * sz),
    );
    rim.push(place(new THREE.BoxGeometry(0.035 * sx, 0.055 * sy, 0.18 * sz), side * (sideDetailX + 0.04 * sx), 0.45 * sy, 0.22 * sz));
    glow.push(
      place(new THREE.BoxGeometry(0.035 * sx, 0.07 * sy, 1.55 * sz), side * (sideDetailX + 0.045 * sx), -0.16 * sy, 0.08),
      place(new THREE.BoxGeometry(0.035 * sx, 0.06 * sy, 0.38 * sz), side * (sideDetailX + 0.04 * sx), 0.12 * sy, -1.03 * sz),
    );
    // Three recessed cooling gills sit behind the front wheel on each flank.
    for (let vent = 0; vent < 3; vent++) {
      dark.push(place(
        new THREE.BoxGeometry(0.035 * sx, 0.035 * sy, 0.14 * sz),
        side * (sideDetailX + 0.035 * sx), 0.31 * sy, (0.73 + vent * 0.16) * sz,
      ));
    }
  }

  // Deep front opening, floating grille bars, precise LED lamps, and a layered
  // splitter replace the blank bumper face on simpler legacy/shop templates.
  dark.push(
    place(new THREE.BoxGeometry(1.08 * sx, 0.24 * sy, 0.085 * sz), 0, 0.08 * sy, frontZ),
    place(new THREE.BoxGeometry(2.18 * sx, 0.09 * sy, 0.34 * sz), 0, -0.25 * sy, frontZ + 0.16 * sz),
  );
  for (let slat = -2; slat <= 2; slat++) {
    dark.push(place(new THREE.BoxGeometry(0.035 * sx, 0.18 * sy, 0.035 * sz), slat * 0.19 * sx, 0.08 * sy, frontZ - 0.05 * sz));
  }
  for (const side of [-1, 1]) {
    const lampX = side * 0.83 * sx;
    if (style === 2 || style === 4) {
      head.push(place(new THREE.CylinderGeometry(0.13 * sy, 0.16 * sy, 0.09 * sz, 12), lampX, 0.29 * sy, frontZ - 0.035 * sz, Math.PI / 2));
    } else {
      head.push(place(new THREE.BoxGeometry(style === 3 ? 0.13 * sx : 0.52 * sx, 0.11 * sy, 0.075 * sz), lampX, 0.29 * sy, frontZ - 0.04 * sz, 0, 0, side * (style === 1 ? -0.12 : 0)));
    }
  }

  // Rear diffuser channels, exhaust hardware and a full-width signature lamp.
  dark.push(
    place(new THREE.BoxGeometry(1.84 * sx, 0.2 * sy, 0.28 * sz), 0, -0.23 * sy, rearZ - 0.12 * sz),
    place(new THREE.BoxGeometry(2.0 * sx, 0.07 * sy, 0.12 * sz), 0, 0.28 * sy, rearZ),
  );
  for (const x of [-0.66, -0.33, 0, 0.33, 0.66]) {
    dark.push(place(new THREE.BoxGeometry(0.055 * sx, 0.18 * sy, 0.22 * sz), x * sx, -0.27 * sy, rearZ - 0.15 * sz));
  }
  glow.push(place(new THREE.BoxGeometry(1.82 * sx, 0.075 * sy, 0.055 * sz), 0, 0.32 * sy, rearZ + 0.025 * sz));

  // Every car receives one recognizable aero identity, selected by its own
  // catalog id or deliberate variant kit, rather than a recolor-only upgrade.
  if (style === 0) {
    body.push(place(new THREE.BoxGeometry(2.18 * sx, 0.12 * sy, 0.32 * sz), 0, 0.91 * sy, rearZ - 0.22 * sz));
    dark.push(
      place(new THREE.BoxGeometry(0.075 * sx, 0.44 * sy, 0.18 * sz), -0.72 * sx, 0.7 * sy, rearZ - 0.27 * sz),
      place(new THREE.BoxGeometry(0.075 * sx, 0.44 * sy, 0.18 * sz), 0.72 * sx, 0.7 * sy, rearZ - 0.27 * sz),
    );
    for (const side of [-1, 1]) dark.push(place(new THREE.BoxGeometry(0.1 * sx, 0.025 * sy, 0.46 * sz), side * 0.43 * sx, 0.53 * sy, -1.42 * sz));
  } else if (style === 1) {
    body.push(place(new THREE.BoxGeometry(0.2 * sx, 0.11 * sy, 2.6 * sz), 0, 0.7 * sy, -0.08));
    for (const side of [-1, 1]) {
      body.push(place(new THREE.BoxGeometry(0.08 * sx, 0.4 * sy, 0.62 * sz), side * 1.03 * sx, 0.75 * sy, rearZ - 0.28 * sz));
      glow.push(place(new THREE.BoxGeometry(0.05 * sx, 0.36 * sy, 0.48 * sz), side * 1.075 * sx, 0.76 * sy, rearZ - 0.25 * sz));
    }
    dark.push(place(new THREE.BoxGeometry(2.35 * sx, 0.08 * sy, 0.28 * sz), 0, 1.04 * sy, rearZ - 0.2 * sz));
  } else if (style === 2) {
    body.push(place(new THREE.BoxGeometry(0.9 * sx, 0.17 * sy, 0.72 * sz), 0, 0.53 * sy, -1.48 * sz));
    dark.push(
      place(new THREE.BoxGeometry(0.2 * sx, 0.025 * sy, 0.38 * sz), -0.22 * sx, 0.63 * sy, -1.49 * sz),
      place(new THREE.BoxGeometry(0.2 * sx, 0.025 * sy, 0.38 * sz), 0.22 * sx, 0.63 * sy, -1.49 * sz),
    );
    for (const side of [-1, 1]) rim.push(place(new THREE.CylinderGeometry(0.1 * sy, 0.13 * sy, 0.62 * sz, 12), side * sideX, -0.1 * sy, 0.68 * sz, Math.PI / 2));
  } else if (style === 3) {
    for (const side of [-1, 1]) {
      body.push(place(new THREE.BoxGeometry(0.09 * sx, 0.56 * sy, 0.82 * sz), side * 0.72 * sx, 0.8 * sy, rearZ - 0.38 * sz, 0, 0, side * -0.16));
      dark.push(place(new THREE.BoxGeometry(0.1 * sx, 0.45 * sy, 0.3 * sz), side * 0.58 * sx, 0.8 * sy, -1.6 * sz, 0, 0, side * 0.16));
    }
    dark.push(place(new THREE.BoxGeometry(2.12 * sx, 0.1 * sy, 0.22 * sz), 0, 0.98 * sy, rearZ - 0.32 * sz));
  } else {
    body.push(place(new THREE.BoxGeometry(0.82 * sx, 0.14 * sy, 0.62 * sz), 0, 0.82 * sy, 0.05 * sz));
    dark.push(place(new THREE.BoxGeometry(1.66 * sx, 0.08 * sy, 0.24 * sz), 0, 1.03 * sy, 0.05 * sz));
    for (const x of [-0.62, -0.2, 0.2, 0.62]) {
      head.push(place(new THREE.CylinderGeometry(0.09 * sy, 0.09 * sy, 0.13 * sz, 10), x * sx, 1.06 * sy, 0.05 * sz, Math.PI / 2));
    }
    body.push(place(new THREE.BoxGeometry(1.8 * sx, 0.12 * sy, 0.28 * sz), 0, -0.31 * sy, frontZ + 0.25 * sz));
  }

  // Unique twin/triple outlets make the tail readable at replay camera distance.
  const exhaustCount = style === 2 ? 4 : style === 4 ? 2 : 3;
  for (let i = 0; i < exhaustCount; i++) {
    const x = (i - (exhaustCount - 1) / 2) * 0.24 * sx;
    rim.push(place(new THREE.CylinderGeometry(0.07 * sy, 0.09 * sy, 0.12 * sz, 10), x, -0.08 * sy, rearZ + 0.02 * sz, Math.PI / 2));
  }
}

function buildModelSpec(id: CarModelId): CarModelGeometries {
  const variant = BODY_VARIANTS[id];
  const shapeId = variant?.template ?? id;
  const body: THREE.BufferGeometry[] = [];
  const dark: THREE.BufferGeometry[] = [];
  const glass: THREE.BufferGeometry[] = [];
  const rim: THREE.BufferGeometry[] = [];
  const glow: THREE.BufferGeometry[] = [];
  const head: THREE.BufferGeometry[] = [];
  let wheels: WheelPlacement[];
  let wheelSpokes = 6;
  let knobby = false;

  if (shapeId === 'apex_gt') {
    // 1. APEX GT — Contoured Le Mans Carbon Hypercar
    wheels = [
      { x: -1.32, y: -0.45, z: -1.48, radius: 0.6, width: 0.48, isFront: true },
      { x: 1.32, y: -0.45, z: -1.48, radius: 0.6, width: 0.48, isFront: true },
      { x: -1.34, y: -0.45, z: 1.48, radius: 0.6, width: 0.54, isFront: false },
      { x: 1.34, y: -0.45, z: 1.48, radius: 0.6, width: 0.54, isFront: false },
    ];
    wheelSpokes = 6;
    // Main sculpted teardrop lower-to-mid hull
    body.push(
      extrudeSmoothProfile((s) => {
        s.moveTo(2.45, -0.18);
        s.quadraticCurveTo(2.42, 0.22, 1.85, 0.38);
        s.quadraticCurveTo(1.1, 0.54, 0.55, 0.72);
        s.quadraticCurveTo(0.0, 0.76, -0.85, 0.64);
        s.quadraticCurveTo(-1.85, 0.55, -2.42, 0.46);
        s.lineTo(-2.45, -0.16);
        s.closePath();
      }, 2.48, 0.14, 0.1, 3),
    );
    // Sculpted rear muscular haunch fenders (left & right)
    for (const side of [-1, 1]) {
      body.push(
        extrudeSmoothProfile((s) => {
          s.moveTo(0.25, -0.05);
          s.quadraticCurveTo(-0.55, 0.58, -1.55, 0.66);
          s.quadraticCurveTo(-2.25, 0.62, -2.45, 0.36);
          s.lineTo(-2.4, -0.15);
          s.closePath();
        }, 0.56, 0.1, 0.08, 2).translate(side * 1.05, 0.02, 0),
      );
      // Front aero fender crest
      body.push(
        extrudeSmoothProfile((s) => {
          s.moveTo(2.44, -0.06);
          s.quadraticCurveTo(2.15, 0.46, 1.45, 0.54);
          s.quadraticCurveTo(0.9, 0.5, 0.65, 0.25);
          s.lineTo(0.65, -0.14);
          s.closePath();
        }, 0.52, 0.08, 0.06, 2).translate(side * 1.06, 0.0, 0),
      );
    }
    // Curved teardrop glass canopy
    glass.push(
      extrudeSmoothProfile((s) => {
        s.moveTo(1.15, 0.52);
        s.quadraticCurveTo(0.45, 1.24, -0.35, 1.22);
        s.quadraticCurveTo(-1.15, 1.12, -1.78, 0.56);
        s.lineTo(-1.45, 0.46);
        s.lineTo(0.95, 0.46);
        s.closePath();
      }, 1.68, 0.14, 0.08, 3),
    );
    // Carbon front splitter, side skirts, roof scoop & rear diffuser
    dark.push(
      place(new THREE.BoxGeometry(2.68, 0.1, 0.65), 0, -0.32, -2.32),
      place(new THREE.BoxGeometry(2.66, 0.12, 3.6), 0, -0.34, 0.0),
      place(new THREE.BoxGeometry(2.42, 0.38, 0.62), 0, -0.14, 2.28),
      place(new THREE.BoxGeometry(0.42, 0.2, 0.95), 0, 1.18, -0.18), // roof intake
      place(new THREE.BoxGeometry(0.1, 0.52, 0.35), -0.62, 0.85, 2.08, -0.25),
      place(new THREE.BoxGeometry(0.1, 0.52, 0.35), 0.62, 0.85, 2.08, -0.25),
      place(new THREE.BoxGeometry(2.58, 0.09, 0.52), 0, 1.12, 2.18, 0.1), // upper wing deck
      place(new THREE.BoxGeometry(0.08, 0.44, 0.66), -1.31, 1.05, 2.18), // endplate L
      place(new THREE.BoxGeometry(0.08, 0.44, 0.66), 1.31, 1.05, 2.18), // endplate R
    );
    // Diffuser strakes + twin titanium exhausts + door mirrors
    for (const sx of [-0.65, -0.22, 0.22, 0.65]) {
      dark.push(place(new THREE.BoxGeometry(0.06, 0.24, 0.52), sx, -0.24, 2.38));
    }
    rim.push(
      place(new THREE.CylinderGeometry(0.16, 0.18, 0.45, 14), -0.36, 0.14, 2.48, Math.PI / 2),
      place(new THREE.CylinderGeometry(0.16, 0.18, 0.45, 14), 0.36, 0.14, 2.48, Math.PI / 2),
      place(new THREE.BoxGeometry(0.28, 0.12, 0.2), -1.24, 0.62, -0.72),
      place(new THREE.BoxGeometry(0.28, 0.12, 0.2), 1.24, 0.62, -0.72),
    );
    // Glowing GT wing accent, rear laser tailbar, side intake LEDs
    glow.push(
      place(new THREE.BoxGeometry(2.56, 0.06, 0.12), 0, 1.17, 2.42),
      place(new THREE.BoxGeometry(2.26, 0.09, 0.08), 0, 0.36, 2.52),
      place(new THREE.BoxGeometry(0.07, 0.32, 0.55), -1.32, 1.08, 2.18),
      place(new THREE.BoxGeometry(0.07, 0.32, 0.55), 1.32, 1.08, 2.18),
      place(new THREE.BoxGeometry(0.08, 0.09, 1.6), -1.3, -0.14, 0.0),
      place(new THREE.BoxGeometry(0.08, 0.09, 1.6), 1.3, -0.14, 0.0),
    );
    // Sharp quad LED DRLs
    head.push(
      place(new THREE.BoxGeometry(0.54, 0.1, 0.14), -0.84, 0.16, -2.44, 0, -0.25),
      place(new THREE.BoxGeometry(0.54, 0.1, 0.14), 0.84, 0.16, -2.44, 0, 0.25),
      place(new THREE.BoxGeometry(0.32, 0.07, 0.12), -0.96, 0.26, -2.35),
      place(new THREE.BoxGeometry(0.32, 0.07, 0.12), 0.96, 0.26, -2.35),
    );
  } else if (shapeId === 'dominus_v8') {
    // 2. DOMINUS V8 — Widebody Super Muscle + Chrome Supercharger
    wheels = [
      { x: -1.34, y: -0.45, z: -1.46, radius: 0.6, width: 0.46, isFront: true },
      { x: 1.34, y: -0.45, z: -1.46, radius: 0.6, width: 0.46, isFront: true },
      { x: -1.38, y: -0.45, z: 1.44, radius: 0.63, width: 0.56, isFront: false },
      { x: 1.38, y: -0.45, z: 1.44, radius: 0.63, width: 0.56, isFront: false },
    ];
    wheelSpokes = 5;
    // Chiseled flat-deck muscle body
    body.push(
      extrudeSideProfile(
        [
          [2.48, -0.22],
          [2.52, 0.36],
          [2.2, 0.48],
          [0.68, 0.56],
          [0.12, 0.64],
          [-1.55, 0.62],
          [-2.42, 0.52],
          [-2.48, -0.18],
        ],
        2.56,
        0.1,
        0.07,
        2,
      ),
    );
    // Widebody fender flares
    for (const side of [-1, 1]) {
      body.push(
        place(new THREE.BoxGeometry(0.3, 0.46, 1.38), side * 1.24, 0.05, -1.45),
        place(new THREE.BoxGeometry(0.34, 0.52, 1.48), side * 1.26, 0.1, 1.44),
      );
    }
    // Fastback greenhouse glass + louvered rear quarter
    glass.push(
      extrudeSideProfile(
        [
          [0.72, 0.56],
          [0.18, 1.18],
          [-0.88, 1.16],
          [-1.88, 0.6],
          [-1.6, 0.5],
          [0.6, 0.5],
        ],
        1.88,
        0.1,
        0.06,
        2,
      ),
    );
    // Front grille, chin spoiler, rear ducktail & wide wing
    dark.push(
      place(new THREE.BoxGeometry(2.58, 0.14, 0.48), 0, -0.28, -2.4),
      place(new THREE.BoxGeometry(2.1, 0.32, 0.12), 0, 0.14, -2.52), // grille
      place(new THREE.BoxGeometry(2.44, 0.34, 0.16), 0, 0.22, 2.46), // tail fascia
      place(new THREE.BoxGeometry(0.14, 0.44, 0.28), -0.82, 0.8, 2.15),
      place(new THREE.BoxGeometry(0.14, 0.44, 0.28), 0.82, 0.8, 2.15),
      place(new THREE.BoxGeometry(2.64, 0.1, 0.56), 0, 1.04, 2.22, 0.12),
    );
    // Rear window louvers
    for (let l = 0; l < 4; l++) {
      dark.push(place(new THREE.BoxGeometry(1.7, 0.05, 0.2), 0, 1.02 - l * 0.11, 0.96 + l * 0.22, 0.48));
    }
    // Exposed chrome V8 supercharger blower + twin side-exit exhaust pipes
    rim.push(
      place(new THREE.BoxGeometry(0.68, 0.38, 0.88), 0, 0.68, -1.28), // blower block
      place(new THREE.CylinderGeometry(0.12, 0.12, 0.42, 12), -0.18, 0.92, -1.35, Math.PI / 2),
      place(new THREE.CylinderGeometry(0.12, 0.12, 0.42, 12), 0.18, 0.92, -1.35, Math.PI / 2),
      place(new THREE.CylinderGeometry(0.12, 0.12, 0.42, 12), 0, 0.94, -1.35, Math.PI / 2),
      // Side exhausts
      place(new THREE.CylinderGeometry(0.1, 0.1, 1.4, 10), -1.34, -0.32, 0.2, Math.PI / 2),
      place(new THREE.CylinderGeometry(0.1, 0.1, 1.4, 10), 1.34, -0.32, 0.2, Math.PI / 2),
    );
    // Taillights, supercharger intake glow & rear wing tip glow
    glow.push(
      place(new THREE.BoxGeometry(2.36, 0.12, 0.08), 0, 0.24, 2.54),
      place(new THREE.BoxGeometry(0.62, 0.1, 0.1), 0, 0.92, -1.56),
      place(new THREE.BoxGeometry(2.62, 0.05, 0.09), 0, 1.08, 2.48),
    );
    // Quad muscle halo headlights
    for (const hx of [-0.94, -0.66, 0.66, 0.94]) {
      head.push(place(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 12), hx, 0.18, -2.53, Math.PI / 2));
    }
  } else if (shapeId === 'fennec') {
    // FENNEC — upright Rocket League rally hatch with its signature square greenhouse.
    wheels = [
      { x: -1.2, y: -0.45, z: -1.44, radius: 0.61, width: 0.5, isFront: true },
      { x: 1.2, y: -0.45, z: -1.44, radius: 0.61, width: 0.5, isFront: true },
      { x: -1.22, y: -0.43, z: 1.42, radius: 0.63, width: 0.54, isFront: false },
      { x: 1.22, y: -0.43, z: 1.42, radius: 0.63, width: 0.54, isFront: false },
    ];
    wheelSpokes = 7;
    body.push(
      extrudeSmoothProfile((s) => {
        s.moveTo(2.42, -0.16);
        s.quadraticCurveTo(2.42, 0.2, 2.13, 0.3);
        s.lineTo(1.02, 0.38);
        s.quadraticCurveTo(0.77, 0.43, 0.59, 0.86);
        s.lineTo(0.44, 1.23);
        s.quadraticCurveTo(0.35, 1.31, 0.16, 1.31);
        s.lineTo(-0.82, 1.28);
        s.quadraticCurveTo(-1.06, 1.22, -1.2, 0.88);
        s.lineTo(-1.38, 0.45);
        s.quadraticCurveTo(-1.56, 0.34, -2.16, 0.32);
        s.quadraticCurveTo(-2.42, 0.28, -2.44, -0.16);
        s.closePath();
      }, 1.96, 0.14, 0.11, 4),
    );
    for (const side of [-1, 1]) {
      for (const z of [-1.44, 1.42]) {
        body.push(place(new THREE.TorusGeometry(0.69, 0.13, 10, 28), side * 1.02, -0.28, z, 0, Math.PI / 2));
      }
      body.push(place(new THREE.BoxGeometry(0.19, 0.23, 1.35), side * 0.98, -0.2, 0.04));
      dark.push(
        place(new THREE.BoxGeometry(0.075, 0.11, 0.92), side * 1.085, 0.02, 0.04),
        place(new THREE.BoxGeometry(0.2, 0.1, 0.27), side * 0.98, 0.74, -0.92),
        place(new THREE.BoxGeometry(0.08, 0.16, 0.78), side * 0.88, 0.84, -0.15),
      );
      body.push(place(new THREE.BoxGeometry(0.24, 0.12, 0.2), side * 1.04, 0.78, -0.92));
      glass.push(extrudeSideProfile([
        [0.48, 0.69], [0.27, 1.13], [-0.72, 1.12], [-1.02, 0.69],
      ], 0.045, 0.012, 0.01, 1, side * 0.86));
    }
    glass.push(
      extrudeSmoothProfile((s) => {
        s.moveTo(0.72, 0.66);
        s.lineTo(0.48, 1.12);
        s.quadraticCurveTo(0.36, 1.18, 0.2, 1.18);
        s.lineTo(-0.76, 1.17);
        s.quadraticCurveTo(-0.95, 1.13, -1.08, 0.66);
        s.closePath();
      }, 1.38, 0.035, 0.025, 2),
    );
    dark.push(
      place(new THREE.BoxGeometry(1.18, 0.22, 0.12), 0, 0.04, -2.34),
      place(new THREE.BoxGeometry(2.38, 0.17, 0.22), 0, -0.16, -2.34),
      place(new THREE.BoxGeometry(0.1, 0.48, 0.16), -0.7, 0.84, 1.82),
      place(new THREE.BoxGeometry(0.1, 0.48, 0.16), 0.7, 0.84, 1.82),
      place(new THREE.BoxGeometry(2.08, 0.12, 0.4), 0, 1.25, 1.94, 0.06),
      place(new THREE.BoxGeometry(0.78, 0.08, 0.4), 0, 0.52, 1.42),
    );
    for (const x of [-0.9, -0.62, 0.62, 0.9]) {
      head.push(place(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 16), x, 0.2, -2.3, Math.PI / 2));
    }
    rim.push(
      place(new THREE.BoxGeometry(0.32, 0.12, 0.18), 0, 0.13, -2.38),
      place(new THREE.BoxGeometry(0.82, 0.1, 0.16), 0, -0.01, 2.31),
    );
    glow.push(
      place(new THREE.BoxGeometry(0.28, 0.1, 0.07), -0.96, 0.17, -2.32),
      place(new THREE.BoxGeometry(0.28, 0.1, 0.07), 0.96, 0.17, -2.32),
      place(new THREE.BoxGeometry(1.8, 0.11, 0.08), 0, 0.27, 2.29),
    );
  } else if (shapeId === 'octane') {
    // OCTANE — enclosed rally coupe silhouette from the supplied reference.
    wheels = [
      { x: -1.22, y: -0.46, z: -1.43, radius: 0.61, width: 0.48, isFront: true },
      { x: 1.22, y: -0.46, z: -1.43, radius: 0.61, width: 0.48, isFront: true },
      { x: -1.24, y: -0.43, z: 1.42, radius: 0.64, width: 0.54, isFront: false },
      { x: 1.24, y: -0.43, z: 1.42, radius: 0.64, width: 0.54, isFront: false },
    ];
    wheelSpokes = 5;
    body.push(
      extrudeSmoothProfile((s) => {
        s.moveTo(2.42, -0.17);
        s.quadraticCurveTo(2.42, 0.16, 2.08, 0.27);
        s.lineTo(1.52, 0.34);
        s.quadraticCurveTo(1.11, 0.39, 0.82, 0.69);
        s.quadraticCurveTo(0.35, 1.27, -0.37, 1.29);
        s.quadraticCurveTo(-1.08, 1.19, -1.4, 0.65);
        s.quadraticCurveTo(-1.62, 0.37, -2.18, 0.32);
        s.quadraticCurveTo(-2.42, 0.25, -2.44, -0.17);
        s.closePath();
      }, 1.94, 0.14, 0.11, 4),
    );
    // Sculpted flared arches frame the four planted tires like the supplied Octane photo.
    for (const side of [-1, 1]) {
      for (const z of [-1.43, 1.42]) {
        body.push(place(new THREE.TorusGeometry(0.7, 0.12, 10, 28), side * 1.05, -0.3, z, 0, Math.PI / 2));
      }
      // Side skirts and dark sill details.
      body.push(place(new THREE.BoxGeometry(0.16, 0.25, 1.42), side * 0.98, -0.18, 0.02));
      dark.push(place(new THREE.BoxGeometry(0.07, 0.12, 0.82), side * 1.065, 0.0, 0.05));
      // Tinted side glass and compact rally mirrors.
      glass.push(extrudeSideProfile([
        [-0.97, 0.58], [-0.52, 1.07], [0.02, 1.12], [0.43, 0.72], [0.66, 0.58],
      ], 0.045, 0.015, 0.01, 1, side * 0.79));
      dark.push(place(new THREE.BoxGeometry(0.24, 0.1, 0.22), side * 0.98, 0.68, -0.98, 0, side * 0.15));
      body.push(place(new THREE.BoxGeometry(0.23, 0.13, 0.18), side * 1.03, 0.71, -0.98));
    }
    // Broad, dark panoramic windshield / roof glass, leaving the bright Octane roofline visible.
    glass.push(
      extrudeSmoothProfile((s) => {
        s.moveTo(0.72, 0.56);
        s.quadraticCurveTo(0.26, 1.13, -0.42, 1.15);
        s.quadraticCurveTo(-0.94, 1.08, -1.18, 0.61);
        s.lineTo(-0.88, 0.57);
        s.lineTo(0.48, 0.55);
        s.closePath();
      }, 1.36, 0.035, 0.025, 2),
    );
    // Front grille, low bumper, roof details, rear engine vents and raised spoiler.
    dark.push(
      place(new THREE.BoxGeometry(1.12, 0.18, 0.12), 0, 0.0, -2.34),
      place(new THREE.BoxGeometry(2.34, 0.16, 0.2), 0, -0.14, -2.31),
      place(new THREE.BoxGeometry(0.12, 0.54, 0.18), -0.7, 0.84, 1.84, -0.08),
      place(new THREE.BoxGeometry(0.12, 0.54, 0.18), 0.7, 0.84, 1.84, 0.08),
      place(new THREE.BoxGeometry(2.28, 0.13, 0.48), 0, 1.32, 1.93, 0.08),
      place(new THREE.BoxGeometry(1.06, 0.07, 0.52), 0, 0.49, 1.43),
    );
    for (let vent = 0; vent < 4; vent++) {
      dark.push(place(new THREE.BoxGeometry(0.72, 0.025, 0.045), 0, 0.54 + vent * 0.025, 1.26 + vent * 0.1));
    }
    rim.push(
      place(new THREE.CylinderGeometry(0.1, 0.1, 0.36, 12), -0.42, 0.48, 1.95, Math.PI / 2),
      place(new THREE.CylinderGeometry(0.1, 0.1, 0.36, 12), 0.42, 0.48, 1.95, Math.PI / 2),
      place(new THREE.BoxGeometry(0.82, 0.12, 0.16), 0, -0.02, 2.31),
    );
    glow.push(
      place(new THREE.BoxGeometry(0.5, 0.12, 0.08), -0.9, 0.2, -2.24),
      place(new THREE.BoxGeometry(0.5, 0.12, 0.08), 0.9, 0.2, -2.24),
      place(new THREE.BoxGeometry(1.82, 0.1, 0.08), 0, 0.27, 2.29),
    );
    head.push(
      place(new THREE.BoxGeometry(0.38, 0.18, 0.1), -0.91, 0.23, -2.23, 0, -0.08),
      place(new THREE.BoxGeometry(0.38, 0.18, 0.1), 0.91, 0.23, -2.23, 0, 0.08),
    );
  } else if (shapeId === 'octane_x') {
    // 3. TURBO BUGGY — Open-Wheel Arena Stunt Racer
    wheels = [
      { x: -1.36, y: -0.43, z: -1.48, radius: 0.62, width: 0.5, isFront: true },
      { x: 1.36, y: -0.43, z: -1.48, radius: 0.62, width: 0.5, isFront: true },
      { x: -1.42, y: -0.39, z: 1.48, radius: 0.66, width: 0.6, isFront: false },
      { x: 1.42, y: -0.39, z: 1.48, radius: 0.66, width: 0.6, isFront: false },
    ];
    wheelSpokes = 6;
    knobby = true;
    // Narrow competition stunt hull
    body.push(
      extrudeSmoothProfile((s) => {
        s.moveTo(2.42, -0.18);
        s.quadraticCurveTo(2.36, 0.24, 1.65, 0.42);
        s.lineTo(0.85, 0.62);
        s.lineTo(-0.95, 0.72);
        s.lineTo(-2.15, 0.46);
        s.lineTo(-2.18, -0.18);
        s.closePath();
      }, 1.72, 0.12, 0.09, 3),
    );
    // Side engine pods
    for (const side of [-1, 1]) {
      body.push(place(new THREE.BoxGeometry(0.45, 0.5, 2.05), side * 0.95, 0.06, 0.12));
    }
    // Steep stunt canopy windshield
    glass.push(
      extrudeSideProfile(
        [
          [0.85, 0.58],
          [0.25, 1.28],
          [-0.75, 1.26],
          [-1.35, 0.68],
        ],
        1.48,
        0.1,
        0.06,
        2,
      ),
    );
    // Exposed tubular suspension arms + rollbars + rear engine cradle + tall wing
    dark.push(
      place(new THREE.BoxGeometry(2.6, 0.09, 0.14), 0, -0.25, -1.48),
      place(new THREE.BoxGeometry(2.7, 0.09, 0.14), 0, -0.22, 1.48),
      place(new THREE.BoxGeometry(2.5, 0.09, 0.14), 0, 0.02, -1.48),
      place(new THREE.BoxGeometry(0.95, 0.56, 0.92), 0, 0.35, 1.85), // exposed rear engine block
      place(new THREE.BoxGeometry(0.1, 0.75, 0.22), -0.68, 0.96, 1.98, -0.22),
      place(new THREE.BoxGeometry(0.1, 0.75, 0.22), 0.68, 0.96, 1.98, -0.22),
      place(new THREE.BoxGeometry(2.48, 0.1, 0.62), 0, 1.32, 2.08, 0.14),
      place(new THREE.BoxGeometry(0.08, 0.42, 0.72), -1.26, 1.28, 2.08),
      place(new THREE.BoxGeometry(0.08, 0.42, 0.72), 1.26, 1.28, 2.08),
    );
    // Chrome twin-turbo megaphones + intake trumpets
    rim.push(
      place(new THREE.CylinderGeometry(0.16, 0.22, 0.72, 12), -0.45, 0.48, 2.38, Math.PI / 2 - 0.18),
      place(new THREE.CylinderGeometry(0.16, 0.22, 0.72, 12), 0.45, 0.48, 2.38, Math.PI / 2 - 0.18),
      place(new THREE.CylinderGeometry(0.18, 0.18, 0.48, 12), 0, 0.72, 1.65),
      place(new THREE.BoxGeometry(1.7, 0.12, 0.32), 0, -0.28, -2.35), // front skid
    );
    glow.push(
      place(new THREE.BoxGeometry(2.44, 0.07, 0.12), 0, 1.36, 2.36),
      place(new THREE.BoxGeometry(0.9, 0.1, 0.08), 0, 0.22, 2.34),
    );
    head.push(
      place(new THREE.CylinderGeometry(0.14, 0.14, 0.12, 12), -0.58, 0.24, -2.35, Math.PI / 2),
      place(new THREE.CylinderGeometry(0.14, 0.14, 0.12, 12), 0.58, 0.24, -2.35, Math.PI / 2),
      place(new THREE.BoxGeometry(0.45, 0.12, 0.12), 0, 1.34, -0.25), // roof light pod
    );
  } else if (shapeId === 'merc') {
    // MERC — unmistakable square-body battle van with an upright windshield.
    wheels = [
      { x: -1.27, y: -0.46, z: -1.42, radius: 0.64, width: 0.56, isFront: true },
      { x: 1.27, y: -0.46, z: -1.42, radius: 0.64, width: 0.56, isFront: true },
      { x: -1.29, y: -0.43, z: 1.4, radius: 0.66, width: 0.58, isFront: false },
      { x: 1.29, y: -0.43, z: 1.4, radius: 0.66, width: 0.58, isFront: false },
    ];
    wheelSpokes = 6;
    knobby = true;
    body.push(
      extrudeSmoothProfile((s) => {
        s.moveTo(2.38, -0.14);
        s.lineTo(2.38, 0.52);
        s.quadraticCurveTo(2.35, 0.68, 2.08, 0.73);
        s.lineTo(1.72, 1.46);
        s.quadraticCurveTo(1.62, 1.58, 1.42, 1.58);
        s.lineTo(-1.56, 1.55);
        s.quadraticCurveTo(-1.82, 1.52, -1.9, 1.24);
        s.lineTo(-2.28, 0.72);
        s.quadraticCurveTo(-2.42, 0.56, -2.42, -0.14);
        s.closePath();
      }, 2.02, 0.14, 0.1, 3),
    );
    for (const side of [-1, 1]) {
      for (const z of [-1.42, 1.4]) {
        body.push(place(new THREE.TorusGeometry(0.72, 0.14, 10, 24), side * 1.08, -0.29, z, 0, Math.PI / 2));
      }
      glass.push(extrudeSideProfile([
        [1.57, 0.78], [1.32, 1.35], [0.3, 1.36], [0.28, 0.8],
      ], 0.05, 0.015, 0.01, 1, side * 0.91));
      glass.push(extrudeSideProfile([
        [0.1, 0.8], [0.08, 1.35], [-1.28, 1.34], [-1.38, 0.8],
      ], 0.05, 0.015, 0.01, 1, side * 0.91));
      dark.push(
        place(new THREE.BoxGeometry(0.08, 0.58, 0.1), side * 0.94, 1.04, -0.02),
        place(new THREE.BoxGeometry(0.1, 0.11, 0.72), side * 1.05, 0.02, 0.04),
        place(new THREE.BoxGeometry(0.24, 0.14, 0.2), side * 1.02, 0.8, -1.22),
      );
    }
    glass.push(extrudeSmoothProfile((s) => {
      s.moveTo(2.02, 0.68);
      s.lineTo(1.7, 1.36);
      s.lineTo(1.52, 1.39);
      s.lineTo(1.56, 0.73);
      s.closePath();
    }, 1.44, 0.03, 0.02, 2));
    dark.push(
      place(new THREE.BoxGeometry(1.1, 0.42, 0.14), 0, 0.14, -2.32),
      place(new THREE.BoxGeometry(2.45, 0.19, 0.2), 0, -0.15, -2.34),
      place(new THREE.BoxGeometry(1.7, 0.08, 0.42), 0, 1.55, 0.05),
      place(new THREE.BoxGeometry(0.13, 0.38, 0.12), -0.66, 0.99, 1.96),
      place(new THREE.BoxGeometry(0.13, 0.38, 0.12), 0.66, 0.99, 1.96),
      place(new THREE.BoxGeometry(2.1, 0.12, 0.5), 0, 1.37, 2.0),
    );
    for (const x of [-0.88, 0.88]) {
      head.push(place(new THREE.BoxGeometry(0.34, 0.22, 0.12), x, 0.44, -2.34));
      glow.push(place(new THREE.BoxGeometry(0.25, 0.1, 0.08), x, 0.22, 2.3));
    }
  } else if (shapeId === 'scarab') {
    // SCARAB — rounded compact pod with a pronounced glass bubble canopy.
    wheels = [
      { x: -1.08, y: -0.43, z: -1.22, radius: 0.57, width: 0.46, isFront: true },
      { x: 1.08, y: -0.43, z: -1.22, radius: 0.57, width: 0.46, isFront: true },
      { x: -1.1, y: -0.42, z: 1.18, radius: 0.59, width: 0.48, isFront: false },
      { x: 1.1, y: -0.42, z: 1.18, radius: 0.59, width: 0.48, isFront: false },
    ];
    wheelSpokes = 5;
    body.push(place(new THREE.SphereGeometry(1, 32, 22), 0, 0.08, 0).scale(1.19, 0.68, 1.9));
    body.push(place(new THREE.SphereGeometry(0.9, 24, 16), 0, 0.16, -1.12).scale(1.02, 0.5, 0.82));
    glass.push(place(new THREE.SphereGeometry(1, 28, 18), 0, 0.62, -0.1).scale(0.84, 0.52, 1.14));
    for (const side of [-1, 1]) {
      for (const z of [-1.22, 1.18]) {
        body.push(place(new THREE.TorusGeometry(0.64, 0.1, 8, 24), side * 0.96, -0.25, z, 0, Math.PI / 2));
      }
    }
    dark.push(
      place(new THREE.BoxGeometry(1.18, 0.2, 0.14), 0, -0.02, -1.9),
      place(new THREE.BoxGeometry(2.16, 0.14, 0.18), 0, -0.24, -1.82),
      place(new THREE.BoxGeometry(1.0, 0.08, 0.14), 0, -0.14, 1.82),
    );
    head.push(
      place(new THREE.SphereGeometry(0.13, 12, 10), -0.72, 0.28, -1.82),
      place(new THREE.SphereGeometry(0.13, 12, 10), 0.72, 0.28, -1.82),
    );
    glow.push(
      place(new THREE.BoxGeometry(1.54, 0.11, 0.07), 0, 0.23, 1.82),
      place(new THREE.BoxGeometry(0.9, 0.08, 0.07), 0, 0.22, -1.85),
    );
  } else if (shapeId === 'f1_nitro') {
    // 4. FORMULA X — Open-Wheel Grand Prix Aero
    wheels = [
      { x: -1.35, y: -0.46, z: -1.52, radius: 0.59, width: 0.54, isFront: true },
      { x: 1.35, y: -0.46, z: -1.52, radius: 0.59, width: 0.54, isFront: true },
      { x: -1.38, y: -0.44, z: 1.46, radius: 0.61, width: 0.66, isFront: false },
      { x: 1.38, y: -0.44, z: 1.46, radius: 0.61, width: 0.66, isFront: false },
    ];
    wheelSpokes = 8;
    // Needle nose monocoque + shark fin engine cover
    body.push(
      extrudeSmoothProfile((s) => {
        s.moveTo(2.68, -0.22);
        s.quadraticCurveTo(2.2, 0.12, 0.85, 0.36);
        s.lineTo(0.35, 0.36);
        s.lineTo(-0.35, 0.92); // airbox
        s.lineTo(-1.35, 0.78);
        s.lineTo(-2.22, 0.42);
        s.lineTo(-2.25, -0.2);
        s.closePath();
      }, 0.92, 0.12, 0.08, 3),
    );
    // Sculpted sidepods
    for (const side of [-1, 1]) {
      body.push(
        extrudeSmoothProfile((s) => {
          s.moveTo(0.65, -0.18);
          s.lineTo(0.55, 0.36);
          s.quadraticCurveTo(-0.5, 0.38, -1.65, 0.12);
          s.lineTo(-1.65, -0.22);
          s.closePath();
        }, 0.68, 0.08, 0.05, 2).translate(side * 0.78, 0, 0),
      );
    }
    // Driver helmet + visor inside cockpit
    glass.push(
      place(new THREE.SphereGeometry(0.28, 16, 14), 0, 0.58, 0.02),
      place(new THREE.BoxGeometry(0.55, 0.18, 0.3), 0, 0.52, -0.15),
    );
    // Multi-element front wing, suspension wishbones, floor plank, shark fin & DRS rear wing
    dark.push(
      place(new THREE.BoxGeometry(2.96, 0.08, 0.62), 0, -0.32, -2.35), // front wing plane
      place(new THREE.BoxGeometry(2.86, 0.07, 0.35), 0, -0.2, -2.28, 0.18), // front flap
      place(new THREE.BoxGeometry(0.07, 0.32, 0.72), -1.48, -0.2, -2.35), // FW endplate L
      place(new THREE.BoxGeometry(0.07, 0.32, 0.72), 1.48, -0.2, -2.35), // FW endplate R
      place(new THREE.BoxGeometry(2.5, 0.06, 2.8), 0, -0.36, 0.1), // aero floor
      place(new THREE.BoxGeometry(2.42, 0.06, 0.12), 0, -0.1, -1.52), // front wishbone
      place(new THREE.BoxGeometry(2.42, 0.06, 0.12), 0, 0.12, -1.52),
      place(new THREE.BoxGeometry(2.45, 0.08, 0.14), 0, -0.06, 1.46), // rear wishbone
      place(new THREE.BoxGeometry(0.07, 0.45, 1.2), 0, 0.92, 1.15), // shark fin
      place(new THREE.BoxGeometry(2.38, 0.09, 0.56), 0, 1.16, 2.15, 0.15), // DRS wing
      place(new THREE.BoxGeometry(0.08, 0.76, 0.64), -1.19, 0.84, 2.15), // RW endplate
      place(new THREE.BoxGeometry(0.08, 0.76, 0.64), 1.19, 0.84, 2.15),
    );
    // Titanium Cockpit Halo + central exhaust
    rim.push(
      place(new THREE.TorusGeometry(0.42, 0.055, 8, 16, Math.PI * 1.15), 0, 0.56, -0.08, Math.PI / 2, 0, Math.PI * 0.92),
      place(new THREE.BoxGeometry(0.07, 0.3, 0.07), 0, 0.45, -0.46, -0.25),
      place(new THREE.CylinderGeometry(0.14, 0.16, 0.5, 12), 0, 0.16, 2.34, Math.PI / 2),
    );
    // Rain light + wing tip LEDs
    glow.push(
      place(new THREE.BoxGeometry(0.18, 0.24, 0.08), 0, 0.05, 2.46), // F1 rain light
      place(new THREE.BoxGeometry(2.36, 0.05, 0.1), 0, 1.22, 2.4),
      place(new THREE.BoxGeometry(0.08, 0.08, 0.55), -1.49, -0.1, -2.35),
      place(new THREE.BoxGeometry(0.08, 0.08, 0.55), 1.49, -0.1, -2.35),
    );
    head.push(
      place(new THREE.BoxGeometry(0.32, 0.08, 0.12), -0.25, 0.04, -2.62),
      place(new THREE.BoxGeometry(0.32, 0.08, 0.12), 0.25, 0.04, -2.62),
    );
  } else if (shapeId === 'cyber_wedge') {
    // 5. CYBER BLADE — Stealth Faceted Razor Supercar
    wheels = [
      { x: -1.32, y: -0.45, z: -1.48, radius: 0.6, width: 0.48, isFront: true },
      { x: 1.32, y: -0.45, z: -1.48, radius: 0.6, width: 0.48, isFront: true },
      { x: -1.34, y: -0.45, z: 1.48, radius: 0.6, width: 0.52, isFront: false },
      { x: 1.34, y: -0.45, z: 1.48, radius: 0.6, width: 0.52, isFront: false },
    ];
    wheelSpokes = 10;
    // Razor stealth wedge profile
    body.push(
      extrudeSideProfile(
        [
          [2.56, -0.22],
          [2.52, 0.14],
          [1.2, 0.62],
          [-0.25, 1.18], // sharp apex roof
          [-2.38, 0.58],
          [-2.48, -0.22],
        ],
        2.56,
        0.08,
        0.06,
        1,
      ),
    );
    // Stealth faceted side armor plates
    for (const side of [-1, 1]) {
      body.push(place(new THREE.BoxGeometry(0.18, 0.55, 3.2), side * 1.3, 0.08, 0.05));
    }
    // Angular prism smoked canopy
    glass.push(
      extrudeSideProfile(
        [
          [1.24, 0.56],
          [-0.22, 1.24],
          [-1.72, 0.68],
          [-1.5, 0.52],
          [1.0, 0.48],
        ],
        1.78,
        0.06,
        0.04,
        1,
      ),
    );
    // Twin vertical stealth stabilizer fins + front & rear blade diffusers
    dark.push(
      place(new THREE.BoxGeometry(2.68, 0.1, 0.55), 0, -0.32, -2.35),
      place(new THREE.BoxGeometry(2.58, 0.36, 0.42), 0, -0.14, 2.38),
      place(new THREE.BoxGeometry(0.1, 0.68, 1.05), -0.92, 0.96, 1.88, -0.15, 0, -0.18),
      place(new THREE.BoxGeometry(0.1, 0.68, 1.05), 0.92, 0.96, 1.88, -0.15, 0, 0.18),
      place(new THREE.BoxGeometry(1.98, 0.08, 0.42), 0, 1.18, 2.2),
    );
    rim.push(
      place(new THREE.BoxGeometry(0.55, 0.18, 0.35), -0.58, 0.05, 2.52),
      place(new THREE.BoxGeometry(0.55, 0.18, 0.35), 0.58, 0.05, 2.52),
    );
    // Continuous front & rear Tron plasma lightbars + side blades
    glow.push(
      place(new THREE.BoxGeometry(2.44, 0.09, 0.08), 0, 0.48, 2.48),
      place(new THREE.BoxGeometry(0.08, 0.55, 0.12), -0.95, 1.0, 2.36, 0, 0, -0.18),
      place(new THREE.BoxGeometry(0.08, 0.55, 0.12), 0.95, 1.0, 2.36, 0, 0, 0.18),
      place(new THREE.BoxGeometry(0.08, 0.07, 2.9), -1.39, 0.06, 0.05),
      place(new THREE.BoxGeometry(0.08, 0.07, 2.9), 1.39, 0.06, 0.05),
    );
    head.push(place(new THREE.BoxGeometry(2.48, 0.09, 0.14), 0, 0.1, -2.54));
  } else if (shapeId === 'drift_coupe') {
    // 6. JDM DRIFT — Widebody Tuned Fastback
    wheels = [
      { x: -1.34, y: -0.45, z: -1.46, radius: 0.6, width: 0.48, isFront: true },
      { x: 1.34, y: -0.45, z: -1.46, radius: 0.6, width: 0.48, isFront: true },
      { x: -1.36, y: -0.45, z: 1.46, radius: 0.6, width: 0.54, isFront: false },
      { x: 1.36, y: -0.45, z: 1.46, radius: 0.6, width: 0.54, isFront: false },
    ];
    wheelSpokes = 7;
    body.push(
      extrudeSmoothProfile((s) => {
        s.moveTo(2.45, -0.2);
        s.quadraticCurveTo(2.42, 0.28, 2.0, 0.42);
        s.lineTo(0.82, 0.56);
        s.lineTo(-1.42, 0.58);
        s.lineTo(-2.38, 0.48);
        s.lineTo(-2.42, -0.18);
        s.closePath();
      }, 2.46, 0.12, 0.09, 3),
    );
    // Bolted widebody overfenders
    for (const side of [-1, 1]) {
      body.push(
        place(new THREE.BoxGeometry(0.3, 0.46, 1.34), side * 1.22, 0.04, -1.46),
        place(new THREE.BoxGeometry(0.32, 0.48, 1.4), side * 1.24, 0.06, 1.46),
      );
    }
    glass.push(
      extrudeSmoothProfile((s) => {
        s.moveTo(0.86, 0.52);
        s.quadraticCurveTo(0.28, 1.18, -0.58, 1.16);
        s.quadraticCurveTo(-1.45, 0.96, -1.95, 0.54);
        s.closePath();
      }, 1.82, 0.12, 0.07, 3),
    );
    // Carbon vented hood, intercooler, tall chassis-mount drift wing
    dark.push(
      place(new THREE.BoxGeometry(1.65, 0.07, 1.25), 0, 0.53, -1.55, 0.07), // carbon hood panel
      place(new THREE.BoxGeometry(2.62, 0.1, 0.52), 0, -0.3, -2.34), // front lip
      place(new THREE.BoxGeometry(1.38, 0.24, 0.18), 0, -0.08, -2.44), // front intercooler grill
      place(new THREE.BoxGeometry(2.42, 0.28, 0.42), 0, -0.18, 2.34), // rear diffuser
      place(new THREE.BoxGeometry(2.68, 0.09, 0.56), 0, 1.28, 2.24, 0.14), // tall GT drift wing
      place(new THREE.BoxGeometry(0.08, 0.46, 0.72), -1.35, 1.22, 2.24),
      place(new THREE.BoxGeometry(0.08, 0.46, 0.72), 1.35, 1.22, 2.24),
    );
    // Aluminum wing uprights + dual tilted titanium cannon exhausts
    rim.push(
      place(new THREE.BoxGeometry(0.07, 0.95, 0.26), -0.64, 0.8, 2.28, -0.18),
      place(new THREE.BoxGeometry(0.07, 0.95, 0.26), 0.64, 0.8, 2.28, -0.18),
      place(new THREE.CylinderGeometry(0.14, 0.14, 0.56, 12), -0.62, -0.18, 2.52, Math.PI / 2 - 0.16, 0.12),
      place(new THREE.CylinderGeometry(0.14, 0.14, 0.56, 12), 0.62, -0.18, 2.52, Math.PI / 2 - 0.16, -0.12),
    );
    // Quad iconic round JDM taillights + underglow wing lip
    for (const tx of [-0.95, -0.62, 0.62, 0.95]) {
      glow.push(place(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 12), tx, 0.28, 2.44, Math.PI / 2));
    }
    glow.push(place(new THREE.BoxGeometry(2.66, 0.05, 0.1), 0, 1.32, 2.5));
    head.push(
      place(new THREE.BoxGeometry(0.56, 0.12, 0.14), -0.82, 0.22, -2.44, 0, -0.14),
      place(new THREE.BoxGeometry(0.56, 0.12, 0.14), 0.82, 0.22, -2.44, 0, 0.14),
    );
  } else {
    // 7. TITAN MONSTER — Armored Rally Raid Truck
    wheels = [
      { x: -1.4, y: -0.33, z: -1.48, radius: 0.72, width: 0.62, isFront: true },
      { x: 1.4, y: -0.33, z: -1.48, radius: 0.72, width: 0.62, isFront: true },
      { x: -1.4, y: -0.33, z: 1.48, radius: 0.72, width: 0.62, isFront: false },
      { x: 1.4, y: -0.33, z: 1.48, radius: 0.72, width: 0.62, isFront: false },
    ];
    wheelSpokes = 6;
    knobby = true;
    // Raised armored off-road raid body
    body.push(
      extrudeSideProfile(
        [
          [2.44, 0.02],
          [2.42, 0.62],
          [1.05, 0.74],
          [0.52, 1.32],
          [-0.95, 1.32],
          [-1.35, 0.74],
          [-2.38, 0.7],
          [-2.42, 0.02],
        ],
        2.44,
        0.1,
        0.07,
        2,
      ),
    );
    // Heavy flared wheel arches
    for (const side of [-1, 1]) {
      body.push(
        place(new THREE.BoxGeometry(0.32, 0.42, 1.5), side * 1.24, 0.36, -1.48),
        place(new THREE.BoxGeometry(0.32, 0.42, 1.5), side * 1.24, 0.36, 1.48),
      );
    }
    // Armored windshield & side glass
    glass.push(
      extrudeSideProfile(
        [
          [0.98, 0.78],
          [0.5, 1.26],
          [-0.88, 1.26],
          [-1.12, 0.78],
        ],
        2.06,
        0.08,
        0.04,
        1,
      ),
    );
    // Bull-bar, skid plate, roof rack, rear spare tire & vertical exhaust stacks
    dark.push(
      place(new THREE.BoxGeometry(2.38, 0.24, 0.36), 0, -0.02, -2.44), // heavy bumper
      place(new THREE.BoxGeometry(1.75, 0.48, 0.14), 0, 0.34, -2.54), // bull-bar frame
      place(new THREE.BoxGeometry(1.4, 0.35, 0.1), 0, -0.18, -2.3, 0.55), // skid plate
      place(new THREE.BoxGeometry(1.9, 0.12, 1.35), 0, 1.36, -0.2), // roof rack
      place(new THREE.CylinderGeometry(0.56, 0.56, 0.42, 16), 0, 0.74, 2.02, Math.PI / 2 - 0.5, 0, Math.PI / 2), // tilted rear spare tire
    );
    rim.push(
      place(new THREE.CylinderGeometry(0.11, 0.11, 1.05, 10), -0.96, 1.08, 1.28, -0.12),
      place(new THREE.CylinderGeometry(0.11, 0.11, 1.05, 10), 0.96, 1.08, 1.28, -0.12),
      place(new THREE.CylinderGeometry(0.34, 0.34, 0.44, 12), 0, 0.74, 2.02, Math.PI / 2 - 0.5, 0, Math.PI / 2),
    );
    glow.push(
      place(new THREE.BoxGeometry(2.15, 0.14, 0.1), 0, 0.44, 2.44),
      place(new THREE.BoxGeometry(0.08, 0.12, 1.4), -1.38, 0.22, -1.48),
      place(new THREE.BoxGeometry(0.08, 0.12, 1.4), 1.38, 0.22, -1.48),
    );
    head.push(
      place(new THREE.BoxGeometry(0.42, 0.22, 0.12), -0.88, 0.38, -2.48),
      place(new THREE.BoxGeometry(0.42, 0.22, 0.12), 0.88, 0.38, -2.48),
    );
    // 4 Roof rally LED pods
    for (const rx of [-0.66, -0.22, 0.22, 0.66]) {
      head.push(place(new THREE.CylinderGeometry(0.12, 0.12, 0.14, 10), rx, 1.48, 0.32, Math.PI / 2));
    }
  }

  if (variant) {
    for (const parts of [body, dark, glass, rim, glow, head]) {
      for (const geo of parts) geo.scale(variant.width, variant.height, variant.length);
    }
    wheels = wheels.map((wheel) => ({
      ...wheel,
      x: wheel.x * variant.width,
      z: wheel.z * variant.length,
      radius: wheel.radius * Math.min(variant.width, variant.length),
      width: wheel.width * variant.width,
    }));
    const w = variant.width, h = variant.height, l = variant.length;
    // Each workshop body receives a different aero package rather than a recoloured template.
    if (variant.kit === 0) {
      body.push(place(new THREE.BoxGeometry(0.2 * w, 0.42 * h, 2.05 * l), -0.7 * w, 0.34 * h, 0.08));
      body.push(place(new THREE.BoxGeometry(0.2 * w, 0.42 * h, 2.05 * l), 0.7 * w, 0.34 * h, 0.08));
      dark.push(place(new THREE.BoxGeometry(2.86 * w, 0.12, 0.56 * l), 0, -0.22, -2.35 * l));
      glow.push(place(new THREE.BoxGeometry(0.08, 0.18 * h, 1.65 * l), -1.28 * w, 0.12, 0.12));
      glow.push(place(new THREE.BoxGeometry(0.08, 0.18 * h, 1.65 * l), 1.28 * w, 0.12, 0.12));
    } else if (variant.kit === 1) {
      body.push(place(new THREE.BoxGeometry(2.7 * w, 0.1 * h, 0.62 * l), 0, 1.12 * h, 2.25 * l, 0.08));
      body.push(place(new THREE.BoxGeometry(0.12 * w, 0.54 * h, 0.66 * l), -1.28 * w, 0.94 * h, 2.2 * l));
      body.push(place(new THREE.BoxGeometry(0.12 * w, 0.54 * h, 0.66 * l), 1.28 * w, 0.94 * h, 2.2 * l));
      dark.push(place(new THREE.BoxGeometry(2.38 * w, 0.2 * h, 0.74 * l), 0, -0.24, 2.3 * l));
      glow.push(place(new THREE.BoxGeometry(2.5 * w, 0.05, 0.1), 0, 1.16 * h, 2.54 * l));
    } else if (variant.kit === 2) {
      body.push(place(new THREE.BoxGeometry(1.05 * w, 0.28 * h, 1.18 * l), 0, 0.55 * h, -1.05 * l));
      body.push(place(new THREE.BoxGeometry(0.24 * w, 0.2 * h, 1.32 * l), -1.3 * w, 0.05, -0.15));
      body.push(place(new THREE.BoxGeometry(0.24 * w, 0.2 * h, 1.32 * l), 1.3 * w, 0.05, -0.15));
      rim.push(place(new THREE.CylinderGeometry(0.13, 0.18, 0.36, 12), -0.34, 0.7 * h, -1.1 * l, Math.PI / 2));
      rim.push(place(new THREE.CylinderGeometry(0.13, 0.18, 0.36, 12), 0.34, 0.7 * h, -1.1 * l, Math.PI / 2));
      glow.push(place(new THREE.BoxGeometry(2.5 * w, 0.08, 0.1), 0, 0.34 * h, 2.5 * l));
    } else if (variant.kit === 3) {
      body.push(place(new THREE.BoxGeometry(0.13 * w, 0.85 * h, 0.15 * l), 0, 0.86 * h, 0.16 * l));
      body.push(place(new THREE.BoxGeometry(0.12 * w, 0.38 * h, 0.58 * l), -1.3 * w, 0.95 * h, 2.08 * l));
      body.push(place(new THREE.BoxGeometry(0.12 * w, 0.38 * h, 0.58 * l), 1.3 * w, 0.95 * h, 2.08 * l));
      dark.push(place(new THREE.BoxGeometry(2.62 * w, 0.13 * h, 0.48 * l), 0, 1.22 * h, 2.18 * l));
      glow.push(place(new THREE.BoxGeometry(0.08, 0.4 * h, 0.54 * l), -1.31 * w, 1.1 * h, 2.18 * l));
      glow.push(place(new THREE.BoxGeometry(0.08, 0.4 * h, 0.54 * l), 1.31 * w, 1.1 * h, 2.18 * l));
    } else {
      dark.push(place(new THREE.BoxGeometry(2.2 * w, 0.12 * h, 1.48 * l), 0, 1.3 * h, -0.1));
      dark.push(place(new THREE.BoxGeometry(2.4 * w, 0.12, 0.14), 0, 1.42 * h, -0.7 * l));
      dark.push(place(new THREE.BoxGeometry(2.4 * w, 0.12, 0.14), 0, 1.42 * h, 0.4 * l));
      for (const side of [-1, 1]) {
        rim.push(place(new THREE.CylinderGeometry(0.1, 0.1, 0.92 * h, 10), side * 0.94 * w, 1.0 * h, 1.28 * l, -0.12));
        glow.push(place(new THREE.BoxGeometry(0.08, 0.12, 1.4 * l), side * 1.38 * w, 0.22 * h, -1.48 * l));
      }
      for (const x of [-0.72, -0.24, 0.24, 0.72]) head.push(place(new THREE.CylinderGeometry(0.12, 0.12, 0.14, 12), x * w, 1.48 * h, -2.22 * l, Math.PI / 2));
    }
  }

  addBodyCraftDetails(id, wheels, body, dark, rim, glow, head, variant?.kit ?? stableModelStyle(id), variant);

  const refW = wheels[0];
  const singleWheel = buildDetailedWheel(refW.radius, refW.width, wheelSpokes, knobby);

  const darkWithWheelsParts: THREE.BufferGeometry[] = [...dark.map((g) => g.clone())];
  const rimWithWheelsParts: THREE.BufferGeometry[] = [...rim.map((g) => g.clone())];
  const glowWithWheelsParts: THREE.BufferGeometry[] = [...glow.map((g) => g.clone())];

  for (const w of wheels) {
    const wMesh =
      w.radius === refW.radius && w.width === refW.width
        ? singleWheel
        : buildDetailedWheel(w.radius, w.width, wheelSpokes, knobby);
    darkWithWheelsParts.push(wMesh.tire.clone().translate(w.x, w.y, w.z));
    rimWithWheelsParts.push(wMesh.rim.clone().translate(w.x, w.y, w.z));
    glowWithWheelsParts.push(wMesh.glow.clone().translate(w.x, w.y, w.z));
    if (wMesh !== singleWheel) {
      wMesh.tire.dispose();
      wMesh.rim.dispose();
      wMesh.glow.dispose();
    }
  }

  const bodyGeo = mergeSafe(body);
  const darkGeo = mergeSafe(dark);
  const glassGeo = mergeSafe(glass);
  const rimGeo = mergeSafe(rim);
  const glowGeo = mergeSafe(glow);
  const headlightGeo = mergeSafe(head);

  const darkWithWheelsGeo = mergeSafe(darkWithWheelsParts);
  const rimWithWheelsGeo = mergeSafe(rimWithWheelsParts);
  const glowWithWheelsGeo = mergeSafe(glowWithWheelsParts);

  body.forEach((g) => g.dispose());
  dark.forEach((g) => g.dispose());
  glass.forEach((g) => g.dispose());
  rim.forEach((g) => g.dispose());
  glow.forEach((g) => g.dispose());
  head.forEach((g) => g.dispose());
  darkWithWheelsParts.forEach((g) => g.dispose());
  rimWithWheelsParts.forEach((g) => g.dispose());
  glowWithWheelsParts.forEach((g) => g.dispose());

  return {
    id,
    bodyGeo,
    darkGeo,
    glassGeo,
    rimGeo,
    glowGeo,
    headlightGeo,
    darkWithWheelsGeo,
    rimWithWheelsGeo,
    glowWithWheelsGeo,
    wheelTireGeo: singleWheel.tire,
    wheelRimGeo: singleWheel.rim,
    wheelGlowGeo: singleWheel.glow,
    wheels,
  };
}

const geoCache = new Map<CarModelId, CarModelGeometries>();

export function getCarModelGeometries(id: CarModelId): CarModelGeometries {
  let cached = geoCache.get(id);
  if (!cached) {
    cached = buildModelSpec(id);
    geoCache.set(id, cached);
  }
  return cached;
}

export function createHeroCarVisual(
  modelId: CarModelId,
  team: TeamId,
  castShadow: boolean,
  wheelStyleId = 'wheel-01',
): HeroCarVisual {
  const specs = getCarModelGeometries(modelId);
  const wheelStyle = WHEEL_STYLES.find((style) => style.id === wheelStyleId);
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: team === 'blue' ? 0x0088ff : 0xff6600,
    roughness: 0.16,
    metalness: 0.72,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.45,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x141926,
    roughness: 0.52,
    metalness: 0.55,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b1628,
    roughness: 0.08,
    metalness: 0.35,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.8,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: wheelStyle?.metalColor ?? 0xdce6f5,
    roughness: 0.18,
    metalness: 0.92,
    envMapIntensity: 1.5,
  });
  const glowMat = new THREE.MeshBasicMaterial({
    color: wheelStyle?.glowColor ?? (team === 'blue' ? 0x44eeff : 0xffcc22),
  });
  const headMat = new THREE.MeshBasicMaterial({ color: 0xf4f9ff });

  const bodyMesh = new THREE.Mesh(specs.bodyGeo, bodyMat);
  const darkMesh = new THREE.Mesh(specs.darkGeo, darkMat);
  const glassMesh = new THREE.Mesh(specs.glassGeo, glassMat);
  const rimMesh = new THREE.Mesh(specs.rimGeo, rimMat);
  const glowMesh = new THREE.Mesh(specs.glowGeo, glowMat);
  const headMesh = new THREE.Mesh(specs.headlightGeo, headMat);

  bodyMesh.castShadow = castShadow;
  darkMesh.castShadow = castShadow;
  group.add(bodyMesh, darkMesh, glassMesh, rimMesh, glowMesh, headMesh);

  const steerPivots: THREE.Group[] = [];
  const spinGroups: THREE.Group[] = [];
  const wheelRadii: number[] = [];
  const customWheel = wheelStyle
    ? buildDetailedWheel(specs.wheels[0].radius, specs.wheels[0].width, wheelStyle.spokes, wheelStyle.motif === 7, wheelStyle.motif)
    : null;

  for (const w of specs.wheels) {
    const steerPivot = new THREE.Group();
    steerPivot.position.set(w.x, w.y, w.z);
    const spinGroup = new THREE.Group();

    const tireM = new THREE.Mesh(customWheel?.tire ?? specs.wheelTireGeo, darkMat);
    const rimM = new THREE.Mesh(customWheel?.rim ?? specs.wheelRimGeo, rimMat);
    const glowM = new THREE.Mesh(customWheel?.glow ?? specs.wheelGlowGeo, glowMat);
    tireM.castShadow = castShadow;

    const rScale = w.radius / specs.wheels[0].radius;
    const wScale = w.width / specs.wheels[0].width;
    spinGroup.scale.set(wScale, rScale, rScale);

    spinGroup.add(tireM, rimM, glowM);
    steerPivot.add(spinGroup);
    group.add(steerPivot);

    if (w.isFront) steerPivots.push(steerPivot);
    spinGroups.push(spinGroup);
    wheelRadii.push(w.radius);
  }

  return {
    modelId,
    group,
    bodyMat,
    glowMat,
    steerPivots,
    spinGroups,
    wheelRadii,
    dispose: () => {
      bodyMat.dispose();
      darkMat.dispose();
      glassMat.dispose();
      rimMat.dispose();
      glowMat.dispose();
      headMat.dispose();
      customWheel?.tire.dispose();
      customWheel?.rim.dispose();
      customWheel?.glow.dispose();
    },
  };
}

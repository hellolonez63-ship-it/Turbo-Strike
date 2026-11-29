import * as THREE from 'three';
import type { TeamId } from './types';

export const MYSTERY_MODES = ['mystery_rift', 'mystery_storm', 'mystery_circuit', 'mystery_crown', 'mystery_tide'] as const;
export type MysteryMode = typeof MYSTERY_MODES[number];
export function isMysteryMode(mode: string): mode is MysteryMode { return (MYSTERY_MODES as readonly string[]).includes(mode); }
export const MYSTERY_INFO: Record<MysteryMode, { name: string; rules: string; event: string; color: number }> = {
  mystery_rift: { name: 'RIFT RUNNERS', rules: 'Shoot through linked rifts to outflank defenders. Portals move the ball, never the cars. Goals win.', event: 'RIFT TRAVEL', color: 0xc084fc },
  mystery_storm: { name: 'TEMPEST STRIKE', rules: 'An orbiting cyclone bends shots and launches balls from its core. Ride the storm; score in the enemy goal.', event: 'CYCLONE LAUNCH', color: 0x22d3ee },
  mystery_circuit: { name: 'NEON CIRCUIT', rules: 'Guide the ball through 3 numbered beacons in order. A fully charged goal earns 3 points; ordinary goals earn 1.', event: 'BEACON CHARGED', color: 0xa3e635 },
  mystery_crown: { name: 'CROWN CONTROL', rules: 'Last touch owns the ball. Keep it low inside the moving gold ring for 5 total seconds to score. Soccer goals do not count.', event: 'CROWN CAPTURE', color: 0xfbbf24 },
  mystery_tide: { name: 'GRAVITY TIDES', rules: 'Every 10 seconds: lunar gravity, crosswind, then heavy gravity. Read the tide and adapt your shots. Goals win.', event: 'TIDE SHIFT', color: 0xf472b6 },
};
export interface MysteryBall { pos: THREE.Vector3; vel: THREE.Vector3; radius: number; lastTouchTeam: TeamId | null }
export interface MysteryEvent { label: string; team?: TeamId; score?: boolean }
export interface MysteryHud { name: string; rules: string; status: string; blue: number; orange: number; max: number; eventCount: number }
export const CIRCUIT_BEACONS = [new THREE.Vector3(-22, 1, 0), new THREE.Vector3(22, 1, -28), new THREE.Vector3(0, 1, 28)];
export const RIFT_CENTERS = [new THREE.Vector3(-30, 7, -15), new THREE.Vector3(30, 7, 15)];
const clamp = THREE.MathUtils.clamp;
/** Segment test is shared by all ball shapes: visuals never determine collisions. */
export function sweptNear(a: THREE.Vector3, b: THREE.Vector3, point: THREE.Vector3, radius: number, ground = false): boolean {
  const dx = b.x - a.x, dy = ground ? 0 : b.y - a.y, dz = b.z - a.z;
  const px = point.x - a.x, py = ground ? 0 : point.y - a.y, pz = point.z - a.z;
  const t = clamp((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz || 1), 0, 1);
  return (a.x + dx * t - point.x) ** 2 + (ground ? 0 : (a.y + dy * t - point.y) ** 2) + (a.z + dz * t - point.z) ** 2 <= radius ** 2;
}

/** Constant-cost rules independent of roster size, renderer, model type or network. */
export class MysteryMatch {
  time = 0;
  cooldown = 0;
  eventCount = 0;
  progress: Record<TeamId, number> = { blue: 0, orange: 0 };
  readonly focus = new THREE.Vector3();
  private phase = 0;
  private lastEvent = 'KICKOFF';
  constructor(readonly mode: MysteryMode) { this.updateFocus(); }
  get gravity(): number { return this.mode === 'mystery_tide' ? [5, 17.5, 28][this.phase] : 17.5; }
  get phaseIndex(): number { return this.phase; }
  get closedGoals(): boolean { return this.mode === 'mystery_crown'; }
  private event(label: string, team?: TeamId, score = false): MysteryEvent {
    this.lastEvent = label; this.eventCount++; return { label, team, score };
  }
  private updateFocus(): void {
    if (this.mode === 'mystery_storm') this.focus.set(Math.sin(this.time * 0.23) * 24, 0, Math.cos(this.time * 0.23) * 32);
    if (this.mode === 'mystery_crown') {
      const location = Math.floor(this.time / 20) % 4;
      this.focus.set([0, -22, 0, 22][location], 0, [0, -24, 24, 0][location]);
    }
  }
  advance(dt: number, ball: MysteryBall, advanceClock = true): MysteryEvent[] {
    const events: MysteryEvent[] = [];
    if (advanceClock) { this.time += dt; this.cooldown = Math.max(0, this.cooldown - dt); this.updateFocus(); }
    if (this.mode === 'mystery_crown' && ball.pos.y <= ball.radius + 1) {
      const grip = Math.exp(-0.7 * dt); ball.vel.x *= grip; ball.vel.z *= grip;
    }
    if (this.mode === 'mystery_tide') {
      const next = Math.floor((this.time + 1e-8) / 10) % 3;
      if (next !== this.phase) { this.phase = next; events.push(this.event(['LUNAR GRAVITY', 'CROSSWIND', 'HEAVY GRAVITY'][next])); }
      if (this.phase === 1) ball.vel.x += Math.sin(this.time * 0.6) * 12 * dt;
    }
    if (this.mode === 'mystery_storm') {
      const dx = ball.pos.x - this.focus.x, dz = ball.pos.z - this.focus.z;
      const d = Math.hypot(dx, dz);
      if (d < 24 && ball.pos.y < 30) {
        const force = (1 - d / 24) * 32 * dt, inv = 1 / Math.max(3, d);
        ball.vel.x += (-dz - dx * 0.3) * inv * force;
        ball.vel.z += (dx - dz * 0.3) * inv * force;
        ball.vel.y += force * 0.9;
        if (d < 8 && this.cooldown <= 0) {
          ball.vel.y = Math.max(ball.vel.y, 23); this.cooldown = 5;
          events.push(this.event('CYCLONE LAUNCH', ball.lastTouchTeam ?? undefined));
        }
      }
    }
    return events;
  }
  interact(prev: THREE.Vector3, ball: MysteryBall, dt: number): MysteryEvent[] {
    if (this.mode === 'mystery_rift' && this.cooldown <= 0) {
      for (let i = 0; i < 2; i++) if (sweptNear(prev, ball.pos, RIFT_CENTERS[i], 7 + ball.radius)) {
        const exit = RIFT_CENTERS[1 - i];
        const speed = Math.max(22, Math.min(90, Math.hypot(ball.vel.x, ball.vel.z)));
        // Exit toward midfield, outside the receiving portal's collision sphere.
        const dx = -Math.sign(exit.x), dz = -Math.sign(exit.z) * 0.35;
        const length = Math.hypot(dx, dz);
        ball.pos.set(exit.x + dx / length * 14, Math.max(ball.radius + 1, exit.y), exit.z + dz / length * 14);
        ball.vel.set(dx / length * speed, Math.max(5, ball.vel.y), dz / length * speed);
        this.cooldown = 1.8;
        return [this.event('RIFT TRAVEL', ball.lastTouchTeam ?? undefined)];
      }
    }
    const team = ball.lastTouchTeam;
    if (!team) return [];
    if (this.mode === 'mystery_circuit') {
      const index = this.progress[team];
      if (index < 3 && ball.pos.y <= ball.radius + 7 && sweptNear(prev, ball.pos, CIRCUIT_BEACONS[index], 8, true)) {
        this.progress[team]++;
        return [this.event(`BEACON ${index + 1}/3 CHARGED`, team)];
      }
    }
    if (this.mode === 'mystery_crown' && ball.pos.y <= ball.radius + 5 && Math.hypot(ball.pos.x - this.focus.x, ball.pos.z - this.focus.z) <= 13) {
      this.progress[team] = Math.min(5, this.progress[team] + dt);
      if (this.progress[team] >= 5 - 1e-8) {
        this.progress = { blue: 0, orange: 0 };
        return [this.event('CROWN CAPTURE', team, true)];
      }
    }
    return [];
  }
  goalPoints(team: TeamId): number { return this.mode === 'mystery_circuit' && this.progress[team] >= 3 ? 3 : 1; }
  kickoff(): void { this.progress = { blue: 0, orange: 0 }; this.cooldown = 0; }
  /** Aiming objective for the existing formation AI (no second roster-sized scan). */
  aim(team: TeamId): THREE.Vector3 | null {
    if (this.mode === 'mystery_crown') return this.focus;
    if (this.mode === 'mystery_circuit' && this.progress[team] < 3) return CIRCUIT_BEACONS[this.progress[team]];
    return null;
  }
  hud(): MysteryHud {
    const info = MYSTERY_INFO[this.mode];
    const phase = this.mode === 'mystery_tide' ? `${['LUNAR · 5 GRAVITY', 'CROSSWIND', 'HEAVY · 28 GRAVITY'][this.phase]} · SHIFT IN ${Math.max(1, Math.ceil(10 - this.time % 10))}s`
      : this.mode === 'mystery_crown' ? `RING MOVES IN ${Math.max(1, Math.ceil(20 - this.time % 20))}s` : this.lastEvent;
    return { name: info.name, rules: info.rules, status: phase, blue: this.progress.blue, orange: this.progress.orange,
      max: this.mode === 'mystery_crown' ? 5 : this.mode === 'mystery_circuit' ? 3 : 0, eventCount: this.eventCount };
  }
}

/** Decorative objects only. Never owns/disposes the imported ball or its materials. */
export class MysteryWorld {
  readonly group = new THREE.Group();
  private rings: THREE.Mesh[] = [];
  private cyclone: THREE.Group | null = null;
  private disposed = false;
  constructor(readonly mode: MysteryMode) {
    const color = MYSTERY_INFO[mode].color;
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false });
    const ring = (radius: number, thickness: number, pos: THREE.Vector3, ground = true) => {
      const mesh = new THREE.Mesh(new THREE.TorusGeometry(radius, thickness, 6, 64), mat);
      if (ground) mesh.rotation.x = Math.PI / 2;
      mesh.position.copy(pos); this.group.add(mesh); this.rings.push(mesh); return mesh;
    };
    if (mode === 'mystery_rift') {
      RIFT_CENTERS.forEach((p) => { ring(8, 0.6, p); ring(9, 0.15, p); });
    } else if (mode === 'mystery_circuit') {
      CIRCUIT_BEACONS.forEach((p, i) => {
        ring(8, 0.35, new THREE.Vector3(p.x, 0.25, p.z));
        // One/two/three glowing pips identify the beacon without DOM labels.
        for (let n = 0; n <= i; n++) {
          const pip = new THREE.Mesh(new THREE.OctahedronGeometry(0.8), mat);
          pip.position.set(p.x + (n - i / 2) * 2.2, 3, p.z); this.group.add(pip);
        }
      });
    } else if (mode === 'mystery_storm') {
      this.cyclone = new THREE.Group(); this.group.add(this.cyclone);
      for (let i = 0; i < 8; i++) {
        const mesh = new THREE.Mesh(new THREE.TorusGeometry(3 + i * 1.8, 0.18, 5, 40), mat);
        mesh.rotation.set(Math.PI / 2, i * 0.1, i * 0.13); mesh.position.y = 1 + i * 3;
        this.cyclone.add(mesh);
      }
    } else if (mode === 'mystery_crown') {
      ring(13, 0.5, new THREE.Vector3(0, 0.25, 0));
      ring(11.5, 0.13, new THREE.Vector3(0, 0.25, 0));
    } else {
      for (const x of [-44, 44]) for (const z of [-48, 0, 48]) ring(4, 0.3, new THREE.Vector3(x, 8, z), false);
    }
    this.group.name = mode;
  }
  sync(state: MysteryMatch): void {
    if (this.cyclone) { this.cyclone.position.copy(state.focus); this.cyclone.rotation.y = state.time; }
    this.rings.forEach((ring, i) => {
      if (this.mode === 'mystery_crown') { ring.position.x = state.focus.x; ring.position.z = state.focus.z; }
      if (this.mode === 'mystery_rift') ring.rotation.z = state.time * (i % 2 ? 0.7 : -0.7);
      if (this.mode === 'mystery_tide') {
        const material = ring.material as THREE.MeshBasicMaterial;
        material.color.setHex([0xc084fc, 0x22d3ee, 0xfb7185][state.phaseIndex]);
        ring.rotation.z = state.time * 0.3;
      }
      if (this.mode === 'mystery_circuit') {
        const active = state.progress.blue === i || state.progress.orange === i;
        ring.scale.setScalar(active ? 1 + Math.sin(state.time * 4) * 0.045 : 1);
      }
    });
  }
  dispose(): void {
    if (this.disposed) return; this.disposed = true;
    const geometries = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>();
    this.group.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) geometries.add(m.geometry);
      if (m.material) for (const mat of Array.isArray(m.material) ? m.material : [m.material]) materials.add(mat);
    });
    geometries.forEach((g) => g.dispose()); materials.forEach((m) => m.dispose()); this.group.removeFromParent();
  }
}

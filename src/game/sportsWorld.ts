import * as THREE from 'three';
import { VOLLEY_NET_HEIGHT } from './sportsRules';
import { bowlingLaneX, sectorPosition, SPORTS_COLORS, SPORTS_FFA_COUNT, VOLLEY_INNER_RADIUS, VOLLEY_OUTER_RADIUS } from './sportsCompetition';

export type SportsMode = 'car_bowling' | 'volleycar';
export function isSportsMode(mode: string): mode is SportsMode {
  return mode === 'car_bowling' || mode === 'volleycar';
}
interface Pin {
  mesh: THREE.Group;
  home: THREE.Vector3;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  down: boolean;
  removed: boolean;
  tip: number;
}

/** Self-contained arenas. Model-ball ownership stays with ArenaEngine. */
export class SportsWorld {
  readonly group = new THREE.Group();
  readonly halfW: number;
  readonly halfL: number;
  readonly height = 62;
  readonly pins: Pin[] = [];
  readonly lanes: SportsWorld[] = [];
  private ownGutter = false;
  get gutter(): boolean { return this.lanes[0]?.gutter ?? this.ownGutter; }
  set gutter(value: boolean) { if (this.lanes[0]) this.lanes[0].gutter = value; else this.ownGutter = value; }
  lane(index: number): SportsWorld { return this.lanes[index] ?? this; }
  private disposed = false;

  constructor(readonly mode: SportsMode, readonly playerCount = mode === 'car_bowling' ? 1 : 2, compact = false) {
    if (playerCount !== 11 && playerCount !== (mode === 'car_bowling' ? 1 : 2)) throw new Error('Invalid sports format');
    this.halfW = playerCount === 11 ? (mode === 'car_bowling' ? 304 : 84) : mode === 'car_bowling' ? 24 : 38;
    this.halfL = mode === 'car_bowling' ? 78 : playerCount === 11 ? 84 : 62;
    this.group.name = mode;
    if (playerCount === 11) {
      if (mode === 'car_bowling') {
        for (let i = 0; i < SPORTS_FFA_COUNT; i++) {
          const lane = new SportsWorld(mode, 1, true);
          lane.group.name = `bowling-lane-${i + 1}`;
          lane.group.position.x = bowlingLaneX(i); lane.group.updateMatrix();
          this.lanes.push(lane); this.group.add(lane.group);
        }
        this.pins.push(...this.lanes[0].pins);
      } else this.buildVolleyFfa();
      return;
    }
    const wood = new THREE.MeshStandardMaterial({ color: 0xb77a42, roughness: 0.42, metalness: 0.12 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x0b132b, roughness: 0.68 });
    const white = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, metalness: 0.12 });
    const cyan = new THREE.MeshBasicMaterial({ color: 0x38d9ff });
    const orange = new THREE.MeshBasicMaterial({ color: 0xffa14a });
    const unit = new THREE.BoxGeometry(1, 1, 1);
    const box = (x: number, y: number, z: number, w: number, h: number, d: number, mat: THREE.Material) => {
      const mesh = new THREE.Mesh(unit, mat);
      mesh.position.set(x, y, z); mesh.scale.set(w, h, d);
      mesh.receiveShadow = true;
      this.group.add(mesh);
      return mesh;
    };
    box(0, -0.8, 0, this.halfW * 2 + 8, 1.2, this.halfL * 2 + 8, dark);
    for (const sign of [-1, 1]) {
      // Low barriers don't obscure the camera; collision bounds extend above them.
      box(sign * (this.halfW + 0.5), 1.4, 0, 1, 2.8, this.halfL * 2, dark);
      box(sign * this.halfW, 2.9, 0, 0.35, 0.22, this.halfL * 2, cyan);
      box(0, 1.4, sign * this.halfL, this.halfW * 2, 2.8, 1, dark);
      // Spectator tiers, outside the playable surface.
      for (let tier = 0; tier < (compact ? 0 : 3); tier++) {
        box(sign * (this.halfW + 6 + tier * 5), 1.5 + tier * 2.2, 0, 4.5, 2.8 + tier * 2, this.halfL * 1.8, dark);
        box(sign * (this.halfW + 6 + tier * 5), 3 + tier * 3.1, 0, 3.5, 0.2, this.halfL * 1.8, tier % 2 ? orange : cyan);
      }
    }

    if (mode === 'car_bowling') {
      box(0, -0.07, 0, 40, 0.12, this.halfL * 2, wood);
      // Individual wood boards and alternating inlaid tones.
      const lightWood = new THREE.MeshStandardMaterial({ color: 0xcc9259, roughness: 0.4 });
      for (let i = -9; i <= 9; i++) box(i * 2, 0.015, 0, 0.035, 0.025, this.halfL * 2, lightWood);
      for (const sign of [-1, 1]) {
        box(sign * 22, 0.03, 0, 4, 0.1, this.halfL * 2, dark);
        box(sign * 20, 0.1, 0, 0.2, 0.2, this.halfL * 2, orange);
      }
      box(0, 0.08, -18, 40, 0.12, 0.65, orange);
      for (let i = -3; i <= 3; i++) {
        const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.7, 2.2, 3), cyan);
        arrow.rotation.x = -Math.PI / 2;
        arrow.position.set(i * 4.2, 0.12, 2 + Math.abs(i) * 1.8);
        this.group.add(arrow);
      }
      const profile = [
        [0, 0], [1.15, 0.1], [1.65, 1.2], [1.6, 2.5], [0.72, 4.4],
        [0.66, 5.3], [1.05, 6], [0.9, 6.8], [0, 7.2],
      ].map(([x, y]) => new THREE.Vector2(x, y));
      const pinGeo = new THREE.LatheGeometry(profile, 16);
      const stripeGeo = new THREE.CylinderGeometry(0.74, 0.7, 0.28, 16);
      const stripeMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 });
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col <= row; col++) {
          const mesh = new THREE.Group();
          const body = new THREE.Mesh(pinGeo, white); body.castShadow = true;
          mesh.add(body);
          for (const y of [4.6, 5.05]) {
            const stripe = new THREE.Mesh(stripeGeo, stripeMat); stripe.position.y = y; mesh.add(stripe);
          }
          const pos = new THREE.Vector3((col - row / 2) * 4.8, 0, -43 - row * 4.5);
          mesh.position.copy(pos); this.group.add(mesh);
          this.pins.push({ mesh, home: pos.clone(), pos, vel: new THREE.Vector3(), down: false, removed: false, tip: 0 });
        }
      }
      // Rack backdrop and luminous target rails.
      box(0, 5, -70, 44, 10, 1.4, dark);
      box(0, 10.2, -69, 44, 0.35, 0.5, orange);
    } else {
      const blue = new THREE.MeshStandardMaterial({ color: 0x145e83, roughness: 0.8 });
      const red = new THREE.MeshStandardMaterial({ color: 0xa34d2f, roughness: 0.8 });
      box(0, -0.07, this.halfL / 2, this.halfW * 2, 0.12, this.halfL, blue);
      box(0, -0.07, -this.halfL / 2, this.halfW * 2, 0.12, this.halfL, red);
      for (const sign of [-1, 1]) {
        box(sign * (this.halfW - 2), 0.055, 0, 0.3, 0.1, this.halfL * 2 - 4, white);
        box(0, 0.055, sign * (this.halfL - 2), this.halfW * 2 - 4, 0.1, 0.3, white);
        box(0, 0.055, sign * 18, this.halfW * 2 - 4, 0.1, 0.25, sign > 0 ? cyan : orange);
        box(sign * (this.halfW + 0.2), VOLLEY_NET_HEIGHT / 2, 0, 0.7, VOLLEY_NET_HEIGHT + 1, 0.7, white);
      }
      box(0, VOLLEY_NET_HEIGHT, 0, this.halfW * 2, 0.32, 0.32, white);
      // One batched line mesh for the net instead of dozens of separate objects.
      const vertices: number[] = [];
      for (let x = -this.halfW; x <= this.halfW; x += 2) vertices.push(x, 0, 0, x, VOLLEY_NET_HEIGHT, 0);
      for (let y = 0; y <= VOLLEY_NET_HEIGHT; y += 1.5) vertices.push(-this.halfW, y, 0, this.halfW, y, 0);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
      this.group.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xc5e8f8, transparent: true, opacity: 0.55 })));
    }
    // All arena decor is static; pins keep their own animated local transforms.
    const pinGroups = new Set(this.pins.map((p) => p.mesh));
    this.group.traverse((o) => {
      if (pinGroups.has(o as THREE.Group)) return;
      o.updateMatrix(); o.matrixAutoUpdate = false;
    });
  }

  private buildVolleyFfa(): void {
    const inner = VOLLEY_INNER_RADIUS, outer = VOLLEY_OUTER_RADIUS;
    const dark = new THREE.MeshStandardMaterial({ color: 0x101a30, roughness: 0.8 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(outer + 3, outer + 3, 1.2, 88), dark);
    base.position.y = -0.8; this.group.add(base);
    const neutral = new THREE.Mesh(new THREE.CircleGeometry(inner, 66), dark);
    neutral.rotation.x = -Math.PI / 2; neutral.position.y = 0.01; this.group.add(neutral);
    const wires: number[] = [];
    const white = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
    for (let i = 0; i < SPORTS_FFA_COUNT; i++) {
      const center = i * Math.PI * 2 / SPORTS_FFA_COUNT;
      const width = Math.PI * 2 / SPORTS_FFA_COUNT;
      const floor = new THREE.Mesh(
        new THREE.RingGeometry(inner, outer, 10, 1, center - Math.PI / 2 - width / 2, width),
        new THREE.MeshStandardMaterial({ color: SPORTS_COLORS[i], roughness: 0.82, side: THREE.DoubleSide }),
      );
      floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
      this.group.add(floor);
      const serviceLine = new THREE.Mesh(new THREE.RingGeometry(48, 48.28, 10, 1, center - Math.PI / 2 - width / 2, width), white);
      serviceLine.rotation.x = -Math.PI / 2; serviceLine.position.y = 0.06; this.group.add(serviceLine);
      const boundary = center + width / 2;
      const sx = Math.sin(boundary), cz = Math.cos(boundary);
      for (let r = inner; r <= outer; r += 2.8) wires.push(sx * r, 0, cz * r, sx * r, VOLLEY_NET_HEIGHT, cz * r);
      for (let y = 0; y <= VOLLEY_NET_HEIGHT; y += 1.5) wires.push(sx * inner, y, cz * inner, sx * outer, y, cz * outer);
      for (const r of [inner, outer]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, VOLLEY_NET_HEIGHT + 1, 6), white);
        pole.position.set(sx * r, VOLLEY_NET_HEIGHT / 2, cz * r); this.group.add(pole);
      }
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, outer - inner), white);
      rail.position.set(sx * (inner + outer) / 2, VOLLEY_NET_HEIGHT, cz * (inner + outer) / 2);
      rail.rotation.y = boundary; this.group.add(rail);
      const marker = sectorPosition(i, outer - 1);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(3, 4, 1), new THREE.MeshBasicMaterial({ color: SPORTS_COLORS[i] }));
      lamp.position.set(marker.x, 2, marker.z); lamp.rotation.y = center; this.group.add(lamp);
    }
    // A neutral central hub is also netted, so low shots cannot shortcut through it.
    for (let i = 0; i < 88; i++) {
      const a = i * Math.PI * 2 / 88, b = (i + 1) * Math.PI * 2 / 88;
      wires.push(Math.sin(a) * inner, 0, Math.cos(a) * inner, Math.sin(a) * inner, VOLLEY_NET_HEIGHT, Math.cos(a) * inner);
      for (let y = 1.5; y <= VOLLEY_NET_HEIGHT; y += 1.5) wires.push(Math.sin(a) * inner, y, Math.cos(a) * inner, Math.sin(b) * inner, y, Math.cos(b) * inner);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3));
    this.group.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.55 })));
    const top = new THREE.Mesh(new THREE.TorusGeometry(inner, 0.18, 6, 88), white);
    top.rotation.x = Math.PI / 2; top.position.y = VOLLEY_NET_HEIGHT; this.group.add(top);
    this.group.traverse((o) => { o.updateMatrix(); o.matrixAutoUpdate = false; });
  }

  collideVolleyFfaNet(prev: THREE.Vector3, pos: THREE.Vector3, vel: THREE.Vector3, radius: number): void {
    const reach = radius + 0.25;
    for (let i = 0; i < SPORTS_FFA_COUNT; i++) {
      const angle = (i + 0.5) * Math.PI * 2 / SPORTS_FFA_COUNT;
      const nx = Math.cos(angle), nz = -Math.sin(angle);
      const a = prev.x * nx + prev.z * nz, b = pos.x * nx + pos.z * nz;
      if (Math.abs(b) >= reach && Math.sign(a) === Math.sign(b)) continue;
      const side = a >= 0 ? 1 : -1;
      const t = THREE.MathUtils.clamp((side * reach - a) / (b - a || 1), 0, 1);
      const x = prev.x + (pos.x - prev.x) * t, z = prev.z + (pos.z - prev.z) * t;
      const along = x * Math.sin(angle) + z * Math.cos(angle);
      if (along < VOLLEY_INNER_RADIUS - radius || along > VOLLEY_OUTER_RADIUS + radius || prev.y + (pos.y - prev.y) * t > VOLLEY_NET_HEIGHT + radius) continue;
      const correction = side * reach - b;
      pos.x += nx * correction; pos.z += nz * correction;
      const speed = vel.x * nx + vel.z * nz;
      if (speed * side < 0) { vel.x -= 1.55 * speed * nx; vel.z -= 1.55 * speed * nz; }
    }
    const before = Math.hypot(prev.x, prev.z), after = Math.hypot(pos.x, pos.z);
    const side = before >= VOLLEY_INNER_RADIUS ? 1 : -1;
    const face = VOLLEY_INNER_RADIUS + side * reach;
    const crossed = side > 0 ? after < face : after > face;
    const t = THREE.MathUtils.clamp((face - before) / (after - before || 1), 0, 1);
    if (crossed && prev.y + (pos.y - prev.y) * t <= VOLLEY_NET_HEIGHT + radius) {
      const nx = pos.x / (after || 1), nz = pos.z / (after || 1);
      pos.x = nx * face; pos.z = nz * face;
      const speed = vel.x * nx + vel.z * nz;
      if (speed * side < 0) { vel.x -= 1.55 * speed * nx; vel.z -= 1.55 * speed * nz; }
    }
  }

  get knocked(): number { return this.pins.filter((p) => p.down && !p.removed).length; }

  resetRack(): void {
    if (this.lanes.length) { this.lanes[0].resetRack(); return; }
    this.gutter = false;
    for (const p of this.pins) {
      p.down = p.removed = false; p.tip = 0;
      p.pos.copy(p.home); p.vel.set(0, 0, 0);
      p.mesh.visible = true; p.mesh.position.copy(p.pos); p.mesh.rotation.set(0, 0, 0);
    }
  }

  clearFallen(): void {
    if (this.lanes.length) { this.lanes[0].clearFallen(); return; }
    this.gutter = false;
    for (const p of this.pins) if (p.down) { p.removed = true; p.mesh.visible = false; }
  }

  private knock(pin: Pin, vx: number, vz: number): void {
    if (pin.down || pin.removed) return;
    pin.down = true; pin.vel.set(vx, 0, vz);
    if (pin.vel.lengthSq() < 4) pin.vel.set(1, 0, -3);
  }

  /** Ball-pin impulse, called within the engine's swept ball substeps. */
  collidePins(pos: THREE.Vector3, vel: THREE.Vector3, radius: number): void {
    if (this.lanes.length) { this.lanes[0].collidePins(pos, vel, radius); return; }
    if (Math.abs(pos.x) > 20) this.gutter = true;
    if (this.gutter || pos.y > radius + 6.5) return;
    for (const p of this.pins) {
      if (p.down || p.removed) continue;
      const dx = p.pos.x - pos.x, dz = p.pos.z - pos.z;
      const dist = Math.hypot(dx, dz), contact = radius + 1.5;
      if (dist >= contact) continue;
      const nx = dx / (dist || 1), nz = dz / (dist || 1);
      const approach = vel.x * nx + vel.z * nz;
      if (approach < 1.5) continue;
      this.knock(p, vel.x * 0.7 + nx * 5, vel.z * 0.7 + nz * 5);
      vel.x -= nx * approach * 0.09; vel.z -= nz * approach * 0.09;
    }
  }

  stepPins(dt: number): void {
    if (this.lanes.length) { this.lanes.forEach((lane) => lane.stepPins(dt)); return; }
    const steps = Math.max(1, Math.ceil(dt * 120));
    const sdt = dt / steps;
    for (let s = 0; s < steps; s++) for (const p of this.pins) {
      if (!p.down || p.removed) continue;
      p.pos.addScaledVector(p.vel, sdt);
      p.vel.multiplyScalar(Math.exp(-1.8 * sdt));
      p.pos.x = THREE.MathUtils.clamp(p.pos.x, -22, 22);
      p.pos.z = THREE.MathUtils.clamp(p.pos.z, -73, 70);
      p.tip = Math.min(Math.PI * 0.48, p.tip + sdt * 3.8);
      for (const other of this.pins) {
        if (other.down || other.removed || p.vel.lengthSq() < 7) continue;
        if (p.pos.distanceToSquared(other.pos) < 12) {
          this.knock(other, p.vel.x * 0.8 + (other.pos.x - p.pos.x) * 2, p.vel.z * 0.8 - 2);
          p.vel.multiplyScalar(0.7);
        }
      }
      p.mesh.position.copy(p.pos);
      p.mesh.position.y = Math.sin(p.tip) * 1.1;
      const angle = Math.atan2(p.vel.x || 0.01, p.vel.z || -1);
      p.mesh.rotation.set(Math.cos(angle) * p.tip, 0, -Math.sin(angle) * p.tip);
    }
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    const geometries = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>();
    this.group.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.geometry) geometries.add(mesh.geometry);
      if (mesh.material) for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) materials.add(m);
    });
    geometries.forEach((g) => g.dispose()); materials.forEach((m) => m.dispose());
    this.group.removeFromParent();
  }
}

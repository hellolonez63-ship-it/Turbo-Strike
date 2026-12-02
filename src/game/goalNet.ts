import * as THREE from 'three';
import type { ArenaDimensions, BallState, CarState } from './types';
import { isContinuousBallSweep } from './netCollision';

interface NetNode {
  pos: THREE.Vector3;
  rest: THREE.Vector3;
  vel: THREE.Vector3;
  pinned: boolean;
}

interface NetSpring {
  a: number;
  b: number;
  restLen: number;
  stiffness: number;
}

const _delta = new THREE.Vector3();
const _norm = new THREE.Vector3();
const _tmp = new THREE.Vector3();

export class GoalNet {
  private scene: THREE.Scene;
  private z0: number;
  private gw: number;
  private gh: number;
  private gd: number;
  private activeTimer = 0;
  private nodes: NetNode[] = [];
  private springs: NetSpring[] = [];
  private triangles: number[] = [];
  private lineIndices: number[] = [];
  private positions: Float32Array;
  private cordGeo: THREE.BufferGeometry;
  private clothGeo: THREE.BufferGeometry;
  private cordMat: THREE.LineBasicMaterial;
  private clothMat: THREE.MeshBasicMaterial;
  private cordMesh: THREE.LineSegments;
  private clothMesh: THREE.Mesh;
  private nearCarsBuf: THREE.Vector3[] = [];
  private scanOffset = 0;
  private lastBallPositions = new Map<BallState, THREE.Vector3>();

  constructor(scene: THREE.Scene, arena: ArenaDimensions, zSign: 1 | -1, hex: number) {
    this.scene = scene;
    const gw = arena.GOAL_HALF_W - 0.35;
    const gh = arena.GOAL_H - 0.35;
    const gd = arena.GOAL_DEPTH - 0.5;
    const z0 = zSign * arena.HALF_L;
    this.z0 = z0;
    this.gw = gw;
    this.gh = gh;
    this.gd = gd;
    const isTallTower = arena.GOAL_H > 300;
    const nx = isTallTower ? 10 : arena.GOAL_HALF_W > 20 ? 14 : 10;
    const ny = arena.GOAL_H > 800 ? 40 : isTallTower ? 30 : arena.GOAL_H > 80 ? 30 : arena.GOAL_H > 16 ? 9 : 6;
    const nz = isTallTower ? 4 : 6;
    const map = new Map<string, number>();

    const addN = (
      ix: number,
      iy: number,
      iz: number,
      x: number,
      y: number,
      z: number,
      pin: boolean,
    ): number => {
      const k = `${ix},${iy},${iz}`;
      const existing = map.get(k);
      if (existing !== undefined) return existing;
      const idx = this.nodes.length;
      this.nodes.push({
        pos: new THREE.Vector3(x, y, z),
        rest: new THREE.Vector3(x, y, z),
        vel: new THREE.Vector3(),
        pinned: pin,
      });
      map.set(k, idx);
      return idx;
    };

    const addS = (a: number, b: number, st = 210): void => {
      if (a !== b) {
        this.springs.push({
          a,
          b,
          restLen: this.nodes[a].rest.distanceTo(this.nodes[b].rest),
          stiffness: st,
        });
      }
    };

    const panel = (fn: (u: number, v: number) => number, uc: number, vc: number): void => {
      const g: number[][] = [];
      for (let u = 0; u <= uc; u++) {
        g[u] = [];
        for (let v = 0; v <= vc; v++) {
          g[u][v] = fn(u, v);
        }
      }
      for (let u = 0; u <= uc; u++) {
        for (let v = 0; v <= vc; v++) {
          if (u < uc) {
            addS(g[u][v], g[u + 1][v], 220);
            this.lineIndices.push(g[u][v], g[u + 1][v]);
          }
          if (v < vc) {
            addS(g[u][v], g[u][v + 1], 220);
            this.lineIndices.push(g[u][v], g[u][v + 1]);
          }
          if (u < uc && v < vc) {
            addS(g[u][v], g[u + 1][v + 1], 110);
            addS(g[u + 1][v], g[u][v + 1], 110);
            this.triangles.push(
              g[u][v],
              g[u + 1][v],
              g[u + 1][v + 1],
              g[u][v],
              g[u + 1][v + 1],
              g[u][v + 1],
            );
          }
        }
      }
    };

    panel(
      (u, v) =>
        addN(
          u,
          v,
          nz,
          -gw + (u / nx) * (gw * 2),
          (v / ny) * gh,
          z0 + zSign * gd,
          u === 0 || u === nx || v === 0 || v === ny,
        ),
      nx,
      ny,
    );
    panel(
      (u, v) => addN(0, v, u, -gw, (v / ny) * gh, z0 + zSign * (u / nz) * gd, u === 0 || v === 0 || v === ny),
      nz,
      ny,
    );
    panel(
      (u, v) => addN(nx, v, u, gw, (v / ny) * gh, z0 + zSign * (u / nz) * gd, u === 0 || v === 0 || v === ny),
      nz,
      ny,
    );
    panel(
      (u, v) =>
        addN(
          u,
          ny,
          v,
          -gw + (u / nx) * (gw * 2),
          gh,
          z0 + zSign * (v / nz) * gd,
          u === 0 || u === nx || v === 0,
        ),
      nx,
      nz,
    );

    this.positions = new Float32Array(this.nodes.length * 3);
    this.cordGeo = new THREE.BufferGeometry();
    this.cordGeo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.cordGeo.setIndex(this.lineIndices);

    this.clothGeo = new THREE.BufferGeometry();
    this.clothGeo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.clothGeo.setIndex(this.triangles);

    this.cordMat = new THREE.LineBasicMaterial({
      color: hex,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    });
    this.clothMat = new THREE.MeshBasicMaterial({
      color: hex,
      transparent: true,
      opacity: 0.11,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    this.cordMesh = new THREE.LineSegments(this.cordGeo, this.cordMat);
    this.clothMesh = new THREE.Mesh(this.clothGeo, this.clothMat);
    this.cordMesh.frustumCulled = false;
    this.clothMesh.frustumCulled = false;
    this.clothMesh.renderOrder = 1;
    this.cordMesh.renderOrder = 2;
    this.scene.add(this.cordMesh, this.clothMesh);
    this.sync();
  }

  dispose(): void {
    this.scene.remove(this.cordMesh, this.clothMesh);
    this.cordGeo.dispose();
    this.clothGeo.dispose();
    this.cordMat.dispose();
    this.clothMat.dispose();
  }

  reset(): void {
    this.activeTimer = 0;
    this.lastBallPositions.clear();
    for (const n of this.nodes) {
      n.pos.copy(n.rest);
      n.vel.set(0, 0, 0);
    }
    this.sync();
  }

  private kickNearbyNodes(point: THREE.Vector3, normal: THREE.Vector3, strength: number): void {
    const influenceSq = 64;
    for (const node of this.nodes) {
      if (node.pinned) continue;
      const dSq = node.rest.distanceToSquared(point);
      if (dSq >= influenceSq) continue;
      const weight = 1 - Math.sqrt(dSq / influenceSq);
      node.vel.addScaledVector(normal, strength * weight * 0.32);
    }
    this.activeTimer = Math.max(this.activeTimer, 1.8);
  }

  private resolveSoftGoalPanels(b: BallState, previousPos: THREE.Vector3, dt: number): boolean {
    const r = b.radius;
    const backZ = this.z0 + Math.sign(this.z0 || 1) * this.gd;
    const zSign = Math.sign(this.z0 || 1);
    let hit = false;

    const startDepth = (previousPos.z - backZ) * zSign;
    const endDepth = (b.pos.z - backZ) * zSign;
    const depthTravel = endDepth - startDepth;
    if (
      startDepth < r && endDepth >= -r && depthTravel > 1e-8 &&
      (endDepth >= startDepth || b.vel.z * zSign > 0)
    ) {
      const tHit = THREE.MathUtils.clamp((-r - startDepth) / depthTravel, 0, 1);
      const hitX = previousPos.x + (b.pos.x - previousPos.x) * tHit;
      const hitY = previousPos.y + (b.pos.y - previousPos.y) * tHit;
      if (Math.abs(hitX) <= this.gw + r && hitY >= -r && hitY <= this.gh + r) {
        const incoming = b.vel.z * zSign;
        if (incoming > 0) b.vel.z = -incoming * 0.14 * zSign;
        b.vel.x *= 0.86;
        b.vel.y *= 0.9;
        const contactZ = backZ - zSign * (r + 0.015);
        const remaining = dt * (1 - tHit);
        b.pos.set(hitX + b.vel.x * remaining, hitY + b.vel.y * remaining, contactZ + b.vel.z * remaining);
        _tmp.set(hitX, hitY, backZ);
        _norm.set(0, 0, -zSign);
        this.kickNearbyNodes(_tmp, _norm, Math.max(3, incoming * 0.5));
        hit = true;
      }
    }

    const depth = (b.pos.z - this.z0) * zSign;
    if (depth >= -r && depth <= this.gd + r && b.pos.y >= -r && b.pos.y <= this.gh + r) {
      // Sweep the ball against both side panels. The previous implementation always
      // snapped to the inside face, even for a ball approaching from outside, which
      // let it pass through the panel and appear on the other side of the goal.
      let sideHit: { side: number; targetSignedX: number; normalX: number; t: number } | null = null;
      for (const side of [-1, 1]) {
        const startSignedX = (previousPos.x - side * this.gw) * side;
        const endSignedX = (b.pos.x - side * this.gw) * side;
        let targetSignedX = 0;
        let normalX = 0;
        let t = 0;
        if (startSignedX <= -r && endSignedX > -r) {
          targetSignedX = -r;
          normalX = -side;
          t = THREE.MathUtils.clamp((-r - startSignedX) / (endSignedX - startSignedX || 1), 0, 1);
        } else if (startSignedX >= r && endSignedX < r) {
          targetSignedX = r;
          normalX = side;
          t = THREE.MathUtils.clamp((r - startSignedX) / (endSignedX - startSignedX || -1), 0, 1);
        } else if (startSignedX > -r && startSignedX < r) {
          targetSignedX = startSignedX <= 0 ? -r : r;
          normalX = startSignedX <= 0 ? -side : side;
          if (b.vel.x * normalX >= 0) continue;
        } else {
          continue;
        }
        const hitY = previousPos.y + (b.pos.y - previousPos.y) * t;
        const hitZ = previousPos.z + (b.pos.z - previousPos.z) * t;
        const hitDepth = (hitZ - this.z0) * zSign;
        if (hitY < -r || hitY > this.gh + r || hitDepth < -r || hitDepth > this.gd + r) continue;
        if (!sideHit || t < sideHit.t) sideHit = { side, targetSignedX, normalX, t };
      }
      if (sideHit) {
        const hitX = sideHit.side * this.gw + sideHit.side * sideHit.targetSignedX;
        const hitY = previousPos.y + (b.pos.y - previousPos.y) * sideHit.t;
        const hitZ = previousPos.z + (b.pos.z - previousPos.z) * sideHit.t;
        const incoming = b.vel.x * sideHit.normalX;
        if (incoming < 0) b.vel.x = -incoming * 0.14 * sideHit.normalX;
        b.vel.y *= 0.92;
        b.vel.z *= 0.88;
        const remaining = dt * (1 - sideHit.t);
        b.pos.set(hitX + b.vel.x * remaining, hitY + b.vel.y * remaining, hitZ + b.vel.z * remaining);
        _tmp.set(sideHit.side * this.gw, hitY, hitZ);
        _norm.set(-sideHit.side, 0, 0);
        this.kickNearbyNodes(_tmp, _norm, Math.max(2, Math.abs(incoming) * 0.4));
        hit = true;
      }
      if (b.pos.y >= this.gh - r) {
        const incoming = b.vel.y;
        b.pos.y = this.gh - r - 0.015;
        if (incoming > 0) b.vel.y = -incoming * 0.12;
        b.vel.x *= 0.92;
        b.vel.z *= 0.9;
        _tmp.set(b.pos.x, this.gh, b.pos.z);
        _norm.set(0, -1, 0);
        this.kickNearbyNodes(_tmp, _norm, Math.max(2, incoming * 0.35));
        hit = true;
      }
    }
    return hit;
  }

  private sync(): void {
    for (let i = 0; i < this.nodes.length; i++) {
      const p = this.nodes[i].pos;
      this.positions[i * 3] = p.x;
      this.positions[i * 3 + 1] = p.y;
      this.positions[i * 3 + 2] = p.z;
    }
    (this.cordGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (this.clothGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  }

  applyExplosionImpulse(origin: THREE.Vector3, str: number): void {
    this.activeTimer = 2.6;
    const maxRange = this.gh > 100 ? 120 : Infinity;
    const scaledStr = Math.min(130, str);
    const maxKick = 62;
    for (const n of this.nodes) {
      if (n.pinned) continue;
      if (maxRange < Infinity && Math.abs(n.pos.y - origin.y) > maxRange) continue;
      _tmp.subVectors(n.pos, origin);
      const d = Math.max(2.5, _tmp.length());
      if (d > 1e-4) _tmp.divideScalar(d);
      const kick = Math.min(maxKick, (scaledStr / (d * 0.35)) * (0.7 + Math.random() * 0.55));
      n.vel.addScaledVector(_tmp, kick);
    }
  }

  step(dt: number, ballOrBalls: BallState | readonly BallState[], cList: CarState[]): void {
    const balls = Array.isArray(ballOrBalls) ? ballOrBalls : [ballOrBalls];
    const ballPaths = balls.map((ball) => {
      const storedPrevious = this.lastBallPositions.get(ball);
      const previous = storedPrevious?.clone() ?? ball.pos.clone();
      const continuous = !storedPrevious || isContinuousBallSweep(previous, ball.pos, ball.vel, ball.radius, dt);
      if (!continuous) previous.copy(ball.pos);
      const panelHit = continuous && this.resolveSoftGoalPanels(ball, previous, dt);
      const pathX = ball.pos.x - previous.x;
      const pathY = ball.pos.y - previous.y;
      const pathZ = ball.pos.z - previous.z;
      const minX = Math.min(previous.x, ball.pos.x) - ball.radius;
      const maxX = Math.max(previous.x, ball.pos.x) + ball.radius;
      const minY = Math.min(previous.y, ball.pos.y) - ball.radius;
      const minZ = Math.min(previous.z, ball.pos.z) - ball.radius;
      const maxZ = Math.max(previous.z, ball.pos.z) + ball.radius;
      const netMinZ = Math.min(this.z0, this.z0 + Math.sign(this.z0 || 1) * this.gd) - 5;
      const netMaxZ = Math.max(this.z0, this.z0 + Math.sign(this.z0 || 1) * this.gd) + 5;
      const near = continuous && (panelHit ||
        maxZ >= netMinZ && minZ <= netMaxZ &&
        minX <= this.gw + 4 && maxX >= -this.gw - 4 && minY <= this.gh + 4);
      return { ball, previous, end: ball.pos.clone(), panelHit, near, pathX, pathY, pathZ,
        pathLenSq: pathX * pathX + pathY * pathY + pathZ * pathZ,
        pathMinY: Math.min(previous.y, ball.pos.y) - ball.radius - 1.5,
        pathMaxY: Math.max(previous.y, ball.pos.y) + ball.radius + 1.5 };
    });
    const ballNear = ballPaths.some((path) => path.near);
    const nearCars = this.nearCarsBuf;
    nearCars.length = 0;
    const carStep = cList.length > 20000 ? 12 : cList.length > 4000 ? 4 : cList.length > 1500 ? 2 : 1;
    const startIdx = carStep > 1 ? (this.scanOffset = (this.scanOffset + 1) % carStep) : 0;
    for (let c = startIdx; c < cList.length; c += carStep) {
      const cp = cList[c].pos;
      if (
        Math.abs(cp.z - this.z0) <= this.gd + 4 &&
        Math.abs(cp.x) <= this.gw + 4 &&
        cp.y <= this.gh + 4
      ) {
        nearCars.push(cp);
      }
    }
    const anyCarNear = nearCars.length > 0;

    if (ballNear || anyCarNear) {
      this.activeTimer = 1.8;
    } else if (this.activeTimer > 0) {
      this.activeTimer = Math.max(0, this.activeTimer - dt);
      if (this.activeTimer === 0) {
        this.reset();
        return;
      }
    } else {
      for (const path of ballPaths) this.lastBallPositions.set(path.ball, path.ball.pos.clone());
      return;
    }

    const maxStretch = Math.min(Math.max(this.gd * 0.9, 10), 18);
    const maxStretchSq = maxStretch * maxStretch;
    const ballsHitNet = new Set<BallState>();
    for (const path of ballPaths) if (path.panelHit) ballsHitNet.add(path.ball);
    const sdt = dt / 2;
    for (let s = 0; s < 2; s++) {
      for (let i = 0; i < this.springs.length; i++) {
        const sp = this.springs[i];
        const na = this.nodes[sp.a];
        const nb = this.nodes[sp.b];
        _delta.subVectors(nb.pos, na.pos);
        const d = _delta.length();
        if (d < 1e-5) continue;
        _delta.multiplyScalar((((d - sp.restLen) * sp.stiffness) / d) * sdt);
        if (!na.pinned) na.vel.add(_delta);
        if (!nb.pinned) nb.vel.sub(_delta);
      }

      for (let i = 0; i < this.nodes.length; i++) {
        const n = this.nodes[i];
        if (n.pinned) continue;
        if (!Number.isFinite(n.pos.x) || !Number.isFinite(n.vel.x)) {
          n.pos.copy(n.rest);
          n.vel.set(0, 0, 0);
          continue;
        }
        n.vel.y -= 7 * sdt;
        n.vel.x += (n.rest.x - n.pos.x) * 14 * sdt;
        n.vel.y += (n.rest.y - n.pos.y) * 14 * sdt;
        n.vel.z += (n.rest.z - n.pos.z) * 14 * sdt;
        n.vel.multiplyScalar(Math.exp(-3.4 * sdt));
        if (n.vel.lengthSq() > 7225) n.vel.setLength(85);
        n.pos.addScaledVector(n.vel, sdt);
        _delta.subVectors(n.pos, n.rest);
        if (_delta.lengthSq() > maxStretchSq) {
          _delta.setLength(maxStretch);
          n.pos.copy(n.rest).add(_delta);
        }
        if (n.pos.y < 0.05) {
          n.pos.y = 0.05;
          n.vel.y = Math.max(0, n.vel.y);
        }

        if (ballNear && s === 1) {
          for (const path of ballPaths) {
            const ball = path.ball;
            if (ballsHitNet.has(ball) || !path.near || n.pos.y < path.pathMinY || n.pos.y > path.pathMaxY) continue;
            const minR = ball.radius + 0.55;
            const t = path.pathLenSq > 1e-8
              ? THREE.MathUtils.clamp(
                  ((n.pos.x - path.previous.x) * path.pathX + (n.pos.y - path.previous.y) * path.pathY + (n.pos.z - path.previous.z) * path.pathZ) / path.pathLenSq,
                  0, 1,
                )
              : 1;
            const qx = path.previous.x + path.pathX * t;
            const qy = path.previous.y + path.pathY * t;
            const qz = path.previous.z + path.pathZ * t;
            _delta.set(qx - n.pos.x, qy - n.pos.y, qz - n.pos.z);
            const dSq = _delta.lengthSq();
            if (dSq >= minR * minR) continue;

            const d = Math.sqrt(dSq);
            if (d > 1e-4) _norm.copy(_delta).multiplyScalar(1 / d);
            else if (ball.vel.lengthSq() > 1e-6) _norm.copy(ball.vel).negate().normalize();
            else _norm.set(0, 0, this.z0 >= 0 ? -1 : 1);
            const halfChord = path.pathLenSq > 1e-8
              ? Math.sqrt(Math.max(0, minR * minR - dSq) / path.pathLenSq)
              : 0;
            const hitT = THREE.MathUtils.clamp(t - halfChord, 0, 1);
            const hitX = path.previous.x + path.pathX * hitT;
            const hitY = path.previous.y + path.pathY * hitT;
            const hitZ = path.previous.z + path.pathZ * hitT;
            const pen = minR - d;
            n.pos.addScaledVector(_norm, pen * 0.58);

            const relX = ball.vel.x - n.vel.x;
            const relY = ball.vel.y - n.vel.y;
            const relZ = ball.vel.z - n.vel.z;
            const relNormal = relX * _norm.x + relY * _norm.y + relZ * _norm.z;
            if (relNormal < 0) {
              const impulse = -relNormal * 1.12;
              ball.vel.addScaledVector(_norm, impulse * 0.82);
              n.vel.addScaledVector(_norm, -impulse * 0.24);
              const tangentX = relX - _norm.x * relNormal;
              const tangentY = relY - _norm.y * relNormal;
              const tangentZ = relZ - _norm.z * relNormal;
              ball.vel.x -= tangentX * 0.22;
              ball.vel.y -= tangentY * 0.22;
              ball.vel.z -= tangentZ * 0.22;
              const remaining = dt * (1 - hitT);
              ball.pos.set(
                hitX + _norm.x * (minR + 0.015) + ball.vel.x * remaining,
                hitY + _norm.y * (minR + 0.015) + ball.vel.y * remaining,
                hitZ + _norm.z * (minR + 0.015) + ball.vel.z * remaining,
              );
            }
            ballsHitNet.add(ball);
          }
        }

        if (anyCarNear) {
          for (let c = 0; c < nearCars.length; c++) {
            const cp = nearCars[c];
            if (Math.abs(n.pos.y - cp.y) > 3.5) continue;
            _delta.subVectors(n.pos, cp);
            const cd = _delta.length();
            if (cd < 2.8 && cd > 1e-4) {
              const cn = _norm.copy(_delta).multiplyScalar(1 / cd);
              const cpPen = 2.8 - cd;
              n.pos.addScaledVector(cn, cpPen * 0.8);
              n.vel.addScaledVector(cn, cpPen * 22);
            }
          }
        }
      }
    }
    this.sync();
    for (const path of ballPaths) this.lastBallPositions.set(path.ball, path.ball.pos.clone());
  }
}

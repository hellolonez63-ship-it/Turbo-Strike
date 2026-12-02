import * as THREE from 'three';
import { TOWER_FLOORS, type BallState, type CarState } from './types';
import { isContinuousBallSweep } from './netCollision';

export interface HoopNetConfig {
  rimR: number;
  rimZAbs: number;
  rimYBase: number;
  stepY: number;
  count: number;
  isTower: boolean;
  netH: number;
}

interface HoopConstraint {
  a: number;
  b: number;
  restLen: number;
  stiffness: number;
}

interface HoopUnit {
  zRim: number;
  rimY: number;
  rimR: number;
  netH: number;
  cols: number;
  rows: number;
  nodeCount: number;
  vertOffset: number;
  pos: Float32Array;
  prevPos: Float32Array;
  rest: Float32Array;
  vel: Float32Array;
  pinned: Uint8Array;
  constraints: HoopConstraint[];
  activeTimer: number;
  dirty: boolean;
}

const _delta = new THREE.Vector3();
const _ballNormal = new THREE.Vector3();

export class HoopsNetSystem {
  private scene: THREE.Scene;
  private config: HoopNetConfig;
  private hoops: HoopUnit[] = [];
  private positions: Float32Array;
  private cordGeo: THREE.BufferGeometry;
  private clothGeo: THREE.BufferGeometry;
  private cordMat: THREE.LineBasicMaterial;
  private clothMat: THREE.MeshBasicMaterial;
  private cordMesh: THREE.LineSegments;
  private clothMesh: THREE.Mesh;
  private nearCarsBuf: THREE.Vector3[] = [];
  private scanOffset = 0;
  private breezePhase = 0;
  private lastBallPositions = new Map<BallState, THREE.Vector3>();

  constructor(
    scene: THREE.Scene,
    config: HoopNetConfig,
    netTex: THREE.Texture,
    getFloorHex?: (floorIndexZeroBased: number) => number,
  ) {
    this.scene = scene;
    this.config = config;

    const cols = config.isTower ? 14 : 20;
    const rows = config.isTower ? 5 : 7;
    const nodeCount = cols * (rows + 1);
    const vertStride = (cols + 1) * (rows + 1);
    const totalHoops = config.count * 2;
    const totalVerts = totalHoops * vertStride;

    this.positions = new Float32Array(totalVerts * 3);
    const colors = new Float32Array(totalVerts * 3);
    const uvs = new Float32Array(totalVerts * 2);
    const lineIndices: number[] = [];
    const triIndices: number[] = [];

    const cTmp = new THREE.Color();
    const ends: readonly (-1 | 1)[] = [-1, 1];
    let hoopIdx = 0;

    for (let e = 0; e < ends.length; e++) {
      const zSign = ends[e];
      const zRim = zSign * config.rimZAbs;

      for (let f = 0; f < config.count; f++) {
        const rimY = config.rimYBase + f * config.stepY;
        const vertOffset = hoopIdx * vertStride;
        const pos = new Float32Array(nodeCount * 3);
        const prevPos = new Float32Array(nodeCount * 3);
        const rest = new Float32Array(nodeCount * 3);
        const vel = new Float32Array(nodeCount * 3);
        const pinned = new Uint8Array(nodeCount);
        const constraints: HoopConstraint[] = [];

        if (config.isTower && f === TOWER_FLOORS - 1) {
          cTmp.setHex(0xfff3a1);
        } else if (config.isTower && getFloorHex) {
          cTmp.setHex(getFloorHex(f)).lerp(new THREE.Color(0xffffff), 0.72);
        } else {
          cTmp.setHex(0xf8fafc);
        }

        // Initialize rest cylinder with realistic basketball hourglass net taper
        for (let v = 0; v <= rows; v++) {
          const t = v / rows;
          const r = config.rimR * (0.95 * (1 - t) + 0.54 * t - 0.1 * Math.sin(t * Math.PI));
          const y = rimY - 0.1 - t * config.netH;

          for (let u = 0; u < cols; u++) {
            const angle = (u / cols) * Math.PI * 2;
            const x = Math.cos(angle) * r;
            const z = zRim + Math.sin(angle) * r;
            const nIdx = v * cols + u;
            const o = nIdx * 3;
            rest[o] = pos[o] = prevPos[o] = x;
            rest[o + 1] = pos[o + 1] = prevPos[o + 1] = y;
            rest[o + 2] = pos[o + 2] = prevPos[o + 2] = z;
            pinned[nIdx] = v === 0 ? 1 : 0;
          }
        }

        // Fill UVs & Colors for seamless (cols + 1) rendering grid
        for (let v = 0; v <= rows; v++) {
          const tv = 1 - v / rows;
          for (let u = 0; u <= cols; u++) {
            const gIdx = vertOffset + v * (cols + 1) + u;
            uvs[gIdx * 2] = u / cols;
            uvs[gIdx * 2 + 1] = tv;
            colors[gIdx * 3] = cTmp.r;
            colors[gIdx * 3 + 1] = cTmp.g;
            colors[gIdx * 3 + 2] = cTmp.b;
          }
        }

        const addConstraint = (a: number, b: number, stiffness: number) => {
          const ao = a * 3;
          const bo = b * 3;
          const dx = rest[bo] - rest[ao];
          const dy = rest[bo + 1] - rest[ao + 1];
          const dz = rest[bo + 2] - rest[ao + 2];
          const restLen = Math.hypot(dx, dy, dz);
          if (restLen > 1e-5) {
            constraints.push({ a, b, restLen, stiffness });
          }
        };

        // Constraints & diamond-twine visual indices
        for (let v = 0; v <= rows; v++) {
          for (let u = 0; u < cols; u++) {
            const uNext = (u + 1) % cols;
            const na = v * cols + u;
            const nb = v * cols + uNext;

            // Horizontal ring constraint (supple horizontally so ball stretches the opening when swishing)
            if (v > 0) {
              addConstraint(na, nb, v === rows ? 0.52 : 0.62);
            }

            // Visual rim collar and bottom hem ring
            const va = vertOffset + v * (cols + 1) + u;
            const vb = vertOffset + v * (cols + 1) + (u + 1);
            if (v === 0 || v === rows) {
              lineIndices.push(va, vb);
            }

            if (v < rows) {
              const nc = (v + 1) * cols + uNext;
              const nd = (v + 1) * cols + u;

              // Strong vertical twine constraint + diagonal diamond shear constraints
              addConstraint(na, nd, 0.94);
              addConstraint(na, nc, 0.68);
              addConstraint(nb, nd, 0.68);

              // Skip-row bend constraint for natural nylon drape
              if (v + 2 <= rows) {
                const ne = (v + 2) * cols + u;
                addConstraint(na, ne, 0.35);
              }

              const vc = vertOffset + (v + 1) * (cols + 1) + (u + 1);
              const vd = vertOffset + (v + 1) * (cols + 1) + u;

              // Braided diamond cords + cloth quad triangles
              lineIndices.push(va, vc, vb, vd);
              triIndices.push(va, vb, vc, va, vc, vd);
            }
          }
        }

        const unit: HoopUnit = {
          zRim,
          rimY,
          rimR: config.rimR,
          netH: config.netH,
          cols,
          rows,
          nodeCount,
          vertOffset,
          pos,
          prevPos,
          rest,
          vel,
          pinned,
          constraints,
          activeTimer: 0,
          dirty: true,
        };
        this.writeUnitPositions(unit);
        unit.dirty = false;
        this.hoops.push(unit);
        hoopIdx++;
      }
    }

    this.cordGeo = new THREE.BufferGeometry();
    this.cordGeo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.cordGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.cordGeo.setIndex(lineIndices);

    this.clothGeo = new THREE.BufferGeometry();
    this.clothGeo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.clothGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    this.clothGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.clothGeo.setIndex(triIndices);

    this.cordMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    this.clothMat = new THREE.MeshBasicMaterial({
      map: netTex,
      color: 0xffffff,
      vertexColors: true,
      transparent: true,
      opacity: 0.42,
      alphaTest: 0.04,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    this.cordMesh = new THREE.LineSegments(this.cordGeo, this.cordMat);
    this.clothMesh = new THREE.Mesh(this.clothGeo, this.clothMat);
    this.cordMesh.frustumCulled = false;
    this.clothMesh.frustumCulled = false;
    this.clothMesh.renderOrder = 2;
    this.cordMesh.renderOrder = 3;

    this.scene.add(this.clothMesh, this.cordMesh);
  }

  private writeUnitPositions(unit: HoopUnit): void {
    const { cols, rows, pos, vertOffset } = unit;
    for (let v = 0; v <= rows; v++) {
      for (let u = 0; u < cols; u++) {
        const s = (v * cols + u) * 3;
        const d = (vertOffset + v * (cols + 1) + u) * 3;
        this.positions[d] = pos[s];
        this.positions[d + 1] = pos[s + 1];
        this.positions[d + 2] = pos[s + 2];
      }
      // Seam column u = cols mirrors u = 0
      const s0 = v * cols * 3;
      const dSeam = (vertOffset + v * (cols + 1) + cols) * 3;
      this.positions[dSeam] = pos[s0];
      this.positions[dSeam + 1] = pos[s0 + 1];
      this.positions[dSeam + 2] = pos[s0 + 2];
    }
  }

  dispose(): void {
    this.scene.remove(this.clothMesh, this.cordMesh);
    this.cordGeo.dispose();
    this.clothGeo.dispose();
    this.cordMat.dispose();
    this.clothMat.map?.dispose();
    this.clothMat.dispose();
    this.hoops.length = 0;
  }

  reset(): void {
    this.lastBallPositions.clear();
    let changed = false;
    for (let i = 0; i < this.hoops.length; i++) {
      const h = this.hoops[i];
      if (h.activeTimer > 0 || h.dirty) {
        h.pos.set(h.rest);
        h.prevPos.set(h.rest);
        h.vel.fill(0);
        h.activeTimer = 0;
        this.writeUnitPositions(h);
        h.dirty = false;
        changed = true;
      }
    }
    if (changed) {
      (this.cordGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (this.clothGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }
  }

  applyExplosionImpulse(origin: THREE.Vector3, str: number): void {
    const maxDistY = this.config.isTower ? 115 : Infinity;
    const maxDistZ = this.config.isTower ? 110 : 120;
    const maxKick = 68;
    const scaledStr = Math.min(130, str);

    for (let hIdx = 0; hIdx < this.hoops.length; hIdx++) {
      const h = this.hoops[hIdx];
      if (Math.abs(h.rimY - origin.y) > maxDistY) continue;
      if (Math.abs(h.zRim - origin.z) > maxDistZ) continue;
      h.activeTimer = 2.8;

      const { nodeCount, pos, vel, pinned } = h;
      for (let i = 0; i < nodeCount; i++) {
        if (pinned[i]) continue;
        const o = i * 3;
        let dx = pos[o] - origin.x;
        let dy = pos[o + 1] - origin.y;
        let dz = pos[o + 2] - origin.z;
        const d = Math.max(2.5, Math.hypot(dx, dy, dz));
        dx /= d;
        dy /= d;
        dz /= d;
        const kick = Math.min(maxKick, (scaledStr / (d * 0.35)) * (0.7 + Math.random() * 0.55));
        vel[o] += dx * kick;
        vel[o + 1] += dy * kick + kick * 0.25;
        vel[o + 2] += dz * kick;
      }
    }
  }

  step(dt: number, ballOrBalls: BallState | readonly BallState[], cList: CarState[]): void {
    if (dt <= 0 || this.hoops.length === 0) return;
    const balls = Array.isArray(ballOrBalls) ? ballOrBalls : [ballOrBalls];
    const ballPaths = balls.map((ball) => {
      const storedPrevious = this.lastBallPositions.get(ball);
      const previous = storedPrevious?.clone() ?? ball.pos.clone();
      const continuous = !storedPrevious || isContinuousBallSweep(previous, ball.pos, ball.vel, ball.radius, dt);
      if (!continuous) previous.copy(ball.pos);
      const pathX = ball.pos.x - previous.x;
      const pathY = ball.pos.y - previous.y;
      const pathZ = ball.pos.z - previous.z;
      return {
        ball, previous, end: ball.pos.clone(), continuous, pathX, pathY, pathZ,
        pathLenSq: pathX * pathX + pathY * pathY + pathZ * pathZ,
        pathMinX: Math.min(ball.pos.x, previous.x) - ball.radius,
        pathMaxX: Math.max(ball.pos.x, previous.x) + ball.radius,
        pathMinY: Math.min(ball.pos.y, previous.y) - ball.radius,
        pathMaxY: Math.max(ball.pos.y, previous.y) + ball.radius,
        pathMinZ: Math.min(ball.pos.z, previous.z) - ball.radius,
        pathMaxZ: Math.max(ball.pos.z, previous.z) + ball.radius,
      };
    });
    this.breezePhase += dt * 1.9;

    // Gather nearby cars once (staggered on huge car counts for O(1) cost)
    const nearCars = this.nearCarsBuf;
    nearCars.length = 0;
    const carStep = cList.length > 20000 ? 14 : cList.length > 4000 ? 4 : cList.length > 1500 ? 2 : 1;
    const startIdx = carStep > 1 ? (this.scanOffset = (this.scanOffset + 1) % carStep) : 0;
    const minAbsZ = this.config.rimZAbs - this.config.rimR - 7;
    const minCarY = Math.max(0, this.config.rimYBase - this.config.netH - 4);
    for (let c = startIdx; c < cList.length; c += carStep) {
      const cp = cList[c].pos;
      if (Math.abs(cp.z) >= minAbsZ && cp.y >= minCarY && Math.abs(cp.x) <= this.config.rimR + 6) {
        nearCars.push(cp);
      }
    }

    const maxStretch = this.config.netH * 1.45;
    const maxStretchSq = maxStretch * maxStretch;
    const sdt = dt * 0.5;
    const damp = Math.exp(-3.1 * sdt);
    const invSdt = 1 / Math.max(1e-4, sdt);
    let anyGpuDirty = false;

    // Track cloth response per ball; one ball's path must never become another's sweep.
    const ballsInNet = new Set<BallState>();

    for (let hIdx = 0; hIdx < this.hoops.length; hIdx++) {
      const h = this.hoops[hIdx];
      const pathsForHoop = ballPaths.filter((path) =>
        path.continuous &&
        path.pathMinZ <= h.zRim + h.rimR + 4.5 &&
        path.pathMaxZ >= h.zRim - h.rimR - 4.5 &&
        path.pathMinX <= h.rimR + 4.5 &&
        path.pathMaxX >= -h.rimR - 4.5 &&
        path.pathMinY <= h.rimY + 3.5 &&
        path.pathMaxY >= h.rimY - h.netH - 4.0,
      );
      const ballNear = pathsForHoop.length > 0;

      let hoopCarNear = false;
      for (let c = 0; c < nearCars.length; c++) {
        const cp = nearCars[c];
        if (
          Math.abs(cp.z - h.zRim) <= h.rimR + 4.5 &&
          Math.abs(cp.x) <= h.rimR + 4.5 &&
          cp.y <= h.rimY + 3.5 &&
          cp.y >= h.rimY - h.netH - 4.0
        ) {
          hoopCarNear = true;
          break;
        }
      }

      if (ballNear || hoopCarNear) {
        h.activeTimer = 2.6;
      } else if (!this.config.isTower) {
        // Standard 2-hoop arena gets a continuous subtle cloth breeze so nets feel alive
        h.activeTimer = Math.max(h.activeTimer, 0.25);
      } else if (h.activeTimer > 0) {
        h.activeTimer = Math.max(0, h.activeTimer - dt);
        if (h.activeTimer === 0) {
          h.pos.set(h.rest);
          h.prevPos.set(h.rest);
          h.vel.fill(0);
          this.writeUnitPositions(h);
          h.dirty = false;
          anyGpuDirty = true;
          continue;
        }
      } else {
        continue;
      }

      const { nodeCount, pos, prevPos, rest, vel, pinned, constraints } = h;
      const bPhase = this.breezePhase + hIdx * 1.7;

      for (let sub = 0; sub < 2; sub++) {
        // 1. Predict velocities & positions
        for (let i = 0; i < nodeCount; i++) {
          if (pinned[i]) continue;
          const o = i * 3;
          let vx = vel[o];
          let vy = vel[o + 1];
          let vz = vel[o + 2];

          const px = pos[o];
          const py = pos[o + 1];
          const pz = pos[o + 2];

          // Gravity + subtle gentle rest-shape air resistance + subtle cloth flutter
          vy -= 18 * sdt;
          vx += (rest[o] - px) * 7.5 * sdt;
          vy += (rest[o + 1] - py) * 6.0 * sdt;
          vz += (rest[o + 2] - pz) * 7.5 * sdt;

          if (!this.config.isTower) {
            const wave = Math.sin(bPhase + px * 0.35 + py * 0.45) * 2.2;
            vx += wave * sdt;
            vz += Math.cos(bPhase * 0.85 + pz * 0.35) * 1.8 * sdt;
          }

          vx *= damp;
          vy *= damp;
          vz *= damp;

          const spdSq = vx * vx + vy * vy + vz * vz;
          if (spdSq > 12100) {
            const s = 110 / Math.sqrt(spdSq);
            vx *= s;
            vy *= s;
            vz *= s;
          }

          prevPos[o] = px;
          prevPos[o + 1] = py;
          prevPos[o + 2] = pz;

          pos[o] = px + vx * sdt;
          pos[o + 1] = py + vy * sdt;
          pos[o + 2] = pz + vz * sdt;
        }

        // 2. Swept ball-cloth contact: resolve both the ball and deformable net.
        if (ballNear && sub === 1) {
          for (const path of pathsForHoop) {
            const ball = path.ball;
            if (ballsInNet.has(ball)) continue;
            const ballColR = ball.radius + 0.55;
            const ballColRSq = ballColR * ballColR;
            for (let i = 0; i < nodeCount; i++) {
              if (pinned[i]) continue;
              const o = i * 3;
              const t = path.pathLenSq > 1e-8
                ? THREE.MathUtils.clamp(
                    ((pos[o] - path.previous.x) * path.pathX + (pos[o + 1] - path.previous.y) * path.pathY + (pos[o + 2] - path.previous.z) * path.pathZ) / path.pathLenSq,
                    0, 1,
                  )
                : 1;
              const qx = path.previous.x + path.pathX * t;
              const qy = path.previous.y + path.pathY * t;
              const qz = path.previous.z + path.pathZ * t;
              _delta.set(qx - pos[o], qy - pos[o + 1], qz - pos[o + 2]);
              const dSq = _delta.lengthSq();
              if (dSq >= ballColRSq) continue;

              const d = Math.sqrt(dSq);
              if (d > 1e-5) _ballNormal.copy(_delta).multiplyScalar(1 / d);
              else if (ball.vel.lengthSq() > 1e-6) _ballNormal.copy(ball.vel).negate().normalize();
              else _ballNormal.set(0, 1, 0);
              const halfChord = path.pathLenSq > 1e-8
                ? Math.sqrt(Math.max(0, ballColRSq - dSq) / path.pathLenSq)
                : 0;
              const hitT = THREE.MathUtils.clamp(t - halfChord, 0, 1);
              const hitX = path.previous.x + path.pathX * hitT;
              const hitY = path.previous.y + path.pathY * hitT;
              const hitZ = path.previous.z + path.pathZ * hitT;
              const pen = ballColR - d;
              pos[o] -= _ballNormal.x * pen * 0.72;
              pos[o + 1] -= _ballNormal.y * pen * 0.72;
              pos[o + 2] -= _ballNormal.z * pen * 0.72;
              pos[o] += ball.vel.x * sdt * 0.18;
              pos[o + 1] += ball.vel.y * sdt * 0.16;
              pos[o + 2] += ball.vel.z * sdt * 0.18;

              const relX = ball.vel.x - vel[o];
              const relY = ball.vel.y - vel[o + 1];
              const relZ = ball.vel.z - vel[o + 2];
              const relNormal = relX * _ballNormal.x + relY * _ballNormal.y + relZ * _ballNormal.z;
              if (relNormal < 0) {
                const impulse = -relNormal * 1.12;
                ball.vel.addScaledVector(_ballNormal, impulse * 0.78);
                vel[o] -= _ballNormal.x * impulse * 0.26;
                vel[o + 1] -= _ballNormal.y * impulse * 0.26;
                vel[o + 2] -= _ballNormal.z * impulse * 0.26;
                const tangentX = relX - _ballNormal.x * relNormal;
                const tangentY = relY - _ballNormal.y * relNormal;
                const tangentZ = relZ - _ballNormal.z * relNormal;
                ball.vel.x -= tangentX * 0.24;
                ball.vel.y -= tangentY * 0.24;
                ball.vel.z -= tangentZ * 0.24;
                // Resolve at first contact and carry the rebound through the remaining
                // frame, rather than snapping a fast ball back to its closest point.
                const remaining = dt * (1 - hitT);
                const minY = Math.min(path.previous.y, path.end.y) - 0.35;
                const maxY = Math.max(path.previous.y, path.end.y) + 0.35;
                ball.pos.set(
                  hitX + _ballNormal.x * (ballColR + 0.015) + ball.vel.x * remaining,
                  THREE.MathUtils.clamp(
                    hitY + _ballNormal.y * (ballColR + 0.015) + ball.vel.y * remaining,
                    minY,
                    maxY,
                  ),
                  hitZ + _ballNormal.z * (ballColR + 0.015) + ball.vel.z * remaining,
                );
              }
              ballsInNet.add(ball);
            }
          }
        }

        // 3. Car-cloth interaction
        if (hoopCarNear) {
          const carColR = 2.7;
          const carColRSq = carColR * carColR;
          for (let c = 0; c < nearCars.length; c++) {
            const cp = nearCars[c];
            if (cp.y > h.rimY + 3.5 || cp.y < h.rimY - h.netH - 4.0) continue;
            for (let i = 0; i < nodeCount; i++) {
              if (pinned[i]) continue;
              const o = i * 3;
              const dx = pos[o] - cp.x;
              const dy = pos[o + 1] - cp.y;
              const dz = pos[o + 2] - cp.z;
              const dSq = dx * dx + dy * dy + dz * dz;
              if (dSq < carColRSq && dSq > 1e-6) {
                const d = Math.sqrt(dSq);
                const pen = (carColR - d) / d;
                pos[o] += dx * pen * 0.85;
                pos[o + 1] += dy * pen * 0.85;
                pos[o + 2] += dz * pen * 0.85;
              }
            }
          }
        }

        // 4. XPBD / Position-based distance constraints (3 Gauss-Seidel passes = zero stretch blowup)
        const cLen = constraints.length;
        for (let iter = 0; iter < 3; iter++) {
          for (let c = 0; c < cLen; c++) {
            const con = constraints[c];
            const aPin = pinned[con.a];
            const bPin = pinned[con.b];
            if (aPin && bPin) continue;

            const ao = con.a * 3;
            const bo = con.b * 3;
            _delta.set(pos[bo] - pos[ao], pos[bo + 1] - pos[ao + 1], pos[bo + 2] - pos[ao + 2]);
            const d = _delta.length();
            if (d < 1e-5) continue;

            const diff = ((d - con.restLen) / d) * con.stiffness;
            if (aPin) {
              pos[bo] -= _delta.x * diff;
              pos[bo + 1] -= _delta.y * diff;
              pos[bo + 2] -= _delta.z * diff;
            } else if (bPin) {
              pos[ao] += _delta.x * diff;
              pos[ao + 1] += _delta.y * diff;
              pos[ao + 2] += _delta.z * diff;
            } else {
              const halfDiff = diff * 0.5;
              pos[ao] += _delta.x * halfDiff;
              pos[ao + 1] += _delta.y * halfDiff;
              pos[ao + 2] += _delta.z * halfDiff;
              pos[bo] -= _delta.x * halfDiff;
              pos[bo + 1] -= _delta.y * halfDiff;
              pos[bo + 2] -= _delta.z * halfDiff;
            }
          }
        }

        // 5. Safety tether + derive post-constraint velocities
        for (let i = 0; i < nodeCount; i++) {
          if (pinned[i]) continue;
          const o = i * 3;
          let px = pos[o];
          let py = pos[o + 1];
          let pz = pos[o + 2];

          if (!Number.isFinite(px) || !Number.isFinite(py) || !Number.isFinite(pz)) {
            px = pos[o] = prevPos[o] = rest[o];
            py = pos[o + 1] = prevPos[o + 1] = rest[o + 1];
            pz = pos[o + 2] = prevPos[o + 2] = rest[o + 2];
            vel[o] = vel[o + 1] = vel[o + 2] = 0;
            continue;
          }

          const rx = px - rest[o];
          const ry = py - rest[o + 1];
          const rz = pz - rest[o + 2];
          const rSq = rx * rx + ry * ry + rz * rz;
          if (rSq > maxStretchSq) {
            const scale = maxStretch / Math.sqrt(rSq);
            px = pos[o] = rest[o] + rx * scale;
            py = pos[o + 1] = rest[o + 1] + ry * scale;
            pz = pos[o + 2] = rest[o + 2] + rz * scale;
          }

          if (py < 0.08) py = pos[o + 1] = 0.08;

          let nvx = (px - prevPos[o]) * invSdt;
          let nvy = (py - prevPos[o + 1]) * invSdt;
          let nvz = (pz - prevPos[o + 2]) * invSdt;
          const nSpdSq = nvx * nvx + nvy * nvy + nvz * nvz;
          if (nSpdSq > 12100) {
            const s = 110 / Math.sqrt(nSpdSq);
            nvx *= s;
            nvy *= s;
            nvz *= s;
          }
          vel[o] = nvx;
          vel[o + 1] = nvy;
          vel[o + 2] = nvz;
        }
      }

      this.writeUnitPositions(h);
      h.dirty = true;
      anyGpuDirty = true;
    }

    if (ballsInNet.size) {
      // Twine absorbs some tangential and vertical speed while spring impulse carries through.
      const dragXZ = Math.exp(-2.1 * dt);
      for (const ball of ballsInNet) {
        ball.vel.x *= dragXZ;
        ball.vel.z *= dragXZ;
        ball.vel.y *= Math.exp(-0.55 * dt);
      }
    }

    if (anyGpuDirty) {
      (this.cordGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (this.clothGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }
    for (const path of ballPaths) this.lastBallPositions.set(path.ball, path.ball.pos.clone());
  }
}

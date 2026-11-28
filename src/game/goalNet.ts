import * as THREE from 'three';
import type { ArenaDimensions, BallState, CarState } from './types';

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
    for (const n of this.nodes) {
      n.pos.copy(n.rest);
      n.vel.set(0, 0, 0);
    }
    this.sync();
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

  step(dt: number, b: BallState, cList: CarState[]): void {
    const ballNear =
      Math.abs(b.pos.z - this.z0) <= this.gd + b.radius + 5 &&
      Math.abs(b.pos.x) <= this.gw + b.radius + 4 &&
      b.pos.y <= this.gh + b.radius + 4;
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
      return;
    }

    const maxStretch = Math.min(Math.max(this.gd * 0.9, 10), 18);
    const maxStretchSq = maxStretch * maxStretch;
    const minR = b.radius + 0.35;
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

        if (ballNear && Math.abs(n.pos.y - b.pos.y) < minR + 1.5) {
          _delta.subVectors(n.pos, b.pos);
          const d = _delta.length();
          if (d < minR && d > 1e-4) {
            const norm = _norm.copy(_delta).multiplyScalar(1 / d);
            const pen = minR - d;
            n.pos.addScaledVector(norm, pen * 0.9);
            n.vel.addScaledVector(norm, pen * 34);
            const rvn = b.vel.dot(norm);
            if (rvn > 0) b.vel.addScaledVector(norm, -rvn * 0.22);
            b.vel.addScaledVector(norm, -pen * 5.2);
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
  }
}

import * as THREE from 'three';
import { baseballFieldX, TENNIS_HALF_L, TENNIS_HALF_W, TENNIS_NET_HEIGHT, type BatSportMode } from './batSports';
import { SPORTS_COLORS } from './sportsCompetition';

export class BatSportsWorld {
  readonly group = new THREE.Group();
  readonly halfW: number;
  readonly halfL = 86;
  readonly height = 95;
  private disposed = false;
  constructor(readonly mode: BatSportMode) {
    this.halfW = mode === 'car_tennis' ? 48 : 1090;
    const mats = {
      grass: new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.9 }),
      clay: new THREE.MeshStandardMaterial({ color: 0xa85a32, roughness: 0.95 }),
      court: new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.85 }),
      white: new THREE.MeshBasicMaterial({ color: 0xf1f5f9 }),
      dark: new THREE.MeshStandardMaterial({ color: 0x172033 }),
      wire: new THREE.LineBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.5 }),
    };
    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    const box = (g: THREE.Group, x: number, y: number, z: number, w: number, h: number, d: number, mat: THREE.Material) => {
      const mesh = new THREE.Mesh(boxGeo, mat); mesh.position.set(x, y, z); mesh.scale.set(w, h, d); mesh.receiveShadow = true; g.add(mesh); return mesh;
    };
    const stripe = (g: THREE.Group, a: THREE.Vector3, b: THREE.Vector3) => {
      const mesh = new THREE.Mesh(boxGeo, mats.white); mesh.position.copy(a).add(b).multiplyScalar(0.5);
      mesh.scale.set(0.25, 0.06, a.distanceTo(b)); mesh.lookAt(b.x, mesh.position.y, b.z); g.add(mesh);
    };
    if (mode === 'car_tennis') {
      this.group.name = 'ONE-SHARED-TENNIS-COURT';
      box(this.group, 0, -0.8, 0, 100, 1.2, 176, mats.grass);
      box(this.group, 0, -0.05, 0, TENNIS_HALF_W * 2, 0.08, TENNIS_HALF_L * 2, mats.court);
      for (const x of [-TENNIS_HALF_W, TENNIS_HALF_W, -28, 28]) box(this.group, x, 0.04, 0, 0.25, 0.08, 128, mats.white);
      for (const z of [-64, -28, 28, 64]) box(this.group, 0, 0.06, z, 76, 0.08, 0.25, mats.white);
      box(this.group, 0, 0.06, 0, 0.25, 0.08, 56, mats.white);
      for (const x of [-40, 40]) box(this.group, x, TENNIS_NET_HEIGHT / 2, 0, 0.4, TENNIS_NET_HEIGHT + 1, 0.4, mats.white);
      box(this.group, 0, TENNIS_NET_HEIGHT, 0, 80, 0.26, 0.3, mats.white);
      const points: number[] = [];
      for (let x = -40; x <= 40; x += 2) points.push(x, 0, 0, x, TENNIS_NET_HEIGHT, 0);
      for (let y = 0; y <= TENNIS_NET_HEIGHT; y++) points.push(-40, y, 0, 40, y, 0);
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
      this.group.add(new THREE.LineSegments(geo, mats.wire));
      for (const x of [-46, 46]) box(this.group, x, 2, 0, 1, 4, 168, mats.dark);
      for (const z of [-84, 84]) box(this.group, 0, 2, z, 94, 4, 1, mats.dark);
    } else {
      this.group.name = 'ELEVEN-PRIVATE-BASEBALL-FIELDS';
      const bases = new THREE.BoxGeometry(3.2, 0.3, 3.2);
      const diamond = new THREE.PlaneGeometry(36, 36); diamond.rotateX(-Math.PI / 2); diamond.rotateY(Math.PI / 4);
      const fencePoints: number[] = [];
      for (let i = 0; i <= 24; i++) {
        const angle = -Math.PI / 4 + i / 24 * Math.PI / 2;
        const x = Math.sin(angle) * 102, z = 48 - Math.cos(angle) * 102;
        fencePoints.push(x, 0, z, x, 10, z);
        if (i < 24) { const a = angle + Math.PI / 48; fencePoints.push(x, 10, z, Math.sin(a) * 102, 10, 48 - Math.cos(a) * 102); }
      }
      const fenceGeo = new THREE.BufferGeometry(); fenceGeo.setAttribute('position', new THREE.Float32BufferAttribute(fencePoints, 3));
      for (let index = 0; index < 11; index++) {
        const field = new THREE.Group(); field.name = `PRIVATE-BASEBALL-FIELD-${index + 1}`; field.position.x = baseballFieldX(index); this.group.add(field);
        box(field, 0, -0.8, -3, 184, 1.2, 174, mats.grass);
        const dirt = new THREE.Mesh(diamond, mats.clay); dirt.position.set(0, 0.02, 24); field.add(dirt);
        for (const [x, z] of [[0, 48], [24, 24], [0, 0], [-24, 24]]) { const b = new THREE.Mesh(bases, mats.white); b.position.set(x, 0.15, z); b.rotation.y = Math.PI / 4; field.add(b); }
        stripe(field, new THREE.Vector3(0, 0.1, 48), new THREE.Vector3(-74, 0.1, -26));
        stripe(field, new THREE.Vector3(0, 0.1, 48), new THREE.Vector3(74, 0.1, -26));
        box(field, 0, 0.1, -18, 5, 0.2, 2, mats.clay);
        for (const x of [-12, 12]) box(field, x, 0.1, 48, 0.25, 0.1, 26, mats.white);
        field.add(new THREE.LineSegments(fenceGeo, mats.wire));
        const marker = new THREE.Mesh(new THREE.BoxGeometry(5, 3, 1), new THREE.MeshBasicMaterial({ color: SPORTS_COLORS[index] }));
        marker.position.set(0, 3, -58); field.add(marker);
        box(field, 0, 3, 75, 90, 6, 1, mats.dark);
      }
    }
    this.group.traverse((o) => { o.updateMatrix(); o.matrixAutoUpdate = false; });
  }
  dispose(): void {
    if (this.disposed) return; this.disposed = true;
    const geometry = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>();
    this.group.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) geometry.add(m.geometry); if (m.material) for (const mat of Array.isArray(m.material) ? m.material : [m.material]) materials.add(mat); });
    geometry.forEach((g) => g.dispose()); materials.forEach((m) => m.dispose()); this.group.removeFromParent();
  }
}

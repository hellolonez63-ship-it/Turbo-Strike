import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { createHeroCarVisual, type HeroCarVisual } from "./carModels";
import type { CarModelId } from "./types";

/** A visual-only menu scene rendered with the existing renderer; never moves match cars. */
export class MenuShowroom {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 240);
  private car: HeroCarVisual;
  private wheelStyleId: string;
  private readonly textures: THREE.Texture[] = [];
  private disposed = false;
  constructor(model: CarModelId, environment: THREE.Texture | null = null, wheelStyleId = 'wheel-01') {
    this.wheelStyleId = wheelStyleId;
    this.scene.background = new THREE.Color(0x142637);
    this.scene.fog = new THREE.Fog(0x142637, 40, 135);
    this.scene.environment = environment;
    this.scene.environmentIntensity = 0.8;
    this.scene.add(new THREE.HemisphereLight(0xbddfff, 0x314a27, 1.25));
    const key = new THREE.DirectionalLight(0xfff6dd, 1.65);
    key.position.set(4, 14, -9);
    this.scene.add(key);
    const rim = new THREE.DirectionalLight(0x43bfff, 1.5);
    rim.position.set(-12, 7, 8);
    this.scene.add(rim);
    const warm = new THREE.DirectionalLight(0xffa65b, 0.65);
    warm.position.set(12, 5, 4);
    this.scene.add(warm);
    const grass = new Uint8Array(128 * 128 * 4);
    let seed = 77;
    for (let i = 0; i < grass.length; i += 4) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const n = (seed >>> 24) / 255;
      grass[i] = 40 + n * 32;
      grass[i + 1] = 73 + n * 58;
      grass[i + 2] = 34 + n * 26;
      grass[i + 3] = 255;
    }
    const texture = new THREE.DataTexture(grass, 128, 128);
    texture.needsUpdate = true;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(45, 60);
    texture.colorSpace = THREE.SRGBColorSpace;
    this.textures.push(texture);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(100, 140),
      new THREE.MeshStandardMaterial({ map: texture, roughness: 1 }),
    );
    floor.rotation.x = -Math.PI / 2;
    this.scene.add(floor);
    const box = (
      w: number,
      h: number,
      d: number,
      x: number,
      y: number,
      z: number,
      color: number,
      emissive = false,
    ) => {
      const material = emissive
        ? new THREE.MeshBasicMaterial({ color })
        : new THREE.MeshStandardMaterial({ color, roughness: 0.75 });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
      mesh.position.set(x, y, z);
      this.scene.add(mesh);
      return mesh;
    };
    for (let i = 0; i < 18; i++) {
      const strip = new THREE.Mesh(
        new THREE.PlaneGeometry(76, 6),
        new THREE.MeshStandardMaterial({
          map: texture,
          color: i % 2 ? 0x9fb38c : 0x769567,
          roughness: 1,
        }),
      );
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(0, 0.015, -51 + i * 6);
      this.scene.add(strip);
    }
    // Instanced grass catches the light close to the car; the distant pitch stays inexpensive.
    const blades = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(0.02, 0.065),
      new THREE.MeshStandardMaterial({
        color: 0x608441,
        side: THREE.DoubleSide,
        roughness: 1,
      }),
      18000,
    );
    const bladeDummy = new THREE.Object3D(),
      bladeColor = new THREE.Color();
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 18000; i++) {
      bladeDummy.position.set(
        (random() - 0.5) * 38,
        0.032,
        (random() - 0.5) * 38,
      );
      bladeDummy.rotation.set(
        (random() - 0.5) * 0.4,
        random() * Math.PI,
        (random() - 0.5) * 0.3,
      );
      bladeDummy.scale.setScalar(0.65 + random() * 0.8);
      bladeDummy.updateMatrix();
      blades.setMatrixAt(i, bladeDummy.matrix);
      bladeColor.setHSL(
        0.22 + random() * 0.07,
        0.25 + random() * 0.2,
        0.23 + random() * 0.13,
      );
      blades.setColorAt(i, bladeColor);
    }
    this.scene.add(blades);
    for (const x of [-34, 34]) box(0.14, 0.015, 104, x, 0.03, 0, 0xe3ead1);
    for (const z of [-51, 0, 51]) box(68, 0.015, 0.14, 0, 0.035, z, 0xe3ead1);
    const circle = new THREE.Mesh(
      new THREE.RingGeometry(11.7, 12, 80),
      new THREE.MeshBasicMaterial({ color: 0x2aa8e5, side: THREE.DoubleSide }),
    );
    circle.rotation.x = -Math.PI / 2;
    circle.position.set(0, 0.04, 0);
    this.scene.add(circle);
    // Broad blue home-half graphics, as on the playing field rather than a garage pedestal.
    for (const x of [-12, 12]) box(1.3, 0.02, 21, x, 0.035, -27, 0x439fcd);
    for (const side of [-1, 1]) {
      box(1, 3.5, 112, side * 38, 1.75, 0, 0x253541);
      box(
        0.1,
        0.1,
        108,
        side * 37.4,
        3.6,
        0,
        side < 0 ? 0x13bfff : 0xffad42,
        true,
      );
      box(78, 3.5, 1, 0, 1.75, side * 56, 0x263c4b);
      for (let row = 0; row < 7; row++) {
        box(
          3.4,
          1.1,
          112,
          side * (40 + row * 2),
          3 + row * 1.3,
          0,
          row % 2 ? 0x526776 : 0x364958,
        );
        box(
          78,
          1.1,
          3,
          0,
          3 + row * 1.3,
          side * (58 + row * 2),
          row % 2 ? 0x526776 : 0x364958,
        );
      }
    }
    // Small colored seat lights suggest a crowd without textures or expensive individual meshes.
    const seats = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.6, 0.45, 0.6),
      new THREE.MeshBasicMaterial(),
      1820,
    );
    const matrix = new THREE.Matrix4(),
      color = new THREE.Color();
    let index = 0;
    for (const side of [-1, 1])
      for (let row = 0; row < 5; row++)
        for (let j = 0; j < 104; j++) {
          matrix.makeTranslation(side * (40 + row * 2), 4 + row * 1.3, -51 + j);
          seats.setMatrixAt(index, matrix);
          color.setHex((j + row * 3) % 7 < 3 ? 0xf2b16b : 0x6db3da);
          seats.setColorAt(index++, color);
        }
    for (const side of [-1, 1])
      for (let row = 0; row < 5; row++)
        for (let j = 0; j < 78; j++) {
          matrix.makeTranslation(-38 + j, 4 + row * 1.3, side * (58 + row * 2));
          seats.setMatrixAt(index, matrix);
          color.setHex((j * 3 + row) % 7 < 3 ? 0xd6a16f : 0x6a9cba);
          seats.setColorAt(index++, color);
        }
    this.scene.add(seats);
    // Roof trusses, floodlights and luminous pitch-side advertising complete the bowl.
    for (const side of [-1, 1]) {
      box(1.2, 0.4, 130, side * 42, 20, 0, 0x243746);
      for (let z = -52; z <= 52; z += 13) {
        box(0.3, 18, 0.3, side * 38, 12, z, 0x304b5d);
        const beam = box(18, 0.25, 0.3, side * 44, 18, z, 0x3b5261);
        beam.rotation.z = side * 0.18;
        box(4, 0.3, 0.6, side * 34, 17, z, 0xc5edff, true);
      }
      for (let z = -50; z < 50; z += 10) {
        box(
          0.07,
          0.65,
          7,
          side * 37.4,
          1.9,
          z,
          z % 20 === 0 ? 0x77dcff : 0x376f96,
          true,
        );
      }
    }
    // A soft contact shadow keeps the car planted even on software WebGL.
    const shadowPixels = new Uint8Array(64 * 64 * 4);
    for (let y = 0; y < 64; y++)
      for (let x = 0; x < 64; x++) {
        const i = (y * 64 + x) * 4,
          r = Math.hypot((x - 32) / 32, (y - 32) / 32);
        shadowPixels[i + 3] = Math.max(0, 1 - r) ** 1.2 * 185;
      }
    const shadowMap = new THREE.DataTexture(shadowPixels, 64, 64);
    shadowMap.needsUpdate = true;
    shadowMap.magFilter = THREE.LinearFilter;
    this.textures.push(shadowMap);
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(6, 8),
      new THREE.MeshBasicMaterial({
        map: shadowMap,
        transparent: true,
        depthWrite: false,
      }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.06;
    this.scene.add(shadow);
    this.car = this.makeCar(model, this.wheelStyleId);
    this.scene.add(this.car.group);
  }
  update(
    model: CarModelId,
    aspect: number,
    time: number,
    reducedMotion = false,
    wheelStyleId = this.wheelStyleId,
  ): void {
    if (this.disposed) return;
    if (this.car.modelId !== model || this.wheelStyleId !== wheelStyleId) {
      this.scene.remove(this.car.group);
      this.releaseCar();
      this.wheelStyleId = wheelStyleId;
      this.car = this.makeCar(model, wheelStyleId);
      this.scene.add(this.car.group);
    }
    this.car.group.rotation.y =
      -0.22 + (reducedMotion ? 0 : Math.sin(time * 0.15) * 0.06);
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    if (aspect < 0.85) {
      this.camera.position.set(8, 5.4, -12.5);
      this.camera.lookAt(0, 1, 0);
    } else {
      this.camera.position.set(6.0, 3.05, -8.3);
      this.camera.lookAt(2.25, 1.0, 0);
    }
  }
  private makeCar(model: CarModelId, wheelStyleId = this.wheelStyleId): HeroCarVisual {
    const car = createHeroCarVisual(model, "blue", false, wheelStyleId);
    car.group.position.y = 1.05;
    car.group.traverse((object) => {
      if (!(object instanceof THREE.Mesh) || object.material !== car.bodyMat)
        return;
      const copy = object.geometry.clone();
      copy.deleteAttribute("normal");
      copy.deleteAttribute("uv");
      object.geometry = mergeVertices(copy);
      object.geometry.computeVertexNormals();
      copy.dispose();
      object.userData.showroomGeometry = true;
    });
    return car;
  }
  private releaseCar(): void {
    this.car.group.traverse((object) => {
      if (object instanceof THREE.Mesh && object.userData.showroomGeometry)
        object.geometry.dispose();
    });
    this.car.dispose();
  }
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.scene.remove(this.car.group);
    this.releaseCar();
    this.scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      if (object instanceof THREE.InstancedMesh) object.dispose();
      object.geometry.dispose();
      for (const material of Array.isArray(object.material)
        ? object.material
        : [object.material])
        material.dispose();
    });
    this.textures.forEach((texture) => texture.dispose());
    this.scene.clear();
    // Environment is borrowed from the engine and is not disposed here.
  }
}

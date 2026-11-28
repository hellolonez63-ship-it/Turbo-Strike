import * as THREE from 'three';
import { createHeroCarVisual } from './carModels';
import type { CarModelId } from './types';

/** Makes genuine raster screenshots of the same Three.js car meshes used in the game. */
export function renderGarageCarPhotos(
  bodyIds: CarModelId[],
  wheelStyleId: string,
  onPhoto: (bodyId: CarModelId, dataUrl: string) => void,
): () => void {
  let cancelled = false;
  void (async () => {
    let renderer: THREE.WebGLRenderer | null = null;
    let floorGeo: THREE.BufferGeometry | null = null;
    let floorMaterial: THREE.Material | null = null;
    try {
      const canvas = document.createElement('canvas');
      renderer = new THREE.WebGLRenderer({ canvas, alpha: false, antialias: true, preserveDrawingBuffer: true, powerPreference: 'low-power' });
      renderer.setSize(288, 162, false);
      renderer.setPixelRatio(1);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x081522);
      scene.fog = new THREE.Fog(0x081522, 18, 34);
      scene.add(new THREE.HemisphereLight(0xc8e7ff, 0x26343d, 1.65));
      const key = new THREE.DirectionalLight(0xfff1d9, 2.3);
      key.position.set(5, 9, -6);
      scene.add(key);
      const rim = new THREE.DirectionalLight(0x5fdcff, 1.9);
      rim.position.set(-7, 4, 7);
      scene.add(rim);
      const fill = new THREE.DirectionalLight(0xffffff, 0.72);
      fill.position.set(6, 3, 6);
      scene.add(fill);
      floorGeo = new THREE.PlaneGeometry(24, 24);
      floorMaterial = new THREE.MeshStandardMaterial({ color: 0x101d27, roughness: 0.66, metalness: 0.25 });
      const floor = new THREE.Mesh(floorGeo, floorMaterial);
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = 0.045;
      scene.add(floor);
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(3.2, 3.24, 96),
        new THREE.MeshBasicMaterial({ color: 0x2fc9f1, transparent: true, opacity: 0.42, side: THREE.DoubleSide }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.06;
      scene.add(ring);
      const camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 80);
      camera.position.set(8.2, 4.4, -11.2);
      camera.lookAt(0, 0.85, 0);
      for (const id of bodyIds) {
        if (cancelled) break;
        const car = createHeroCarVisual(id, 'blue', true, wheelStyleId);
        car.group.position.y = 0.72;
        car.group.rotation.y = -0.18;
        scene.add(car.group);
        renderer.render(scene, camera);
        try { onPhoto(id, canvas.toDataURL('image/webp', 0.86)); } catch { /* A blocked canvas keeps the live 3D showroom available. */ }
        scene.remove(car.group);
        car.dispose();
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      }
      scene.remove(floor, ring);
      ring.geometry.dispose();
      (ring.material as THREE.Material).dispose();
    } catch {
      // Some browsers disable extra WebGL contexts; the interactive showroom remains the fallback.
    } finally {
      floorGeo?.dispose();
      floorMaterial?.dispose();
      renderer?.dispose();
    }
  })();
  return () => { cancelled = true; };
}

import * as THREE from 'three';
import { createHeroCarVisual } from './carModels';
import type { CarModelId } from './types';

/** Captures still product photos of the actual wheel meshes used by the cars. */
export function renderGarageWheelPhotos(
  wheelStyleIds: string[],
  onPhoto: (wheelStyleId: string, dataUrl: string) => void,
): () => void {
  let cancelled = false;
  void (async () => {
    let renderer: THREE.WebGLRenderer | null = null;
    try {
      const canvas = document.createElement('canvas');
      renderer = new THREE.WebGLRenderer({ canvas, alpha: false, antialias: true, preserveDrawingBuffer: true, powerPreference: 'low-power' });
      renderer.setSize(192, 192, false);
      renderer.setPixelRatio(1);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.18;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x081522);
      scene.add(new THREE.HemisphereLight(0xd7eeff, 0x26313a, 2.1));
      const key = new THREE.DirectionalLight(0xfff1d9, 3.2);
      key.position.set(3, 5, 4);
      scene.add(key);
      const rim = new THREE.DirectionalLight(0x58dfff, 2.1);
      rim.position.set(-4, 2, -3);
      scene.add(rim);
      const fill = new THREE.DirectionalLight(0xffffff, 1.15);
      fill.position.set(4, 0, -3);
      scene.add(fill);

      const camera = new THREE.PerspectiveCamera(31, 1, 0.1, 30);
      camera.position.set(2.65, 1.48, 2.85);
      camera.lookAt(0, 0, 0);
      const modelId: CarModelId = 'apex_gt';

      for (const wheelStyleId of wheelStyleIds) {
        if (cancelled) break;
        const car = createHeroCarVisual(modelId, 'blue', false, wheelStyleId);
        const wheel = car.spinGroups[0]?.clone(true);
        if (wheel) {
          scene.add(wheel);
          renderer.render(scene, camera);
          try { onPhoto(wheelStyleId, canvas.toDataURL('image/webp', 0.84)); } catch { /* Keep the UI's labeled render fallback if export is blocked. */ }
          scene.remove(wheel);
        }
        car.dispose();
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      }
    } catch {
      // If WebGL image capture is unavailable, keep an explicit placeholder rather than fake wheel art.
    } finally {
      renderer?.dispose();
    }
  })();
  return () => { cancelled = true; };
}

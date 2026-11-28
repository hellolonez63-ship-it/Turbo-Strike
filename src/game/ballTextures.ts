import * as THREE from 'three';

export interface ProBallTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  metalnessMap: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
  dispose: () => void;
}

export interface MicroDetailMapSet {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
}

interface PanelCenter {
  x: number;
  y: number;
  z: number;
  isPent: boolean;
}

function buildTruncatedIcosahedronCenters(): PanelCenter[] {
  const phi = (1 + Math.sqrt(5)) / 2;
  const rawVerts: Array<[number, number, number]> = [
    [-1, phi, 0],
    [1, phi, 0],
    [-1, -phi, 0],
    [1, -phi, 0],
    [0, -1, phi],
    [0, 1, phi],
    [0, -1, -phi],
    [0, 1, -phi],
    [phi, 0, -1],
    [phi, 0, 1],
    [-phi, 0, -1],
    [-phi, 0, 1],
  ];

  const verts = rawVerts.map(([x, y, z]) => {
    const len = Math.hypot(x, y, z);
    return [x / len, y / len, z / len] as const;
  });

  const centers: PanelCenter[] = verts.map(([x, y, z]) => ({
    x,
    y,
    z,
    isPent: true,
  }));

  // Each icosahedron face is a triple of mutually adjacent vertices (dot > 0.4)
  for (let i = 0; i < verts.length; i++) {
    for (let j = i + 1; j < verts.length; j++) {
      const dij =
        verts[i][0] * verts[j][0] + verts[i][1] * verts[j][1] + verts[i][2] * verts[j][2];
      if (dij < 0.4) continue;
      for (let k = j + 1; k < verts.length; k++) {
        const dik =
          verts[i][0] * verts[k][0] + verts[i][1] * verts[k][1] + verts[i][2] * verts[k][2];
        const djk =
          verts[j][0] * verts[k][0] + verts[j][1] * verts[k][1] + verts[j][2] * verts[k][2];
        if (dik > 0.4 && djk > 0.4) {
          const fx = verts[i][0] + verts[j][0] + verts[k][0];
          const fy = verts[i][1] + verts[j][1] + verts[k][1];
          const fz = verts[i][2] + verts[j][2] + verts[k][2];
          const flen = Math.hypot(fx, fy, fz);
          centers.push({
            x: fx / flen,
            y: fy / flen,
            z: fz / flen,
            isPent: false,
          });
        }
      }
    }
  }

  return centers;
}

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : v | 0;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function createProBallTextures(maxAnisotropy: number): ProBallTextureSet {
  const W = 1024;
  const H = 512;

  const createLayer = () => {
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d')!;
    const img = ctx.createImageData(W, H);
    return { canvas, ctx, img, data: img.data };
  };

  const albedo = createLayer();
  const bump = createLayer();
  const rough = createLayer();
  const metal = createLayer();
  const emissive = createLayer();

  const centers = buildTruncatedIcosahedronCenters();
  const count = centers.length;
  const cx = new Float32Array(count);
  const cy = new Float32Array(count);
  const cz = new Float32Array(count);
  const bias = new Float32Array(count);
  const isPent = new Uint8Array(count);

  for (let i = 0; i < count; i++) {
    cx[i] = centers[i].x;
    cy[i] = centers[i].y;
    cz[i] = centers[i].z;
    isPent[i] = centers[i].isPent ? 1 : 0;
    // Offset pentagon dot slightly so pentagon-hexagon edges match truncated icosahedron geometry
    bias[i] = centers[i].isPent ? -0.0248 : 0;
  }

  const sinTheta = new Float32Array(W);
  const cosTheta = new Float32Array(W);
  for (let x = 0; x < W; x++) {
    const theta = ((x + 0.5) / W) * Math.PI * 2;
    sinTheta[x] = Math.sin(theta);
    cosTheta[x] = Math.cos(theta);
  }

  for (let y = 0; y < H; y++) {
    const phi = ((y + 0.5) / H) * Math.PI;
    const sinPhi = Math.sin(phi);
    const ny = Math.cos(phi);
    const rowOffset = y * W * 4;

    for (let x = 0; x < W; x++) {
      const nx = -sinPhi * cosTheta[x];
      const nz = sinPhi * sinTheta[x];

      let best1 = -99;
      let best2 = -99;
      let bestIdx = 0;
      let bestDot = 0;

      for (let i = 0; i < count; i++) {
        const d = nx * cx[i] + ny * cy[i] + nz * cz[i];
        const score = d + bias[i];
        if (score > best1) {
          best2 = best1;
          best1 = score;
          bestIdx = i;
          bestDot = d;
        } else if (score > best2) {
          best2 = score;
        }
      }

      const edge = best1 - best2;
      const centerDist = Math.max(0, 1 - bestDot);
      const pent = isPent[bestIdx] === 1;

      // 3D triplanar micro-patterns (zero polar stretching)
      const weaveA = Math.sin(nx * 210 + ny * 210) * Math.sin(nz * 210 - nx * 210);
      const weaveB = Math.cos((nx - nz) * 145) * Math.sin((ny + nz) * 145);
      const carbonPattern = weaveA * 0.65 + weaveB * 0.35;
      const brushGrain = Math.sin((nx + ny * 0.5 + nz * 0.7) * 320) * 0.5 + 0.5;

      // Base panel color & PBR values
      let r = 216;
      let g = 228;
      let b = 242;
      let bmp = 175;
      let rgh = 82;
      let mtl = 170;
      let emR = 0;
      let emG = 0;
      let emB = 0;

      if (pent) {
        // Dark carbon-fiber armored pentagon hub
        const shade = 26 + carbonPattern * 10 - centerDist * 140;
        r = shade;
        g = shade + 6;
        b = shade + 18;
        bmp = 148 + carbonPattern * 26;
        rgh = 128 + carbonPattern * 24;
        mtl = 65;

        // Glowing core ring on each pentagon
        if (centerDist > 0.017 && centerDist < 0.024) {
          const ringStrength =
            1 - Math.abs(centerDist - 0.0205) / 0.0035;
          if (ny >= 0.12) {
            r = 25 + 180 * ringStrength;
            g = 210 * ringStrength + 40;
            b = 255 * ringStrength;
            emR = 0;
            emG = 210 * ringStrength;
            emB = 255 * ringStrength;
          } else if (ny <= -0.12) {
            r = 255 * ringStrength;
            g = 125 * ringStrength + 20;
            b = 25 * ringStrength;
            emR = 255 * ringStrength;
            emG = 115 * ringStrength;
            emB = 10 * ringStrength;
          } else {
            r = 220 * ringStrength + 30;
            g = 240 * ringStrength + 15;
            b = 255 * ringStrength;
            emR = 190 * ringStrength;
            emG = 235 * ringStrength;
            emB = 255 * ringStrength;
          }
          bmp = 195;
          rgh = 40;
          mtl = 40;
        } else if (centerDist < 0.005) {
          // Machined center alloy bolt
          const bolt = 180 + (1 - centerDist / 0.005) * 45;
          r = bolt;
          g = bolt + 6;
          b = bolt + 14;
          bmp = 235;
          rgh = 50;
          mtl = 235;
        }
      } else {
        // Brushed aerospace pearl-titanium hexagon plate
        const radial = Math.max(0, 1 - centerDist * 9.5);
        const plateBase = 205 + radial * 34 + (brushGrain - 0.5) * 10;
        r = plateBase - 4;
        g = plateBase + 4;
        b = plateBase + 16;
        bmp = 180 + (brushGrain - 0.5) * 10;
        rgh = 72 + (1 - radial) * 20 + (brushGrain - 0.5) * 14;
        mtl = 185;

        // Subtle inner machined hex groove
        if (edge > 0.022 && edge < 0.0265) {
          r *= 0.72;
          g *= 0.76;
          b *= 0.84;
          bmp = 128;
          rgh = 145;
        }
      }

      // Equator dual-team racing stripe
      const absNy = Math.abs(ny);
      if (absNy < 0.062) {
        if (absNy < 0.011) {
          // Thin bright energy core line with segmented dashes
          const dash = Math.sin(Math.atan2(nz, nx) * 24) > -0.35 ? 1 : 0.35;
          r = 45 + 205 * dash;
          g = 225 * dash + 25;
          b = 255 * dash;
          bmp = 200;
          rgh = 36;
          mtl = 60;
          emR = 135 * dash;
          emG = 225 * dash;
          emB = 255 * dash;
        } else if (absNy < 0.052) {
          if (ny >= 0) {
            r = 12;
            g = 186;
            b = 255;
          } else {
            r = 255;
            g = 114;
            b = 14;
          }
          r += (brushGrain - 0.5) * 14;
          g += (brushGrain - 0.5) * 14;
          bmp = 170;
          rgh = 58;
          mtl = 120;
        } else {
          // Dark border trim around racing stripe
          r = 18;
          g = 24;
          b = 36;
          bmp = 125;
          rgh = 165;
          mtl = 40;
        }
      }

      // Crisp panel bevel & deep stitched/recessed seam override
      if (edge < 0.009) {
        const seamDepth = smoothstep(0, 0.009, edge);
        r = 14 + seamDepth * 20;
        g = 18 + seamDepth * 24;
        b = 28 + seamDepth * 34;
        bmp = 24 + seamDepth * 60;
        rgh = 225 - seamDepth * 35;
        mtl = 25;
        emR *= 0.15;
        emG *= 0.15;
        emB *= 0.15;
      } else if (edge < 0.0165) {
        // Raised brushed titanium bevel along every seam
        const bevel = Math.sin(((edge - 0.009) / 0.0075) * Math.PI);
        r = r * 0.55 + (175 + bevel * 55) * 0.45;
        g = g * 0.55 + (190 + bevel * 52) * 0.45;
        b = b * 0.55 + (212 + bevel * 40) * 0.45;
        bmp = 195 + bevel * 48;
        rgh = 52;
        mtl = 225;
      }

      const idx = rowOffset + x * 4;
      albedo.data[idx] = clampByte(r);
      albedo.data[idx + 1] = clampByte(g);
      albedo.data[idx + 2] = clampByte(b);
      albedo.data[idx + 3] = 255;

      const bv = clampByte(bmp);
      bump.data[idx] = bv;
      bump.data[idx + 1] = bv;
      bump.data[idx + 2] = bv;
      bump.data[idx + 3] = 255;

      const rv = clampByte(rgh);
      rough.data[idx] = rv;
      rough.data[idx + 1] = rv;
      rough.data[idx + 2] = rv;
      rough.data[idx + 3] = 255;

      const mv = clampByte(mtl);
      metal.data[idx] = mv;
      metal.data[idx + 1] = mv;
      metal.data[idx + 2] = mv;
      metal.data[idx + 3] = 255;

      emissive.data[idx] = clampByte(emR);
      emissive.data[idx + 1] = clampByte(emG);
      emissive.data[idx + 2] = clampByte(emB);
      emissive.data[idx + 3] = 255;
    }
  }

  const finalize = (
    layer: ReturnType<typeof createLayer>,
    isSrgb: boolean,
  ): THREE.CanvasTexture => {
    layer.ctx.putImageData(layer.img, 0, 0);
    const tex = new THREE.CanvasTexture(layer.canvas);
    tex.colorSpace = isSrgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.anisotropy = maxAnisotropy;
    tex.needsUpdate = true;
    return tex;
  };

  const map = finalize(albedo, true);
  const bumpMap = finalize(bump, false);
  const roughnessMap = finalize(rough, false);
  const metalnessMap = finalize(metal, false);
  const emissiveMap = finalize(emissive, true);

  return {
    map,
    bumpMap,
    roughnessMap,
    metalnessMap,
    emissiveMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
      metalnessMap.dispose();
      emissiveMap.dispose();
    },
  };
}

export function createMicroDetailMaps(maxAnisotropy: number): MicroDetailMapSet {
  const S = 256;
  const bCanvas = document.createElement('canvas');
  bCanvas.width = S;
  bCanvas.height = S;
  const bCtx = bCanvas.getContext('2d')!;
  const bImg = bCtx.createImageData(S, S);

  const rCanvas = document.createElement('canvas');
  rCanvas.width = S;
  rCanvas.height = S;
  const rCtx = rCanvas.getContext('2d')!;
  const rImg = rCtx.createImageData(S, S);

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = (x / S) * Math.PI * 2;
      const v = (y / S) * Math.PI * 2;
      const micro =
        Math.sin(u * 18) * Math.cos(v * 18) * 0.55 +
        Math.sin((u + v) * 32) * 0.25 +
        Math.cos((u - v) * 44) * 0.2;
      const bVal = clampByte(140 + micro * 42);
      const rVal = clampByte(115 - micro * 35);
      const idx = (y * S + x) * 4;
      bImg.data[idx] = bVal;
      bImg.data[idx + 1] = bVal;
      bImg.data[idx + 2] = bVal;
      bImg.data[idx + 3] = 255;

      rImg.data[idx] = rVal;
      rImg.data[idx + 1] = rVal;
      rImg.data[idx + 2] = rVal;
      rImg.data[idx + 3] = 255;
    }
  }

  bCtx.putImageData(bImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 3);
  bumpMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3, 3);
  roughnessMap.anisotropy = maxAnisotropy;

  return {
    bumpMap,
    roughnessMap,
    dispose: () => {
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
}

/**
 * PES / Football Life (Fox Engine) normal maps are often stored as 2-channel RG
 * (with Blue=0) or DXT5nm (X in Alpha, Y in Green). This inspects the loaded
 * texture and reconstructs tangent-space Z into the Blue channel if needed so
 * Three.js normalMap shading looks crisp and volumetric.
 */
export function repairPesNormalMap(
  tex: THREE.Texture,
  maxAnisotropy: number,
): THREE.Texture {
  const img = tex.image as HTMLImageElement | HTMLCanvasElement | undefined;
  if (!img || !('width' in img) || !img.width || !img.height) {
    return tex;
  }

  const w = img.width;
  const h = img.height;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return tex;

  ctx.drawImage(img, 0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  // Sample grid to check channel layout
  const stride = Math.max(1, Math.floor((w * h) / 2048));
  let sumR = 0;
  let sumB = 0;
  let sumA = 0;
  let samples = 0;
  for (let p = 0; p < w * h; p += stride) {
    const idx = p * 4;
    sumR += d[idx];
    sumB += d[idx + 2];
    sumA += d[idx + 3];
    samples++;
  }
  const avgR = sumR / Math.max(1, samples);
  const avgB = sumB / Math.max(1, samples);
  const avgA = sumA / Math.max(1, samples);

  const isMissingBlue = avgB < 45;
  const isAlphaSwizzled = avgA < 245 && (avgB < 45 || avgR > 240);

  if (!isMissingBlue && !isAlphaSwizzled) {
    return tex;
  }

  for (let i = 0; i < d.length; i += 4) {
    const rawX = isAlphaSwizzled ? d[i + 3] : d[i];
    const rawY = d[i + 1];
    const nx = (rawX / 255) * 2 - 1;
    const ny = (rawY / 255) * 2 - 1;
    const nzSq = Math.max(0, 1 - nx * nx - ny * ny);
    const nz = Math.sqrt(nzSq);
    d[i] = rawX;
    d[i + 1] = rawY;
    d[i + 2] = clampByte(128 + nz * 127);
    d[i + 3] = 255;
  }

  ctx.putImageData(imgData, 0, 0);
  tex.dispose();

  const fixed = new THREE.CanvasTexture(canvas);
  fixed.colorSpace = THREE.NoColorSpace;
  fixed.anisotropy = maxAnisotropy;
  fixed.minFilter = THREE.LinearMipmapLinearFilter;
  fixed.magFilter = THREE.LinearFilter;
  fixed.flipY = true;
  fixed.needsUpdate = true;
  return fixed;
}


export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  parents?: string[];
}

export interface DrivePickedBall {
  id: string;
  name: string;
  folderId?: string;
  parentFolderId?: string;
  folderName: string;
  ext: 'glb' | 'gltf' | 'obj';
  mtlFileId?: string;
  textureFileId?: string;
  textureName?: string;
  normalFileId?: string;
  roughnessFileId?: string;
  srmFileId?: string;
  folderImages?: Array<{ id: string; name: string }>;
  folderBins?: Array<{ id: string; name: string }>;
}

export type DriveInventoryItem =
  | { kind: 'folder'; id: string; name: string; parentFolderId?: string }
  | { kind: 'file'; ball: DrivePickedBall };

const FOLDER_MIME = 'application/vnd.google-apps.folder';
const MODEL_EXT_RE = /\.(glb|gltf|obj)$/i;
const TEX_EXT_RE = /\.(png|jpe?g|webp|bmp|tga|dds)$/i;
const UTILITY_TEX_RE =
  /(normal|norm|nrm|bump|rough|rgh|metal|mtl_tex|specular|spec|_srm|_ao|ambient|height|disp)/i;
const DRIVE_ID_ONLY_RE = /^[a-zA-Z0-9_-]{15,120}$/;

function shuffleInPlace<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function extractDriveFolderId(input: string, allowBareOrOpenId = false): string | null {
  const trimmed = (input || '').trim();
  if (!trimmed) return null;

  const folderMatch = trimmed.match(
    /drive\.google\.com\/(?:drive\/(?:u\/\d+\/)?(?:mobile\/)?)?folders\/([a-zA-Z0-9_-]{10,120})/i,
  );
  if (folderMatch) return folderMatch[1];

  const embeddedMatch = trimmed.match(
    /drive\.google\.com\/embeddedfolderview\?(?:[^#]*&)?id=([a-zA-Z0-9_-]{10,120})/i,
  );
  if (embeddedMatch) return embeddedMatch[1];

  if (allowBareOrOpenId) {
    const openMatch = trimmed.match(
      /drive\.google\.com\/open\?(?:[^#]*&)?id=([a-zA-Z0-9_-]{10,120})/i,
    );
    if (openMatch) return openMatch[1];
    if (DRIVE_ID_ONLY_RE.test(trimmed)) return trimmed;
  }

  return null;
}

function extractDriveResourceKey(input: string): string | undefined {
  const m = (input || '').match(/[?&]resourcekey=([a-zA-Z0-9_-]{4,64})/i);
  return m?.[1];
}

export async function driveListFiles(
  accessToken: string,
  query: string,
  pageSize = 1000,
  pageToken?: string,
): Promise<{ files: DriveFileItem[]; nextPageToken?: string }> {
  const params = new URLSearchParams({
    q: query,
    pageSize: String(pageSize),
    fields: 'nextPageToken,files(id,name,mimeType,parents)',
    includeItemsFromAllDrives: 'true',
    supportsAllDrives: 'true',
  });
  if (pageToken) params.set('pageToken', pageToken);

  const res = await fetch(`https://www.googleapis.com/drive/v3/files?${params.toString()}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    if (res.status === 401) throw new Error('Drive session expired — please sign in again');
    throw new Error(`Google Drive API error (${res.status})`);
  }
  return (await res.json()) as { files: DriveFileItem[]; nextPageToken?: string };
}

export async function driveListPublicFolder(
  folderId: string,
  resourceKey?: string,
): Promise<DriveFileItem[]> {
  const rkParam = resourceKey ? `&resourcekey=${encodeURIComponent(resourceKey)}` : '';
  const res = await fetch(`/api/public-drive/folder?id=${encodeURIComponent(folderId)}${rkParam}`);
  if (!res.ok) {
    let msg = `Failed to read public Drive folder (${res.status})`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body?.error) msg = body.error;
    } catch {
      // ignore non-JSON error
    }
    throw new Error(msg);
  }
  const data = (await res.json()) as { files?: DriveFileItem[] };
  return Array.isArray(data.files) ? data.files : [];
}

async function listFolderChildren(
  accessToken: string | null | undefined,
  folderId: string,
  pageSize = 1000,
  pageToken?: string,
  resourceKey?: string,
): Promise<{ files: DriveFileItem[]; nextPageToken?: string }> {
  if (accessToken) {
    return await driveListFiles(
      accessToken,
      `'${folderId}' in parents and trashed = false`,
      pageSize,
      pageToken,
    );
  }
  const files = await driveListPublicFolder(folderId, resourceKey);
  return { files };
}

export async function downloadDriveFileBuffer(
  accessToken: string | null | undefined,
  fileId: string,
): Promise<ArrayBuffer> {
  if (accessToken) {
    const res = await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media&supportsAllDrives=true`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      },
    );
    if (!res.ok) {
      if (res.status === 401) throw new Error('Drive session expired — please sign in again');
      throw new Error(`Failed to download Drive file (${res.status})`);
    }
    return await res.arrayBuffer();
  }

  const res = await fetch(`/api/public-drive/file?id=${encodeURIComponent(fileId)}`);
  if (!res.ok) {
    let msg = `Failed to download public Drive file (${res.status})`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body?.error) msg = body.error;
    } catch {
      // ignore
    }
    throw new Error(msg);
  }
  return await res.arrayBuffer();
}

function pickModelFromChildren(
  children: DriveFileItem[],
  folderName: string,
  folderId?: string,
  parentFolderId?: string,
): DrivePickedBall | null {
  // Prefer .glb/.gltf if present, otherwise .obj
  const models = children.filter((f) => f.mimeType !== FOLDER_MIME && MODEL_EXT_RE.test(f.name));
  if (!models.length) return null;

  const glb = models.find((m) => /\.(glb|gltf)$/i.test(m.name));
  const chosen = glb ?? models[0];
  const extMatch = chosen.name.toLowerCase().match(/\.(glb|gltf|obj)$/);
  const ext = (extMatch ? extMatch[1] : 'obj') as 'glb' | 'gltf' | 'obj';

  const mtl = children.find((f) => f.mimeType !== FOLDER_MIME && /\.mtl$/i.test(f.name));
  const images = children.filter((f) => f.mimeType !== FOLDER_MIME && TEX_EXT_RE.test(f.name));
  const bins = children.filter((f) => f.mimeType !== FOLDER_MIME && /\.bin$/i.test(f.name));
  const diffuse =
    images.find((f) => /(albedo|alb|diffuse|dif|basecolor|base_color|color|col)/i.test(f.name)) ??
    images.find((f) => !UTILITY_TEX_RE.test(f.name)) ??
    images[0];
  const normalTex = images.find(
    (f) => /(normal|norm|nrm|bump)/i.test(f.name) && f.id !== diffuse?.id,
  );
  const srmTex = images.find((f) => /(_srm|srm)/i.test(f.name) && f.id !== diffuse?.id);
  const roughTex = images.find((f) => /(rough|rgh)/i.test(f.name) && f.id !== diffuse?.id);

  return {
    id: chosen.id,
    name: chosen.name,
    folderId,
    parentFolderId,
    folderName,
    ext,
    mtlFileId: mtl?.id,
    textureFileId: diffuse?.id,
    textureName: diffuse?.name,
    normalFileId: normalTex?.id,
    roughnessFileId: roughTex?.id,
    srmFileId: srmTex?.id,
    folderImages: images.map((img) => ({ id: img.id, name: img.name })),
    folderBins: bins.map((b) => ({ id: b.id, name: b.name })),
  };
}

export const DRIVE_BALL_PICK_COUNT = 30;

async function sampleBallsFromRoots(
  accessToken: string | null | undefined,
  roots: Array<{ id: string; name: string; prefetchedFiles?: DriveFileItem[] }>,
  onProgress?: (msg: string) => void,
  targetCount = DRIVE_BALL_PICK_COUNT,
  resourceKey?: string,
): Promise<{ balls: DrivePickedBall[]; folderCount: number; inventory: DriveInventoryItem[] }> {
  const subFolders: DriveFileItem[] = [];
  const directCandidates: DrivePickedBall[] = [];

  for (const root of roots) {
    let pageToken: string | undefined;
    let pages = 0;
    let firstPass = true;
    do {
      onProgress?.(`Indexing ${root.name} (${subFolders.length} folders)...`);
      const res =
        firstPass && root.prefetchedFiles
          ? { files: root.prefetchedFiles, nextPageToken: undefined }
          : await listFolderChildren(accessToken, root.id, 1000, pageToken, resourceKey);
      firstPass = false;

      const mtls = res.files.filter((f) => f.mimeType !== FOLDER_MIME && /\.mtl$/i.test(f.name));
      const images = res.files.filter(
        (f) => f.mimeType !== FOLDER_MIME && TEX_EXT_RE.test(f.name),
      );
      const bins = res.files.filter((f) => f.mimeType !== FOLDER_MIME && /\.bin$/i.test(f.name));

      for (const item of res.files) {
        if (item.mimeType === FOLDER_MIME) {
          if (!item.name.startsWith('__') && !item.name.startsWith('.')) {
            subFolders.push(item);
          }
        } else if (MODEL_EXT_RE.test(item.name)) {
          const extMatch = item.name.toLowerCase().match(/\.(glb|gltf|obj)$/);
          const ext = (extMatch ? extMatch[1] : 'obj') as 'glb' | 'gltf' | 'obj';
          const stem = item.name.replace(/\.[^.]+$/, '').toLowerCase();
          const matchedMtl =
            mtls.find((m) => m.name.replace(/\.[^.]+$/, '').toLowerCase() === stem) ??
            (mtls.length === 1 ? mtls[0] : undefined);
          directCandidates.push({
            id: item.id,
            name: item.name,
            folderId: root.id,
            folderName: root.name,
            ext,
            mtlFileId: matchedMtl?.id,
            folderImages: images.map((img) => ({ id: img.id, name: img.name })),
            folderBins: bins.map((b) => ({ id: b.id, name: b.name })),
          });
        }
      }
      pageToken = res.nextPageToken;
      pages++;
    } while (pageToken && pages < 4);
  }

  const picked: DrivePickedBall[] = [];
  const seenIds = new Set<string>();

  if (subFolders.length > 0) {
    const pool = shuffleInPlace([...subFolders]);
    const maxToProbe = Math.min(pool.length, Math.max(120, targetCount * 4));
    let idx = 0;

    while (picked.length < targetCount && idx < maxToProbe) {
      const batch = pool.slice(idx, idx + 8);
      idx += batch.length;
      onProgress?.(
        `Sampling ${subFolders.length} folders (${picked.length}/${targetCount} balls found)...`,
      );

      const batchResults = await Promise.all(
        batch.map(async (folder) =>
          probeFolderForBall(
            accessToken,
            {
              id: folder.id,
              name: folder.name,
              parentFolderId: folder.parents?.[0],
            },
            resourceKey,
          ).catch(() => null),
        ),
      );

      for (const candidate of batchResults) {
        if (candidate && !seenIds.has(candidate.id)) {
          seenIds.add(candidate.id);
          picked.push(candidate);
          if (picked.length >= targetCount) break;
        }
      }
    }
  }

  if (picked.length < targetCount && directCandidates.length > 0) {
    shuffleInPlace(directCandidates);
    for (const c of directCandidates) {
      if (!seenIds.has(c.id)) {
        seenIds.add(c.id);
        picked.push(c);
        if (picked.length >= targetCount) break;
      }
    }
  }

  if (!picked.length) {
    throw new Error(
      subFolders.length > 0
        ? `Found ${subFolders.length} folders, but no .glb/.gltf/.obj ball files inside sampled folders`
        : 'No .glb/.gltf/.obj ball files found inside this folder',
    );
  }

  const inventory: DriveInventoryItem[] = [
    ...subFolders.map((folder) => ({
      kind: 'folder' as const,
      id: folder.id,
      name: folder.name,
      parentFolderId: folder.parents?.[0],
    })),
    ...directCandidates.map((ball) => ({ kind: 'file' as const, ball })),
  ];

  return {
    balls: picked.slice(0, targetCount),
    folderCount: subFolders.length || directCandidates.length,
    inventory,
  };
}

export async function pickBallsFromPublicFolder(
  folderUrlOrId: string,
  onProgress?: (msg: string) => void,
  targetCount = DRIVE_BALL_PICK_COUNT,
): Promise<{ balls: DrivePickedBall[]; folderCount: number; inventory: DriveInventoryItem[] }> {
  const folderId = extractDriveFolderId(folderUrlOrId, true);
  if (!folderId) {
    throw new Error('Paste a valid public Google Drive folder URL');
  }
  const resourceKey = extractDriveResourceKey(folderUrlOrId);

  onProgress?.('Reading public Google Drive folder...');
  const rootItems = await driveListPublicFolder(folderId, resourceKey);
  if (!rootItems.length) {
    throw new Error(
      'No files found in this folder — confirm sharing is set to "Anyone with the link"',
    );
  }

  const hasDirectModels = rootItems.some(
    (f) => f.mimeType !== FOLDER_MIME && MODEL_EXT_RE.test(f.name),
  );
  const rootFolders = rootItems.filter(
    (f) => f.mimeType === FOLDER_MIME && !f.name.startsWith('__') && !f.name.startsWith('.'),
  );
  const convertedGlbSubfolders = rootFolders.filter((f) => /converted_glb/i.test(f.name));

  let targetRoots: Array<{ id: string; name: string; prefetchedFiles?: DriveFileItem[] }> = [
    { id: folderId, name: 'Public Drive', prefetchedFiles: rootItems },
  ];

  if (!hasDirectModels && convertedGlbSubfolders.length > 0) {
    targetRoots = convertedGlbSubfolders.map((f) => ({ id: f.id, name: f.name }));
  } else if (!hasDirectModels && rootFolders.length > 0 && rootFolders.length <= 6) {
    // Check if the shared root holds 1–6 wrapper/category folders containing many ball items
    const childrenLists = await Promise.all(
      rootFolders.map(async (rf) => ({
        folder: rf,
        items: await driveListPublicFolder(rf.id, resourceKey).catch(() => [] as DriveFileItem[]),
      })),
    );
    const expandedCount = childrenLists.reduce(
      (sum, entry) =>
        sum +
        entry.items.filter(
          (item) => item.mimeType === FOLDER_MIME || MODEL_EXT_RE.test(item.name),
        ).length,
      0,
    );
    if (expandedCount > rootFolders.length) {
      targetRoots = childrenLists.map((entry) => ({
        id: entry.folder.id,
        name: entry.folder.name,
        prefetchedFiles: entry.items,
      }));
    }
  }

  return await sampleBallsFromRoots(null, targetRoots, onProgress, targetCount, resourceKey);
}

export async function pickBallsFromConvertedGlb(
  accessToken: string,
  onProgress?: (msg: string) => void,
  targetCount = DRIVE_BALL_PICK_COUNT,
): Promise<{ balls: DrivePickedBall[]; folderCount: number; inventory: DriveInventoryItem[] }> {
  onProgress?.('Searching Drive for converted_glb folders...');

  // 1. Find converted_glb folders (exact match first, then substring)
  let rootFolders = (
    await driveListFiles(
      accessToken,
      `mimeType = '${FOLDER_MIME}' and name = 'converted_glb' and trashed = false`,
      100,
    )
  ).files;

  if (!rootFolders.length) {
    rootFolders = (
      await driveListFiles(
        accessToken,
        `mimeType = '${FOLDER_MIME}' and name contains 'converted_glb' and trashed = false`,
        100,
      )
    ).files;
  }

  // Fallback if user has no converted_glb folder match
  if (!rootFolders.length) {
    onProgress?.('Scanning Drive for 3D ball files (.glb / .gltf / .obj)...');
    const directFiles = (
      await driveListFiles(
        accessToken,
        `(name contains '.glb' or name contains '.gltf' or name contains '.obj') and mimeType != '${FOLDER_MIME}' and trashed = false`,
        500,
      )
    ).files.filter((f) => MODEL_EXT_RE.test(f.name));

    if (!directFiles.length) {
      throw new Error('No converted_glb folders or .glb/.gltf/.obj models found in your Drive');
    }
    shuffleInPlace(directFiles);
    const allBalls: DrivePickedBall[] = directFiles.map((f) => {
      const extMatch = f.name.toLowerCase().match(/\.(glb|gltf|obj)$/);
      const ext = (extMatch ? extMatch[1] : 'glb') as 'glb' | 'gltf' | 'obj';
      return {
        id: f.id,
        name: f.name,
        folderName: 'Google Drive',
        ext,
      };
    });
    return {
      balls: allBalls.slice(0, targetCount),
      folderCount: allBalls.length,
      inventory: allBalls.map((ball) => ({ kind: 'file', ball })),
    };
  }

  return await sampleBallsFromRoots(
    accessToken,
    rootFolders.map((f) => ({ id: f.id, name: f.name })),
    onProgress,
    targetCount,
  );
}

async function probeFolderForBall(
  accessToken: string | null | undefined,
  folder: { id: string; name: string; parentFolderId?: string },
  resourceKey?: string,
  depth = 0,
): Promise<DrivePickedBall | null> {
  const res = await listFolderChildren(accessToken, folder.id, 100, undefined, resourceKey);
  const direct = pickModelFromChildren(res.files, folder.name, folder.id, folder.parentFolderId);
  if (direct) return direct;

  if (depth >= 3) return null;

  const subFolders = res.files.filter(
    (f) => f.mimeType === FOLDER_MIME && !f.name.startsWith('__') && !f.name.startsWith('.'),
  );
  // Skip texture-only subfolders first when searching for the 3D model
  subFolders.sort((a, b) => {
    const aTex = /^(textures?|tex|maps?|images?|materials?)$/i.test(a.name) ? 1 : 0;
    const bTex = /^(textures?|tex|maps?|images?|materials?)$/i.test(b.name) ? 1 : 0;
    return aTex - bTex;
  });

  for (const nested of subFolders.slice(0, 6)) {
    const found = await probeFolderForBall(
      accessToken,
      {
        id: nested.id,
        name: `${folder.name}/${nested.name}`,
        parentFolderId: folder.id,
      },
      resourceKey,
      depth + 1,
    ).catch(() => null);
    if (found) return found;
  }
  return null;
}

export async function pickRandomBallFromInventory(
  accessToken: string | null | undefined,
  inventory: DriveInventoryItem[],
  excludeBallId?: string,
): Promise<DrivePickedBall | null> {
  if (!inventory.length) return null;
  const maxAttempts = Math.min(10, inventory.length);
  const triedIndices = new Set<number>();

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    let idx = Math.floor(Math.random() * inventory.length);
    let guard = 0;
    while (triedIndices.has(idx) && guard < 12) {
      idx = Math.floor(Math.random() * inventory.length);
      guard++;
    }
    triedIndices.add(idx);

    const item = inventory[idx];
    if (item.kind === 'file') {
      if (excludeBallId && item.ball.id === excludeBallId && inventory.length > 1) continue;
      return item.ball;
    }

    const found = await probeFolderForBall(accessToken, item).catch(() => null);
    if (found && (!excludeBallId || found.id !== excludeBallId || inventory.length <= 1)) {
      return found;
    }
  }
  return null;
}

export interface DeepFolderAssets {
  images: Array<{ id: string; name: string }>;
  mtls: Array<{ id: string; name: string }>;
  bins: Array<{ id: string; name: string }>;
}

export async function listDeepFolderAssets(
  accessToken: string | null | undefined,
  rootFolderId: string,
  maxDepth = 3,
): Promise<DeepFolderAssets> {
  const images: Array<{ id: string; name: string }> = [];
  const mtls: Array<{ id: string; name: string }> = [];
  const bins: Array<{ id: string; name: string }> = [];
  const seenIds = new Set<string>();

  const walk = async (folderId: string, depth: number): Promise<void> => {
    const res = await listFolderChildren(accessToken, folderId, 200);
    const subFolders: DriveFileItem[] = [];
    for (const item of res.files) {
      if (seenIds.has(item.id)) continue;
      seenIds.add(item.id);
      if (item.mimeType === FOLDER_MIME) {
        subFolders.push(item);
      } else if (TEX_EXT_RE.test(item.name)) {
        images.push({ id: item.id, name: item.name });
      } else if (/\.mtl$/i.test(item.name)) {
        mtls.push({ id: item.id, name: item.name });
      } else if (/\.bin$/i.test(item.name)) {
        bins.push({ id: item.id, name: item.name });
      }
    }
    if (depth < maxDepth && subFolders.length > 0) {
      await Promise.all(subFolders.slice(0, 8).map((sf) => walk(sf.id, depth + 1)));
    }
  };

  await walk(rootFolderId, 0);
  return { images, mtls, bins };
}

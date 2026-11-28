import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const DRIVE_ID_RE = /^[a-zA-Z0-9_-]{10,120}$/;
const RESOURCE_KEY_RE = /^[a-zA-Z0-9_-]{4,64}$/;
const FOLDER_MIME = 'application/vnd.google-apps.folder';
const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

interface PublicDriveItem {
  id: string;
  name: string;
  mimeType: string;
}

function isAllowedGoogleUrl(rawUrl: string): boolean {
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== 'https:') return false;
    const h = u.hostname.toLowerCase();
    return (
      h === 'drive.google.com' ||
      h === 'drive.usercontent.google.com' ||
      h.endsWith('.googleusercontent.com') ||
      h.endsWith('.google.com')
    );
  } catch {
    return false;
  }
}

function isAccountsLoginUrl(rawUrl: string): boolean {
  try {
    return new URL(rawUrl).hostname.toLowerCase() === 'accounts.google.com';
  } catch {
    return false;
  }
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) =>
      String.fromCodePoint(parseInt(hex, 16)),
    )
    .replace(/&#([0-9]+);/g, (_, dec: string) => String.fromCodePoint(parseInt(dec, 10)));
}

function extractDriveIdFromHref(href: string): string | null {
  const folderMatch = href.match(/\/folders\/([a-zA-Z0-9_-]{10,120})/);
  if (folderMatch) return folderMatch[1];
  const fileMatch = href.match(/\/file\/d\/([a-zA-Z0-9_-]{10,120})/);
  if (fileMatch) return fileMatch[1];
  const docsMatch = href.match(/\/d\/([a-zA-Z0-9_-]{10,120})/);
  if (docsMatch) return docsMatch[1];
  const idMatch = href.match(/[?&]id=([a-zA-Z0-9_-]{10,120})/);
  if (idMatch) return idMatch[1];
  return null;
}

function inferMimeFromFilename(name: string, isFolder: boolean): string {
  if (isFolder) return FOLDER_MIME;
  const lower = name.toLowerCase();
  if (lower.endsWith('.glb')) return 'model/gltf-binary';
  if (lower.endsWith('.gltf')) return 'model/gltf+json';
  if (lower.endsWith('.obj')) return 'text/plain';
  if (lower.endsWith('.mtl')) return 'text/plain';
  if (lower.endsWith('.bin')) return 'application/octet-stream';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.webp')) return 'image/webp';
  return 'application/octet-stream';
}

function parseEmbeddedFolderHtml(html: string, rootFolderId: string): PublicDriveItem[] {
  const items: PublicDriveItem[] = [];
  const seen = new Set<string>();

  // Match only exact flip-entry containers (never child classes like flip-entry-visual or flip-entry-info)
  const entryStartRe =
    /<div\b[^>]*\bclass=(?:"(?:[^"]*\s)?flip-entry(?:\s[^"]*)?"|'(?:[^']*\s)?flip-entry(?:\s[^']*)?')[^>]*>/gi;
  const starts: number[] = [];
  let m: RegExpExecArray | null;
  while ((m = entryStartRe.exec(html)) !== null) {
    starts.push(m.index);
  }

  for (let i = 0; i < starts.length; i++) {
    const start = starts[i];
    const end = i + 1 < starts.length ? starts[i + 1] : html.length;
    const chunk = html.slice(start, end);

    const idAttrMatch = chunk.match(/\bid=(?:"entry-([a-zA-Z0-9_-]{10,120})"|'entry-([a-zA-Z0-9_-]{10,120})')/i);
    const hrefMatch = chunk.match(/<a\b[^>]*\bhref=(?:"([^"]+)"|'([^']+)')/i);
    const titleMatch = chunk.match(
      /<div\b[^>]*\bclass=(?:"[^"]*flip-entry-title[^"]*"|'[^']*flip-entry-title[^']*')[^>]*>([\s\S]*?)<\/div>/i,
    );

    const rawHref = hrefMatch ? (hrefMatch[1] ?? hrefMatch[2] ?? '') : '';
    const href = decodeHtmlEntities(rawHref);
    const attrId = idAttrMatch?.[1] ?? idAttrMatch?.[2];
    const id = attrId ?? (href ? extractDriveIdFromHref(href) : null);
    if (!id || id === rootFolderId || seen.has(id)) continue;

    const rawTitle = titleMatch ? titleMatch[1].replace(/<[^>]+>/g, '') : '';
    const name = decodeHtmlEntities(rawTitle).trim();
    if (!name) continue;

    const isFolder =
      /\/folders\//i.test(href) ||
      /icon_1[01]_folder|folder_shared|flip-entry-folder|application\/vnd\.google-apps\.folder|alt=(?:"Folder"|'Folder')|aria-label=(?:"[^"]*Folder[^"]*"|'[^']*Folder[^']*')/i.test(
        chunk,
      );

    seen.add(id);
    items.push({
      id,
      name,
      mimeType: inferMimeFromFilename(name, isFolder),
    });
  }

  return items;
}

function extractJsSingleQuotedLiteral(source: string, markerRegex: RegExp): string | null {
  const m = markerRegex.exec(source);
  if (!m) return null;
  let i = m.index + m[0].length;
  let out = '';
  while (i < source.length) {
    const ch = source[i];
    if (ch === "'") return out;
    if (ch === '\\' && i + 1 < source.length) {
      const next = source[i + 1];
      if (next === 'x' && i + 3 < source.length) {
        const hex = source.slice(i + 2, i + 4);
        if (/^[0-9a-fA-F]{2}$/.test(hex)) {
          out += String.fromCharCode(parseInt(hex, 16));
          i += 4;
          continue;
        }
      } else if (next === 'u' && i + 5 < source.length) {
        const hex = source.slice(i + 2, i + 6);
        if (/^[0-9a-fA-F]{4}$/.test(hex)) {
          out += String.fromCharCode(parseInt(hex, 16));
          i += 6;
          continue;
        }
      } else if (next === 'n') {
        out += '\n';
        i += 2;
        continue;
      } else if (next === 'r') {
        out += '\r';
        i += 2;
        continue;
      } else if (next === 't') {
        out += '\t';
        i += 2;
        continue;
      } else if (next === 'b') {
        out += '\b';
        i += 2;
        continue;
      } else if (next === 'f') {
        out += '\f';
        i += 2;
        continue;
      } else if (next === '/' || next === '\\' || next === "'" || next === '"') {
        out += next;
        i += 2;
        continue;
      }
      out += next;
      i += 2;
      continue;
    }
    out += ch;
    i++;
  }
  return null;
}

function collectDriveNodes(node: unknown, rootFolderId: string, items: PublicDriveItem[], seen: Set<string>): void {
  if (!Array.isArray(node)) return;
  if (
    typeof node[0] === 'string' &&
    DRIVE_ID_RE.test(node[0]) &&
    typeof node[2] === 'string' &&
    typeof node[3] === 'string' &&
    node[0] !== rootFolderId &&
    !seen.has(node[0])
  ) {
    seen.add(node[0]);
    items.push({
      id: node[0],
      name: node[2],
      mimeType: node[3],
    });
    return;
  }
  for (const child of node) {
    if (Array.isArray(child)) collectDriveNodes(child, rootFolderId, items, seen);
  }
}

function parseDriveIvdHtml(html: string, rootFolderId: string): PublicDriveItem[] {
  const items: PublicDriveItem[] = [];
  const seen = new Set<string>();

  const decodedIvd = extractJsSingleQuotedLiteral(html, /window\[['"]_DRIVE_ivd['"]\]\s*=\s*'/);
  if (decodedIvd) {
    try {
      const parsed = JSON.parse(decodedIvd) as unknown;
      collectDriveNodes(parsed, rootFolderId, items, seen);
    } catch {
      // Fallback: extract [id, [...], name, mimeType] patterns if JSON has non-standard tokens
      const tupleRe =
        /\["([a-zA-Z0-9_-]{10,120})",\[[^\]]*\],"((?:\\.|[^"\\])+)","(application\/[^"]+|model\/[^"]+|image\/[^"]+|text\/[^"]+|audio\/[^"]+|video\/[^"]+)"/g;
      let tm: RegExpExecArray | null;
      while ((tm = tupleRe.exec(decodedIvd)) !== null) {
        const id = tm[1];
        if (id === rootFolderId || seen.has(id)) continue;
        seen.add(id);
        let name = tm[2];
        try {
          name = JSON.parse(`"${tm[2]}"`) as string;
        } catch {
          // keep raw name
        }
        items.push({ id, name, mimeType: tm[3] });
      }
    }
  }

  if (items.length === 0) {
    // Secondary fallback: scan AF_initDataCallback blocks for Drive folder item tuples
    const cbRe = /AF_initDataCallback\(\s*\{[\s\S]*?\bdata:([\s\S]*?)(?:,\s*sideChannel:|\}\s*\))/g;
    let cm: RegExpExecArray | null;
    while ((cm = cbRe.exec(html)) !== null) {
      const candidate = cm[1].trim();
      if (!candidate.startsWith('[')) continue;
      try {
        const parsed = JSON.parse(candidate) as unknown;
        collectDriveNodes(parsed, rootFolderId, items, seen);
      } catch {
        // ignore non-JSON callback blocks
      }
    }
  }

  return items;
}

async function listPublicDriveFolder(
  folderId: string,
  resourceKey?: string,
): Promise<PublicDriveItem[]> {
  const rkQuery = resourceKey ? `&resourcekey=${encodeURIComponent(resourceKey)}` : '';
  const embeddedUrl = `https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(folderId)}${rkQuery}#list`;
  const embeddedRes = await fetch(embeddedUrl, {
    headers: {
      'User-Agent': BROWSER_UA,
      Accept: 'text/html,application/xhtml+xml',
      'Accept-Language': 'en-US,en;q=0.9',
    },
    redirect: 'follow',
    signal: AbortSignal.timeout(20000),
  });

  if (isAccountsLoginUrl(embeddedRes.url) || embeddedRes.status === 401 || embeddedRes.status === 403) {
    throw new Error('PRIVATE_FOLDER');
  }
  if (embeddedRes.status === 404) {
    throw new Error('NOT_FOUND');
  }

  let items: PublicDriveItem[] = [];
  if (embeddedRes.ok) {
    const html = await embeddedRes.text();
    if (/accounts\.google\.com\/ServiceLogin/i.test(html) && !html.includes('flip-entry')) {
      throw new Error('PRIVATE_FOLDER');
    }
    items = parseEmbeddedFolderHtml(html, folderId);
  }

  // Fallback to standard folder HTML (_DRIVE_ivd / AF_initDataCallback) if embedded view returned nothing
  if (items.length === 0) {
    const rkFolder = resourceKey ? `?usp=sharing&resourcekey=${encodeURIComponent(resourceKey)}` : '?usp=sharing';
    const folderUrl = `https://drive.google.com/drive/folders/${encodeURIComponent(folderId)}${rkFolder}`;
    const folderRes = await fetch(folderUrl, {
      headers: {
        'User-Agent': BROWSER_UA,
        Accept: 'text/html,application/xhtml+xml',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(20000),
    });

    if (isAccountsLoginUrl(folderRes.url) || folderRes.status === 401 || folderRes.status === 403) {
      throw new Error('PRIVATE_FOLDER');
    }
    if (folderRes.status === 404) {
      throw new Error('NOT_FOUND');
    }
    if (folderRes.ok) {
      const html = await folderRes.text();
      if (/accounts\.google\.com\/ServiceLogin/i.test(html) && !html.includes('_DRIVE_ivd')) {
        throw new Error('PRIVATE_FOLDER');
      }
      items = parseDriveIvdHtml(html, folderId);
    }
  }

  return items;
}

function buildConfirmDownloadUrlFromHtml(html: string, fallbackId: string): string | null {
  const formActionMatch = html.match(/<form[^>]+action="([^"]+)"[^>]*>([\s\S]*?)<\/form>/i);
  if (formActionMatch) {
    const action = decodeHtmlEntities(formActionMatch[1]);
    if (isAllowedGoogleUrl(action)) {
      const url = new URL(action);
      const inputRe = /<input[^>]+name="([^"]+)"[^>]+value="([^"]*)"/gi;
      let m: RegExpExecArray | null;
      while ((m = inputRe.exec(formActionMatch[2])) !== null) {
        url.searchParams.set(decodeHtmlEntities(m[1]), decodeHtmlEntities(m[2]));
      }
      if (!url.searchParams.has('id')) url.searchParams.set('id', fallbackId);
      if (!url.searchParams.has('confirm')) url.searchParams.set('confirm', 't');
      return url.toString();
    }
  }

  const confirmMatch = html.match(/confirm=([a-zA-Z0-9_-]+)/);
  const uuidMatch = html.match(/uuid=([a-zA-Z0-9_-]+)/);
  if (confirmMatch) {
    return `https://drive.usercontent.google.com/download?id=${encodeURIComponent(fallbackId)}&export=download&confirm=${encodeURIComponent(confirmMatch[1])}${uuidMatch ? `&uuid=${encodeURIComponent(uuidMatch[1])}` : ''}`;
  }
  return null;
}

function looksLikeHtmlBuffer(buf: Buffer, contentType: string): boolean {
  if (contentType.includes('text/html')) return true;
  const head = buf.subarray(0, Math.min(256, buf.length)).toString('utf8').trimStart().toLowerCase();
  return head.startsWith('<!doctype html') || head.startsWith('<html') || head.startsWith('<head');
}

async function fetchPublicDriveFile(fileId: string): Promise<{ buf: Buffer; contentType: string }> {
  const candidates = [
    `https://drive.usercontent.google.com/download?id=${encodeURIComponent(fileId)}&export=download&confirm=t`,
    `https://drive.google.com/uc?export=download&id=${encodeURIComponent(fileId)}`,
  ];

  let lastStatus = 404;
  for (const url of candidates) {
    const res = await fetch(url, {
      headers: { 'User-Agent': BROWSER_UA },
      redirect: 'follow',
      signal: AbortSignal.timeout(45000),
    });

    if (isAccountsLoginUrl(res.url) || res.status === 401 || res.status === 403) {
      throw new Error('PRIVATE_FILE');
    }
    if (!res.ok) {
      lastStatus = res.status;
      continue;
    }
    if (!isAllowedGoogleUrl(res.url)) {
      throw new Error('DISALLOWED_REDIRECT');
    }

    const contentType = (res.headers.get('content-type') || 'application/octet-stream').toLowerCase();
    const buf = Buffer.from(await res.arrayBuffer());

    if (looksLikeHtmlBuffer(buf, contentType)) {
      const html = buf.subarray(0, Math.min(32768, buf.length)).toString('utf8');
      if (/accounts\.google\.com\/ServiceLogin/i.test(html)) {
        throw new Error('PRIVATE_FILE');
      }
      const confirmUrl = buildConfirmDownloadUrlFromHtml(html, fileId);
      if (confirmUrl && isAllowedGoogleUrl(confirmUrl)) {
        const res2 = await fetch(confirmUrl, {
          headers: { 'User-Agent': BROWSER_UA },
          redirect: 'follow',
          signal: AbortSignal.timeout(45000),
        });
        if (res2.ok && isAllowedGoogleUrl(res2.url)) {
          const ct2 = (res2.headers.get('content-type') || 'application/octet-stream').toLowerCase();
          const buf2 = Buffer.from(await res2.arrayBuffer());
          if (!looksLikeHtmlBuffer(buf2, ct2)) {
            return { buf: buf2, contentType: ct2 };
          }
        }
      }
      continue;
    }

    return { buf, contentType };
  }

  throw new Error(`HTTP_${lastStatus}`);
}

async function startServer(): Promise<void> {
  const app = express();

  app.get('/api/public-drive/folder', async (req: Request, res: Response) => {
    const rawId = typeof req.query.id === 'string' ? req.query.id.trim() : '';
    const rawRk = typeof req.query.resourcekey === 'string' ? req.query.resourcekey.trim() : '';
    if (!DRIVE_ID_RE.test(rawId)) {
      res.status(400).json({ error: 'Invalid Google Drive folder ID' });
      return;
    }
    const resourceKey = rawRk && RESOURCE_KEY_RE.test(rawRk) ? rawRk : undefined;

    try {
      const files = await listPublicDriveFolder(rawId, resourceKey);
      res.setHeader('Cache-Control', 'no-store');
      res.json({ files });
    } catch (err) {
      const code = err instanceof Error ? err.message : 'UNKNOWN';
      if (code === 'PRIVATE_FOLDER') {
        res.status(403).json({
          error:
            'This Google Drive folder is private. Set sharing to "Anyone with the link" or sign in with Google.',
        });
        return;
      }
      if (code === 'NOT_FOUND') {
        res.status(404).json({ error: 'Google Drive folder not found.' });
        return;
      }
      res.status(502).json({ error: 'Failed to read public Google Drive folder.' });
    }
  });

  app.get('/api/public-drive/file', async (req: Request, res: Response) => {
    const rawId = typeof req.query.id === 'string' ? req.query.id.trim() : '';
    if (!DRIVE_ID_RE.test(rawId)) {
      res.status(400).json({ error: 'Invalid Google Drive file ID' });
      return;
    }

    try {
      const { buf, contentType } = await fetchPublicDriveFile(rawId);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.send(buf);
    } catch (err) {
      const code = err instanceof Error ? err.message : 'UNKNOWN';
      if (code === 'PRIVATE_FILE') {
        res.status(403).json({
          error: 'Google Drive file is private. Make sure sharing is "Anyone with the link".',
        });
        return;
      }
      res.status(502).json({ error: 'Failed to download public Google Drive file.' });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(__dirname, 'dist');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();

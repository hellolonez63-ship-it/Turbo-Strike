export const DRIVE_ID_RE = /^[a-zA-Z0-9_-]{10,120}$/;
export const RESOURCE_KEY_RE = /^[a-zA-Z0-9_-]{4,64}$/;
const FOLDER_MIME = 'application/vnd.google-apps.folder';
const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

export interface PublicDriveItem {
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

export function parseEmbeddedFolderHtml(html: string, rootFolderId: string): PublicDriveItem[] {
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

export function parseDriveIvdHtml(html: string, rootFolderId: string): PublicDriveItem[] {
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

/** Never follow a Google redirect to an arbitrary host. */
async function fetchGoogle(url: string, signal: AbortSignal): Promise<Response> {
  for (let redirects = 0; redirects <= 5; redirects++) {
    if (isAccountsLoginUrl(url)) throw new Error('SIGN_IN_REQUIRED');
    if (!isAllowedGoogleUrl(url)) throw new Error('DISALLOWED_REDIRECT');
    const response = await fetch(url, {
      headers: {
        'User-Agent': BROWSER_UA,
        Accept: 'text/html,application/xhtml+xml,*/*',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      redirect: 'manual', signal,
    });
    if (![301, 302, 303, 307, 308].includes(response.status)) return response;
    const location = response.headers.get('location');
    await response.body?.cancel();
    if (!location) throw new Error('INVALID_REDIRECT');
    url = new URL(location, url).toString();
  }
  throw new Error('TOO_MANY_REDIRECTS');
}

export async function listPublicDriveFolder(
  folderId: string,
  resourceKey?: string,
  requestSignal?: AbortSignal,
): Promise<PublicDriveItem[]> {
  const signal = AbortSignal.any([AbortSignal.timeout(30_000), ...(requestSignal ? [requestSignal] : [])]);
  const params = new URLSearchParams({ id: folderId });
  if (resourceKey) params.set('resourcekey', resourceKey);
  const standard = new URL(`https://drive.google.com/drive/folders/${encodeURIComponent(folderId)}`);
  standard.searchParams.set('usp', 'sharing');
  if (resourceKey) standard.searchParams.set('resourcekey', resourceKey);
  const views = [
    { url: `https://drive.google.com/embeddedfolderview?${params}`, parse: parseEmbeddedFolderHtml },
    { url: standard.toString(), parse: parseDriveIvdHtml },
  ];
  let lastError: unknown = new Error('FOLDER_PARSE_FAILED');
  let recognizedEmpty = false;
  for (const view of views) {
    try {
      const response = await fetchGoogle(view.url, signal);
      if (!response.ok) {
        await response.body?.cancel();
        if (response.status === 401 || response.status === 403) throw new Error('PRIVATE_FOLDER');
        if (response.status === 404) throw new Error('NOT_FOUND');
        if (response.status === 429) throw new Error('RATE_LIMITED');
        throw new Error(`HTTP_${response.status}`);
      }
      const html = await response.text();
      const items = view.parse(html, folderId);
      if (items.length) return items;
      // A public page can contain a Sign in link. It does not mean the folder is private.
      if (/_DRIVE_ivd|flip-empty|This folder is empty/i.test(html)) recognizedEmpty = true;
    } catch (error) {
      if (signal.aborted) throw error;
      lastError = error;
      // Embedded listings sometimes fail even for a working standard folder page.
    }
  }
  if (recognizedEmpty) return [];
  throw lastError;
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

/** Validate the download/confirmation response, then stream model bytes on demand. */
export async function openPublicDriveFile(
  fileId: string,
  resourceKey?: string,
  requestSignal?: AbortSignal,
): Promise<Response> {
  const signal = AbortSignal.any([AbortSignal.timeout(45_000), ...(requestSignal ? [requestSignal] : [])]);
  const params = new URLSearchParams({ id: fileId, export: 'download', confirm: 't' });
  if (resourceKey) params.set('resourcekey', resourceKey);
  const candidates = [
    `https://drive.usercontent.google.com/download?${params}`,
    `https://drive.google.com/uc?${params}`,
  ];
  let lastError: unknown = new Error('DOWNLOAD_FAILED');
  for (let index = 0; index < candidates.length; index++) {
    try {
      const response = await fetchGoogle(candidates[index], signal);
      if (!response.ok) {
        await response.body?.cancel();
        if (response.status === 401 || response.status === 403) throw new Error('PRIVATE_FILE');
        if (response.status === 404) throw new Error('NOT_FOUND');
        if (response.status === 429) throw new Error('RATE_LIMITED');
        throw new Error(`HTTP_${response.status}`);
      }
      if (!response.body) throw new Error('EMPTY_DOWNLOAD');
      const reader = response.body.getReader();
      const first = await reader.read();
      if (first.done || !first.value.length) {
        await reader.cancel();
        throw new Error('EMPTY_DOWNLOAD');
      }
      const contentType = response.headers.get('content-type') || 'application/octet-stream';
      const head = new TextDecoder().decode(first.value.subarray(0, 256)).trimStart().toLowerCase();
      if (contentType.toLowerCase().includes('text/html') || /^(<!doctype html|<html|<head)/.test(head)) {
        // Keep only a bounded confirmation page, never an entire model in memory.
        const chunks = [first.value.subarray(0, 65536)];
        let length = chunks[0].length;
        try {
          while (length < 65536) {
            const chunk = await reader.read();
            if (chunk.done) break;
            const part = chunk.value.subarray(0, 65536 - length);
            chunks.push(part); length += part.length;
          }
        } finally { await reader.cancel(); }
        const page = new Uint8Array(length);
        let offset = 0;
        for (const chunk of chunks) { page.set(chunk, offset); offset += chunk.length; }
        const html = new TextDecoder().decode(page);
        if (/download quota|too many users|quota exceeded/i.test(html)) throw new Error('RATE_LIMITED');
        if (/<title>\s*Sign in|id=["']gaia_loginform/i.test(html)) throw new Error('PRIVATE_FILE');
        const confirmUrl = buildConfirmDownloadUrlFromHtml(html, fileId);
        // Allow one confirmation hop; do not loop on repeated warning pages.
        if (confirmUrl && candidates.length < 3 && !candidates.includes(confirmUrl)) candidates.push(confirmUrl);
        throw new Error('DOWNLOAD_CONFIRMATION_FAILED');
      }
      const headers = new Headers({ 'Content-Type': contentType });
      const length = response.headers.get('content-length');
      if (length && /^\d+$/.test(length) && !response.headers.has('content-encoding')) {
        headers.set('Content-Length', length);
      }
      const stream = new ReadableStream<Uint8Array>({
        start(controller) { controller.enqueue(first.value); },
        async pull(controller) {
          try {
            const chunk = await reader.read();
            if (chunk.done) controller.close();
            else controller.enqueue(chunk.value);
          } catch (error) { controller.error(error); }
        },
        cancel(reason) { return reader.cancel(reason); },
      });
      return new Response(stream, { headers });
    } catch (error) {
      if (signal.aborted) throw error;
      lastError = error;
    }
  }
  throw lastError;
}

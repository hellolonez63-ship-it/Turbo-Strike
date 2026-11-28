export type AssetBufferKind =
  | 'glb'
  | 'gltf'
  | 'obj'
  | 'image/png'
  | 'image/jpeg'
  | 'image/webp'
  | 'image/dds'
  | 'image/tga'
  | 'image/bmp'
  | 'html'
  | 'unknown';

export interface FontFaceEntry {
  name: string;
  w: number;
  italic: boolean;
  url: string;
}

const activeFontUrls: string[] = [];

export function clearFontBlobUrls(): void {
  while (activeFontUrls.length) {
    const u = activeFontUrls.pop();
    if (u) URL.revokeObjectURL(u);
  }
}

export function detectFontMeta(filename: string): { w: number; italic: boolean } {
  const n = filename.toLowerCase();
  let w = 400;
  if (n.includes('thin') || n.includes('hairline')) w = 150;
  else if (n.includes('extralight') || n.includes('ultralight')) w = 200;
  else if (n.includes('light')) w = 300;
  else if (n.includes('semilight')) w = 350;
  else if (n.includes('medium')) w = 500;
  else if (n.includes('semibold') || n.includes('demibold')) w = 600;
  else if (
    n.includes('ultrabold') ||
    n.includes('extrabold') ||
    n.includes('ultra') ||
    n.includes('heavy') ||
    n.includes('black')
  ) {
    w = 850;
  } else if (n.includes('bold')) {
    w = 700;
  }
  return { w, italic: n.includes('italic') || n.includes('oblique') };
}

export function applyCustomFontFiles(fileList: FileList | File[]): string | null {
  const styleEl = document.getElementById('custom-font-style');
  const files = Array.from(fileList || []).filter((f) => /\.(ttf|otf|woff2?)$/i.test(f.name));
  if (!files.length) return null;

  clearFontBlobUrls();
  const faces: FontFaceEntry[] = files.map((file) => {
    const meta = detectFontMeta(file.name);
    const url = URL.createObjectURL(file);
    activeFontUrls.push(url);
    return { name: file.name, w: meta.w, italic: meta.italic, url };
  });

  const normals = faces.filter((f) => !f.italic).sort((a, b) => a.w - b.w);
  const italics = faces.filter((f) => f.italic).sort((a, b) => a.w - b.w);

  const buildRules = (list: FontFaceEntry[], style: 'normal' | 'italic'): string => {
    if (!list.length) return '';
    if (list.length === 1) {
      return `@font-face { font-family: 'CustomUserFont'; src: url('${list[0].url}'); font-weight: 100 950; font-style: ${style}; }\n`;
    }
    return list
      .map((f, i) => {
        const minW = i === 0 ? 100 : Math.floor((list[i - 1].w + f.w) / 2) + 1;
        const maxW = i === list.length - 1 ? 950 : Math.floor((f.w + list[i + 1].w) / 2);
        return `@font-face { font-family: 'CustomUserFont'; src: url('${f.url}'); font-weight: ${minW} ${maxW}; font-style: ${style}; }\n`;
      })
      .join('');
  };

  let css = buildRules(normals, 'normal') + buildRules(italics, 'italic');
  if (!normals.length && italics.length) {
    css += `@font-face { font-family: 'CustomUserFont'; src: url('${italics[0].url}'); font-weight: 100 950; font-style: normal; }\n`;
  }
  css += `*, *::before, *::after, html, body, button, input, select, textarea, .font-display, .font-mono-num { font-family: 'CustomUserFont', 'Oxanium', 'Plus Jakarta Sans', sans-serif !important; }`;
  if (styleEl) styleEl.textContent = css;

  return faces.length === 1 ? `FONT: ${faces[0].name}` : `FONT LOADED (${faces.length})`;
}

export function resetCustomFonts(): void {
  const styleEl = document.getElementById('custom-font-style');
  if (styleEl) styleEl.textContent = '';
  clearFontBlobUrls();
}

export function buildTargetUrls(raw: string): string[] {
  const trimmed = (raw || '').trim();
  if (!trimmed) return [];
  const m = trimmed.match(
    /(?:drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:[^#]*&)?id=)|drive\.usercontent\.google\.com\/download\?(?:[^#]*&)?id=)([a-zA-Z0-9_-]{10,})/,
  );
  if (m) {
    const id = m[1];
    return [
      `/api/public-drive/file?id=${encodeURIComponent(id)}`,
      `https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`,
      `https://drive.google.com/uc?export=download&id=${id}`,
    ];
  }
  return [trimmed];
}

async function fetchWithTimeout(url: string, ms = 20000): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, {
      signal: ctrl.signal,
      mode: url.startsWith('/') ? 'same-origin' : 'cors',
    });
  } finally {
    clearTimeout(timer);
  }
}

export function sniffBuffer(buf: ArrayBuffer): AssetBufferKind {
  const bytes = new Uint8Array(buf, 0, Math.min(256, buf.byteLength));
  if (bytes.length >= 4 && bytes[0] === 0x67 && bytes[1] === 0x6c && bytes[2] === 0x54 && bytes[3] === 0x46) {
    return 'glb';
  }
  if (bytes.length >= 4 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return 'image/png';
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }
  if (bytes.length >= 12 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[8] === 0x57 && bytes[9] === 0x45) {
    return 'image/webp';
  }
  if (bytes.length >= 4 && bytes[0] === 0x44 && bytes[1] === 0x44 && bytes[2] === 0x53 && bytes[3] === 0x20) {
    return 'image/dds';
  }
  if (bytes.length >= 2 && bytes[0] === 0x42 && bytes[1] === 0x4d) {
    return 'image/bmp';
  }
  const head = new TextDecoder().decode(bytes).trimStart().toLowerCase();
  if (head.startsWith('{') && (head.includes('"asset"') || head.includes('"scenes"') || head.includes('"nodes"'))) {
    return 'gltf';
  }
  if (head.startsWith('<')) return 'html';
  if (/^(#|v\s|vt\s|vn\s|o\s|g\s|mtllib\s)/m.test(head)) return 'obj';
  return 'unknown';
}

export async function fetchAssetBufferViaRelays(
  rawUrl: string,
  onStatus: (msg: string) => void,
): Promise<{ buf: ArrayBuffer; kind: AssetBufferKind; via: string }> {
  const targets = buildTargetUrls(rawUrl);
  if (!targets.length) throw new Error('Empty URL');

  const relays: Array<{ name: string; fn: (u: string) => string }> = [
    { name: 'Direct', fn: (u) => u },
    { name: 'cors.dev', fn: (u) => `https://proxy.cors.dev/?url=${encodeURIComponent(u)}` },
    { name: 'allorigins', fn: (u) => `https://api.allorigins.win/raw?url=${encodeURIComponent(u)}` },
    { name: 'cors.sh', fn: (u) => `https://proxy.cors.sh/${u}` },
  ];

  let lastErr = 'Unreachable';
  for (const target of targets) {
    for (const relay of relays) {
      try {
        onStatus(`Fetching ball via ${relay.name}...`);
        const res = await fetchWithTimeout(relay.fn(target), 12000);
        if (!res.ok) {
          lastErr = `HTTP ${res.status}`;
          continue;
        }
        const buf = await res.arrayBuffer();
        if (!buf || buf.byteLength < 16) {
          lastErr = 'Empty file';
          continue;
        }
        let kind = sniffBuffer(buf);
        if (kind === 'html') {
          const html = new TextDecoder().decode(buf.slice(0, Math.min(8192, buf.byteLength)));
          const cm = html.match(/confirm=([a-zA-Z0-9_-]+)/);
          const um = html.match(/uuid=([a-zA-Z0-9_-]+)/);
          if (cm && target.includes('id=')) {
            const confirmUrl = `${target.split('&confirm=')[0]}&confirm=${cm[1]}${um ? '&uuid=' + um[1] : ''}`;
            const res2 = await fetchWithTimeout(relay.fn(confirmUrl), 12000);
            if (res2.ok) {
              const buf2 = await res2.arrayBuffer();
              const kind2 = sniffBuffer(buf2);
              if (kind2 !== 'html' && kind2 !== 'unknown') {
                return { buf: buf2, kind: kind2, via: relay.name };
              }
            }
          }
          lastErr = 'Returned HTML instead of GLB/GLTF';
          continue;
        }
        if (kind === 'unknown') {
          const txt = new TextDecoder().decode(buf.slice(0, Math.min(2048, buf.byteLength))).trimStart();
          if (txt.startsWith('{') && txt.includes('"asset"')) kind = 'gltf';
        }
        if (kind === 'unknown') {
          lastErr = 'Unsupported format';
          continue;
        }
        return { buf, kind, via: relay.name };
      } catch (err) {
        if (err instanceof Error) {
          lastErr = err.name === 'AbortError' ? 'Timeout' : err.message || 'Network error';
        } else {
          lastErr = 'Network error';
        }
      }
    }
  }
  throw new Error(lastErr);
}

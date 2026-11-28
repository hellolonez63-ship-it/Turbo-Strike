import {
  DRIVE_ID_RE, RESOURCE_KEY_RE, listPublicDriveFolder, openPublicDriveFile,
} from './publicDrive.ts';

type Services = {
  listFolder: typeof listPublicDriveFolder;
  openFile: typeof openPublicDriveFile;
};

function json(body: unknown, status = 200, extraHeaders: HeadersInit = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extraHeaders },
  });
}

function parameters(request: Request): { id: string; resourceKey?: string } | Response {
  if (request.method !== 'GET') return json({ code: 'METHOD_NOT_ALLOWED', error: 'Use GET for public Drive requests.' }, 405, { Allow: 'GET' });
  const url = new URL(request.url);
  const id = (url.searchParams.get('id') ?? '').trim();
  const resourceKey = (url.searchParams.get('resourcekey') ?? '').trim();
  if (!DRIVE_ID_RE.test(id)) return json({ code: 'INVALID_ID', error: 'Invalid Google Drive folder/file ID.' }, 400);
  if (resourceKey && !RESOURCE_KEY_RE.test(resourceKey)) return json({ code: 'INVALID_RESOURCE_KEY', error: 'Invalid Google Drive resource key.' }, 400);
  return { id, resourceKey: resourceKey || undefined };
}

function driveError(error: unknown): Response {
  const code = error instanceof Error ? error.message : 'UNKNOWN';
  if (['PRIVATE_FOLDER', 'PRIVATE_FILE', 'SIGN_IN_REQUIRED'].includes(code)) {
    return json({ code: 'DRIVE_ACCESS_REQUIRED', error: 'Google requires access to this Drive item. Check that the folder and model files allow "Anyone with the link" to view.' }, 403);
  }
  if (code === 'NOT_FOUND') return json({ code: 'DRIVE_NOT_FOUND', error: 'Google Drive could not find this item, or it is not publicly accessible.' }, 404);
  if (code === 'RATE_LIMITED') return json({ code: 'DRIVE_RATE_LIMITED', error: 'Google Drive download/listing limit reached. Wait before trying again.' }, 429, { 'Retry-After': '60' });
  if (error instanceof Error && ['TimeoutError', 'AbortError'].includes(error.name)) {
    return json({ code: 'DRIVE_TIMEOUT', error: 'The Google Drive request timed out or was cancelled. Try again later.' }, 504);
  }
  if (code === 'FOLDER_PARSE_FAILED') {
    return json({ code: 'DRIVE_LISTING_UNREADABLE', error: 'Google returned a folder page the public reader could not read. This is not a missing game endpoint.' }, 502);
  }
  return json({ code: 'DRIVE_UPSTREAM_FAILED', error: 'The game backend could not read Google Drive. The link may still be valid; check hosting connectivity and Google access limits.' }, 502);
}

/** Shared by Cloudflare Pages Functions, local Express and the legacy Netlify adapter. */
export function createPublicDriveHandlers(
  services: Services = { listFolder: listPublicDriveFolder, openFile: openPublicDriveFile },
  maxFileBytes = Infinity,
) {
  return {
    async folder(request: Request): Promise<Response> {
      const params = parameters(request);
      if (params instanceof Response) return params;
      try {
        const files = await services.listFolder(params.id, params.resourceKey, request.signal);
        return json({ files });
      } catch (error) { return driveError(error); }
    },
    async file(request: Request): Promise<Response> {
      const params = parameters(request);
      if (params instanceof Response) return params;
      try {
        const upstream = await services.openFile(params.id, params.resourceKey, request.signal);
        const length = upstream.headers.get('content-length');
        if (length && Number(length) > maxFileBytes) {
          await upstream.body?.cancel();
          return json({ code: 'MODEL_TOO_LARGE', error: 'This model exceeds this host\'s streaming response limit. Use a smaller model or a streaming host with a larger limit.' }, 413);
        }
        if (!upstream.body) return json({ code: 'EMPTY_DOWNLOAD', error: 'Google Drive returned no model bytes.' }, 502);
        const headers = new Headers({
          'Content-Type': upstream.headers.get('content-type') ?? 'application/octet-stream',
          'Cache-Control': 'public, max-age=300',
          'X-Content-Type-Options': 'nosniff',
          'Content-Security-Policy': "default-src 'none'; sandbox",
        });
        if (length) headers.set('Content-Length', length);
        // Stream rather than base64/buffering the model into a serverless JSON response.
        // Enforce a cap even if Google omits Content-Length. Once a stream starts,
        // an oversized response must terminate (its status can no longer be changed).
        let received = 0;
        const body = upstream.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
          transform(chunk, controller) {
            received += chunk.byteLength;
            if (received > maxFileBytes) throw new Error('Model exceeds the host streaming response limit');
            controller.enqueue(chunk);
          },
        }));
        return new Response(body, { headers });
      } catch (error) { return driveError(error); }
    },
  };
}

const handlers = createPublicDriveHandlers();
export const handlePublicDriveFolder = handlers.folder;
export const handlePublicDriveFile = handlers.file;

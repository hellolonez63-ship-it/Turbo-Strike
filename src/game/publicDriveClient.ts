import type { DriveFileItem } from './googleDriveBalls';

const DRIVE_ID = /^[a-zA-Z0-9_-]{10,120}$/;
const RESOURCE_KEY = /^[a-zA-Z0-9_-]{4,64}$/;
const API_ROOT = 'https://www.googleapis.com/drive/v3/files';

/** Public, read-only access. No Arena connector credentials or OAuth tokens are used here. */
export class PublicDriveClient {
  private pending = new Map<string, Promise<DriveFileItem[]>>();
  private cache = new Map<string, { until: number; files: DriveFileItem[] }>();
  private resourceKeys = new Map<string, string>();

  constructor(
    private readonly apiKey = '',
    private readonly request: typeof fetch = (...args) => fetch(...args),
  ) {}

  listFolder(folderId: string, resourceKey?: string): Promise<DriveFileItem[]> {
    if (!DRIVE_ID.test(folderId)) return Promise.reject(new Error('Invalid Google Drive folder ID'));
    if (resourceKey && RESOURCE_KEY.test(resourceKey)) this.rememberKey(folderId, resourceKey);
    const key = `${folderId}:${this.resourceKeys.get(folderId) ?? ''}`;
    const cached = this.cache.get(key);
    if (cached && cached.until > Date.now()) return Promise.resolve(cached.files);
    const pending = this.pending.get(key);
    if (pending) return pending;
    const job = this.readFolder(folderId).then((files) => {
      if (this.cache.size >= 256) this.cache.delete(this.cache.keys().next().value!);
      this.cache.set(key, { files, until: Date.now() + 60_000 });
      return files;
    });
    this.pending.set(key, job);
    const cleanup = () => { this.pending.delete(key); };
    void job.then(cleanup, cleanup);
    return job;
  }

  private rememberKey(id: string, key: string): void {
    if (this.resourceKeys.size >= 4096) this.resourceKeys.delete(this.resourceKeys.keys().next().value!);
    this.resourceKeys.set(id, key);
  }

  private headers(id: string): HeadersInit {
    const key = this.resourceKeys.get(id);
    return key ? { 'X-Goog-Drive-Resource-Keys': `${id}/${key}` } : {};
  }

  private async apiError(res: Response, action: string): Promise<Error> {
    let reason = '';
    try {
      const body = await res.json() as { error?: { errors?: Array<{ reason?: string }> } };
      reason = body.error?.errors?.[0]?.reason ?? '';
    } catch { /* Keep a useful error for non-JSON responses too. */ }
    if (reason === 'accessNotConfigured' || reason === 'serviceDisabled') {
      return new Error('Enable Google Drive API in the project that owns VITE_GOOGLE_DRIVE_API_KEY');
    }
    if (res.status === 404) return new Error(`Google Drive ${action} not found or not publicly accessible`);
    if (res.status === 401 || res.status === 403 || res.status === 400) {
      return new Error(`Google Drive ${action} request rejected (${res.status}); check the API key, its referrer restrictions, and public sharing`);
    }
    return new Error(`Google Drive ${action} request failed (${res.status})`);
  }

  private async checkBackendResponse(res: Response, action: string): Promise<void> {
    const isHtml = (res.headers.get('content-type') ?? '').toLowerCase().includes('text/html');
    if (isHtml) {
      await res.body?.cancel();
      throw new Error('The public Drive backend is missing: the host returned a website page instead of API data. Deploy the Cloudflare Pages Functions from this repository through a Git-based build; uploading only static dist files does not include the backend.');
    }
    if (res.ok) return;
    let message = res.status === 404
      ? 'The public Drive backend route was not found (404). Redeploy with the Cloudflare Pages Functions included.'
      : `Public Drive ${action} request failed (${res.status})`;
    try {
      const body = await res.json() as { error?: string; code?: string };
      if (body.code === 'API_NOT_FOUND') {
        message = 'The public Drive backend route is missing. Deploy the Cloudflare Pages Functions, not just the static dist folder.';
      } else if (body.error) message = body.error;
    } catch { /* Non-JSON errors from the host are not Google Drive access errors. */ }
    throw new Error(message);
  }

  private async readFolder(folderId: string): Promise<DriveFileItem[]> {
    let apiFailure: Error | undefined;
    if (this.apiKey) {
      try {
        const files = new Map<string, DriveFileItem>();
        const tokens = new Set<string>();
        let pageToken: string | undefined;
        do {
          const params = new URLSearchParams({
            key: this.apiKey,
            q: `'${folderId}' in parents and trashed = false`,
            fields: 'nextPageToken,files(id,name,mimeType,parents,resourceKey)',
            pageSize: '1000', supportsAllDrives: 'true', includeItemsFromAllDrives: 'true',
          });
          if (pageToken) params.set('pageToken', pageToken);
          const res = await this.request(`${API_ROOT}?${params}`, {
            headers: this.headers(folderId), signal: AbortSignal.timeout(20_000),
          });
          if (!res.ok) throw await this.apiError(res, 'folder');
          const data = await res.json() as { files?: DriveFileItem[]; nextPageToken?: string };
          if (!Array.isArray(data.files)) throw new Error('Google Drive returned an invalid folder listing');
          for (const file of data.files) {
            if (!DRIVE_ID.test(file.id) || typeof file.name !== 'string' || typeof file.mimeType !== 'string') continue;
            files.set(file.id, file);
            if (file.resourceKey && RESOURCE_KEY.test(file.resourceKey)) this.rememberKey(file.id, file.resourceKey);
          }
          pageToken = data.nextPageToken;
          if (pageToken) {
            if (tokens.has(pageToken) || tokens.size >= 100) throw new Error('Google Drive returned invalid pagination');
            tokens.add(pageToken);
          }
        } while (pageToken);
        return [...files.values()];
      } catch (error) {
        // The legacy reader can still work when an API key is misconfigured or quota-limited.
        apiFailure = error instanceof Error ? error : new Error('Browser could not reach Google Drive API');
      }
    }

    try {
      const resourceKey = this.resourceKeys.get(folderId);
      const params = new URLSearchParams({ id: folderId });
      if (resourceKey) params.set('resourcekey', resourceKey);
      const res = await this.request(`/api/public-drive/folder?${params}`, { signal: AbortSignal.timeout(45_000) });
      await this.checkBackendResponse(res, 'folder');
      const data = await res.json() as { files?: DriveFileItem[] };
      if (!Array.isArray(data.files)) throw new Error('Public Drive reader returned an invalid folder listing');
      return data.files;
    } catch (error) {
      const proxyMessage = error instanceof Error ? error.message : 'Public Drive reader could not be reached';
      const help = this.apiKey
        ? `Browser API: ${apiFailure?.message ?? 'unavailable'}. Folder reader: ${proxyMessage}`
        : `${proxyMessage} The link may still be valid. Check that the public Drive backend is deployed and the folder is publicly accessible.`;
      throw new Error(help);
    }
  }

  async downloadFile(fileId: string): Promise<ArrayBuffer> {
    if (!DRIVE_ID.test(fileId)) throw new Error('Invalid Google Drive file ID');
    let apiFailure: Error | undefined;
    if (this.apiKey) {
      try {
        const params = new URLSearchParams({ key: this.apiKey, alt: 'media', supportsAllDrives: 'true' });
        const res = await this.request(`${API_ROOT}/${encodeURIComponent(fileId)}?${params}`, {
          headers: this.headers(fileId), signal: AbortSignal.timeout(45_000),
        });
        if (!res.ok) throw await this.apiError(res, 'file');
        return await res.arrayBuffer();
      } catch (error) {
        apiFailure = error instanceof Error ? error : new Error('Browser download failed');
      }
    }
    const params = new URLSearchParams({ id: fileId });
    const resourceKey = this.resourceKeys.get(fileId);
    if (resourceKey) params.set('resourcekey', resourceKey);
    const res = await this.request(`/api/public-drive/file?${params}`, { signal: AbortSignal.timeout(45_000) });
    try {
      await this.checkBackendResponse(res, 'file');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Public Drive download failed';
      throw new Error(apiFailure ? `Browser API: ${apiFailure.message}. File reader: ${message}` : message);
    }
    return await res.arrayBuffer();
  }
}

export const publicDriveClient = new PublicDriveClient(import.meta.env?.VITE_GOOGLE_DRIVE_API_KEY?.trim() ?? '');

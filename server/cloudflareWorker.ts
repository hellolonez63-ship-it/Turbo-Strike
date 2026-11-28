import { handlePublicDriveFile, handlePublicDriveFolder } from './publicDriveHandlers';

export interface WorkerEnv {
  ASSETS: { fetch(request: Request): Promise<Response> };
}

/** One Workers entrypoint for same-origin Drive APIs and the static Vite game. */
export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const pathname = new URL(request.url).pathname;
    if (pathname === '/api/public-drive/folder') return handlePublicDriveFolder(request);
    if (pathname === '/api/public-drive/file') return handlePublicDriveFile(request);
    if (pathname === '/api' || pathname.startsWith('/api/')) {
      return new Response(JSON.stringify({
        code: 'API_NOT_FOUND', error: 'This game API endpoint does not exist.',
      }), {
        status: 404,
        headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
      });
    }
    return env.ASSETS.fetch(request);
  },
};

import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { handlePublicDriveFolder, handlePublicDriveFile } from './server/publicDriveHandlers.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
async function startServer(): Promise<void> {
  const app = express();

  // Local/AI Studio hosting uses the same handlers as Cloudflare Pages Functions.
  const publicDriveRoute = (handler: (request: globalThis.Request) => Promise<globalThis.Response>) =>
    async (req: Request, res: Response) => {
      const controller = new AbortController();
      const onClose = () => { if (!res.writableFinished) controller.abort(); };
      res.on('close', onClose);
      try {
        // Use a fixed origin; the Host header must not control upstream URLs.
        const request = new globalThis.Request(new URL(req.originalUrl, 'http://game.internal'), {
          method: req.method, signal: controller.signal,
        });
        const response = await handler(request);
        res.status(response.status);
        response.headers.forEach((value, key) => res.setHeader(key, value));
        if (response.body) await pipeline(Readable.fromWeb(response.body as any), res);
        else res.end();
      } catch {
        if (!res.headersSent) res.status(502).json({ error: 'Public Drive request failed.' });
        else res.destroy();
      } finally {
        res.off('close', onClose);
      }
    };
  app.all('/api/public-drive/folder', publicDriveRoute(handlePublicDriveFolder));
  app.all('/api/public-drive/file', publicDriveRoute(handlePublicDriveFile));
  app.use('/api', (_req, res) => {
    res.status(404).json({ code: 'API_NOT_FOUND', error: 'This game API endpoint does not exist.' });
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
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();

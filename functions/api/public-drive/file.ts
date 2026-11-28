import { handlePublicDriveFile } from '../../../server/publicDriveHandlers';

// Stream through the shared reader without Netlify's adapter-specific 19 MiB cap.
// The reader still validates IDs, redirects, HTML responses and timeouts.
export const onRequest = ({ request }: { request: Request }): Promise<Response> =>
  handlePublicDriveFile(request);

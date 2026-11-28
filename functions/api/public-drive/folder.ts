import { handlePublicDriveFolder } from '../../../server/publicDriveHandlers';

// Pages Functions use Web Request/Response, not Express or Netlify redirects.
export const onRequest = ({ request }: { request: Request }): Promise<Response> =>
  handlePublicDriveFolder(request);

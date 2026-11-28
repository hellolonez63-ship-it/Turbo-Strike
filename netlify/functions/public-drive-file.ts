import { createPublicDriveHandlers } from '../../server/publicDriveHandlers';

// Netlify streaming responses have a 20 MB platform limit. Leave headroom rather
// than returning a truncated model or using the smaller buffered/base64 limit.
const handlers = createPublicDriveHandlers(undefined, 19 * 1024 * 1024);
export default handlers.file;

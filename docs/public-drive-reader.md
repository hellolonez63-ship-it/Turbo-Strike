# Public converted_glb reader

The default folder is:

https://drive.google.com/drive/folders/1f6b8UQS_PsVeE910exIAwy15oEmFJbP4

Supported layouts include `converted_glb/<ball name>/<model>.glb`, models directly inside a shared folder, a shared parent containing `converted_glb`, and nested model/texture folders. Existing saved folder overrides are preserved.

## Cloudflare Pages backend (default, no new key required)

The current deployment uses same-origin Cloudflare Pages Functions for public
folder listing and model downloads. See [Cloudflare setup and verification](cloudflare-deployment.md).
No Google Cloud setup or new API key is needed for that path.

## Optional direct browser access (alternative only)

1. In Google Cloud, enable **Google Drive API** for the project that will own the API key.
2. Create a browser API key. Restrict its API access to **Google Drive API** and its HTTP referrers to the deployed site and the preview hosts you actually use.
3. Configure `VITE_GOOGLE_DRIVE_API_KEY` in `.env.local` or in the deployment's Vite build environment. Do not put an OAuth access token or service-account secret in this variable. Vite embeds this browser API key in the client bundle; it is not a server secret.
4. Restart the dev server, or rebuild and redeploy.
5. Reload the game and select **Load Folder**. The folder and its model files must allow public read access; the API key does not grant access to private files.

With a configured key, folder listing and binary model downloads use the official Drive v3 API **from the player's browser**. This avoids the game's server-side Google requests. All folder-list pages are read, file IDs are deduplicated, resource keys returned by Drive are retained for subsequent requests, and successful listings are cached for one minute (up to 256 folders). Concurrent requests for the same folder share one request sequence. Failed requests are not cached.

When no key is configured, or the browser API fails, the existing `/api/public-drive/*` reader remains available as a fallback. Both listing and download must work: a catalogue alone cannot make models render. If the server cannot reach Google either, errors explain the browser/API setup instead of implying the folder URL must be wrong. Google sign-in is still available as a separate authenticated option.

Arena's Google Drive connector can inspect Drive during an agent session, but it is not an application runtime API. This implementation does not expose or reuse the connector's credentials.

## Validation and limits

`npm test` includes mocked browser-API and proxy tests for pagination, caching/coalescing, retries, resource keys, binary download, fallback, useful errors, input validation, and the `converted_glb/16 Bit/16 Bit.glb` layout observed through the Drive connector. No curl or web search is needed to run these tests.

Live anonymous Drive listing/download is not verified in this sandbox: outbound Google connections are blocked and no Drive API key is configured. A real browser on the deployment must be used for the final check after key configuration. This code change cannot remove the sandbox's network restrictions.

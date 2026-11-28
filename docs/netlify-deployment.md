# Legacy Netlify deployment

**Current hosting is Cloudflare Workers.** See
[Cloudflare frontend + backend deployment](cloudflare-deployment.md) for the active
configuration. These Netlify instructions are retained only for compatibility.

A `dist`-only Netlify Drop deployment cannot run `server.ts`. A request to
`/api/public-drive/folder` will either return the host's 404 or an HTML SPA page,
not a Drive listing. Changing the Drive link does not create that endpoint.

## Deployment

Use a **Git-connected build** of the source version that includes `netlify.toml`,
`netlify/functions/`, and `server/`, not just `dist`:

1. Commit/push those files and the matching game source to your deployment branch.
2. In Netlify, import/link the GitHub repository and select that branch.
3. Leave the base directory empty. The checked-in `netlify.toml` supplies:
   - Build command: `npm run build`
   - Publish directory: `dist`
   - Functions directory: `netlify/functions`
   - Node version: `24`
   - npm flags: `--legacy-peer-deps` for the existing Vite/esbuild peer conflict
4. Deploy. Confirm the functions `public-drive-folder`, `public-drive-file`, and
   `api-not-found` appear in the deployment's function list.
5. Test the checks below on the deployed site before loading the library.

No Google sign-in or new Drive API key is required for this public-backend path.
The folder and its model files must permit anonymous access. Optional browser API
key access and Firebase sign-in remain separate features, not prerequisites.

**Version warning:** this setup modifies the Arena checkout. If the authoritative
newest game is in AI Studio, apply these backend/config changes to that source
before deploying it. Do not replace a newer game with an older export just to add
these endpoints.

## Verify the routes without ambiguity

On your actual site, open:

- `/api/public-drive/folder` with no `id`: expect HTTP **400** and JSON containing
  `"code":"INVALID_ID"`. This proves the function is reachable without contacting Google.
- `/api/public-drive/file` with no `id`: expect the same JSON **400**.
- `/api/something-that-does-not-exist`: expect JSON **404** with `API_NOT_FOUND`,
  never the game HTML.
- `/api/public-drive/folder?id=1f6b8UQS_PsVeE910exIAwy15oEmFJbP4`: expect JSON
  `files` when Google's public listing is readable from the deployed function.

A JSON `DRIVE_NOT_FOUND` 404 means Google could not find/expose the item. An HTML
404, HTML 200 game page, or `API_NOT_FOUND` means a missing/misrouted backend, not
an invalid Drive folder link. The client now makes this distinction explicit.

## Streaming and hosting limits

- Functions share their parsing/HTTP handlers with local Express hosting. The
  function entry points never start Express or Vite.
- Files are streamed as binary bytes, not loaded into a base64 function response.
  Netlify's streaming response size limit still applies. The Netlify file handler
  sets a conservative **19 MiB per-file cap** to leave headroom below the platform's
  20 MB streaming limit. This is not a limit on the total library size.
- Known oversized files return JSON **413** with `MODEL_TOO_LARGE`. If an upstream
  response omits its size, the stream is stopped when it crosses the cap; a JSON
  status change is impossible once bytes have already started streaming.
- Google timeouts, private items, throttling, warning pages, or changed HTML can
  still prevent anonymous access. Folder scraping is not the official paginated
  Drive API and may expose only the entries Google includes in the public HTML.
  This change does not guarantee access to all 1,662 models.
- Google redirects are checked before following each hop. HTML download-warning
  pages are not passed to the 3D loader as model bytes. Confirmation-page reads are
  bounded; only approved Google hosts are used.
- Function bandwidth/invocation quotas and any billing depend on the Netlify plan.
  A large model collection does not mean the entire collection is downloaded to a
  player's device; selected models are fetched as needed, subject to game caching.

## Validation performed here

`npm test`, `npm run lint`, `npm run build`, and an esbuild bundle smoke check for
all function entry points. Tests cover native function invocation, routing order,
HTML parsing, fallback, binary streaming, confirmation pages, redirect host checks,
size caps, input validation, and deployment-versus-Drive errors. Google responses
are mocked: the sandbox cannot reach Google and no actual Netlify deployment has
been performed from this session.

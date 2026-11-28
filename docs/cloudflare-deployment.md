# Cloudflare Pages frontend + backend — v0.5.1

The game now includes **Cloudflare Pages Functions** in `functions/`. The Pages
Git build deploys the static game and these backend routes together. No separate
Netlify service, new Drive API key, Google Cloud project or local model collection
is needed for public Drive access.

## Existing Git-connected Pages project

Keep the existing project/domain and production branch (`main`). Use:

- Framework preset: Vite (or None with the same build settings).
- Root directory: repository root (leave blank).
- Build command: `npm run build`.
- Build output: `dist` (also declared in `wrangler.jsonc`).
- Node: `.node-version` pins 24.12.0, satisfying the existing Firebase packages.
  Remove or update an older dashboard `NODE_VERSION` override if one is set.
- Package manager: **npm**, declared in `package.json`. `package-lock.json` is
  the only committed dependency lockfile. Do not restore `bun.lock`/`bun.lockb`: a
  stale Bun lockfile makes Cloudflare select `bun install --frozen-lockfile` and
  fail before the build.
- `.npmrc` enables the legacy peer resolution already used by this project.

The functions directory is **at the repository root**, not inside `dist`. Pages
Git integration compiles it after the frontend build. A static-files-only upload
of `dist` is not sufficient. Do not set a Workers `main` entrypoint or point the
project at `server.ts`: Express is retained only for local/AI Studio hosting.
This configuration is for **Pages**, not Workers Static Assets.

Merging this update into the production branch triggers your existing automatic
Pages deployment. Check that its deployment log includes compiling Functions.
The Wrangler name is `turbo-strike`; no project/account is created or renamed by
these files. If using Wrangler CLI rather than the existing Git integration,
select your actual existing Pages project explicitly. No CLI deployment is
required by this migration.

## Routes

| URL | Cloudflare Pages handler |
| --- | --- |
| `/api/public-drive/folder?id=...` | `functions/api/public-drive/folder.ts` |
| `/api/public-drive/file?id=...` | `functions/api/public-drive/file.ts` |
| Other `/api` paths | `functions/api/[[path]].ts` — JSON 404 |

`public/_routes.json` is copied into `dist`; only `/api` and `/api/*` invoke
Functions. The game, assets and ordinary SPA paths stay on Pages static hosting.
Do not add an SPA redirect that masks API errors.

The browser already uses relative `/api/public-drive/*` URLs. It calls the same
Cloudflare origin for listing and binary downloads, not a Netlify domain. Shared
handlers use Web APIs (fetch, streams, TextDecoder, AbortSignal) without Node
compatibility flags, Express, filesystem access, backend secrets or OAuth tokens.
Public Drive IDs/resource keys, Google-only redirect checks, confirmation-page
parsing, security headers and upstream error reporting remain in place.

Files stream instead of being buffered/base64 encoded. The old Netlify adapter's
19 MiB cap is not applied to Cloudflare. That does **not** make file sizes,
requests or bandwidth unlimited: Cloudflare plan quotas, Google limits, the
existing 45-second upstream download timeout and browser model limits still apply.
Models are fetched on demand from Drive, not uploaded as Pages static assets.

The old `netlify/` adapters/config remain as legacy compatibility files. Cloudflare
ignores them and does not route requests through them. They are not required for
this deployment.

## Verify the deployed backend

On your existing Pages/custom domain:

1. Open `/api/public-drive/folder` with no ID: expect **400 JSON** with
   `code: INVALID_ID`.
2. Open `/api/public-drive/file` with no ID: expect **400 JSON** too.
3. Open `/api/does-not-exist`: expect **404 JSON** with `code: API_NOT_FOUND`,
   not the game page with status 200.
4. In the game choose **Load Folder**; then load an actual model. Listing alone
   is not proof that model downloading works.

A Google-specific `DRIVE_*` error means the Function ran but the upstream read
failed; it is different from a missing backend or HTML SPA fallback. Public
folders and files must still allow "Anyone with the link" read access. This
migration never moves/deletes Drive originals or resumes publishing.

## Local checks

```sh
npm ci
npm test
npm run lint
npm run build
npm run cf:test
npm run cf:dev
```

`cf:test` compiles the Pages routes with Wrangler and runs the generated Worker
in workerd via Miniflare with mocked Google responses. It checks real route
selection, folder parsing, binary streaming and JSON 404s without Node
compatibility flags. `cf:dev` serves the production frontend plus Functions on
port 8788. Plain `npm run dev` remains the Express/Vite development alternative.

Validation for this change: **140 unit tests passed**, TypeScript and Vite build
passed, Pages Functions compiled, and the compiled workerd smoke passed. Local
Pages HTTP checks also confirmed both invalid-ID routes, method validation,
unknown `/api` JSON 404s and SPA fallback. Google responses in automated tests
were mocked; the sandbox cannot reach Google. No production Cloudflare
account/settings or live Drive availability has been verified from this session.

### If retrying the failed v0.5.1 install

The original failure was `bun install --frozen-lockfile`: a stale `bun.lock`
was still present after adding Wrangler/Miniflare to `package.json`. The fix
removes that obsolete lockfile and declares npm explicitly; no game or Drive
logic changes are needed. Deploy the commit containing the fix, not just a retry
of the old failed commit. If cached build settings still invoke Bun, clear the
Cloudflare build/dependency cache and retry the new commit; remove any explicit
Bun install override. The normal install log should now show npm, not Bun.

### If npm reports missing platform packages in the lockfile

A second installation failure listed missing optional binaries for Tailwind Oxide,
Lightning CSS, Rolldown and TypeScript, plus Vite's optional Windows process helper.
The old lockfile contained declarations for these dependencies without all of their
package records. Comparing only the root dependency lists does not detect this.

The lockfile was regenerated using **Node 24.12.0 / npm 10.9.2** in a fresh directory
with neither `node_modules` nor an old lockfile. A clean `npm clean-install` with
those same tool versions passed in another fresh directory. The full tests,
TypeScript check, production build and compiled Cloudflare Worker smoke also passed
under that toolchain. A regression now checks that every declared optional dependency
resolves to a lockfile record, including non-Linux platforms.

Keep all platform records in `package-lock.json`; do not hand-prune optional
packages or regenerate the lock from a partially installed tree. Deploy the new
fix commit. This verifies installation/builds locally, not live Google connectivity
or the final production deployment.

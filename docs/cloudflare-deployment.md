# Cloudflare Workers frontend + backend — v0.5.1

**The existing live site is a Worker:**
`https://turbo-strike.hellolonez63.workers.dev`.
It is not a Cloudflare Pages project. The earlier Pages configuration was a
hosting mismatch: the existing Workers Builds pipeline runs `wrangler deploy`.
This update replaces the Pages-only configuration with a Workers entrypoint and
Workers Static Assets, keeping the existing site rather than creating a new one.

## Existing Git-connected Worker

Keep the existing `turbo-strike` Worker, its domain and production branch `main`.
Use these settings in its Workers Builds configuration:

- Root directory: repository root (leave blank).
- Build command: `npm run build`.
- Deploy command: `npx wrangler deploy`.
- The existing longer command also works:
  `npx wrangler deploy --assets=./dist --compatibility-date=2026-11-27`.
  Those flags override the equivalent configuration fields; the required APIs
  work at either the November 27 or November 28 compatibility date.
- Node: `.node-version` pins 24.12.0. Update any older dashboard override.
- npm: `package.json` declares `npm@10.9.2`; `.npmrc` sets legacy peer resolution.
  `package-lock.json` is the only dependency lockfile.

No switch to `wrangler pages deploy`, Pages project creation, Google Cloud
project, new Drive API key or local model collection is required. Existing
Workers Builds Git integration can deploy the fix after it reaches `main`.
This session does not modify account settings or perform a remote deployment.

## What gets deployed

`wrangler.jsonc` defines:

- Worker name: `turbo-strike`, matching the existing workers.dev address.
- Entrypoint: `server/cloudflareWorker.ts`, not the Express/Vite server.
- Static assets: `dist`, bound to `env.ASSETS`.
- SPA fallback: `single-page-application` for non-API navigation.
- `run_worker_first: ["/api", "/api/*"]`, so API requests reach the Worker
  **before** static assets/SPA fallback, including browser navigations.

The Worker routes:

| URL | Response |
| --- | --- |
| `/api/public-drive/folder?id=...` | Shared public Drive folder reader |
| `/api/public-drive/file?id=...` | Shared streamed public Drive file reader |
| Other `/api` paths | JSON 404 with `API_NOT_FOUND` |
| Non-API requests reaching the script | `env.ASSETS.fetch(request)` |

Pages Functions and `public/_routes.json` from the earlier attempt are removed;
they are not used by Workers. The old Netlify adapters remain only as legacy
compatibility files. The active Worker never calls them or a Netlify origin.
Local `npm run dev` still uses Express/Vite and the same Drive handlers.

## Drive behavior

The browser already uses relative `/api/public-drive/*` URLs. Listings and model
downloads use the **same Worker origin** as the game. The shared reader uses Web
APIs, without Node compatibility flags, filesystem access or backend credentials.
It retains ID/resource-key validation, Google-only redirect checks, bounded
confirmation-page parsing, error reporting, streaming and security headers.

The old Netlify-specific 19 MiB cap is not applied. Downloads are streamed rather
than buffered/base64 encoded, but Cloudflare plan quotas, Google restrictions,
the existing 45-second upstream download timeout and browser limits still apply.
Models remain in Drive; they are not bundled into static assets. Public folders
and files must allow "Anyone with the link" read access. No Drive originals or
publishing configuration are changed.

## Verify after deployment

On `https://turbo-strike.hellolonez63.workers.dev`:

1. `/api/public-drive/folder` without an ID: **400 JSON**, `INVALID_ID`.
2. `/api/public-drive/file` without an ID: **400 JSON**, `INVALID_ID`.
3. `/api/does-not-exist`: **404 JSON**, `API_NOT_FOUND`, not the game HTML.
4. Open the game, choose **Load Folder**, then load a model. Listing alone
   does not prove binary model downloading works.

A Google-specific `DRIVE_*` response means the Worker ran but upstream access
failed. HTML from an API URL indicates missing/misconfigured Worker routing.

## Local verification

```sh
npm ci
npm test
npm run lint
npm run build
npm run cf:test
npm run cf:dev
```

`cf:build` runs **`wrangler deploy --dry-run`**, compiling the actual Workers
entrypoint and checking asset/binding configuration without remote deployment.
`cf:test` runs that bundle in actual workerd via Miniflare with the real static
asset binding/SPA rules and mocked Google responses. It checks folder parsing,
binary streaming, API-first JSON errors (including navigations), static JS assets
and game navigation fallback. `cf:dev` runs the Worker locally on port 8788.

**141 unit tests**, TypeScript, Vite build, deployment dry-run and workerd smoke
passed. The existing dashboard deploy command was also checked with `--dry-run`.
Automated Google responses are mocked: live Cloudflare account settings,
production deployment and Google connectivity are not verified by these tests.

## Prior installation failures (fixed)

- A stale `bun.lock` caused `bun install --frozen-lockfile` to fail. It was removed;
  keep npm as the sole package manager and do not restore competing lockfiles.
- The old npm lock omitted platform-specific optional package records. It was
  regenerated without an old lock or installed tree, then checked with clean
  installation under Node 24.12.0/npm 10.9.2. A regression checks every declared
  optional dependency, including non-Linux binaries. Do not hand-prune them.
- Retry the **new fix commit**, not the old failed deployment. Clear the build
  cache only if it continues using an old install configuration.

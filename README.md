# Reffect

A fast, browser-first video editor for short-form creators. Videos are processed and saved
in the browser (WebCodecs): no uploads, no install.

**v1.0.0 (MVP Beta)** · [Live demo](https://reffect-web.vercel.app) · [Studio](https://reffect-web.vercel.app/studio) · [Changelog](CHANGELOG.md)

![The Reffect editor](docs/screenshots/editor.png)

| Landing page | Projects | Export |
|---|---|---|
| ![Landing page](docs/screenshots/landing.png) | ![Projects](docs/screenshots/projects.png) | ![Export](docs/screenshots/export.png) |

## Features

- Video, audio, text and effect tracks, with trim, split, snapping and ripple delete
- Move several selected clips together
- MP4 export (H.264 + AAC) that can continue in the background
- Projects saved on the device
- Studio in eight languages: Arabic, English, German, Spanish, French, Japanese, Korean, Chinese
- Landing, terms and privacy pages in the same eight languages

## Beta limitations

- Sign up and sign in are placeholders: no real accounts yet.
- Projects stay in one browser on one device; there is no cloud sync.
- One export at a time.

## Layout

```
apps/
  web/        /          landing page, sign up / sign in
  studio/     /studio    the editor (its own deployment, served through web)
packages/
  engine/     framework-free TypeScript: demux, decode, compose, export, project model
  design/     brand tokens shared by web and studio
sandbox/      spikes and tests; nothing in the product imports from here
docs/         plans, decisions, screenshots
```

## Getting started

Needs Node.js 22 or newer. The pnpm version is pinned in `package.json`.

```bash
corepack enable
pnpm install
```

Run each app in its own terminal, then open http://localhost:3000 (studio at `/studio`):

```bash
pnpm --filter studio dev   # port 3001
pnpm --filter web dev      # port 3000
```

Checks: `pnpm typecheck`, `pnpm test`, `pnpm build`.

## Deploying to Vercel

Two projects from this repository:

| Project | Root Directory | Environment variables |
|---|---|---|
| studio | `apps/studio` | none required |
| web | `apps/web` | `STUDIO_ORIGIN` = the studio project's URL, without a trailing slash |

`NEXT_PUBLIC_SITE_URL` (web) is optional and overrides the address used in the sitemap.
Redeploy web after changing a variable. Keep the public domain on **web**: saved projects
belong to the domain the visitor used.

## Conventions

- Commits follow [Conventional Commits](https://www.conventionalcommits.org/).
- `main` stays releasable; work lands through pull requests.
- UTF-8 with LF line endings.
- The engine package must not import React, Next.js, or any UI framework.

More in [docs/ENGINE.md](docs/ENGINE.md) and [docs/BUILD-MAP.md](docs/BUILD-MAP.md).

## License

Proprietary. All rights reserved.

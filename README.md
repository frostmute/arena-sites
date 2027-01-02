<div align="center">

# Are.na-Sites

**Publish [Are.na](https://www.are.na) channels or a full user profile as a calm, self-hosted editorial site.**

Keep curating in Are.na. Arena Sites renders a single channel, a multi-channel site with derived navigation, or a user profile directory across four layouts—with light and dark themes, automatic caching, a built-in `/guide` configurator, and zero database required.

[![CI](https://github.com/frostmute/arena-sites/actions/workflows/ci.yml/badge.svg)](https://github.com/frostmute/arena-sites/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-5b6c55.svg)](LICENSE)
[![Node.js >= 22](https://img.shields.io/badge/Node.js-%E2%89%A522-339933.svg?logo=node.js&logoColor=white)](https://nodejs.org)
[![Next.js 15](https://img.shields.io/badge/Next.js-15-000000.svg?logo=next.js&logoColor=white)](https://nextjs.org)
[![pnpm 10](https://img.shields.io/badge/pnpm-10-F69220.svg?logo=pnpm&logoColor=white)](https://pnpm.io)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6.svg?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Live Demo](https://img.shields.io/badge/Live%20Demo-arena--sites.vercel.app-5b6c55.svg?logo=vercel&logoColor=white)](https://arena-sites.vercel.app)

<br />

**[Live demo](https://arena-sites.vercel.app)** · **[Setup guide](https://arena-sites.vercel.app/guide)** · **[Example archive](https://arena-sites.vercel.app/example)**

<br />

<img src="docs/assets/social-preview.png" alt="Are.na-Sites editorial landing page preview" width="100%" />

</div>

---

> **Deploying to Vercel:** When importing this repository into Vercel, set **Root Directory** to `apps/web` and keep the full monorepo (`packages/` and `pnpm-workspace.yaml` are required).

## Table of contents

- [Why Arena Sites](#why-arena-sites)
- [Features](#features)
- [Preview](#preview)
- [Quick start](#quick-start)
- [Configuration](#configuration)
- [Customization](#customization)
- [Project structure](#project-structure)
- [Local demo mode](#local-demo-mode)
- [Limitations](#limitations)
- [Development](#development)
- [Contributing](#contributing)
- [Security](#security)
- [License](#license)

## Why Arena Sites

Are.na is great for collecting images, notes, links, and research over time. Turning channels or a full profile into a standalone website usually means copying content into a separate CMS or building a custom frontend from scratch.

Arena Sites gives a single channel, a curated multi-channel site, or an Are.na user profile a quiet, readable home on your own domain while Are.na stays the single source of truth.

## Features

- **Three source modes** — single channel (`ARENA_CHANNEL`), multi-channel site with derived navigation (`ARENA_CHANNELS`), or a user profile directory (`ARENA_USER`).
- **Four layouts + four directory views** — `archive-grid`, `portfolio`, `blog`, and `index`, plus live `mosaic`, `bento`, `poster`, and `stack` directory views.
- **Built-in setup guide (`/guide`)** — inspect recipes, copy exact `.env.local` snippets directly from any local draft (`Use this config ↗`), and browse the customization file map inside the app itself.
- **Zero-database personal hosting** — fetches from the Are.na v3 API with descriptive `User-Agent` identification and 5-minute caching (`revalidate: 300`).
- **Optional private-channel support** — self-hosted server-only `ARENA_API_TOKEN` with SHA-256 cache-key isolation and automatic `noindex` defaults.
- **Editorial light and dark themes** — persistent theme toggle stored in `localStorage` with an inline pre-paint script to avoid flashing.
- **Safe rendering by default** — text-block HTML is sanitized with `sanitize-html`, and links, image sources, and `srcset` URLs are restricted to `http:` / `https:`.
- **SEO & metadata ready** — canonical URLs, dynamic `<title>`, Open Graph metadata, `robots.txt`, and `sitemap.xml` built in.
- **Local draft mode** — preview any channel, multi-channel site, or user profile locally as JSON snapshots before deploying.
- **Small, forkable monorepo** — clean separation between the Are.na client, template rendering, and Next.js app.

## Preview

| Light theme | Dark theme |
| :---: | :---: |
| <img src="docs/assets/hero-light.png" alt="Arena Sites landing page in light mode" width="100%" /> | <img src="docs/assets/hero-dark.png" alt="Arena Sites dark theme" width="100%" /> |

| Live Are.na channel (light) | Live Are.na channel (dark) |
| :---: | :---: |
| <img src="docs/assets/archive-light.png" alt="Live public Are.na channel rendered with Arena Sites" width="100%" /> | <img src="docs/assets/archive-dark.png" alt="Live Are.na channel in dark mode" width="100%" /> |

| Local draft builder (`/create`) | Built-in setup guide (`/guide`) |
| :---: | :---: |
| <img src="docs/assets/create-light.png" alt="Local draft builder supporting single channel, multi-channel, and user profile modes" width="100%" /> | <img src="docs/assets/guide-light.png" alt="Built-in /guide setup and customization configurator" width="100%" /> |

| Portfolio layout (`portfolio`) | Blog layout (`blog`) |
| :---: | :---: |
| <img src="docs/assets/portfolio-light.png" alt="Portfolio layout with large visual plates and editorial captions" width="100%" /> | <img src="docs/assets/blog-light.png" alt="Single-column Blog layout with reading width and dated entries" width="100%" /> |

| Directory index (`index` — mosaic & poster fallbacks) | Example archive |
| :---: | :---: |
| <img src="docs/assets/index-light.png" alt="Channel directory index with mosaic previews, poster cards, and live view switcher" width="100%" /> | <img src="docs/assets/example-light.png" alt="Live Spheres.Sphered example site" width="100%" /> |

*Screenshots above show the landing page, `/create` draft builder, `/guide` configurator, the live `/example` channel, and all four layouts (`archive-grid`, `portfolio`, `blog`, and `index`).*

## Quick start

### Option 1: Deploy to Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Ffrostmute%2Farena-sites&env=ARENA_CHANNEL&envDescription=Enter%20a%20public%20Are.na%20channel%20URL%20or%20slug)

1. Click **Deploy with Vercel** above, click **Use this template** on GitHub for a fresh standalone repo, or **Fork** if you want easy upstream updates (and PRs).
2. Set **Root Directory** to `apps/web`. Keep the rest of the repository intact so workspace packages resolve.
3. Configure **one source mode**: `ARENA_CHANNEL` (single channel), `ARENA_CHANNELS` (multi-channel nav), or `ARENA_USER` (profile directory).
4. Optionally add `SITE_TEMPLATE`, `SITE_INDEX_VIEW`, `SITE_TITLE`, `SITE_DESCRIPTION`, `NEXT_PUBLIC_SITE_URL`, or `ARENA_USER_AGENT`.
5. For private channels, add server-only `ARENA_API_TOKEN` and `ARENA_ALLOW_PRIVATE=true` (metadata defaults to `noindex` and `sitemap.xml` returns empty).
6. Deploy. Redeploy whenever you change environment variables.

> **Tip:** Run locally first and open `/guide` (or click **Use this config ↗** on any local draft) to copy an exact `.env.local` snippet before deploying.

### Option 2: Run locally

Requirements: **Node.js 22+** and **pnpm 10+**.

```sh
git clone https://github.com/frostmute/arena-sites.git
cd arena-sites
npx --yes pnpm@10.0.0 install --frozen-lockfile
```

Copy `.env.example` to `.env.local` and pick one source mode, or pass a source variable directly:

```sh
ARENA_CHANNEL="your-channel-slug" npx --yes pnpm@10.0.0 dev
ARENA_CHANNELS="work|Work,notes|Notes" SITE_TEMPLATE=portfolio npx --yes pnpm@10.0.0 dev
ARENA_USER="your-username" SITE_TEMPLATE=index SITE_INDEX_VIEW=mosaic npx --yes pnpm@10.0.0 dev
```

Or run the local demo landing page, `/guide`, and `/create` draft builder (all source vars unset):

```sh
npx --yes pnpm@10.0.0 dev
```

Open [http://localhost:3000](http://localhost:3000).

## Configuration

If multiple source variables are set, precedence is **`ARENA_USER` > `ARENA_CHANNELS` > `ARENA_CHANNEL`**.

| Variable | Required | Default | Description |
| --- | :---: | --- | --- |
| `ARENA_CHANNEL` | One source | — | Single Are.na channel URL (`are.na/user/slug` or `are.na/channel/slug`) or slug. |
| `ARENA_CHANNELS` | One source | — | Comma- or newline-separated channels for a multi-channel site with derived navigation. Append `\|Label` to override link text (e.g. `work\|Work,notes\|Notes`). |
| `ARENA_USER` | One source | — | Are.na username or profile URL (`are.na/your-name`) for a lazy-loaded channel directory site. |
| `SITE_TEMPLATE` | No | `index` (user) / `archive-grid` | Layout template: `archive-grid`, `portfolio`, `blog`, or `index`. |
| `SITE_INDEX_VIEW` | No | `mosaic` | Default directory view for `index` / user mode: `mosaic`, `bento`, `poster`, or `stack`. |
| `ARENA_INCLUDE_CHANNELS` | No | — | Comma- or newline-separated channel slug allowlist (case-insensitive) for user mode. |
| `ARENA_EXCLUDE_CHANNELS` | No | — | Comma- or newline-separated channel slug denylist (case-insensitive) for user mode. |
| `ARENA_API_TOKEN` | No | — | Server-only Are.na personal access token for private channels (never use `NEXT_PUBLIC_*`). |
| `ARENA_ALLOW_PRIVATE` | No | `false` | Set `true`/`1` with `ARENA_API_TOKEN` to expose private channels; defaults metadata to `noindex` and empties `sitemap.xml`. |
| `ARENA_USER_AGENT` | No | `ArenaSites/0.1 (+https://github.com/frostmute/arena-sites)` | Descriptive `User-Agent` sent to `api.are.na/v3` (include your site/contact URL in production to avoid 403 blocks). |
| `SITE_TITLE` | No | Source title | Overrides the site `<title>`, Open Graph title, and header heading. |
| `SITE_DESCRIPTION` | No | Source description | Overrides the meta description and intro text. |
| `NEXT_PUBLIC_SITE_URL` | No | Vercel host or `http://localhost:3000` | Canonical `https://` origin for metadata, `robots.txt`, and `sitemap.xml`. |
| `ARENA_SITES_DB_PATH` | No | `.data/arena-sites.json` | Exact file path for local-only JSON draft snapshots. Ignored in hosted Vercel mode. |

## Customization

Arena Sites is meant to be used as a template or forked and adapted. Open **`/guide`** while running locally to browse copy-ready `.env.local` recipes, export config directly from any draft preview (`Use this config ↗`), and inspect the file map:

- **Layouts, nav & block markup:** [`packages/templates/src/index.tsx`](packages/templates/src/index.tsx)
- **Color tokens, typography, layouts & dark theme:** [`apps/web/app/globals.css`](apps/web/app/globals.css)
- **Interactive directory & live previews:** [`apps/web/app/index-directory-client.tsx`](apps/web/app/index-directory-client.tsx)
- **Environment config & caching:** [`apps/web/src/lib/personal-site-config.ts`](apps/web/src/lib/personal-site-config.ts) and [`apps/web/src/lib/personal-archive.ts`](apps/web/src/lib/personal-archive.ts)
- **Built-in guide & snippet generator:** [`apps/web/app/guide/page.tsx`](apps/web/app/guide/page.tsx) and [`apps/web/src/lib/setup-config.ts`](apps/web/src/lib/setup-config.ts)
- **Theme switch component:** [`apps/web/app/theme-toggle.tsx`](apps/web/app/theme-toggle.tsx)
- **Header & landing page:** [`apps/web/app/site-header.tsx`](apps/web/app/site-header.tsx) and [`apps/web/app/page.tsx`](apps/web/app/page.tsx)

Commit your changes and redeploy your fork. Make sure you have rights and attribution for any third-party content, fonts, or assets you add.

## Project structure

```text
arena-sites/
├── apps/web/               Next.js 15 App Router frontend, /guide, styles, preview APIs & SEO routes
├── packages/arena/         Are.na v3 API client, User-Agent, channel/user parsing & preview fetchers
├── packages/templates/     Layouts (archive-grid, portfolio, blog, index), nav, coverage & sanitization
├── packages/db/            Local-only JSON snapshot store for demo drafts
├── docs/
│   ├── architecture.md     Runtime modes, package boundaries & data flow
│   └── assets/             Screenshots and visual previews
├── tests/                  Vitest unit tests
├── CONTRIBUTING.md         Development workflow and guidelines
├── SECURITY.md             Vulnerability reporting and security model
└── LICENSE                 MIT License
```

See [docs/architecture.md](docs/architecture.md) for how personal archive mode, caching, and local draft storage work under the hood.

## Local demo mode

When `ARENA_CHANNEL`, `ARENA_CHANNELS`, and `ARENA_USER` are all unset:

- `/` displays the editorial landing page.
- `/guide` opens the built-in setup and customization guide (`noindex`), with copy-ready `.env.local` recipes and live draft-to-hosted export (`/guide?site=<slug>`).
- `/example` renders the live public `spheres-sphered` channel as an Archive Grid example site (`noindex`).
- `/create` lets you preview a single channel, multi-channel site (up to 8 channels), or user profile in any layout as a local JSON snapshot at `/s/[siteSlug]` (and `/s/[siteSlug]/c/[channelSlug]` with live layout switching). Any personal token entered in `/create` is used only for the outbound fetch and never saved to disk.

Drafts have no authentication—anyone with a draft link can view it. Local draft creation, `/s/[siteSlug]`, `/s/[siteSlug]/c/[channelSlug]`, `/api/draft-preview/...`, `/guide?site=...`, and stored-site sitemap entries are automatically disabled when `VERCEL=1`.

## Limitations

- Fetches the **first page only** per channel (up to **50 blocks**); channels with more entries display a coverage notice linking back to Are.na.
- User profile mode fetches up to **100 channels** (page 1, sorted by `updated_at_desc`); local multi-channel drafts cap at **8 channels**.
- Hosted mode is single-tenant (configured via environment variables); no built-in accounts, hosted CMS editor, automated OAuth flow, custom-domain provisioning, billing, or analytics.
- Are.na blocks unidentified automated requests (`403`); set `ARENA_USER_AGENT` with your own site or contact email when self-hosting at scale.

## Development

```sh
npx --yes pnpm@10.0.0 test        # Run Vitest suite
npx --yes pnpm@10.0.0 typecheck   # Type-check all workspaces
npx --yes pnpm@10.0.0 lint        # ESLint (web) and tsc (packages)
npx --yes pnpm@10.0.0 build       # Production Next.js build
```

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

## Security

Please review [SECURITY.md](SECURITY.md) for details on content sanitization, local storage boundaries, and how to report vulnerabilities.

## License

[MIT](LICENSE) © Arena Sites contributors. The license covers this project's source code, not third-party Are.na content.

Arena Sites is an independent open-source project and is **not affiliated with or endorsed by Are.na**. Check Are.na's current terms and confirm you have permission before republishing others' content.

# Contributing

Contributions that keep Are.na-Sites small, readable, and easy to self-host are welcome.

## Development setup

Requirements:

- Node.js 22+
- pnpm 10+

Install dependencies and start the local development server:

```sh
npx --yes pnpm@10.0.0 install --frozen-lockfile
npx --yes pnpm@10.0.0 dev
```

To run against a live Are.na source instead of the local demo landing page (or copy `.env.example` to `.env.local` and open `/guide`):

```sh
ARENA_CHANNEL="your-channel-slug" npx --yes pnpm@10.0.0 dev
ARENA_CHANNELS="work|Work,notes|Notes" SITE_TEMPLATE=portfolio npx --yes pnpm@10.0.0 dev
ARENA_USER="your-username" SITE_TEMPLATE=index npx --yes pnpm@10.0.0 dev
```

## Checks

Run the full verification suite before opening a pull request:

```sh
npx --yes pnpm@10.0.0 test
npx --yes pnpm@10.0.0 typecheck
npx --yes pnpm@10.0.0 lint
npx --yes pnpm@10.0.0 build
```

## Project layout

- `apps/web/` — Next.js App Router frontend, `/guide` configurator, interactive directory, preview APIs, styles, SEO helpers, and local draft routes
- `packages/arena/` — Are.na v3 API client, `User-Agent` identification, channel/user input parsing, URL validation, and preview/content normalization
- `packages/templates/` — `archive-grid`, `portfolio`, `blog`, and `index` layouts, `TemplateNav`, archive coverage helpers, and HTML/URL sanitization
- `packages/db/` — local JSON snapshot storage used only in local demo mode
- `tests/` — Vitest unit tests (`setup-config`, `arena-user`, `templates`, `personal-site`, `seo`, `archive-coverage`, `hardening`)

## Guidelines

- Keep hosted personal site deployments database-free and filesystem-free.
- Sanitize all untrusted HTML and validate external URLs before rendering.
- Keep documentation aligned with shipped behavior; do not document planned features as implemented.
- Do not commit secrets, API tokens, or local `.data/` snapshots.
- Add or update focused tests when changing parsing, sanitization, metadata, or configuration logic.

# Architecture

Are.na-Sites is a pnpm monorepo with a single Next.js web app and three internal workspace packages.

```text
arena-sites/
├── apps/web/               Next.js App Router application
├── packages/arena/         Are.na v3 API client, User-Agent, channel/user parsing & normalization
├── packages/templates/     Layouts (archive-grid, portfolio, blog, index), nav & sanitization
├── packages/db/            Local-only JSON snapshot storage
└── tests/                  Vitest unit tests
```

## Runtime modes

### 1. Personal site mode (`ARENA_CHANNEL`, `ARENA_CHANNELS`, or `ARENA_USER` set)

Used when deploying your own site (for example, on Vercel or any Node.js host):

1. `apps/web/src/lib/personal-site-config.ts` resolves `mode` (`user` > `multi` > `single`), `templateId` (`SITE_TEMPLATE`), `defaultIndexView` (`SITE_INDEX_VIEW`), optional channel include/exclude filters, optional server-only `ARENA_API_TOKEN`, `ARENA_ALLOW_PRIVATE`, `SITE_TITLE`, and `SITE_DESCRIPTION`.
2. `apps/web/src/lib/personal-archive.ts` fetches through Next.js `unstable_cache` (`revalidate: 300` for channel/user data; `revalidate: 1800` for preview images) and isolates cache keys by a truncated SHA-256 auth-scope hash (never raw tokens).
3. `apps/web/app/page.tsx` renders `/` via `resolveTemplate()` or `UserIndexTemplate` with `InteractiveChannelDirectory`. Server rendering pre-hydrates up to 12 channel previews (concurrency 4); remaining directory cards load lazily through `/api/channel-preview/[slug]` (`public, s-maxage=1800, stale-while-revalidate=3600` for public scope; `private, max-age=300` for private scope).
4. Multi-channel and user modes route individual channels to `apps/web/app/c/[channelSlug]/page.tsx`, which guards against an allowlist and returns `404` for unlisted slugs.
5. When `ARENA_API_TOKEN` + `ARENA_ALLOW_PRIVATE=true` are active (or a channel is private), metadata defaults to `noindex` and `sitemap.xml` returns empty.
6. No database or writable filesystem is used.

### 2. Local demo mode (all source env vars unset)

Used for evaluating templates and generating `.env.local` configs before deploying:

- `/` renders the editorial landing page.
- `/guide` renders the built-in setup & customization guide (`noindex`). With `?site=<slug>`, it reads the local draft and emits a copy-ready `.env.local` snippet matching that draft (never including secrets).
- `/example` renders the live public `spheres-sphered` channel as an Archive Grid example site (`noindex`), with in-example pagination and block pages. The homepage preview uses the same channel.
- `/create` accepts single-channel, multi-channel (up to 8), or user-profile inputs plus a layout choice and optional ephemeral token (used once, never saved). User-mode drafts pre-fetch previews for up to 20 public channels (60 with a token) in batches of 4. Snapshots are stored via `@arena-sites/db` and rendered at `/s/[siteSlug]` and `/s/[siteSlug]/c/[channelSlug]` (with live layout switching via `?layout=`).
- `/api/channel-preview/[slug]` (hosted) and `/api/draft-preview/[siteSlug]/[channelSlug]` (local draft) lazily populate directory card thumbnails, returning `404` for unlisted or disallowed private slugs.
- `/preview/[slug]` redirects users to `/create?channel=<slug>` since previews moved to stored snapshots.

When `VERCEL=1` (`isServerlessHost()`), draft creation, `/s/[siteSlug]`, `/s/[siteSlug]/c/[channelSlug]`, `/api/draft-preview/...`, `/guide?site=...`, and sitemap reads from local storage are disabled.

## Packages

### `@arena-sites/arena`

- Base API: `https://api.are.na/v3`
- Identification: sends a default descriptive `User-Agent` (`DEFAULT_ARENA_USER_AGENT`), overridable via `ARENA_USER_AGENT`
- Page size: `50` blocks per request (`ARENA_PAGE_SIZE`); user channel listings request up to `100` channels per page (`updated_at_desc`)
- Request timeout: `10s` (`ARENA_REQUEST_TIMEOUT_MS`)
- Input parsing: accepts channel slugs, `are.na/channel/<slug>`, `are.na/<owner>/<slug>`, and user profile slugs / `are.na/<user>` (`parseArenaUserInput`, rejecting reserved Are.na routes) up to 300 characters (`MAX_CHANNEL_INPUT_LENGTH`).
- Fetchers & output: `getArenaChannel`, `getArenaChannelPage`, `getArenaSnapshot`, `getArenaUser`, `getArenaUserChannels`, and `getArenaChannelPreviewImages`, returning normalized `ArenaChannel`, `ArenaChannelSummary`, `ArenaPage`, `ArenaBlock`, `ArenaSnapshot`, `ArenaUser`, and `ArenaUserChannelsPage` objects. Image variants and links are filtered through `toSafeHttpUrl`.

### `@arena-sites/templates`

- Exports `archive-grid`, `portfolio`, `blog`, and `index` templates plus `resolveTemplate()` and shared `TemplateNav`.
- Computes partial-channel state with `getArchiveCoverage(channel, page)` so archives with more than 50 blocks display an accurate notice.
- Sanitizes untrusted text-block HTML via `sanitize-html` and filters URLs/`srcset` values via `toSafeHttpUrl` and `toSafeSrcset`.

### `@arena-sites/db`

- File-backed JSON store for local demo drafts only.
- Defaults to `.data/arena-sites.json` relative to the web app working directory; override with `ARENA_SITES_DB_PATH`.
- Not intended for concurrent multi-user production hosting.

## Theming

- Light theme is the default; dark theme sets `data-theme="dark"` on `<html>`.
- An inline script in `apps/web/app/layout.tsx` applies a saved `arena-sites-theme` preference from `localStorage` before paint to avoid flashing.
- `apps/web/app/theme-toggle.tsx` provides the floating toggle button.
- Design tokens and theme overrides live in `apps/web/app/globals.css`.

## SEO and crawling

- `apps/web/src/lib/site-url.ts` resolves the canonical origin from `NEXT_PUBLIC_SITE_URL`, falling back to `VERCEL_PROJECT_PRODUCTION_URL`, `VERCEL_URL`, or `http://localhost:3000`.
- `apps/web/app/robots.ts` allows `/`, disallows `/create` and `/preview/`, and points to `/sitemap.xml`.
- `apps/web/app/sitemap.ts` returns empty when `ARENA_API_TOKEN` + `ARENA_ALLOW_PRIVATE=true` are active; includes `/` plus public `/c/[channelSlug]` URLs in `multi` and `user` modes; and in unconfigured local mode includes stored `/s/[siteSlug]` URLs only when marked `published` and not running on `VERCEL=1`.
- Page metadata applies `robots: { index: false, follow: false }` for private channels/scopes, `/guide`, `/example`, `/create`, `/preview/`, and draft `/s/...` routes.

## Current limitations

- Personal-site channel pages still fetch the first page only (up to 50 blocks). The marketing `/example` route paginates through the full `spheres-sphered` channel.
- User profile mode fetches up to 100 channels (page 1, `updated_at_desc`), and local multi-channel drafts cap at 8 channels.
- Single-tenant env-configured hosting; no built-in accounts, dashboard editor, automated OAuth flow, custom-domain provisioning, billing, or analytics.

# Security Policy

## Reporting a vulnerability

If you discover a security issue in Are.na-Sites, please do not disclose it publicly in an issue before it has been reviewed. Contact the repository maintainer privately via GitHub Security Advisories with:

- A description of the vulnerability and its potential impact
- Steps to reproduce or a minimal proof of concept
- Any suggested remediation

## Security model

- **Untrusted Are.na content:** Text-block HTML and user-bio HTML are sanitized with `sanitize-html` in `packages/templates/src/security.ts`. External links, image sources, and `srcset` candidates are restricted to `http:` and `https:` URLs via allowlisting.
- **Optional private tokens (self-hosted only):** Public archives require no token. Self-hosted deployments may set server-only `ARENA_API_TOKEN` to access private channels; never use `NEXT_PUBLIC_*`, never persist tokens in `.data/arena-sites.json`, isolate cache keys by a truncated SHA-256 hash of the token (never the raw token), keep `noindex` enabled by default, and return an empty `sitemap.xml` when `ARENA_ALLOW_PRIVATE=true`.
- **Channel allowlist guard:** `/c/[channelSlug]` and `/api/channel-preview/[slug]` only serve channels present in the site's configured `ARENA_CHANNEL`/`ARENA_CHANNELS` list or the filtered channel list returned for `ARENA_USER` (returning `404` otherwise) so the app cannot be used as an open Are.na proxy. Preview API responses use `Cache-Control: private, max-age=300` when private access is enabled.
- **Local-only draft storage:** `/create`, `/s/[siteSlug]`, and `/s/[siteSlug]/c/[channelSlug]` read/write JSON snapshots on the local filesystem (`.data/arena-sites.json` or `ARENA_SITES_DB_PATH`). `/api/draft-preview/[siteSlug]/[channelSlug]` blocks private channels. Any personal token entered in `/create` is used only for the outbound fetch and never written to disk, logs, or error responses. Draft creation, storage reads, draft previews, and `/guide?site=...` are disabled when `VERCEL=1`, and drafts have no authentication—anyone with a draft link can view it.
- **Rate limiting:** Local draft creation applies a fixed-window in-memory rate limiter in `apps/web/src/lib/create-rate-limit.ts`.

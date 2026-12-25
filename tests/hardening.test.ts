import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import {
  ArenaInputError,
  normalizeArenaBlock,
  normalizeArenaChannel,
  parseArenaChannelInput,
} from '../packages/arena/src/index';
import {
  sanitizeArenaHtml,
  toSafeHttpUrl,
  toSafeSrcset,
} from '../packages/templates/src/security';
import { createDraftSite, getStoredSiteBySlug, listStoredSites } from '../packages/db/src/index';
import {
  FixedWindowRateLimiter,
  clientRateLimitKey,
} from '../apps/web/src/lib/create-rate-limit';

const temporaryDirectories: string[] = [];

afterEach(async () => {
  delete process.env.ARENA_SITES_DB_PATH;
  await Promise.all(
    temporaryDirectories.splice(0).map((directory) => rm(directory, { recursive: true, force: true })),
  );
});

async function temporaryDatabasePath() {
  const directory = await mkdtemp(join(tmpdir(), 'arena-sites-test-'));
  temporaryDirectories.push(directory);
  const path = join(directory, 'db.json');
  process.env.ARENA_SITES_DB_PATH = path;
  return path;
}

describe('Are.na input validation', () => {
  it('accepts channel URLs and bare slugs', () => {
    expect(parseArenaChannelInput('https://www.are.na/creator/research-board').slug).toBe('research-board');
    expect(parseArenaChannelInput('research-board').source).toBe('slug');
  });

  it('rejects lookalike hosts, unsafe URLs, and malformed slugs', () => {
    expect(() => parseArenaChannelInput('https://notare.na/creator/research-board')).toThrow(ArenaInputError);
    expect(() => parseArenaChannelInput('https://are.na.evil.test/creator/research-board')).toThrow(ArenaInputError);
    expect(() => parseArenaChannelInput('https://are.na/creator/../admin')).toThrow(ArenaInputError);
    expect(() => parseArenaChannelInput('javascript:alert(1)')).toThrow(ArenaInputError);
    expect(() => parseArenaChannelInput('https://are.na/creator/research board')).toThrow(ArenaInputError);
    expect(() => parseArenaChannelInput('x'.repeat(301))).toThrow(ArenaInputError);
  });
});

describe('external URL normalization', () => {
  it('drops unsafe block links and image sources', () => {
    const block = normalizeArenaBlock({
      id: 42,
      type: 'Link',
      title: 'Unsafe block',
      source: { url: 'javascript:alert(1)' },
      image: { src: 'data:text/html,<script>alert(1)</script>' },
    });

    expect(block.href).toBeNull();
    expect(block.image).toBeNull();
  });

  it('keeps only http(s) image variants', () => {
    const block = normalizeArenaBlock({
      id: 43,
      type: 'Image',
      image: {
        small: { src: 'https://images.example/small.jpg', width: 320 },
        medium: { src: 'javascript:alert(1)', width: 640 },
        large: { src: 'https://images.example/large.jpg', width: 1280 },
      },
    });

    expect(block.image?.src).toBe('https://images.example/large.jpg');
    expect(block.image?.srcset).toContain('https://images.example/small.jpg 320w');
    expect(block.image?.srcset).not.toContain('javascript:');
  });

  it('falls back to the requested slug when the API returns an unusable slug', () => {
    const channel = normalizeArenaChannel({ slug: '<script>' }, 'fallback-slug');
    expect(channel.slug).toBe('fallback-slug');
  });

  it('validates URLs consistently at render boundaries', () => {
    expect(toSafeHttpUrl('https://example.com/image.jpg')).toBe('https://example.com/image.jpg');
    expect(toSafeHttpUrl('javascript:alert(1)')).toBeNull();
    expect(toSafeSrcset('javascript:alert(1) 320w, https://example.com/image.jpg 640w')).toBe(
      'https://example.com/image.jpg 640w',
    );
  });
});

describe('template sanitization', () => {
  it('keeps safe rich text while removing scripts and event handlers', () => {
    const sanitized = sanitizeArenaHtml(
      '<p class="bad"><strong>Safe</strong><script>alert(1)</script><img src="https://example.com/a.jpg" onerror="alert(1)"></p>',
    );

    expect(sanitized).toContain('<strong>Safe</strong>');
    expect(sanitized).not.toContain('<script');
    expect(sanitized).not.toContain('onerror');
    expect(sanitized).not.toContain('class="bad"');
  });

  it('blocks javascript links and adds safe link attributes', () => {
    const sanitized = sanitizeArenaHtml(
      '<a href="javascript:alert(1)">bad</a><a href="https://example.com">good</a>',
    );

    expect(sanitized).not.toContain('javascript:');
    expect(sanitized).toContain('rel="nofollow ugc noopener noreferrer"');
    expect(sanitized).toContain('target="_blank"');
  });
});

describe('prototype persistence', () => {
  it('treats ARENA_SITES_DB_PATH as an exact file path', async () => {
    const path = await temporaryDatabasePath();
    await createDraftSite({
      name: 'Exact path site',
      channelSlug: 'exact-path-site',
      snapshot: { ok: true },
      fetchedAt: new Date().toISOString(),
    });

    expect(JSON.parse(await readFile(path, 'utf8')).sites).toHaveLength(1);
  });

  it('serializes concurrent creates without losing records or slugs', async () => {
    await temporaryDatabasePath();
    const fetchedAt = new Date().toISOString();

    const created = await Promise.all(
      Array.from({ length: 5 }, () =>
        createDraftSite({
          name: 'Concurrent Site',
          channelSlug: 'concurrent-site',
          snapshot: { ok: true },
          fetchedAt,
        }),
      ),
    );

    const slugs = created.map(({ site }) => site.slug);
    expect(new Set(slugs).size).toBe(5);

    const all = await listStoredSites();
    expect(all).toHaveLength(5);
    expect(await getStoredSiteBySlug(slugs[0] as string)).not.toBeNull();
  });
});

describe('create action rate limiter', () => {
  it('allows the configured number of attempts per window', () => {
    const limiter = new FixedWindowRateLimiter(2, 60_000);
    const now = Date.now();

    expect(limiter.check('client', now).allowed).toBe(true);
    expect(limiter.check('client', now).allowed).toBe(true);
    expect(limiter.check('client', now).allowed).toBe(false);
    expect(limiter.check('client', now + 60_001).allowed).toBe(true);
  });

  it('extracts a stable client key from proxy headers', () => {
    expect(clientRateLimitKey('203.0.113.5, 10.0.0.1')).toBe('203.0.113.5');
    expect(clientRateLimitKey(null)).toBe('unknown-client');
  });
});

describe('multi-channel and template draft persistence', () => {
  it('stores multiple channels and templateId without storing tokens', async () => {
    const path = await temporaryDatabasePath();
    const fetchedAt = new Date().toISOString();

    const created = await createDraftSite({
      name: 'Multi Channel Draft',
      channelSlug: 'primary-board',
      templateId: 'portfolio',
      sourceType: 'private_channel',
      snapshot: { channel: 'primary-board' },
      fetchedAt,
      additionalChannels: [
        {
          channelSlug: 'secondary-board',
          sourceType: 'public_channel',
          snapshot: { channel: 'secondary-board' },
          fetchedAt,
        },
      ],
    });

    const loaded = await getStoredSiteBySlug(created.site.slug);
    expect(loaded?.site.templateId).toBe('portfolio');
    expect(loaded?.sourceConnection.sourceType).toBe('private_channel');
    expect(loaded?.sourceConnections).toHaveLength(2);
    expect(loaded?.currentSnapshots).toHaveLength(2);
    const raw = await readFile(path, 'utf8');
    expect(raw).not.toContain('apiToken');
    expect(raw).not.toContain('Authorization');
  });
});


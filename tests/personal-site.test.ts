import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ArenaChannelSummary } from '../packages/arena/src/index';

vi.mock('next/cache', () => ({
  unstable_cache: <T extends (...args: never[]) => unknown>(fn: T) => fn,
}));

import { getPersonalSiteConfig, isServerlessHost } from '../apps/web/src/lib/personal-site-config';
import {
  deriveNavItems,
  filterChannelsForConfig,
  getAuthCacheScope,
} from '../apps/web/src/lib/personal-archive';
import { getSiteBaseUrl } from '../apps/web/src/lib/site-url';

afterEach(() => vi.unstubAllEnvs());

describe('personal archive configuration', () => {
  it('keeps the local demo when no channel or user is configured', () => {
    expect(getPersonalSiteConfig({})).toBeNull();
    expect(getPersonalSiteConfig({ ARENA_CHANNEL: '   ' })).toBeNull();
  });

  it('trims single ARENA_CHANNEL and preserves defaults', () => {
    expect(
      getPersonalSiteConfig({
        ARENA_CHANNEL: '  my-channel  ',
        SITE_TITLE: ' My Archive ',
        SITE_DESCRIPTION: '  ',
      }),
    ).toEqual({
      mode: 'single',
      channel: 'my-channel',
      channels: [{ input: 'my-channel', label: null }],
      user: null,
      includeChannels: [],
      excludeChannels: [],
      apiToken: null,
      allowPrivate: false,
      templateId: 'archive-grid',
      defaultIndexView: 'mosaic',
      title: 'My Archive',
      description: null,
    });
  });

  it('parses multi-channel ARENA_CHANNELS with optional label overrides', () => {
    const config = getPersonalSiteConfig({
      ARENA_CHANNELS: 'research-board|Research, https://www.are.na/ada/notes|Notes',
      SITE_TEMPLATE: 'portfolio',
    });
    expect(config?.mode).toBe('multi');
    expect(config?.channels).toEqual([
      { input: 'research-board', label: 'Research' },
      { input: 'https://www.are.na/ada/notes', label: 'Notes' },
    ]);
    expect(config?.templateId).toBe('portfolio');
  });

  it('parses ARENA_USER mode with default index template and private controls', () => {
    const config = getPersonalSiteConfig({
      ARENA_USER: 'https://www.are.na/ada-lovelace',
      ARENA_INCLUDE_CHANNELS: 'work, notes',
      ARENA_EXCLUDE_CHANNELS: 'scratch',
      ARENA_API_TOKEN: '  secret-tok  ',
      ARENA_ALLOW_PRIVATE: 'true',
    });
    expect(config?.mode).toBe('user');
    expect(config?.user).toBe('https://www.are.na/ada-lovelace');
    expect(config?.templateId).toBe('index');
    expect(config?.includeChannels).toEqual(['work', 'notes']);
    expect(config?.excludeChannels).toEqual(['scratch']);
    expect(config?.apiToken).toBe('secret-tok');
    expect(config?.allowPrivate).toBe(true);
  });

  it('falls back to archive-grid on unknown SITE_TEMPLATE', () => {
    const config = getPersonalSiteConfig({ ARENA_CHANNEL: 'demo', SITE_TEMPLATE: 'unknown' });
    expect(config?.templateId).toBe('archive-grid');
  });

  it('detects Vercel explicitly without disabling local drafts', () => {
    expect(isServerlessHost({ VERCEL: '1' })).toBe(true);
    expect(isServerlessHost({})).toBe(false);
  });

  it('uses the Vercel production hostname unless a canonical URL is configured', () => {
    vi.stubEnv('VERCEL_PROJECT_PRODUCTION_URL', 'archive.example.com');
    vi.stubEnv('VERCEL_URL', 'preview.example.com');
    expect(getSiteBaseUrl('')).toBe('https://archive.example.com');
    expect(getSiteBaseUrl('https://custom.example/')).toBe('https://custom.example');
  });
});

describe('cache scope hashing, filtering, and nav derivation', () => {
  it('never embeds the raw token in the cache scope key', () => {
    expect(getAuthCacheScope(null, false)).toBe('public');
    const token = 'super-secret-arena-token-123';
    const scope = getAuthCacheScope(token, true);
    expect(scope).toMatch(/^private:[0-9a-f]{16}$/);
    expect(scope).not.toContain(token);
    expect(getAuthCacheScope(token, false)).not.toBe(scope);
  });

  it('filters private channels by default and applies include/exclude lists', () => {
    const channels = [
      { slug: 'public-work', title: 'Work', visibility: 'public', totalBlocks: 10 },
      { slug: 'closed-notes', title: 'Notes', visibility: 'closed', totalBlocks: 4 },
      { slug: 'secret-drafts', title: 'Drafts', visibility: 'private', totalBlocks: 2 },
      { slug: 'scratch', title: 'Scratch', visibility: 'public', totalBlocks: 1 },
    ] as ArenaChannelSummary[];

    expect(
      filterChannelsForConfig(channels, {
        allowPrivate: false,
        includeChannels: [],
        excludeChannels: ['scratch'],
      }).map((c) => c.slug),
    ).toEqual(['public-work', 'closed-notes']);

    expect(
      filterChannelsForConfig(channels, {
        allowPrivate: true,
        includeChannels: ['secret-drafts', 'public-work'],
        excludeChannels: ['public-work'],
      }).map((c) => c.slug),
    ).toEqual(['secret-drafts']);
  });

  it('derives nav items with label overrides', () => {
    const channels = [
      { slug: 'research-board', title: 'Research Board', visibility: 'public', totalBlocks: 8 },
    ] as ArenaChannelSummary[];
    expect(deriveNavItems(channels, new Map([['research-board', 'Research']]))).toEqual([
      {
        slug: 'research-board',
        label: 'Research',
        href: '/c/research-board',
        count: 8,
        visibility: 'public',
      },
    ]);
  });
});

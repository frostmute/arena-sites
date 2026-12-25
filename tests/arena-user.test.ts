import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ArenaInputError,
  DEFAULT_ARENA_USER_AGENT,
  arenaFetch,
  getArenaUser,
  getArenaUserChannels,
  normalizeArenaUser,
  parseArenaUserInput, getArenaChannelPreviewImages, normalizeArenaChannel } from '../packages/arena/src/index';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('Are.na user input validation', () => {
  it('accepts profile URLs and bare user slugs', () => {
    expect(parseArenaUserInput('https://www.are.na/ada-lovelace')).toEqual({
      slug: 'ada-lovelace',
      source: 'profile-url',
    });
    expect(parseArenaUserInput('https://are.na/ada-lovelace/')).toEqual({
      slug: 'ada-lovelace',
      source: 'profile-url',
    });
    expect(parseArenaUserInput('ada-lovelace')).toEqual({
      slug: 'ada-lovelace',
      source: 'slug',
    });
  });

  it('rejects reserved routes, channel URLs, and unsafe hosts', () => {
    expect(() => parseArenaUserInput('https://www.are.na/explore')).toThrow(ArenaInputError);
    expect(() => parseArenaUserInput('explore')).toThrow(ArenaInputError);
    expect(() => parseArenaUserInput('https://www.are.na/ada/research')).toThrow(ArenaInputError);
    expect(() => parseArenaUserInput('https://evil.test/ada')).toThrow(ArenaInputError);
    expect(() => parseArenaUserInput('https://www.are.na/ada?tab=channels')).toThrow(ArenaInputError);
    expect(() => parseArenaUserInput('')).toThrow(ArenaInputError);
  });
});

describe('Are.na user normalization', () => {
  it('normalizes user profile fields and drops unsafe avatar URLs', () => {
    const user = normalizeArenaUser(
      {
        id: 7,
        slug: 'ada-lovelace',
        name: 'Ada Lovelace',
        username: 'ada',
        avatar: 'javascript:alert(1)',
        initials: 'AL',
        bio: { plain: 'Analytical notes', html: '<p>Analytical notes</p>' },
        counts: { channels: 12, followers: 34, following: 5 },
        updated_at: '2026-01-01T00:00:00Z',
      },
      'fallback',
    );

    expect(user).toEqual({
      id: '7',
      slug: 'ada-lovelace',
      name: 'Ada Lovelace',
      username: 'ada',
      avatar: null,
      initials: 'AL',
      bio: 'Analytical notes',
      bioHtml: '<p>Analytical notes</p>',
      channelCount: 12,
      followersCount: 34,
      followingCount: 5,
      url: 'https://www.are.na/ada-lovelace',
      rawUpdatedAt: '2026-01-01T00:00:00Z',
    });
  });

  it('falls back to the requested slug when the API returns an invalid slug', () => {
    const user = normalizeArenaUser({ slug: '<bad>' }, 'safe-user');
    expect(user.slug).toBe('safe-user');
  });
});

describe('arenaFetch headers and user fetchers', () => {
  it('sends a descriptive User-Agent and optional Bearer token', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ ok: true }), { status: 200 }),
    );
    vi.stubGlobal('fetch', fetchMock);

    await arenaFetch('/ping');
    const firstHeaders = (fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].headers as Headers;
    expect(firstHeaders.get('User-Agent')).toBe(DEFAULT_ARENA_USER_AGENT);
    expect(firstHeaders.get('Authorization')).toBeNull();

    vi.stubEnv('ARENA_USER_AGENT', 'CustomArchive/1.0 (+https://example.com)');
    await arenaFetch('/ping', 'secret-token');
    const secondHeaders = (fetchMock.mock.calls[1] as unknown as [string, RequestInit])[1].headers as Headers;
    expect(secondHeaders.get('User-Agent')).toBe('CustomArchive/1.0 (+https://example.com)');
    expect(secondHeaders.get('Authorization')).toBe('Bearer secret-token');
  });

  it('fetches user profile and channel list from verified v3 endpoints', async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (url.endsWith('/users/ada-lovelace')) {
        return new Response(
          JSON.stringify({
            id: 7,
            slug: 'ada-lovelace',
            name: 'Ada',
            avatar: 'https://images.example/avatar.jpg',
            counts: { channels: 2, followers: 10, following: 3 },
          }),
          { status: 200 },
        );
      }
      return new Response(
        JSON.stringify({
          data: [
            {
              id: 1,
              slug: 'notes',
              title: 'Notes',
              visibility: 'public',
              counts: { contents: 4 },
              owner: { name: 'Ada', slug: 'ada-lovelace' },
            },
            {
              id: 2,
              slug: '../invalid',
              title: 'Ignored',
            },
          ],
          meta: {
            current_page: 1,
            per_page: 50,
            total_pages: 1,
            total_count: 1,
            has_more_pages: false,
            next_page: null,
          },
        }),
        { status: 200 },
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    const user = await getArenaUser('ada-lovelace', 'tok');
    expect(user.slug).toBe('ada-lovelace');
    expect(user.avatar).toBe('https://images.example/avatar.jpg');

    const result = await getArenaUserChannels('ada-lovelace', { perPage: 200, sort: 'created_at_desc', token: 'tok' });
    const calledUrl = (fetchMock.mock.calls[1] as unknown as [string])[0];
    expect(calledUrl).toBe('https://api.are.na/v3/users/ada-lovelace/contents?type=Channel&sort=created_at_desc&per=100&page=1');
    expect(result.channels).toHaveLength(1);
    expect(result.channels[0]?.slug).toBe('notes');
    expect(result.pageInfo.totalCount).toBe(1);
  });
});

describe('channel metadata cover and preview images', () => {
  it('extracts granular counts and safe metadata coverUrl', () => {
    const channel = normalizeArenaChannel(
      {
        id: 10,
        slug: 'visual-notes',
        title: 'Visual Notes',
        counts: { contents: 14, blocks: 12, channels: 2 },
        metadata: { cover_url: 'https://images.example/cover.jpg' },
      },
      'fallback',
    );
    expect(channel.blockCount).toBe(12);
    expect(channel.connectedChannelCount).toBe(2);
    expect(channel.coverUrl).toBe('https://images.example/cover.jpg');

    const unsafe = normalizeArenaChannel(
      { slug: 'unsafe', metadata: { cover_url: 'javascript:alert(1)' } },
      'fallback',
    );
    expect(unsafe.coverUrl).toBeNull();
  });

  it('extracts up to maxImages safe preview images from channel contents', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          data: [
            { id: 1, type: 'Text', content: { html: '<p>Skip text</p>' } },
            { id: 2, type: 'Image', image: { medium: { src: 'https://images.example/a.jpg', width: 640 } } },
            { id: 3, type: 'Image', image: { src: 'javascript:alert(1)' } },
            { id: 4, type: 'Image', image: { small: { src: 'https://images.example/b.jpg', width: 320 } } },
            { id: 5, type: 'Image', image: { large: { src: 'https://images.example/c.jpg', width: 1280 } } },
          ],
        }),
        { status: 200 },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const images = await getArenaChannelPreviewImages('visual-notes', { maxImages: 2 });
    expect(images.map((i) => i.src)).toEqual([
      'https://images.example/a.jpg',
      'https://images.example/b.jpg',
    ]);
  });
});


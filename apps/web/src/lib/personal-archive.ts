import { createHash } from 'node:crypto';
import { unstable_cache } from 'next/cache';
import {
  getArenaChannel,
  getArenaSnapshot,
  getArenaUser,
  getArenaUserChannels,
  parseArenaChannelInput,
  parseArenaUserInput,
  type ArenaChannel,
  type ArenaChannelSummary,
  type ArenaSnapshot,
  type ArenaUser, getArenaChannelPreviewImages, type ArenaImage } from '@arena-sites/arena';
import type { PersonalSiteConfig } from './personal-site-config';

export type NavItem = {
  slug: string;
  label: string;
  href: string;
  count?: number | null;
  visibility?: string | null;
};

export type PersonalSiteIndex =
  | {
      mode: 'single';
      user: null;
      channels: ArenaChannelSummary[];
      snapshot: ArenaSnapshot;
      navItems: NavItem[];
      failedCount: number;
      isPrivateScope: boolean;
    }
  | {
      mode: 'multi';
      user: null;
      channels: ArenaChannelSummary[];
      navItems: NavItem[];
      failedCount: number;
      isPrivateScope: boolean;
    }
  | {
      mode: 'user';
      user: ArenaUser;
      channels: ArenaChannelSummary[];
      navItems: NavItem[];
      failedCount: number;
      isPrivateScope: boolean;
    };

export function getAuthCacheScope(apiToken: string | null, allowPrivate: boolean): string {
  if (!apiToken) return 'public';
  const digest = createHash('sha256').update(apiToken).digest('hex').slice(0, 16);
  return `${allowPrivate ? 'private' : 'auth'}:${digest}`;
}

export function filterChannelsForConfig(
  channels: ArenaChannelSummary[],
  config: Pick<PersonalSiteConfig, 'allowPrivate' | 'includeChannels' | 'excludeChannels'>,
): ArenaChannelSummary[] {
  const include = new Set(config.includeChannels.map((slug) => slug.toLowerCase()));
  const exclude = new Set(config.excludeChannels.map((slug) => slug.toLowerCase()));

  return channels.filter((channel) => {
    const slug = channel.slug.toLowerCase();
    if (!config.allowPrivate && channel.visibility === 'private') return false;
    if (include.size > 0 && !include.has(slug)) return false;
    if (exclude.has(slug)) return false;
    return true;
  });
}

export function deriveNavItems(
  channels: ArenaChannelSummary[],
  labelOverrides: Map<string, string> = new Map(),
): NavItem[] {
  return channels.map((channel) => ({
    slug: channel.slug,
    label: labelOverrides.get(channel.slug.toLowerCase()) ?? channel.title,
    href: `/c/${encodeURIComponent(channel.slug)}`,
    count: channel.totalBlocks,
    visibility: channel.visibility,
  }));
}

function cachedSnapshotForScope(scope: string, apiToken: string | null) {
  return unstable_cache(
    async (slug: string) => getArenaSnapshot(slug, apiToken ?? undefined),
    ['personal-arena-snapshot', scope],
    { revalidate: 300 },
  );
}

function cachedChannelForScope(scope: string, apiToken: string | null) {
  return unstable_cache(
    async (slug: string) => getArenaChannel(slug, apiToken ?? undefined),
    ['personal-arena-channel', scope],
    { revalidate: 300 },
  );
}

function cachedUserForScope(scope: string, apiToken: string | null) {
  return unstable_cache(
    async (slug: string) => getArenaUser(slug, apiToken ?? undefined),
    ['personal-arena-user', scope],
    { revalidate: 300 },
  );
}

function cachedUserChannelsForScope(scope: string, apiToken: string | null) {
  return unstable_cache(
    async (slug: string) =>
      getArenaUserChannels(slug, { perPage: 100, sort: 'updated_at_desc', token: apiToken ?? undefined }),
    ['personal-arena-user-channels', scope],
    { revalidate: 300 },
  );
}

function buildLabelOverrideMap(config: PersonalSiteConfig): Map<string, string> {
  const overrides = new Map<string, string>();
  for (const entry of config.channels) {
    if (!entry.label) continue;
    try {
      const ref = parseArenaChannelInput(entry.input);
      overrides.set(ref.slug.toLowerCase(), entry.label);
    } catch {
      // Ignore malformed overrides; invalid channel refs are skipped when fetching.
    }
  }
  return overrides;
}

function isPrivateAccessEnabled(config: PersonalSiteConfig): boolean {
  return Boolean(config.apiToken && config.allowPrivate);
}

export async function getPersonalArchive(config: PersonalSiteConfig): Promise<ArenaSnapshot> {
  if (!config.channel) {
    throw new Error('No ARENA_CHANNEL configured.');
  }
  const ref = parseArenaChannelInput(config.channel);
  const scope = getAuthCacheScope(config.apiToken, config.allowPrivate);
  const snapshot = await cachedSnapshotForScope(scope, config.apiToken)(ref.slug);

  if (!config.allowPrivate && snapshot.channel.visibility === 'private') {
    throw new Error('Channel is private and ARENA_ALLOW_PRIVATE is not enabled.');
  }

  return {
    ...snapshot,
    channel: {
      ...snapshot.channel,
      title: config.title ?? snapshot.channel.title,
      description: config.description ?? snapshot.channel.description,
    },
  };
}

export async function getPersonalSiteIndex(config: PersonalSiteConfig): Promise<PersonalSiteIndex> {
  const scope = getAuthCacheScope(config.apiToken, config.allowPrivate);
  const isPrivateScope = isPrivateAccessEnabled(config);

  if (config.mode === 'single') {
    const snapshot = await getPersonalArchive(config);
    return {
      mode: 'single',
      user: null,
      channels: [snapshot.channel],
      snapshot,
      navItems: [],
      failedCount: 0,
      isPrivateScope,
    };
  }

  if (config.mode === 'user') {
    if (!config.user) throw new Error('No ARENA_USER configured.');
    const userRef = parseArenaUserInput(config.user);
    const [rawUser, userChannels] = await Promise.all([
      cachedUserForScope(scope, config.apiToken)(userRef.slug),
      cachedUserChannelsForScope(scope, config.apiToken)(userRef.slug),
    ]);
    const filtered = filterChannelsForConfig(userChannels.channels, config);
    const channels = await hydrateChannelPreviews(filtered, scope, config.apiToken);
    const user: ArenaUser = {
      ...rawUser,
      name: config.title ?? rawUser.name,
      bio: config.description ?? rawUser.bio,
      bioHtml: config.description ? null : rawUser.bioHtml,
    };
    return {
      mode: 'user',
      user,
      channels,
      navItems: deriveNavItems(channels),
      failedCount: 0,
      isPrivateScope,
    };
  }

  const getChannel = cachedChannelForScope(scope, config.apiToken);
  const labelOverrides = buildLabelOverrideMap(config);
  const parsedSlugs = config.channels.map((entry) => parseArenaChannelInput(entry.input).slug);
  const settled = await Promise.allSettled(parsedSlugs.map((slug) => getChannel(slug)));

  const loaded: ArenaChannel[] = [];
  let failedCount = 0;
  for (const result of settled) {
    if (result.status === 'fulfilled') {
      loaded.push(result.value);
    } else {
      failedCount += 1;
    }
  }

  const filtered = filterChannelsForConfig(loaded, config);
  const channels = await hydrateChannelPreviews(filtered, scope, config.apiToken);
  return {
    mode: 'multi',
    user: null,
    channels,
    navItems: deriveNavItems(channels, labelOverrides),
    failedCount,
    isPrivateScope,
  };
}

export async function getPersonalChannelArchive(
  config: PersonalSiteConfig,
  channelSlug: string,
  existingIndex?: PersonalSiteIndex,
): Promise<{
  snapshot: ArenaSnapshot;
  navItems: NavItem[];
  siteTitle: string;
  isPrivateScope: boolean;
} | null> {
  const normalizedTarget = channelSlug.trim().toLowerCase();
  const isPrivateScope = isPrivateAccessEnabled(config);
  const scope = getAuthCacheScope(config.apiToken, config.allowPrivate);

  if (config.mode === 'single') {
    if (!config.channel) return null;
    const allowedSlug = parseArenaChannelInput(config.channel).slug.toLowerCase();
    if (normalizedTarget !== allowedSlug) return null;
    const snapshot = await getPersonalArchive(config);
    return {
      snapshot,
      navItems: [],
      siteTitle: config.title ?? snapshot.channel.title,
      isPrivateScope,
    };
  }

  const index = existingIndex ?? (await getPersonalSiteIndex(config));
  const allowed = index.channels.find((channel) => channel.slug.toLowerCase() === normalizedTarget);
  if (!allowed) return null;

  const snapshot = await cachedSnapshotForScope(scope, config.apiToken)(allowed.slug);
  if (!config.allowPrivate && snapshot.channel.visibility === 'private') return null;

  const siteTitle =
    config.title ??
    (index.mode === 'user' ? index.user.name : index.channels[0]?.title ?? snapshot.channel.title);

  return {
    snapshot,
    navItems: index.navItems,
    siteTitle,
    isPrivateScope,
  };
}
const MAX_SERVER_PREVIEW_CHANNELS = 12;
const PREVIEW_CONCURRENCY = 4;

function cachedPreviewImagesForScope(scope: string, apiToken: string | null) {
  return unstable_cache(
    async (slug: string) =>
      getArenaChannelPreviewImages(slug, {
        perPage: 8,
        maxImages: 4,
        sort: 'created_at_desc',
        token: apiToken ?? undefined,
      }),
    ['personal-arena-channel-preview', scope],
    { revalidate: 1800 },
  );
}

async function hydrateChannelPreviews(
  channels: ArenaChannelSummary[],
  scope: string,
  apiToken: string | null,
): Promise<ArenaChannelSummary[]> {
  const getPreviews = cachedPreviewImagesForScope(scope, apiToken);
  const targets = channels.slice(0, MAX_SERVER_PREVIEW_CHANNELS);
  const previewMap = new Map<string, ArenaImage[]>();

  for (let i = 0; i < targets.length; i += PREVIEW_CONCURRENCY) {
    const batch = targets.slice(i, i + PREVIEW_CONCURRENCY);
    const settled = await Promise.allSettled(batch.map((ch) => getPreviews(ch.slug)));
    for (let j = 0; j < batch.length; j += 1) {
      const result = settled[j];
      if (result?.status === 'fulfilled') {
        previewMap.set(batch[j]!.slug, result.value);
      }
    }
  }

  return channels.map((channel) =>
    previewMap.has(channel.slug)
      ? { ...channel, previewImages: previewMap.get(channel.slug) ?? [] }
      : channel,
  );
}
export async function getPersonalChannelPreview(
  config: PersonalSiteConfig,
  channelSlug: string,
): Promise<{ slug: string; images: ArenaImage[]; isPrivateScope: boolean } | null> {
  const normalizedTarget = channelSlug.trim().toLowerCase();
  const isPrivateScope = isPrivateAccessEnabled(config);
  const scope = getAuthCacheScope(config.apiToken, config.allowPrivate);

  if (config.mode === 'single') {
    if (!config.channel) return null;
    const allowedSlug = parseArenaChannelInput(config.channel).slug;
    if (allowedSlug.toLowerCase() !== normalizedTarget) return null;
    const images = await cachedPreviewImagesForScope(scope, config.apiToken)(allowedSlug);
    return { slug: allowedSlug, images, isPrivateScope };
  }

  const index = await getPersonalSiteIndex(config);
  const allowed = index.channels.find((channel) => channel.slug.toLowerCase() === normalizedTarget);
  if (!allowed) return null;

  const images =
    allowed.previewImages ??
    (await cachedPreviewImagesForScope(scope, config.apiToken)(allowed.slug));
  return { slug: allowed.slug, images, isPrivateScope };
}



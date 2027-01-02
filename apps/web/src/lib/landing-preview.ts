import { unstable_cache } from 'next/cache';
import {
  ARENA_PAGE_SIZE,
  ARENA_WEB_BASE,
  getArenaBlock,
  getArenaChannel,
  getArenaChannelPage,
  getArenaSnapshot,
  type ArenaBlock,
  type ArenaChannel,
  type ArenaPage,
  type ArenaSnapshot,
} from '@arena-sites/arena';

/** Public channel from the project owner's Are.na profile, used on the marketing landing page and /example. */
export const EXAMPLE_CHANNEL_SLUG = 'spheres-sphered';
export const LANDING_PREVIEW_CHANNEL_SLUG = EXAMPLE_CHANNEL_SLUG;
export const LANDING_PREVIEW_BLOCK_LIMIT = 8;
export const EXAMPLE_REVALIDATE_SECONDS = 300;
export const LANDING_PREVIEW_REVALIDATE_SECONDS = EXAMPLE_REVALIDATE_SECONDS;

export const EXAMPLE_CHANNEL_URL = `${ARENA_WEB_BASE}/channel/${EXAMPLE_CHANNEL_SLUG}`;
export const LANDING_PREVIEW_CHANNEL_URL = EXAMPLE_CHANNEL_URL;

const getCachedExampleChannel = unstable_cache(
  async () => getArenaChannel(EXAMPLE_CHANNEL_SLUG),
  ['example-arena-channel', EXAMPLE_CHANNEL_SLUG],
  { revalidate: EXAMPLE_REVALIDATE_SECONDS },
);

const getCachedExampleChannelPage = unstable_cache(
  async (page: number) => getArenaChannelPage(EXAMPLE_CHANNEL_SLUG, page, ARENA_PAGE_SIZE),
  ['example-arena-channel-page', EXAMPLE_CHANNEL_SLUG],
  { revalidate: EXAMPLE_REVALIDATE_SECONDS },
);

const getCachedExampleBlock = unstable_cache(
  async (id: string) => getArenaBlock(id),
  ['example-arena-block', EXAMPLE_CHANNEL_SLUG],
  { revalidate: EXAMPLE_REVALIDATE_SECONDS },
);

const getCachedLandingSnapshot = unstable_cache(
  async () => getArenaSnapshot(EXAMPLE_CHANNEL_SLUG),
  ['landing-arena-preview', EXAMPLE_CHANNEL_SLUG],
  { revalidate: LANDING_PREVIEW_REVALIDATE_SECONDS },
);

export function parseExamplePageNumber(value: string | string[] | undefined): number {
  const raw = Array.isArray(value) ? value[0] : value;
  const page = Number(raw ?? '1');
  return Number.isInteger(page) && page > 0 ? page : 1;
}

export function examplePageHref(page: number): string {
  return page <= 1 ? '/example' : `/example?page=${page}`;
}

export function exampleBlockHref(blockId: string): string {
  return `/example/blocks/${encodeURIComponent(blockId)}`;
}

export function withExampleBlockHrefs(page: ArenaPage): ArenaPage {
  return {
    ...page,
    blocks: page.blocks.map((block) => ({
      ...block,
      href: exampleBlockHref(block.id),
      hrefLabel: block.type,
    })),
  };
}

export function selectLandingPreviewBlocks(page: ArenaPage, limit = LANDING_PREVIEW_BLOCK_LIMIT): ArenaPage {
  const withImages = page.blocks.filter((block) => Boolean(block.image?.src));
  const source = withImages.length >= Math.min(4, limit) ? withImages : page.blocks;
  return {
    ...page,
    blocks: source.slice(0, limit),
  };
}

export async function getLandingPreviewSnapshot(): Promise<ArenaSnapshot | null> {
  try {
    const snapshot = await getCachedLandingSnapshot();
    if (snapshot.channel.visibility === 'private') return null;
    return {
      ...snapshot,
      page: selectLandingPreviewBlocks(snapshot.page),
    };
  } catch {
    return null;
  }
}

export async function getExampleChannelSnapshot(page = 1): Promise<ArenaSnapshot | null> {
  try {
    const [channel, channelPage] = await Promise.all([
      getCachedExampleChannel(),
      getCachedExampleChannelPage(page),
    ]);
    if (channel.visibility === 'private') return null;
    return {
      channel,
      page: channelPage,
      fetchedAt: new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

async function channelContainsBlock(blockId: string): Promise<boolean> {
  const firstPage = await getCachedExampleChannelPage(1);
  if (firstPage.blocks.some((block) => block.id === blockId)) return true;

  const totalPages = firstPage.pageInfo.totalPages ?? 1;
  for (let page = 2; page <= totalPages; page += 1) {
    const channelPage = await getCachedExampleChannelPage(page);
    if (channelPage.blocks.some((block) => block.id === blockId)) return true;
  }

  return false;
}

export async function getExampleBlock(blockId: string): Promise<{
  channel: ArenaChannel;
  block: ArenaBlock;
} | null> {
  if (!/^\d+$/.test(blockId)) return null;

  try {
    const channel = await getCachedExampleChannel();
    if (channel.visibility === 'private') return null;
    const inChannel = await channelContainsBlock(blockId);
    if (!inChannel) return null;
    const block = await getCachedExampleBlock(blockId);
    return { channel, block };
  } catch {
    return null;
  }
}

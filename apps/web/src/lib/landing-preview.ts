import { unstable_cache } from 'next/cache';
import {
  ARENA_WEB_BASE,
  getArenaSnapshot,
  type ArenaPage,
  type ArenaSnapshot,
} from '@arena-sites/arena';

/** Public channel from the project owner's Are.na profile, used on the marketing landing page. */
export const LANDING_PREVIEW_CHANNEL_SLUG = 'spheres-sphered';
export const LANDING_PREVIEW_BLOCK_LIMIT = 8;
export const LANDING_PREVIEW_REVALIDATE_SECONDS = 300;

export const LANDING_PREVIEW_CHANNEL_URL = `${ARENA_WEB_BASE}/channel/${LANDING_PREVIEW_CHANNEL_SLUG}`;

const getCachedLandingSnapshot = unstable_cache(
  async () => getArenaSnapshot(LANDING_PREVIEW_CHANNEL_SLUG),
  ['landing-arena-preview', LANDING_PREVIEW_CHANNEL_SLUG],
  { revalidate: LANDING_PREVIEW_REVALIDATE_SECONDS },
);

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

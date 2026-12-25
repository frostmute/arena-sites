import type { ArenaChannel, ArenaPage } from '@arena-sites/arena';

export function getArchiveCoverage(channel: ArenaChannel, page: ArenaPage) {
  const total = channel.totalBlocks ?? page.pageInfo.totalCount;
  return {
    shown: page.blocks.length,
    total,
    incomplete: page.pageInfo.hasNextPage || (total !== null && total > page.blocks.length),
  };
}

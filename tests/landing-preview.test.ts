import { describe, expect, it, vi } from 'vitest';
import type { ArenaPage } from '../packages/arena/src/index';

vi.mock('next/cache', () => ({
  unstable_cache: <T extends (...args: never[]) => unknown>(fn: T) => fn,
}));

import {
  LANDING_PREVIEW_BLOCK_LIMIT,
  LANDING_PREVIEW_CHANNEL_SLUG,
  selectLandingPreviewBlocks,
} from '../apps/web/src/lib/landing-preview';

function pageWith(blocks: ArenaPage['blocks']): ArenaPage {
  return {
    blocks,
    pageInfo: {
      page: 1,
      perPage: 50,
      totalPages: 1,
      totalCount: blocks.length,
      hasNextPage: false,
      nextPage: null,
    },
  };
}

describe('landing preview selection', () => {
  it('uses the owner public channel chosen for the marketing preview', () => {
    expect(LANDING_PREVIEW_CHANNEL_SLUG).toBe('spheres-sphered');
  });

  it('prefers image blocks and caps the preview length', () => {
    const blocks = Array.from({ length: 12 }, (_, index) => ({
      id: String(index),
      type: index < 2 ? ('Text' as const) : ('Image' as const),
      title: `Block ${index}`,
      description: null,
      image:
        index < 2
          ? null
          : { src: `https://images.example/${index}.jpg`, srcset: '', width: 100, height: 100, alt: '' },
      contentHtml: null,
      href: null,
      hrefLabel: null,
      rawUpdatedAt: null,
    }));

    const selected = selectLandingPreviewBlocks(pageWith(blocks));
    expect(selected.blocks).toHaveLength(LANDING_PREVIEW_BLOCK_LIMIT);
    expect(selected.blocks.every((block) => block.image?.src)).toBe(true);
    expect(selected.blocks[0]?.id).toBe('2');
  });

  it('falls back to the original block order when few images are available', () => {
    const blocks = [
      {
        id: 'text',
        type: 'Text' as const,
        title: 'Note',
        description: null,
        image: null,
        contentHtml: '<p>Hello</p>',
        href: null,
        hrefLabel: null,
        rawUpdatedAt: null,
      },
    ];
    expect(selectLandingPreviewBlocks(pageWith(blocks)).blocks.map((block) => block.id)).toEqual(['text']);
  });
});

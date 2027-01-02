import { describe, expect, it, vi } from 'vitest';
import type { ArenaPage } from '../packages/arena/src/index';

vi.mock('next/cache', () => ({
  unstable_cache: <T extends (...args: never[]) => unknown>(fn: T) => fn,
}));

import {
  EXAMPLE_CHANNEL_SLUG,
  LANDING_PREVIEW_BLOCK_LIMIT,
  LANDING_PREVIEW_CHANNEL_SLUG,
  exampleBlockHref,
  examplePageHref,
  parseExamplePageNumber,
  selectLandingPreviewBlocks,
  withExampleBlockHrefs,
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
    expect(EXAMPLE_CHANNEL_SLUG).toBe(LANDING_PREVIEW_CHANNEL_SLUG);
  });

  it('parses example pagination and keeps links inside /example', () => {
    expect(parseExamplePageNumber(undefined)).toBe(1);
    expect(parseExamplePageNumber('3')).toBe(3);
    expect(parseExamplePageNumber('0')).toBe(1);
    expect(parseExamplePageNumber('nope')).toBe(1);
    expect(examplePageHref(1)).toBe('/example');
    expect(examplePageHref(4)).toBe('/example?page=4');
    expect(exampleBlockHref('34389051')).toBe('/example/blocks/34389051');
  });

  it('rewrites example grid links to in-example block pages', () => {
    const rewritten = withExampleBlockHrefs(
      pageWith([
        {
          id: '34389051',
          type: 'Image',
          title: 'Sphere',
          description: null,
          image: { src: 'https://images.example/sphere.jpg', srcset: '', width: 100, height: 100, alt: '' },
          contentHtml: null,
          href: 'https://example.com/source',
          hrefLabel: 'example.com',
          rawUpdatedAt: null,
        },
      ]),
    );
    expect(rewritten.blocks[0]?.href).toBe('/example/blocks/34389051');
    expect(rewritten.blocks[0]?.hrefLabel).toBe('Image');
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

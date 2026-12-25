import { describe, expect, it } from 'vitest';
import type { ArenaChannelSummary } from '../packages/arena/src/index';
import {
  ArchiveGridTemplate,
  BlogTemplate,
  INDEX_VIEW_MODES,
  PortfolioTemplate,
  channelMediaSources,
  formatRelativeDate,
  paletteToneForSlug,
  resolveTemplate,
  templates,
} from '../packages/templates/src/index';

describe('template registry', () => {
  it('exposes all four layout templates', () => {
    expect(templates.map((t) => t.id)).toEqual([
      'archive-grid',
      'portfolio',
      'blog',
      'index',
    ]);
  });

  it('resolves known channel templates and falls back safely', () => {
    expect(resolveTemplate('archive-grid')).toBe(ArchiveGridTemplate);
    expect(resolveTemplate('portfolio')).toBe(PortfolioTemplate);
    expect(resolveTemplate('blog')).toBe(BlogTemplate);
    expect(resolveTemplate('index')).toBe(ArchiveGridTemplate);
    expect(resolveTemplate('unknown')).toBe(ArchiveGridTemplate);
    expect(resolveTemplate(undefined)).toBe(ArchiveGridTemplate);
  });
});

describe('directory view helpers', () => {
  it('exposes all four toggleable directory views', () => {
    expect(INDEX_VIEW_MODES.map((m) => m.id)).toEqual(['mosaic', 'bento', 'poster', 'stack']);
  });

  it('assigns deterministic editorial palette tones by slug', () => {
    const tone = paletteToneForSlug('research-board');
    expect(['sage', 'sand', 'rust', 'slate']).toContain(tone);
    expect(paletteToneForSlug('research-board')).toBe(tone);
  });

  it('formats relative dates cleanly', () => {
    const now = Date.parse('2026-12-22T00:00:00Z');
    expect(formatRelativeDate('2026-12-21T23:59:30Z', now)).toBe('just now');
    expect(formatRelativeDate('2026-12-21T22:00:00Z', now)).toBe('2h ago');
    expect(formatRelativeDate('2026-12-19T00:00:00Z', now)).toBe('3d ago');
    expect(formatRelativeDate('not-a-date', now)).toBeNull();
  });

  it('prioritizes safe coverUrl and dedupes up to 4 preview images', () => {
    const channel = {
      coverUrl: 'https://images.example/cover.jpg',
      previewImages: [
        { src: 'https://images.example/cover.jpg', srcset: '', width: null, height: null, alt: '' },
        { src: 'javascript:alert(1)', srcset: '', width: null, height: null, alt: '' },
        { src: 'https://images.example/2.jpg', srcset: '', width: null, height: null, alt: '' },
        { src: 'https://images.example/3.jpg', srcset: '', width: null, height: null, alt: '' },
        { src: 'https://images.example/4.jpg', srcset: '', width: null, height: null, alt: '' },
        { src: 'https://images.example/5.jpg', srcset: '', width: null, height: null, alt: '' },
      ],
    } as ArenaChannelSummary;
    expect(channelMediaSources(channel)).toEqual([
      'https://images.example/cover.jpg',
      'https://images.example/2.jpg',
      'https://images.example/3.jpg',
      'https://images.example/4.jpg',
    ]);
  });
});

import { describe, expect, it } from 'vitest';

import { buildSiteSeo, normalizeMetaDescription } from '../apps/web/src/lib/seo';
import { absoluteSiteUrl, getSiteBaseUrl } from '../apps/web/src/lib/site-url';

const baseInput = {
  slug: 'research-board',
  name: 'Research Board',
  status: 'published' as const,
  channelTitle: 'Research Board',
  channelDescription: 'A carefully collected research channel.',
  imageUrl: 'https://images.example/cover.jpg',
};

describe('site URL helpers', () => {
  it('normalizes the configured public origin', () => {
    expect(getSiteBaseUrl('https://arena-sites.example/')).toBe('https://arena-sites.example');
    expect(() => getSiteBaseUrl('arena-sites.example')).toThrow();
    expect(() => absoluteSiteUrl('sitemap.xml')).toThrow();
    expect(absoluteSiteUrl('/sitemap.xml', 'https://arena-sites.example')).toBe(
      'https://arena-sites.example/sitemap.xml',
    );
  });
});

describe('stored-site metadata', () => {
  it('indexes published sites with canonical and social metadata', () => {
    const seo = buildSiteSeo(baseInput);

    expect(seo.alternates?.canonical).toContain('/s/research-board');
    expect(seo.robots).toMatchObject({ index: true, follow: true });
    expect(seo.openGraph?.siteName).toBe('Are.na-Sites');
    expect(seo.openGraph?.images).toEqual([{ url: 'https://images.example/cover.jpg' }]);
    expect(seo.twitter?.card).toBe('summary_large_image');
  });

  it('keeps draft and suspended sites out of search indexes', () => {
    expect(buildSiteSeo({ ...baseInput, status: 'draft' }).robots).toMatchObject({
      index: false,
      follow: false,
    });
    expect(buildSiteSeo({ ...baseInput, status: 'suspended' }).robots).toMatchObject({
      index: false,
      follow: false,
    });
  });

  it('uses safe fallbacks for missing descriptions and unsafe images', () => {
    const seo = buildSiteSeo({
      ...baseInput,
      channelDescription: null,
      imageUrl: 'javascript:alert(1)',
    });

    expect(seo.description).toBe(
      'Explore Research Board, a website generated from a public Are.na channel.',
    );
    expect(seo.openGraph?.images).toBeUndefined();
    expect(seo.twitter?.card).toBe('summary');
  });

  it('normalizes and truncates long descriptions', () => {
    const description = normalizeMetaDescription(`  long \n description ${'x'.repeat(200)}  `, 'fallback');
    expect(description.length).toBe(160);
    expect(description.endsWith('…')).toBe(true);
  });
});

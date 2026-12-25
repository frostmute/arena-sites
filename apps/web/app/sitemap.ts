import type { MetadataRoute } from 'next';
import type { ArenaSnapshot } from '@arena-sites/arena';
import { listStoredSites } from '@arena-sites/db';
import { absoluteSiteUrl, getSiteBaseUrl } from '@/lib/site-url';
import { getPersonalSiteConfig, isServerlessHost } from '@/lib/personal-site-config';
import { getPersonalSiteIndex } from '@/lib/personal-archive';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const config = getPersonalSiteConfig();

  if (config) {
    if (config.apiToken && config.allowPrivate) {
      return [];
    }

    const entries: MetadataRoute.Sitemap = [
      {
        url: getSiteBaseUrl(),
        lastModified: new Date(),
      },
    ];

    if (config.mode === 'multi' || config.mode === 'user') {
      try {
        const index = await getPersonalSiteIndex(config);
        for (const channel of index.channels) {
          if (channel.visibility === 'private') continue;
          entries.push({
            url: absoluteSiteUrl(`/c/${encodeURIComponent(channel.slug)}`),
            lastModified: channel.rawUpdatedAt ? new Date(channel.rawUpdatedAt) : new Date(),
          });
        }
      } catch {
        // Keep root URL in sitemap if Are.na is temporarily unreachable.
      }
    }

    return entries;
  }

  const storedSites = isServerlessHost() ? [] : await listStoredSites<ArenaSnapshot>();
  const publishedSites = storedSites.filter(({ site }) => site.status === 'published');

  return [
    {
      url: getSiteBaseUrl(),
      lastModified: new Date(),
    },
    ...publishedSites.map(({ site }) => ({
      url: absoluteSiteUrl(`/s/${encodeURIComponent(site.slug)}`),
      lastModified: new Date(site.updatedAt),
    })),
  ];
}

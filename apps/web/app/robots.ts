import type { MetadataRoute } from 'next';
import { absoluteSiteUrl } from '@/lib/site-url';

export const dynamic = 'force-dynamic';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/create', '/preview/'],
      },
    ],
    sitemap: absoluteSiteUrl('/sitemap.xml'),
  };
}

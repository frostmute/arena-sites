import type { Metadata } from 'next';
import { toSafeHttpUrl } from '@arena-sites/arena';
import { absoluteSiteUrl } from './site-url';

export type SiteSeoInput = {
  slug: string;
  name: string;
  status: 'draft' | 'published' | 'suspended';
  channelTitle: string;
  channelDescription: string | null;
  imageUrl: string | null;
};

const MAX_DESCRIPTION_LENGTH = 160;

export function normalizeMetaDescription(value: string | null | undefined, fallback: string): string {
  const normalized = value?.replace(/\s+/g, ' ').trim() ?? '';
  const description = normalized || fallback;
  if (description.length <= MAX_DESCRIPTION_LENGTH) return description;

  return `${description.slice(0, MAX_DESCRIPTION_LENGTH - 1).trimEnd()}…`;
}

export function buildSiteSeo(input: SiteSeoInput): Metadata {
  const title = input.channelTitle.trim() || input.name.trim() || 'Are.na-Sites';
  const description = normalizeMetaDescription(
    input.channelDescription,
    `Explore ${title}, a website generated from a public Are.na channel.`,
  );
  const canonicalUrl = absoluteSiteUrl(`/s/${encodeURIComponent(input.slug)}`);
  const imageUrl = toSafeHttpUrl(input.imageUrl);
  const indexable = input.status === 'published';

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    robots: {
      index: indexable,
      follow: indexable,
      googleBot: {
        index: indexable,
        follow: indexable,
      },
    },
    openGraph: {
      type: 'website',
      title,
      description,
      url: canonicalUrl,
      siteName: 'Are.na-Sites',
      ...(imageUrl
        ? {
            images: [
              {
                url: imageUrl,
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: imageUrl ? ('summary_large_image' as const) : ('summary' as const),
      title,
      description,
      ...(imageUrl ? { images: [imageUrl] } : {}),
    },
  };
}

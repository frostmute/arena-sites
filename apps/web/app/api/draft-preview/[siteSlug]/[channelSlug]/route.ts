import { NextResponse } from 'next/server';
import { getArenaChannelPreviewImages } from '@arena-sites/arena';
import { getStoredSiteBySlug, updateStoredSnapshot } from '@arena-sites/db';
import { isServerlessHost } from '@/lib/personal-site-config';
import type { StoredDraftSnapshot, UserIndexSnapshot } from '../../../../create/actions';

export const dynamic = 'force-dynamic';

function isUserIndexSnapshot(snapshot: StoredDraftSnapshot): snapshot is UserIndexSnapshot {
  return 'kind' in snapshot && snapshot.kind === 'user-index';
}

function isRateLimitError(error: unknown): boolean {
  return error instanceof Error && /\b429\b/.test(error.message);
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ siteSlug: string; channelSlug: string }> },
) {
  if (isServerlessHost()) {
    return NextResponse.json({ error: 'Not available' }, { status: 404 });
  }

  const { siteSlug, channelSlug } = await params;
  const stored = await getStoredSiteBySlug<StoredDraftSnapshot>(siteSlug);
  if (!stored) {
    return NextResponse.json({ error: 'Draft not found' }, { status: 404 });
  }

  const snapshot = stored.currentSnapshot.snapshot;
  if (!isUserIndexSnapshot(snapshot)) {
    return NextResponse.json({ error: 'Not a user index draft' }, { status: 404 });
  }

  const target = channelSlug.trim().toLowerCase();
  const channel = snapshot.channels.find((item) => item.slug.toLowerCase() === target);
  if (!channel || channel.visibility === 'private') {
    return NextResponse.json({ error: 'Channel not found' }, { status: 404 });
  }

  if (channel.previewImages !== undefined) {
    return NextResponse.json({ slug: channel.slug, images: channel.previewImages });
  }

  try {
    const images = await getArenaChannelPreviewImages(channel.slug, {
      perPage: 8,
      maxImages: 4,
      sort: 'created_at_desc',
    });

    await updateStoredSnapshot(stored.site.slug, (current) => {
      if (!current || typeof current !== 'object') return null;
      const draft = current as UserIndexSnapshot;
      if (draft.kind !== 'user-index' || !Array.isArray(draft.channels)) return null;
      return {
        ...draft,
        channels: draft.channels.map((item) =>
          item.slug.toLowerCase() === target ? { ...item, previewImages: images } : item,
        ),
      };
    });

    return NextResponse.json(
      { slug: channel.slug, images },
      { headers: { 'Cache-Control': 'private, max-age=1800' } },
    );
  } catch (error) {
    if (isRateLimitError(error)) {
      return NextResponse.json(
        { error: 'Rate limited' },
        { status: 429, headers: { 'Retry-After': '10' } },
      );
    }
    return NextResponse.json({ error: 'Preview unavailable' }, { status: 502 });
  }
}

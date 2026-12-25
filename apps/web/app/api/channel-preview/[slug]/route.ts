import { NextResponse } from 'next/server';
import { getPersonalSiteConfig } from '@/lib/personal-site-config';
import { getPersonalChannelPreview } from '@/lib/personal-archive';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const config = getPersonalSiteConfig();
  if (!config) {
    return NextResponse.json({ error: 'Not configured' }, { status: 404 });
  }

  const { slug } = await params;
  try {
    const result = await getPersonalChannelPreview(config, slug);
    if (!result) {
      return NextResponse.json({ error: 'Channel not found' }, { status: 404 });
    }

    return NextResponse.json(
      { slug: result.slug, images: result.images },
      {
        headers: {
          'Cache-Control': result.isPrivateScope
            ? 'private, max-age=300'
            : 'public, s-maxage=1800, stale-while-revalidate=3600',
        },
      },
    );
  } catch (error) {
    if (error instanceof Error && /\b429\b/.test(error.message)) {
      return NextResponse.json(
        { error: 'Rate limited' },
        { status: 429, headers: { 'Retry-After': '10' } },
      );
    }
    return NextResponse.json({ error: 'Preview unavailable' }, { status: 502 });
  }
}

import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { ARENA_WEB_BASE, toSafeHttpUrl } from '@arena-sites/arena';
import { sanitizeArenaHtml, toSafeSrcset } from '@arena-sites/templates';
import { getExampleBlock, getExampleChannelSnapshot } from '@/lib/landing-preview';
import { ExampleChrome, ExampleUnavailable } from '../../example-chrome';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ blockId: string }>;
}): Promise<Metadata> {
  const { blockId } = await params;
  const result = await getExampleBlock(blockId);
  if (!result) {
    return { title: 'Example block', robots: { index: false, follow: false } };
  }

  return {
    title: result.block.title || result.channel.title,
    description: result.block.description || result.channel.description || undefined,
    robots: { index: false, follow: false },
  };
}

export default async function ExampleBlockPage({
  params,
}: {
  params: Promise<{ blockId: string }>;
}) {
  const { blockId } = await params;
  if (!/^\d+$/.test(blockId)) notFound();

  const snapshot = await getExampleChannelSnapshot(1);
  if (!snapshot) {
    return (
      <>
        <ExampleChrome channelTitle="Spheres.Sphered" />
        <ExampleUnavailable />
      </>
    );
  }

  const result = await getExampleBlock(blockId);
  if (!result) notFound();

  const { channel, block } = result;
  const imageSrc = toSafeHttpUrl(block.image?.src);
  const imageSrcset = toSafeSrcset(block.image?.srcset);
  const sourceHref = toSafeHttpUrl(block.href);
  const arenaHref = `${ARENA_WEB_BASE}/block/${encodeURIComponent(block.id)}`;
  const safeHtml = block.type === 'Text' ? sanitizeArenaHtml(block.contentHtml) : '';

  return (
    <>
      <ExampleChrome channelTitle={channel.title} channelUrl={channel.url} />
      <main className="example-block-shell">
        <p className="eyebrow">
          <Link href="/example">← Back to {channel.title}</Link>
        </p>
        <article className="example-block">
          <p className="template-kicker">{block.type} · EXAMPLE SITE</p>
          <h1>{block.title || 'Untitled'}</h1>
          {block.description && <p className="template-description">{block.description}</p>}
          {block.image && imageSrc && (
            <img
              src={imageSrc}
              srcSet={imageSrcset || undefined}
              sizes="(min-width: 900px) 860px, 100vw"
              width={block.image.width || undefined}
              height={block.image.height || undefined}
              alt={block.image.alt || block.title || ''}
            />
          )}
          {safeHtml ? <div className="template-body" dangerouslySetInnerHTML={{ __html: safeHtml }} /> : null}
          <div className="example-block-links">
            {sourceHref && (
              <a className="text-link" href={sourceHref} target="_blank" rel="noopener noreferrer ugc nofollow">
                Open source <span aria-hidden="true">↗</span>
              </a>
            )}
            <a className="text-link" href={arenaHref} target="_blank" rel="noopener noreferrer ugc nofollow">
              View on Are.na <span aria-hidden="true">↗</span>
            </a>
          </div>
        </article>
      </main>
    </>
  );
}

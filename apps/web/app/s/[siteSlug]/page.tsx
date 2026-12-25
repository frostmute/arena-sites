import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import type { ArenaSnapshot } from '@arena-sites/arena';
import { getStoredSiteBySlug } from '@arena-sites/db';
import {
  UserIndexTemplate,
  resolveTemplate,
  type TemplateNavItem,
} from '@arena-sites/templates';
import type { StoredDraftSnapshot, UserIndexSnapshot } from '../../create/actions';
import { buildSiteSeo } from '@/lib/seo';
import { isServerlessHost } from '@/lib/personal-site-config';
import { InteractiveChannelDirectory } from "../../index-directory-client";
import { ThemeToggle } from '../../theme-toggle';

function isUserIndexSnapshot(snapshot: StoredDraftSnapshot): snapshot is UserIndexSnapshot {
  return 'kind' in snapshot && snapshot.kind === 'user-index';
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ siteSlug: string }>;
}): Promise<Metadata> {
  if (isServerlessHost()) notFound();
  const { siteSlug } = await params;
  const stored = await getStoredSiteBySlug<StoredDraftSnapshot>(siteSlug);
  if (!stored) return { title: 'Site not found' };

  const snapshot = stored.currentSnapshot.snapshot;
  if (isUserIndexSnapshot(snapshot)) {
    return buildSiteSeo({
      slug: stored.site.slug,
      name: stored.site.name,
      status: stored.site.status,
      channelTitle: snapshot.user.name,
      channelDescription: snapshot.user.bio,
      imageUrl: snapshot.user.avatar,
    });
  }

  const firstImage = snapshot.page.blocks.find((block) => block.image?.src)?.image?.src ?? null;

  return buildSiteSeo({
    slug: stored.site.slug,
    name: stored.site.name,
    status: stored.site.status,
    channelTitle: snapshot.channel.title,
    channelDescription: snapshot.channel.description,
    imageUrl: firstImage,
  });
}

export default async function StoredSitePage({
  params,
  searchParams,
}: {
  params: Promise<{ siteSlug: string }>;
  searchParams: Promise<{ c?: string }>;
}) {
  if (isServerlessHost()) notFound();
  const { siteSlug } = await params;
  const { c } = await searchParams;
  const stored = await getStoredSiteBySlug<StoredDraftSnapshot>(siteSlug);
  if (!stored) notFound();

  const primary = stored.currentSnapshot.snapshot;

  if (isUserIndexSnapshot(primary)) {
    return (
      <>
        <div className="preview-bar">
          <Link href="/create">← Create another</Link>
          <span>
            Draft user index · synced {new Date(stored.currentSnapshot.fetchedAt).toLocaleString()}
          </span>
          <span className="preview-bar-actions">
            <ThemeToggle />
            <Link href={`/guide?site=${encodeURIComponent(stored.site.slug)}`}>Use this config ↗</Link>
          </span>
        </div>
        <UserIndexTemplate
          user={primary.user}
          channels={primary.channels}
          channelBaseHref={`/s/${encodeURIComponent(stored.site.slug)}/c`}
          directorySlot={
            <InteractiveChannelDirectory
              channels={primary.channels}
              defaultView="mosaic"
              channelBaseHref={`/s/${encodeURIComponent(stored.site.slug)}/c`}
              enableLivePreviews
              previewUrlBase={`/api/draft-preview/${encodeURIComponent(stored.site.slug)}`}
            />
          }
        />
      </>
    );
  }

  const allSnapshots = (stored.currentSnapshots ?? [stored.currentSnapshot]).filter(
    (entry): entry is typeof entry & { snapshot: ArenaSnapshot } => !isUserIndexSnapshot(entry.snapshot),
  );
  const requestedSlug = c?.trim().toLowerCase();
  const activeEntry =
    (requestedSlug
      ? allSnapshots.find((entry) => entry.snapshot.channel.slug.toLowerCase() === requestedSlug)
      : undefined) ?? allSnapshots[0] ?? stored.currentSnapshot;
  const activeSnapshot = activeEntry.snapshot as ArenaSnapshot;

  const homeHref = `/s/${encodeURIComponent(stored.site.slug)}`;
  const channelBaseHref = `${homeHref}/c`;
  const navItems: TemplateNavItem[] =
    allSnapshots.length > 1
      ? allSnapshots.map((entry) => ({
          slug: entry.snapshot.channel.slug,
          label: entry.snapshot.channel.title,
          href: `${channelBaseHref}/${encodeURIComponent(entry.snapshot.channel.slug)}`,
          count: entry.snapshot.channel.totalBlocks,
          visibility: entry.snapshot.channel.visibility,
        }))
      : [];

  if (stored.site.templateId === 'index' && allSnapshots.length > 1 && !requestedSlug) {
    return (
      <>
        <div className="preview-bar">
          <Link href="/create">← Create another</Link>
          <span>
            Draft snapshot · synced {new Date(activeEntry.fetchedAt).toLocaleString()}
          </span>
          <span className="preview-bar-actions">
            <ThemeToggle />
            <Link href={`/guide?site=${encodeURIComponent(stored.site.slug)}&layout=index`}>Use this config ↗</Link>
          </span>
        </div>
        <UserIndexTemplate
          title={stored.site.name}
          channels={allSnapshots.map((entry) => entry.snapshot.channel)}
          navItems={navItems}
          channelBaseHref={channelBaseHref}
          directorySlot={
            <InteractiveChannelDirectory
              channels={allSnapshots.map((entry) => ({
                ...entry.snapshot.channel,
                previewImages: entry.snapshot.page.blocks
                  .flatMap((block) => (block.image ? [block.image] : []))
                  .slice(0, 4),
              }))}
              defaultView="mosaic"
              channelBaseHref={channelBaseHref}
            />
          }
        />
      </>
    );
  }

  const Template = resolveTemplate(stored.site.templateId);

  return (
    <>
      <div className="preview-bar">
        <Link href="/create">← Create another</Link>
        <span>
          Draft snapshot · synced {new Date(activeEntry.fetchedAt).toLocaleString()}
        </span>
        <span className="preview-bar-actions">
          <ThemeToggle />
          <Link href={`/guide?site=${encodeURIComponent(stored.site.slug)}&layout=${encodeURIComponent(stored.site.templateId)}`}>Use this config ↗</Link>
        </span>
      </div>
      <Template
        channel={activeSnapshot.channel}
        page={activeSnapshot.page}
        navItems={navItems}
        activeSlug={activeSnapshot.channel.slug}
        siteTitle={stored.site.name}
        homeHref={homeHref}
      />
    </>
  );
}

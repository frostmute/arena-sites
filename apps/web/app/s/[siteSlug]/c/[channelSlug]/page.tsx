import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getArenaSnapshot, type ArenaSnapshot } from '@arena-sites/arena';
import { getStoredSiteBySlug, updateStoredSnapshot } from '@arena-sites/db';
import { resolveTemplate, type TemplateNavItem } from '@arena-sites/templates';
import { isServerlessHost } from '@/lib/personal-site-config';
import { ThemeToggle } from '../../../../theme-toggle';
import type { StoredDraftSnapshot, UserIndexSnapshot } from '../../../../create/actions';

export const dynamic = 'force-dynamic';

function isUserIndexSnapshot(snapshot: StoredDraftSnapshot): snapshot is UserIndexSnapshot {
  return 'kind' in snapshot && snapshot.kind === 'user-index';
}

const CHANNEL_LAYOUTS = [
  { id: 'archive-grid', label: 'Grid' },
  { id: 'portfolio', label: 'Portfolio' },
  { id: 'blog', label: 'Blog' },
] as const;

type ChannelLayoutId = (typeof CHANNEL_LAYOUTS)[number]['id'];

function resolveLayout(raw: string | undefined, fallback: string): ChannelLayoutId {
  if (raw === 'archive-grid' || raw === 'portfolio' || raw === 'blog') return raw;
  if (fallback === 'portfolio' || fallback === 'blog') return fallback;
  return 'archive-grid';
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ siteSlug: string; channelSlug: string }>;
}): Promise<Metadata> {
  if (isServerlessHost()) notFound();
  const { siteSlug, channelSlug } = await params;
  const stored = await getStoredSiteBySlug<StoredDraftSnapshot>(siteSlug);
  if (!stored) return { title: 'Channel not found', robots: { index: false, follow: false } };

  const primary = stored.currentSnapshot.snapshot;
  const target = channelSlug.trim().toLowerCase();

  if (isUserIndexSnapshot(primary)) {
    const channel = primary.channels.find((item) => item.slug.toLowerCase() === target);
    if (!channel) return { title: 'Channel not found', robots: { index: false, follow: false } };
    return {
      title: `${channel.title} · ${primary.user.name}`,
      description: channel.description || undefined,
      robots: { index: false, follow: false },
    };
  }

  const allSnapshots = (stored.currentSnapshots ?? [stored.currentSnapshot]).filter(
    (entry): entry is typeof entry & { snapshot: ArenaSnapshot } => !isUserIndexSnapshot(entry.snapshot),
  );
  const match = allSnapshots.find((entry) => entry.snapshot.channel.slug.toLowerCase() === target);
  if (!match) return { title: 'Channel not found', robots: { index: false, follow: false } };
  return {
    title: `${match.snapshot.channel.title} · ${stored.site.name}`,
    description: match.snapshot.channel.description || undefined,
    robots: { index: false, follow: false },
  };
}

export default async function StoredDraftChannelPage({
  params,
  searchParams,
}: {
  params: Promise<{ siteSlug: string; channelSlug: string }>;
  searchParams: Promise<{ layout?: string }>;
}) {
  if (isServerlessHost()) notFound();
  const { siteSlug, channelSlug } = await params;
  const { layout } = await searchParams;
  const stored = await getStoredSiteBySlug<StoredDraftSnapshot>(siteSlug);
  if (!stored) notFound();

  const target = channelSlug.trim().toLowerCase();
  const activeLayout = resolveLayout(layout, stored.site.templateId);
  const layoutQuery = layout ? `?layout=${encodeURIComponent(activeLayout)}` : '';
  const homeHref = `/s/${encodeURIComponent(stored.site.slug)}`;
  const baseChannelHref = `${homeHref}/c`;
  const primary = stored.currentSnapshot.snapshot;

  let snapshot: ArenaSnapshot | null = null;
  let navItems: TemplateNavItem[] = [];
  let siteTitle = stored.site.name;
  let fetchedAt = stored.currentSnapshot.fetchedAt;

  if (isUserIndexSnapshot(primary)) {
    siteTitle = primary.user.name;
    const channelSummary = primary.channels.find((item) => item.slug.toLowerCase() === target);
    if (!channelSummary) notFound();

    navItems = primary.channels.map((item) => ({
      slug: item.slug,
      label: item.title,
      href: `${baseChannelHref}/${encodeURIComponent(item.slug)}${layoutQuery}`,
      count: item.totalBlocks,
      visibility: item.visibility,
    }));

    const cached = primary.channelSnapshots?.[channelSummary.slug];
    if (cached) {
      snapshot = cached;
      fetchedAt = cached.fetchedAt;
    } else if (channelSummary.visibility === 'private') {
      return (
        <>
          <div className="preview-bar">
            <Link href={homeHref}>← Back to {siteTitle}</Link>
            <span>PRIVATE CHANNEL</span>
            <a href={channelSummary.url} target="_blank" rel="noopener noreferrer ugc nofollow">
              Open on Are.na ↗
            </a>
          </div>
          <main className="app-shell narrow">
            <p className="eyebrow">PRIVATE CHANNEL</p>
            <h1>{channelSummary.title}</h1>
            <p className="lede">
              Private tokens are never saved to local drafts. View this channel on Are.na or set{' '}
              <code>ARENA_API_TOKEN</code> + <code>ARENA_ALLOW_PRIVATE=true</code> in hosted mode.
            </p>
          </main>
        </>
      );
    } else {
      try {
        const fetched = await getArenaSnapshot(channelSummary.slug);
        snapshot = fetched;
        fetchedAt = fetched.fetchedAt;
        await updateStoredSnapshot(stored.site.slug, (current) => {
          if (!current || typeof current !== 'object') return null;
          const draft = current as UserIndexSnapshot;
          if (draft.kind !== 'user-index') return null;
          return {
            ...draft,
            channelSnapshots: {
              ...(draft.channelSnapshots ?? {}),
              [channelSummary.slug]: fetched,
            },
          };
        });
      } catch {
        return (
          <>
            <div className="preview-bar">
              <Link href={homeHref}>← Back to {siteTitle}</Link>
              <span>CHANNEL UNAVAILABLE</span>
            </div>
            <main className="app-shell narrow">
              <p className="eyebrow">CHANNEL UNAVAILABLE</p>
              <h1>{channelSummary.title}</h1>
              <p className="lede">Could not load this channel from Are.na right now. Try again in a moment.</p>
            </main>
          </>
        );
      }
    }
  } else {
    const allSnapshots = (stored.currentSnapshots ?? [stored.currentSnapshot]).filter(
      (entry): entry is typeof entry & { snapshot: ArenaSnapshot } => !isUserIndexSnapshot(entry.snapshot),
    );
    const match = allSnapshots.find((entry) => entry.snapshot.channel.slug.toLowerCase() === target);
    if (!match) notFound();

    snapshot = match.snapshot;
    fetchedAt = match.fetchedAt;
    navItems =
      allSnapshots.length > 1
        ? allSnapshots.map((entry) => ({
            slug: entry.snapshot.channel.slug,
            label: entry.snapshot.channel.title,
            href: `${baseChannelHref}/${encodeURIComponent(entry.snapshot.channel.slug)}${layoutQuery}`,
            count: entry.snapshot.channel.totalBlocks,
            visibility: entry.snapshot.channel.visibility,
          }))
        : [];
  }

  if (!snapshot) notFound();
  const Template = resolveTemplate(activeLayout);

  return (
    <>
      <div className="preview-bar">
        <Link href={homeHref}>← Back to {siteTitle}</Link>
        <span>
          Draft channel · synced {new Date(fetchedAt).toLocaleString()}
        </span>
        <span className="preview-layout-links" aria-label="Switch channel layout">
          {CHANNEL_LAYOUTS.map((option) => (
            <Link
              key={option.id}
              href={`${baseChannelHref}/${encodeURIComponent(snapshot.channel.slug)}?layout=${option.id}`}
              aria-current={activeLayout === option.id ? 'page' : undefined}
              className={activeLayout === option.id ? 'is-active' : undefined}
            >
              {option.label}
            </Link>
          ))}
          <span className="preview-bar-actions">
            <ThemeToggle />
            <Link
              href={`/guide?site=${encodeURIComponent(stored.site.slug)}&layout=${encodeURIComponent(activeLayout)}`}
              className="preview-config-link"
            >
              Use this config ↗
            </Link>
          </span>
        </span>
      </div>
      <Template
        channel={snapshot.channel}
        page={snapshot.page}
        navItems={navItems}
        activeSlug={snapshot.channel.slug}
        siteTitle={siteTitle}
        homeHref={homeHref}
      />
    </>
  );
}

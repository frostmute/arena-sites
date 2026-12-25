import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { resolveTemplate } from '@arena-sites/templates';
import { ThemeToggle } from '../../theme-toggle';
import { getPersonalSiteConfig } from '@/lib/personal-site-config';
import { getPersonalChannelArchive } from '@/lib/personal-archive';
import { absoluteSiteUrl } from '@/lib/site-url';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ channelSlug: string }>;
}): Promise<Metadata> {
  const config = getPersonalSiteConfig();
  if (!config) notFound();
  const { channelSlug } = await params;

  try {
    const result = await getPersonalChannelArchive(config, channelSlug);
    if (!result) return { title: 'Channel not found', robots: { index: false, follow: false } };

    const { snapshot, isPrivateScope } = result;
    const isPrivateChannel = snapshot.channel.visibility === 'private';
    const indexable = !isPrivateScope && !isPrivateChannel;
    const canonical = absoluteSiteUrl(`/c/${encodeURIComponent(snapshot.channel.slug)}`);

    return {
      title: snapshot.channel.title,
      description: snapshot.channel.description || undefined,
      alternates: { canonical },
      robots: { index: indexable, follow: indexable },
      openGraph: {
        title: snapshot.channel.title,
        description: snapshot.channel.description || undefined,
        url: canonical,
        type: 'website',
      },
    };
  } catch {
    return { title: 'Channel unavailable', robots: { index: false, follow: false } };
  }
}

export default async function PersonalChannelPage({
  params,
}: {
  params: Promise<{ channelSlug: string }>;
}) {
  const config = getPersonalSiteConfig();
  if (!config) notFound();
  const { channelSlug } = await params;

  let result: Awaited<ReturnType<typeof getPersonalChannelArchive>>;
  try {
    result = await getPersonalChannelArchive(config, channelSlug);
  } catch {
    return (
      <main className="app-shell narrow">
        <p className="eyebrow">CHANNEL UNAVAILABLE</p>
        <h1>Archive <em>unavailable.</em></h1>
        <p className="lede">This channel could not be loaded right now. Try again shortly.</p>
      </main>
    );
  }

  if (!result) notFound();

  const Template = resolveTemplate(config.templateId);
  return (
    <Template
      channel={result.snapshot.channel}
      page={result.snapshot.page}
      navItems={result.navItems}
      activeSlug={result.snapshot.channel.slug}
      siteTitle={result.siteTitle}
      utilitySlot={<ThemeToggle />}
    />
  );
}

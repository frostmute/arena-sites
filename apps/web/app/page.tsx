import Link from 'next/link';
import { UserIndexTemplate, resolveTemplate } from '@arena-sites/templates';
import { SiteHeader } from './site-header';
import { ThemeToggle } from './theme-toggle';
import { LandingChannelPreview } from './landing-channel-preview';
import { getPersonalSiteConfig } from '@/lib/personal-site-config';
import {
  getPersonalArchive,
  getPersonalChannelArchive,
  getPersonalSiteIndex,
} from '@/lib/personal-archive';
import { getLandingPreviewSnapshot } from '@/lib/landing-preview';
import { getSiteBaseUrl } from '@/lib/site-url';
import type { Metadata } from 'next';
import { InteractiveChannelDirectory } from "./index-directory-client";

export const dynamic = 'force-dynamic';

async function LandingPage() {
  const preview = await getLandingPreviewSnapshot();

  return (
    <>
      <SiteHeader />
      <main>
        <section className="hero wrap">
          <div className="hero-copy">
            <p className="eyebrow"><span className="status-dot" /> Self-hosted sites for Are.na</p>
            <h1>Your Are.na,<br />as a <em>website.</em></h1>
            <p className="hero-description">Turn any Are.na channel, or your whole profile, into a fast, good-looking site you host yourself.</p>
            <div className="hero-actions">
              <Link className="button primary" href="/create">Create a draft <span aria-hidden="true">↗</span></Link>
              <Link className="text-link" href="/guide">Setup guide <span aria-hidden="true">↗</span></Link>
              <Link className="text-link" href="/example">View example <span aria-hidden="true">↗</span></Link>
            </div>
            <p className="hero-note"><span>✺</span> Free and open source. Host it anywhere.</p>
          </div>
          <LandingChannelPreview snapshot={preview} />
        </section>
        <section className="manifesto wrap" id="how-it-works">
          <div className="section-index"><span>01 / THE IDEA</span><span>✺</span></div>
          <div className="manifesto-body"><p className="eyebrow">KEEP COLLECTING. PUBLISH WHEN YOU WANT.</p><h2>Less setup.<br /><em>More curation.</em></h2><p>Keep collecting in Are.na like you always do. Are.na-Sites pulls in one channel, several, or your whole profile and builds the site for you.</p></div>
          <div className="steps">
            <div>
              <span>01</span>
              <h3>Pick what to publish</h3>
              <p>One channel, a handful of channels with navigation, or everything on your profile.</p>
              <p className="step-meta">Set with <code>ARENA_CHANNEL</code>, <code>ARENA_CHANNELS</code>, or <code>ARENA_USER</code>.</p>
            </div>
            <div>
              <span>02</span>
              <h3>Pick a look</h3>
              <p>Grid, portfolio, blog, or index, in light or dark. The index comes in four styles.</p>
            </div>
            <div>
              <span>03</span>
              <h3>Make it yours and ship it</h3>
              <p>Copy your settings from the <Link href="/guide">setup guide</Link>, tweak the templates, and deploy wherever you like.</p>
            </div>
          </div>
        </section>
        <section className="closing wrap">
          <span className="closing-star">✺</span>
          <div>
            <p className="eyebrow">FREE AND OPEN SOURCE</p>
            <h2>Make room for<br /><em>your point of view.</em></h2>
            <p className="closing-lead">Built for personal archives, research boards, and public collections. MIT-licensed and yours to change.</p>
            <div className="closing-actions">
              <a className="button primary" href="https://github.com/frostmute/arena-sites" target="_blank" rel="noreferrer">Get started on GitHub <span aria-hidden="true">↗</span></a>
              <Link className="text-link" href="/guide">Setup guide <span aria-hidden="true">↗</span></Link>
            </div>
          </div>
        </section>
      </main>
      <footer className="site-footer wrap"><Link href="/" className="footer-logo">✺ &nbsp; are.na-sites.</Link><span>INDEPENDENT OPEN-SOURCE TOOL · NOT AFFILIATED WITH ARE.NA</span><a href="https://www.are.na" target="_blank" rel="noreferrer">ARE.NA ↗</a></footer>
    </>
  );
}

export async function generateMetadata(): Promise<Metadata> {
      const config = getPersonalSiteConfig();
      if (!config) return {};
      const isPrivateScope = Boolean(config.apiToken && config.allowPrivate);
      try {
        if (config.mode === 'single') {
          const { channel } = await getPersonalArchive(config);
          const indexable = !isPrivateScope && channel.visibility !== 'private';
          return {
            title: { absolute: channel.title },
            description: channel.description || undefined,
            alternates: { canonical: getSiteBaseUrl() },
            robots: { index: indexable, follow: indexable },
            openGraph: {
              title: channel.title,
              description: channel.description || undefined,
              url: getSiteBaseUrl(),
              type: 'website',
            },
          };
        }

        const index = await getPersonalSiteIndex(config);
        const title =
          config.title ??
          (index.mode === 'user' ? index.user.name : index.channels[0]?.title ?? 'Collections');
        const description =
          config.description ??
          (index.mode === 'user' ? index.user.bio : index.channels[0]?.description ?? null) ??
          undefined;
        return {
          title: { absolute: title },
          description,
          alternates: { canonical: getSiteBaseUrl() },
          robots: { index: !isPrivateScope, follow: !isPrivateScope },
          openGraph: {
            title,
            description,
            url: getSiteBaseUrl(),
            type: 'website',
          },
        };
      } catch {
        return { title: 'Archive unavailable', robots: { index: false, follow: false } };
      }
}

export default async function HomePage() {
      const config = getPersonalSiteConfig();
      if (!config) return <LandingPage />;
      try {
        if (config.mode === 'single') {
          const { channel, page } = await getPersonalArchive(config);
          const Template = resolveTemplate(config.templateId);
          return <Template channel={channel} page={page} utilitySlot={<ThemeToggle />} />;
        }

        const index = await getPersonalSiteIndex(config);
    if (config.mode === 'user' || config.templateId === 'index') {
      return (
        <UserIndexTemplate
          user={index.user}
          title={config.title}
          description={config.description}
          channels={index.channels}
          navItems={index.navItems}
          failedCount={index.failedCount}
          indexView={config.defaultIndexView}
          utilitySlot={<ThemeToggle />}
          directorySlot={
            <InteractiveChannelDirectory
              channels={index.channels}
              defaultView={config.defaultIndexView}
              enableLivePreviews
            />
          }
        />
      );
    }

    const firstChannel = index.channels[0];
    if (!firstChannel) {
      return (
        <UserIndexTemplate
          title={config.title}
          description={config.description}
          channels={[]}
          navItems={[]}
          failedCount={index.failedCount}
          indexView={config.defaultIndexView}
          utilitySlot={<ThemeToggle />}
        />
      );
    }

    const channelResult = await getPersonalChannelArchive(config, firstChannel.slug, index);
    if (!channelResult) {
      return (
        <UserIndexTemplate
          title={config.title}
          description={config.description}
          channels={index.channels}
          navItems={index.navItems}
          failedCount={index.failedCount}
          indexView={config.defaultIndexView}
          utilitySlot={<ThemeToggle />}
          directorySlot={
            <InteractiveChannelDirectory
              channels={index.channels}
              defaultView={config.defaultIndexView}
              enableLivePreviews
            />
          }
        />
      );
    }

        const Template = resolveTemplate(config.templateId);
        return (
          <Template
            channel={channelResult.snapshot.channel}
            page={channelResult.snapshot.page}
            navItems={channelResult.navItems}
            activeSlug={channelResult.snapshot.channel.slug}
            siteTitle={channelResult.siteTitle}
            utilitySlot={<ThemeToggle />}
          />
        );
      } catch {
        return (
          <main className="app-shell narrow">
            <p className="eyebrow">ARCHIVE UNAVAILABLE</p>
            <h1>Archive <em>unavailable.</em></h1>
            <p className="lede">
              This archive could not be loaded. Check your <code>ARENA_CHANNEL</code>,{' '}
              <code>ARENA_CHANNELS</code>, or <code>ARENA_USER</code> configuration and try again later.
            </p>
          </main>
        );
      }
}

import Link from 'next/link';
import { UserIndexTemplate, resolveTemplate } from '@arena-sites/templates';
import { SiteHeader } from './site-header';
import { ThemeToggle } from './theme-toggle';
import { getPersonalSiteConfig } from '@/lib/personal-site-config';
import {
  getPersonalArchive,
  getPersonalChannelArchive,
  getPersonalSiteIndex,
} from '@/lib/personal-archive';
import { getSiteBaseUrl } from '@/lib/site-url';
import type { Metadata } from 'next';
import { InteractiveChannelDirectory } from "./index-directory-client";

export const dynamic = 'force-dynamic';

function LandingPage() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="hero wrap">
          <div className="hero-copy">
            <p className="eyebrow"><span className="status-dot" /> Self-hosted archive for Are.na</p>
            <h1>Good ideas<br />deserve a <em>place.</em></h1>
            <p className="hero-description">Turn Are.na channels or a full user profile into a clean, self-hosted editorial site—with built-in layouts, navigation, and setup guides.</p>
            <div className="hero-actions">
              <Link className="button primary" href="/create">Create a draft <span aria-hidden="true">↗</span></Link>
              <Link className="text-link" href="/guide">Setup guide <span aria-hidden="true">↗</span></Link>
              <Link className="text-link" href="/example">View example <span aria-hidden="true">↗</span></Link>
            </div>
            <p className="hero-note"><span>✺</span> Open-source, self-hostable, and powered by the Are.na v3 API.</p>
          </div>
          <div className="hero-visual" aria-label="Illustration of an editorial archive website">
            <div className="visual-label"><span>AN INTERNET OF YOUR OWN</span><span>FIG. 01 — THE ARCHIVE</span></div>
            <div className="browser-frame">
              <div className="browser-top"><span className="browser-dots"><i /><i /><i /></span><span>commonplace.site / archive</span><span>↗</span></div>
              <div className="browser-content">
                <div className="browser-masthead"><span>COMMONPLACE</span><span>AN ONGOING COLLECTION&nbsp; ✺</span></div>
                <div className="browser-heading"><div><span className="mini-label">A PERSONAL INDEX &nbsp; / &nbsp; 001—∞</span><h2>Collected<br /><em>things.</em></h2></div><p>References worth<br />revisiting.</p></div>
                <div className="browser-gallery"><div className="mini-art mini-art-one"><span>FORM<br />&amp; FEELING</span><b>✺</b></div><div className="mini-art mini-art-two"><div className="arch-shape" /></div><div className="mini-art mini-art-three"><span>ON<br />LOOKING<br />CLOSER</span><i>01 / 03</i></div></div>
                <div className="browser-caption"><span>AN ARCHIVE OF ATTENTION</span><span>SELECTED OBJECTS &amp; IDEAS&nbsp; ↗</span></div>
              </div>
            </div>
            <div className="visual-bottom"><span>PUBLIC CHANNELS, REFORMATTED.</span><span>SCROLL TO EXPLORE ↓</span></div>
          </div>
        </section>
        <section className="manifesto wrap" id="how-it-works">
          <div className="section-index"><span>01 / THE IDEA</span><span>✺</span></div>
          <div className="manifesto-body"><p className="eyebrow">CURATE ON ARE.NA. SHARE IT YOUR WAY.</p><h2>Less setup.<br /><em>More curation.</em></h2><p>Keep curating in Are.na. Are.na-Sites reads one channel, a list of channels, or a full user profile and turns it into a fast, customizable site.</p></div>
          <div className="steps"><div><span>01</span><h3>Pick a source mode</h3><p>Preview a single channel (<code>ARENA_CHANNEL</code>), multi-channel nav (<code>ARENA_CHANNELS</code>), or a user profile (<code>ARENA_USER</code>).</p></div><div><span>02</span><h3>Choose a layout</h3><p>Switch between <code>archive-grid</code>, <code>portfolio</code>, <code>blog</code>, and <code>index</code> (with 4 directory views) in light or dark mode.</p></div><div><span>03</span><h3>Fork &amp; deploy</h3><p>Use the <Link href="/guide">built-in setup guide</Link> to copy your draft’s <code>.env.local</code> config, edit the templates, and deploy anywhere.</p></div></div>
        </section>
        <section className="closing wrap"><span className="closing-star">✺</span><div><p className="eyebrow">OPEN SOURCE &amp; SELF-HOSTABLE</p><h2>Make room for<br /><em>your point of view.</em></h2><Link className="button primary" href="/create">Create a local draft <span aria-hidden="true">↗</span></Link></div><p className="closing-note">MIT-licensed. Built for personal archives, research boards, and public collections.</p></section>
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

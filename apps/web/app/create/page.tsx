import type { Metadata } from 'next';
import Link from 'next/link';
import { CreateSiteForm } from './create-site-form';
import { SiteHeader } from '../site-header';
import { isServerlessHost } from '@/lib/personal-site-config';

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function CreateSitePage({
  searchParams,
}: {
  searchParams: Promise<{ channel?: string }>;
}) {
  if (isServerlessHost()) {
    return (
      <>
        <SiteHeader />
        <main className="app-shell narrow">
          <h1>
            Make this archive <em>your own.</em>
          </h1>
          <p className="lede">
            Hosted deployments are configured via environment variables. To run your own, fork this
            repository and set <code>ARENA_CHANNEL</code>, <code>ARENA_CHANNELS</code>, or{' '}
            <code>ARENA_USER</code> in your hosting settings.
          </p>
          <div className="hero-actions">
            <Link className="button primary" href="/">
              Back to the archive
            </Link>
            <Link className="text-link" href="/guide">
              Read the setup guide <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </main>
      </>
    );
  }
  const { channel = '' } = await searchParams;
  return (
    <>
      <SiteHeader />
      <main className="create-layout wrap">
        <div className="create-intro">
          <p className="eyebrow">
            <span className="status-dot" /> LOCAL DRAFT MODE
          </p>
          <h1>
            Preview your archive
            <br />
            <em>as a website.</em>
          </h1>
          <p>
            Load a single channel, up to eight channels, or a user profile into a local JSON
            snapshot and test any of the four layouts before deploying.
          </p>
          <div className="hero-actions">
            <Link href="/example" className="text-link">
              View example <span aria-hidden="true">↗</span>
            </Link>
            <Link href="/guide" className="text-link">
              Setup guide <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </div>
        <div className="create-panel">
          <div className="panel-top">
            <span>THE FIRST STEP</span>
            <span>01 / 01</span>
          </div>
          <div className="panel-content">
            <span className="panel-star">✺</span>
            <h2>
              Choose a<br />
              <em>source.</em>
            </h2>
            <p>
              Paste an Are.na channel URL, a list of channels, or a profile link. Up to 50 blocks
              per channel are saved as a local draft.
            </p>
            <CreateSiteForm defaultChannel={channel} />
            <p className="privacy-note">
              Drafts are stored locally as JSON and are accessible to anyone with the link. No
              account required.
            </p>
          </div>
          <div className="panel-bottom">
            <span>CURATE ON ARE.NA</span>
            <span>SELF-HOSTABLE ↗</span>
          </div>
        </div>
      </main>
      <footer className="create-footer wrap">
        <span>✺ &nbsp; ARE.NA-SITES</span>
        <span>INDEPENDENT OPEN-SOURCE TOOL · NOT AFFILIATED WITH ARE.NA</span>
      </footer>
    </>
  );
}

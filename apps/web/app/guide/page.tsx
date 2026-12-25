import Link from 'next/link';
import type { Metadata } from 'next';
import type { ArenaSnapshot } from '@arena-sites/arena';
import { getStoredSiteBySlug } from '@arena-sites/db';
import type { StoredDraftSnapshot, UserIndexSnapshot } from '../create/actions';
import { SiteHeader } from '../site-header';
import {
  isServerlessHost,
  type SiteIndexView,
  type SiteTemplateId,
} from '@/lib/personal-site-config';
import {
  CUSTOMIZATION_MAP,
  INDEX_VIEW_GUIDES,
  LAYOUT_GUIDES,
  PRIVATE_TOKEN_SNIPPET,
  SOURCE_MODE_GUIDES,
  buildEnvSnippet,
} from '@/lib/setup-config';
import { GuideCopyButton } from './guide-copy-button';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Setup & customization guide',
  description:
    'Turn a local Are.na-Sites draft into a forked, self-hosted Are.na site with custom layouts, multi-channel navigation, and styling.',
  robots: { index: false, follow: false },
};

const VALID_TEMPLATES = new Set<SiteTemplateId>(['archive-grid', 'portfolio', 'blog', 'index']);
const VALID_INDEX_VIEWS = new Set<SiteIndexView>(['mosaic', 'bento', 'poster', 'stack']);

function isUserIndexSnapshot(snapshot: StoredDraftSnapshot): snapshot is UserIndexSnapshot {
  return 'kind' in snapshot && snapshot.kind === 'user-index';
}

function parseTemplateParam(value: string | undefined): SiteTemplateId | null {
  const normalized = value?.trim().toLowerCase() as SiteTemplateId | undefined;
  return normalized && VALID_TEMPLATES.has(normalized) ? normalized : null;
}

function parseIndexViewParam(value: string | undefined): SiteIndexView | null {
  const normalized = value?.trim().toLowerCase() as SiteIndexView | undefined;
  return normalized && VALID_INDEX_VIEWS.has(normalized) ? normalized : null;
}

export default async function GuidePage({
  searchParams,
}: {
  searchParams: Promise<{ site?: string; layout?: string; view?: string }>;
}) {
  const { site: siteParam, layout: layoutParam, view: viewParam } = await searchParams;
  const requestedLayout = parseTemplateParam(layoutParam);
  const requestedView = parseIndexViewParam(viewParam);

  let draftSummary: {
    slug: string;
    name: string;
    mode: 'single' | 'multi' | 'user';
    templateId: SiteTemplateId;
    indexView: SiteIndexView;
    channelCount: number;
    hasPrivate: boolean;
    snippet: string;
  } | null = null;

  if (siteParam && !isServerlessHost()) {
    const stored = await getStoredSiteBySlug<StoredDraftSnapshot>(siteParam.trim());
    if (stored) {
      const primary = stored.currentSnapshot.snapshot;
      const effectiveTemplate = requestedLayout ?? stored.site.templateId;
      const effectiveView = requestedView ?? 'mosaic';

      if (isUserIndexSnapshot(primary)) {
        const hasPrivate = primary.channels.some((channel) => channel.visibility === 'private');
        draftSummary = {
          slug: stored.site.slug,
          name: stored.site.name,
          mode: 'user',
          templateId: effectiveTemplate,
          indexView: effectiveView,
          channelCount: primary.channels.length,
          hasPrivate,
          snippet: buildEnvSnippet({
            mode: 'user',
            user: primary.user.slug,
            templateId: effectiveTemplate,
            indexView: effectiveView,
            title: stored.site.name !== primary.user.name ? stored.site.name : null,
            includePrivate: hasPrivate,
          }),
        };
      } else {
        const allSnapshots = (stored.currentSnapshots ?? [stored.currentSnapshot]).filter(
          (entry): entry is typeof entry & { snapshot: ArenaSnapshot } =>
            !isUserIndexSnapshot(entry.snapshot),
        );
        const hasPrivate = allSnapshots.some(
          (entry) => entry.snapshot.channel.visibility === 'private',
        );
        if (allSnapshots.length > 1) {
          draftSummary = {
            slug: stored.site.slug,
            name: stored.site.name,
            mode: 'multi',
            templateId: effectiveTemplate,
            indexView: effectiveView,
            channelCount: allSnapshots.length,
            hasPrivate,
            snippet: buildEnvSnippet({
              mode: 'multi',
              channels: allSnapshots.map((entry) => ({
                input: entry.snapshot.channel.slug,
                label: entry.snapshot.channel.title,
              })),
              templateId: effectiveTemplate,
              indexView: effectiveView,
              title: stored.site.name,
              includePrivate: hasPrivate,
            }),
          };
        } else {
          const single = allSnapshots[0]?.snapshot ?? primary;
          draftSummary = {
            slug: stored.site.slug,
            name: stored.site.name,
            mode: 'single',
            templateId: effectiveTemplate,
            indexView: effectiveView,
            channelCount: 1,
            hasPrivate,
            snippet: buildEnvSnippet({
              mode: 'single',
              channel: single.channel.slug,
              templateId: effectiveTemplate,
              indexView: effectiveView,
              title: stored.site.name !== single.channel.title ? stored.site.name : null,
              includePrivate: hasPrivate,
            }),
          };
        }
      }
    }
  }

  const localStartSnippet = `cp .env.example .env.local\npnpm dev`;

  return (
    <>
      <SiteHeader />
      <main className="guide-shell wrap">
        <header className="guide-hero">
          <p className="eyebrow">
            <span className="status-dot" /> Built-in template guide
          </p>
          <h1>
            Make this template <em>your own.</em>
          </h1>
          <p className="lede">
            Draft mode lets you preview channels locally as JSON snapshots. When you like what you
            see, drop the generated env config into <code>.env.local</code> or your host, fork the
            repo, and edit the layout files directly.
          </p>
          <div className="hero-actions">
            <Link className="button primary" href="/create">
              Generate a draft <span aria-hidden="true">↗</span>
            </Link>
            <Link className="text-link" href="/example">
              View example <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </header>

        {draftSummary && (
          <section className="guide-draft-banner" aria-labelledby="draft-config-heading">
            <div className="guide-draft-meta">
              <p className="eyebrow">READY FROM YOUR DRAFT</p>
              <h2 id="draft-config-heading">
                Turn <em>{draftSummary.name}</em> into your hosted site.
              </h2>
              <p>
                Mode: <strong>{draftSummary.mode}</strong> · Layout:{' '}
                <strong>{draftSummary.templateId}</strong> · {draftSummary.channelCount}{' '}
                {draftSummary.channelCount === 1 ? 'channel' : 'channels'}.
                {draftSummary.hasPrivate &&
                  ' Private channels detected — add your token in your server environment only.'}
              </p>
              <div className="guide-draft-links">
                <Link
                  className="text-link"
                  href={`/s/${encodeURIComponent(draftSummary.slug)}`}
                >
                  ← Back to draft
                </Link>
              </div>
            </div>
            <div className="guide-code-card">
              <div className="guide-code-head">
                <span>.env.local</span>
                <GuideCopyButton value={draftSummary.snippet} />
              </div>
              <pre>
                <code>{draftSummary.snippet}</code>
              </pre>
            </div>
          </section>
        )}

        <section className="guide-section" id="sources">
          <div className="section-index">
            <span>01 / SOURCE MODES</span>
            <span>✺</span>
          </div>
          <div className="guide-section-intro">
            <h2>
              Pick what drives <em>your site.</em>
            </h2>
            <p>
              Are.na-Sites switches behavior from environment variables. No database is required in
              hosted mode—Are.na remains the source of truth, cached on the server.
            </p>
          </div>
          <div className="guide-mode-grid">
            {SOURCE_MODE_GUIDES.map((guide) => (
              <article className="guide-card" key={guide.id}>
                <div className="guide-card-head">
                  <span className="guide-pill">{guide.envKey}</span>
                  <span className="guide-routes">{guide.routes}</span>
                </div>
                <h3>{guide.label}</h3>
                <p>{guide.summary}</p>
                <div className="guide-code-card">
                  <div className="guide-code-head">
                    <span>.env.local</span>
                    <GuideCopyButton value={guide.snippet} label="Copy" />
                  </div>
                  <pre>
                    <code>{guide.snippet}</code>
                  </pre>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="guide-section" id="layouts">
          <div className="section-index">
            <span>02 / LAYOUTS &amp; VIEWS</span>
            <span>✺</span>
          </div>
          <div className="guide-section-intro">
            <h2>
              Match the layout to <em>the content.</em>
            </h2>
            <p>
              Set <code>SITE_TEMPLATE</code> for the page layout. Light and dark mode stay separate
              via the floating theme toggle (<code>data-theme</code> on <code>&lt;html&gt;</code>).
            </p>
          </div>
          <div className="guide-layout-grid">
            {LAYOUT_GUIDES.map((layout) => (
              <article className="guide-card" key={layout.id}>
                <div className="guide-card-head">
                  <span className="guide-pill">{layout.id}</span>
                </div>
                <h3>{layout.name}</h3>
                <p>{layout.description}</p>
                <p className="guide-muted">Best for: {layout.bestFor}</p>
              </article>
            ))}
          </div>

          <div className="guide-subblock">
            <h3>
              Directory views (<code>SITE_INDEX_VIEW</code>)
            </h3>
            <p>
              Used when rendering a channel directory (<code>index</code> layout or{' '}
              <code>ARENA_USER</code> mode). Visitors can also switch views live in the toolbar.
            </p>
            <div className="guide-layout-grid">
              {INDEX_VIEW_GUIDES.map((view) => (
                <article className="guide-card guide-card-compact" key={view.id}>
                  <span className="guide-pill">{view.id}</span>
                  <h3>{view.name}</h3>
                  <p>{view.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="guide-section" id="private">
          <div className="section-index">
            <span>03 / PRIVATE CHANNELS</span>
            <span>✺</span>
          </div>
          <div className="guide-split">
            <div className="guide-section-intro">
              <h2>
                Keep tokens <em>server-side only.</em>
              </h2>
              <p>
                Public archives need no token. To include private Are.na channels on a self-hosted
                deployment, set a read-only personal access token in your server environment. Never
                prefix it with <code>NEXT_PUBLIC_</code>, and keep <code>ARENA_ALLOW_PRIVATE=true</code>{' '}
                paired with <code>noindex</code> metadata (enabled automatically).
              </p>
            </div>
            <div className="guide-code-card">
              <div className="guide-code-head">
                <span>Server environment</span>
                <GuideCopyButton value={PRIVATE_TOKEN_SNIPPET} />
              </div>
              <pre>
                <code>{PRIVATE_TOKEN_SNIPPET}</code>
              </pre>
            </div>
          </div>
        </section>

        <section className="guide-section" id="customize">
          <div className="section-index">
            <span>04 / WHERE TO EDIT</span>
            <span>✺</span>
          </div>
          <div className="guide-section-intro">
            <h2>
              Fork it, then edit <em>the right file.</em>
            </h2>
            <p>
              The template is organized into small workspace packages so you can restyle pages or
              add a new layout without touching the Are.na API client.
            </p>
          </div>
          <div className="guide-table-wrap">
            <table className="guide-table">
              <thead>
                <tr>
                  <th>File</th>
                  <th>Role</th>
                  <th>Edit when</th>
                </tr>
              </thead>
              <tbody>
                {CUSTOMIZATION_MAP.map((entry) => (
                  <tr key={entry.path}>
                    <td>
                      <code>{entry.path}</code>
                    </td>
                    <td>{entry.role}</td>
                    <td>{entry.editWhen}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="guide-section" id="deploy">
          <div className="section-index">
            <span>05 / RUN &amp; DEPLOY</span>
            <span>✺</span>
          </div>
          <div className="guide-mode-grid guide-mode-grid-two">
            <article className="guide-card">
              <span className="guide-pill">LOCAL</span>
              <h3>Run your config locally</h3>
              <p>
                Copy <code>.env.example</code> to <code>.env.local</code>, paste one of the snippets
                above, and start the dev server. Leave all <code>ARENA_*</code> source vars unset to
                return to demo &amp; draft mode.
              </p>
              <div className="guide-code-card">
                <div className="guide-code-head">
                  <span>Terminal</span>
                  <GuideCopyButton value={localStartSnippet} label="Copy" />
                </div>
                <pre>
                  <code>{localStartSnippet}</code>
                </pre>
              </div>
            </article>
            <article className="guide-card">
              <span className="guide-pill">VERCEL / NODE</span>
              <h3>Deploy your fork</h3>
              <ol className="guide-steps">
                <li>Push your fork to GitHub, GitLab, or Bitbucket.</li>
                <li>
                  Import the repository and set <strong>Root Directory</strong> to{' '}
                  <code>apps/web</code> (keep the full monorepo so <code>packages/</code> resolves).
                </li>
                <li>
                  Add <code>ARENA_CHANNEL</code>, <code>ARENA_CHANNELS</code>, or{' '}
                  <code>ARENA_USER</code> plus optional <code>SITE_TEMPLATE</code> /{' '}
                  <code>SITE_INDEX_VIEW</code>.
                </li>
                <li>
                  Deploy. On Vercel (<code>VERCEL=1</code>), local draft routes (<code>/create</code>,{' '}
                  <code>/s/[siteSlug]</code>) disable automatically.
                </li>
              </ol>
            </article>
          </div>
        </section>
      </main>
      <footer className="site-footer wrap">
        <Link href="/" className="footer-logo">
          ✺ &nbsp; are.na-sites.
        </Link>
        <span>INDEPENDENT OPEN-SOURCE TOOL · NOT AFFILIATED WITH ARE.NA</span>
        <a href="https://www.are.na" target="_blank" rel="noreferrer">
          ARE.NA ↗
        </a>
      </footer>
    </>
  );
}

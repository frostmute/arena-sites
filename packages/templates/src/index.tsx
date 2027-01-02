import type { ArenaBlock, ArenaChannel, ArenaChannelSummary, ArenaPage, ArenaUser } from '@arena-sites/arena';
import { sanitizeArenaHtml, toSafeHttpUrl, toSafeSrcset } from './security';
import { getArchiveCoverage } from './archive-coverage';

export { sanitizeArenaHtml, toSafeHttpUrl, toSafeSrcset } from './security';

export type TemplateId = 'archive-grid' | 'portfolio' | 'blog' | 'index';

export type SiteTemplate = {
  id: TemplateId;
  name: string;
  description: string;
};

export type TemplateNavItem = {
  slug: string;
  label: string;
  href: string;
  count?: number | null;
  visibility?: string | null;
};

export const templates: SiteTemplate[] = [
  {
    id: 'archive-grid',
    name: 'Archive Grid',
    description: 'A visual grid for Are.na channels, suitable for portfolios, image archives, and research boards.',
  },
  {
    id: 'portfolio',
    name: 'Portfolio',
    description: 'Large visual plates with quiet editorial captions for showcasing finished work and curated sets.',
  },
  {
    id: 'blog',
    name: 'Blog',
    description: 'A single-column reading stream highlighting text entries, dates, descriptions, and inline references.',
  },
  {
    id: 'index',
    name: 'Index',
    description: 'A directory layout for user profiles or multi-channel sites listing each collection cleanly.',
  },
];

export type TemplatePagination = {
  page: number;
  totalPages: number | null;
  prevHref: string | null;
  nextHref: string | null;
};

export type ArchiveGridTemplateProps = {
  channel: ArenaChannel;
  page: ArenaPage;
  navItems?: TemplateNavItem[];
  activeSlug?: string | null;
  siteTitle?: string | null;
  homeHref?: string;
  utilitySlot?: React.ReactNode;
  /** Render inside another page shell (for example the marketing preview). */
  embedded?: boolean;
  pagination?: TemplatePagination | null;
};

export type UserIndexTemplateProps = {
  user?: ArenaUser | null;
  title?: string | null;
  description?: string | null;
  channels: ArenaChannelSummary[];
  navItems?: TemplateNavItem[];
  failedCount?: number;
  linkToSource?: boolean;
  channelBaseHref?: string;
  indexView?: IndexViewMode;
  directorySlot?: React.ReactNode;
  utilitySlot?: React.ReactNode;
};

function safeNavHref(href: string): string | null {
  if (href.startsWith('/') && !href.startsWith('//')) return href;
  return toSafeHttpUrl(href);
}

function formatBlockDate(value: string | null | undefined): string | null {
  if (!value) return null;
  const timestamp = Date.parse(value);
  if (Number.isNaN(timestamp)) return null;
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(timestamp));
}

export function TemplateNav({
  navItems = [],
  activeSlug = null,
  siteTitle = null,
  homeHref = '/',
}: {
  navItems?: TemplateNavItem[];
  activeSlug?: string | null;
  siteTitle?: string | null;
  homeHref?: string;
}) {
  if (navItems.length === 0) return null;
  const safeHome = safeNavHref(homeHref) ?? '/';
  return (
    <nav className="template-nav" aria-label="Channel navigation">
      <a className="template-nav-home" href={safeHome} aria-current={!activeSlug ? 'page' : undefined}>
        {siteTitle || 'Index'}
      </a>
      <div className="template-nav-links">
        {navItems.map((item) => {
          const href = safeNavHref(item.href);
          if (!href) return null;
          const isActive = activeSlug !== null && activeSlug.toLowerCase() === item.slug.toLowerCase();
          return (
            <a
              key={item.slug}
              href={href}
              aria-current={isActive ? 'page' : undefined}
              className={isActive ? 'is-active' : undefined}
            >
              <span>{item.label}</span>
              {typeof item.count === 'number' && <small>{item.count}</small>}
            </a>
          );
        })}
      </div>
    </nav>
  );
}

function safeBlockHref(href: string | null | undefined): string | null {
  if (!href) return null;
  if (href.startsWith('/') && !href.startsWith('//')) return href;
  return toSafeHttpUrl(href);
}

function isInternalHref(href: string): boolean {
  return href.startsWith('/') && !href.startsWith('//');
}

function BlockCard({ block }: { block: ArenaBlock }) {
  const href = safeBlockHref(block.href);
  const internal = Boolean(href && isInternalHref(href));

  if (block.type === 'Text') {
    const safeHtml = sanitizeArenaHtml(block.contentHtml);
    const textBody = (
      <>
        <div className="template-type">Text</div>
        {safeHtml ? (
          <div className="template-body" dangerouslySetInnerHTML={{ __html: safeHtml }} />
        ) : (
          <p className="template-body">{block.title || ''}</p>
        )}
      </>
    );
    if (href && internal) {
      return (
        <a className="template-card template-text-card" href={href}>
          {textBody}
        </a>
      );
    }
    return <article className="template-card template-text-card">{textBody}</article>;
  }

  const imageSrc = toSafeHttpUrl(block.image?.src);
  const imageSrcset = toSafeSrcset(block.image?.srcset);

  const body = (
    <>
      {block.image && imageSrc && (
        <img
          src={imageSrc}
          srcSet={imageSrcset || undefined}
          sizes="(min-width: 1100px) 25vw, (min-width: 720px) 33vw, 100vw"
          width={block.image.width || undefined}
          height={block.image.height || undefined}
          alt={block.image.alt || block.title || ''}
          loading="lazy"
        />
      )}
      <div className="template-caption">
        <strong>{block.title || 'Untitled'}</strong>
        {block.hrefLabel && <span>{block.hrefLabel}{internal ? '' : ' ↗'}</span>}
      </div>
    </>
  );

  if (!href) return <article className="template-card">{body}</article>;

  if (internal) {
    return (
      <a className="template-card" href={href}>
        {body}
      </a>
    );
  }

  return (
    <a className="template-card" href={href} target="_blank" rel="noopener noreferrer ugc nofollow">
      {body}
    </a>
  );
}

function TemplatePaginationNav({ pagination }: { pagination: TemplatePagination }) {
  const prevHref = pagination.prevHref ? safeNavHref(pagination.prevHref) : null;
  const nextHref = pagination.nextHref ? safeNavHref(pagination.nextHref) : null;
  if (!prevHref && !nextHref) return null;

  return (
    <nav className="template-pagination" aria-label="Channel pages">
      {prevHref ? <a href={prevHref}>← Previous</a> : <span />}
      <span>
        Page {pagination.page}
        {pagination.totalPages !== null ? ` of ${pagination.totalPages}` : ''}
      </span>
      {nextHref ? <a href={nextHref}>Next →</a> : <span />}
    </nav>
  );
}

function PortfolioPlate({ block, index }: { block: ArenaBlock; index: number }) {
  const imageSrc = toSafeHttpUrl(block.image?.src);
  const imageSrcset = toSafeSrcset(block.image?.srcset);
  const href = toSafeHttpUrl(block.href);
  const number = String(index + 1).padStart(2, '0');

  if (block.type === 'Text') {
    const safeHtml = sanitizeArenaHtml(block.contentHtml);
    return (
      <article className="portfolio-plate portfolio-text-plate">
        <div className="portfolio-meta">
          <span>{number} / NOTE</span>
        </div>
        {safeHtml ? (
          <div className="template-body" dangerouslySetInnerHTML={{ __html: safeHtml }} />
        ) : (
          <p className="template-body">{block.title || ''}</p>
        )}
      </article>
    );
  }

  const content = (
    <>
      {block.image && imageSrc && (
        <div className="portfolio-frame">
          <img
            src={imageSrc}
            srcSet={imageSrcset || undefined}
            sizes="(min-width: 1100px) 50vw, 100vw"
            width={block.image.width || undefined}
            height={block.image.height || undefined}
            alt={block.image.alt || block.title || ''}
            loading="lazy"
          />
        </div>
      )}
      <div className="portfolio-caption">
        <div>
          <span className="portfolio-index">{number} / {block.type.toUpperCase()}</span>
          <h2>{block.title || 'Untitled'}</h2>
          {block.description && <p>{block.description}</p>}
        </div>
        {block.hrefLabel && <span className="portfolio-link-label">{block.hrefLabel} ↗</span>}
      </div>
    </>
  );

  if (!href) return <article className="portfolio-plate">{content}</article>;
  return (
    <a className="portfolio-plate" href={href} target="_blank" rel="noopener noreferrer ugc nofollow">
      {content}
    </a>
  );
}

function BlogEntry({ block }: { block: ArenaBlock }) {
  const dateLabel = formatBlockDate(block.rawCreatedAt ?? block.rawUpdatedAt);
  const imageSrc = toSafeHttpUrl(block.image?.src);
  const imageSrcset = toSafeSrcset(block.image?.srcset);
  const href = toSafeHttpUrl(block.href);
  const safeHtml = block.type === 'Text' ? sanitizeArenaHtml(block.contentHtml) : '';

  return (
    <article className="blog-entry">
      <div className="blog-entry-meta">
        <span>{block.type}</span>
        {dateLabel && <time dateTime={block.rawCreatedAt ?? block.rawUpdatedAt ?? undefined}>{dateLabel}</time>}
      </div>
      {block.title && (
        <h2 className="blog-entry-title">
          {href ? (
            <a href={href} target="_blank" rel="noopener noreferrer ugc nofollow">
              {block.title} ↗
            </a>
          ) : (
            block.title
          )}
        </h2>
      )}
      {block.image && imageSrc && (
        <figure className="blog-entry-media">
          <img
            src={imageSrc}
            srcSet={imageSrcset || undefined}
            sizes="(min-width: 780px) 720px, 100vw"
            width={block.image.width || undefined}
            height={block.image.height || undefined}
            alt={block.image.alt || block.title || ''}
            loading="lazy"
          />
        </figure>
      )}
      {safeHtml ? (
        <div className="blog-entry-body template-body" dangerouslySetInnerHTML={{ __html: safeHtml }} />
      ) : (
        block.description && <p className="blog-entry-description">{block.description}</p>
      )}
      {href && !block.title && (
        <a className="blog-entry-link" href={href} target="_blank" rel="noopener noreferrer ugc nofollow">
          {block.hrefLabel || 'Open link'} ↗
        </a>
      )}
    </article>
  );
}

export function ArchiveGridTemplate({
  channel,
  page,
  navItems = [],
  activeSlug = null,
  siteTitle = null,
  homeHref = '/',
  utilitySlot = null,
  embedded = false,
  pagination = null,
}: ArchiveGridTemplateProps) {
  const channelHref = toSafeHttpUrl(channel.url);
  const { total, incomplete } = getArchiveCoverage(channel, page);
  const Shell = embedded ? 'div' : 'main';
  return (
    <Shell className={embedded ? 'template-shell template-embedded' : 'template-shell'} data-template="archive-grid">
      <div className="template-masthead">
        <span>AN ARE.NA COLLECTION <b>✺</b></span>
        <span className="template-masthead-right">
          <span>AN ONGOING INDEX</span>
          {utilitySlot}
        </span>
      </div>
      <TemplateNav navItems={navItems} activeSlug={activeSlug ?? channel.slug} siteTitle={siteTitle} homeHref={homeHref} />
      <header className="template-header">
        <div>
          <p className="template-kicker">A PERSONAL ARCHIVE &nbsp; / &nbsp; CURATED ON ARE.NA</p>
          <h1>{channel.title}</h1>
          {channel.description && <p className="template-description">{channel.description}</p>}
        </div>
        <div className="template-stats">
          {channel.ownerName && <span>CURATED BY {channel.ownerName}</span>}
          <span>{page.blocks.length} {page.blocks.length === 1 ? 'ENTRY' : 'ENTRIES'} SHOWN{total !== null && <> / {total} TOTAL</>}</span>
          {channelHref && <a href={channelHref} target="_blank" rel="noopener noreferrer ugc nofollow">VIEW SOURCE ↗</a>}
        </div>
      </header>
      {!embedded && !pagination && incomplete && <p className="archive-notice">Showing the first page of this channel{total !== null ? ` (${page.blocks.length} of ${total} entries)` : ''}. View the full collection on Are.na.</p>}
      <div className="archive-rule"><span>THE COLLECTION</span><span>CURATED ON ARE.NA &nbsp; ✺</span></div>
      {page.blocks.length ? (
        <section className="template-grid" aria-label="Channel collection">
          {page.blocks.map((block) => <BlockCard key={block.id} block={block} />)}
        </section>
      ) : (
        <p className="archive-empty">Nothing here yet. Add something to your Are.na channel to begin your collection.</p>
      )}
      {pagination && <TemplatePaginationNav pagination={pagination} />}
      <footer className="template-footer"><span>✺ &nbsp; MADE FOR THE THINGS WORTH KEEPING.</span><span>POWERED BY ARE.NA-SITES</span></footer>
    </Shell>
  );
}

export function PortfolioTemplate({
  channel,
  page,
  navItems = [],
  activeSlug = null,
  siteTitle = null,
  homeHref = '/',
  utilitySlot = null,
}: ArchiveGridTemplateProps) {
  const channelHref = toSafeHttpUrl(channel.url);
  const { total, incomplete } = getArchiveCoverage(channel, page);
  return (
    <main className="template-shell" data-template="portfolio">
      <div className="template-masthead">
        <span>SELECTED WORK <b>✺</b></span>
        <span className="template-masthead-right">
          <span>PORTFOLIO</span>
          {utilitySlot}
        </span>
      </div>
      <TemplateNav navItems={navItems} activeSlug={activeSlug ?? channel.slug} siteTitle={siteTitle} homeHref={homeHref} />
      <header className="template-header portfolio-header">
        <div>
          <p className="template-kicker">CURATED PORTFOLIO &nbsp; / &nbsp; {channel.ownerName || 'ARE.NA'}</p>
          <h1>{channel.title}</h1>
          {channel.description && <p className="template-description">{channel.description}</p>}
        </div>
        <div className="template-stats">
          <span>{page.blocks.length} {page.blocks.length === 1 ? 'PIECE' : 'PIECES'}{total !== null && <> / {total} TOTAL</>}</span>
          {channelHref && <a href={channelHref} target="_blank" rel="noopener noreferrer ugc nofollow">VIEW SOURCE ↗</a>}
        </div>
      </header>
      {incomplete && <p className="archive-notice">Showing the first page of this channel{total !== null ? ` (${page.blocks.length} of ${total} entries)` : ''}. View the full collection on Are.na.</p>}
      {page.blocks.length ? (
        <section className="portfolio-grid" aria-label="Portfolio showcase">
          {page.blocks.map((block, index) => <PortfolioPlate key={block.id} block={block} index={index} />)}
        </section>
      ) : (
        <p className="archive-empty">Nothing here yet. Add blocks to this channel to populate your portfolio.</p>
      )}
      <footer className="template-footer"><span>✺ &nbsp; SELECTED WORKS.</span><span>POWERED BY ARE.NA-SITES</span></footer>
    </main>
  );
}

export function BlogTemplate({
  channel,
  page,
  navItems = [],
  activeSlug = null,
  siteTitle = null,
  homeHref = '/',
  utilitySlot = null,
}: ArchiveGridTemplateProps) {
  const channelHref = toSafeHttpUrl(channel.url);
  const { total, incomplete } = getArchiveCoverage(channel, page);
  return (
    <main className="template-shell" data-template="blog">
      <div className="template-masthead">
        <span>NOTES &amp; WRITING <b>✺</b></span>
        <span className="template-masthead-right">
          <span>JOURNAL</span>
          {utilitySlot}
        </span>
      </div>
      <TemplateNav navItems={navItems} activeSlug={activeSlug ?? channel.slug} siteTitle={siteTitle} homeHref={homeHref} />
      <header className="template-header blog-header">
        <div>
          <p className="template-kicker">NOTEBOOK &nbsp; / &nbsp; {channel.ownerName || 'ARE.NA'}</p>
          <h1>{channel.title}</h1>
          {channel.description && <p className="template-description">{channel.description}</p>}
        </div>
        <div className="template-stats">
          <span>{page.blocks.length} {page.blocks.length === 1 ? 'ENTRY' : 'ENTRIES'}{total !== null && <> / {total} TOTAL</>}</span>
          {channelHref && <a href={channelHref} target="_blank" rel="noopener noreferrer ugc nofollow">VIEW SOURCE ↗</a>}
        </div>
      </header>
      {incomplete && <p className="archive-notice">Showing the first page of this channel{total !== null ? ` (${page.blocks.length} of ${total} entries)` : ''}. View the full collection on Are.na.</p>}
      {page.blocks.length ? (
        <section className="blog-stream" aria-label="Journal entries">
          {page.blocks.map((block) => <BlogEntry key={block.id} block={block} />)}
        </section>
      ) : (
        <p className="archive-empty">No entries yet. Add text or links to this channel to publish your first note.</p>
      )}
      <footer className="template-footer"><span>✺ &nbsp; WRITTEN &amp; COLLECTED ON ARE.NA.</span><span>POWERED BY ARE.NA-SITES</span></footer>
    </main>
  );
}

export function UserIndexTemplate({
  user = null,
  title = null,
  description = null,
  channels,
  navItems = [],
  failedCount = 0,
  linkToSource = false,
  channelBaseHref = '/c',
  indexView = 'mosaic',
  directorySlot = null,
  utilitySlot = null,
}: UserIndexTemplateProps) {
  const heading = title ?? user?.name ?? 'Collections';
  const safeBioHtml = user?.bioHtml && !description ? sanitizeArenaHtml(user.bioHtml) : '';
  const avatarSrc = toSafeHttpUrl(user?.avatar);
  const profileUrl = toSafeHttpUrl(user?.url);

  return (
    <main className="template-shell" data-template="index">
      <div className="template-masthead">
        <span>{user ? 'PERSONAL INDEX' : 'MULTI-CHANNEL INDEX'} <b>✺</b></span>
        <span className="template-masthead-right">
          <span>{channels.length} {channels.length === 1 ? 'CHANNEL' : 'CHANNELS'}</span>
          {utilitySlot}
        </span>
      </div>
      <TemplateNav navItems={navItems} activeSlug={null} siteTitle={heading} />
      <header className="template-header index-header">
        <div className="index-identity">
          {avatarSrc && <img className="index-avatar" src={avatarSrc} alt={heading} width={64} height={64} />}
          <div>
            <p className="template-kicker">{user ? `@${user.username || user.slug}  /  ARE.NA` : 'CURATED DIRECTORY'}</p>
            <h1>{heading}</h1>
            {safeBioHtml ? (
              <div className="template-description" dangerouslySetInnerHTML={{ __html: safeBioHtml }} />
            ) : (
              (description ?? user?.bio) && <p className="template-description">{description ?? user?.bio}</p>
            )}
          </div>
        </div>
        <div className="template-stats">
          <span>{channels.length} {channels.length === 1 ? 'COLLECTION' : 'COLLECTIONS'}</span>
          {profileUrl && <a href={profileUrl} target="_blank" rel="noopener noreferrer ugc nofollow">ARE.NA PROFILE ↗</a>}
        </div>
      </header>
      {failedCount > 0 && (
        <p className="archive-notice">{failedCount} configured {failedCount === 1 ? 'channel' : 'channels'} could not be loaded.</p>
      )}
      <div className="archive-rule"><span>CHANNELS</span><span>SELECT TO EXPLORE &nbsp; ✺</span></div>
      {directorySlot ? (
        directorySlot
      ) : channels.length ? (
        <section className="index-grid" data-index-view={indexView} aria-label="Channel directory">
          {channels.map((channel, idx) => {
            const cardHref = linkToSource
              ? toSafeHttpUrl(channel.url)
              : `${channelBaseHref.replace(/\/+$/, '')}/${encodeURIComponent(channel.slug)}`;
            const media = channelMediaSources(channel);
            const tone = paletteToneForSlug(channel.slug);
            const updated = formatRelativeDate(channel.rawUpdatedAt);
            const countsLabel =
              typeof channel.blockCount === 'number' && typeof channel.connectedChannelCount === 'number' && channel.connectedChannelCount > 0
                ? `${channel.blockCount} blocks · ${channel.connectedChannelCount} ch`
                : channel.totalBlocks !== null
                  ? `${channel.totalBlocks} ${channel.totalBlocks === 1 ? 'entry' : 'entries'}`
                  : null;
            const inner = (
              <>
                <div className={`dir-media dir-tone-${tone}`} data-media-count={media.length}>
                  {media.length > 0 && (
                    <>
                      <div className="dir-mosaic" data-count={media.length}>
                        {media.map((src, i) => (
                          <img key={src} src={src} alt={i === 0 ? channel.title : ''} loading="lazy" />
                        ))}
                      </div>
                      <img className="dir-lead" src={media[0]} alt={channel.title} loading="lazy" />
                      <div className="dir-stack" aria-hidden="true">
                        {media.slice(0, 3).map((src, i) => (
                          <img key={src} src={src} alt="" className={`dir-stack-img dir-stack-${i}`} loading="lazy" />
                        ))}
                      </div>
                    </>
                  )}
                  <div className="dir-poster" aria-hidden={media.length > 0}>
                    <span className="dir-poster-index">{String(idx + 1).padStart(2, '0')} / {channel.visibility === 'private' ? 'PRIVATE' : channel.visibility === 'closed' ? 'CLOSED' : 'INDEX'}</span>
                    <strong className="dir-poster-title">{channel.title}</strong>
                    <span className="dir-poster-foot">{countsLabel ?? 'Are.na'} <b>✺</b></span>
                  </div>
                </div>
                <div className="dir-body">
                  <div className="index-card-top">
                    <span className="dir-meta-pills">
                      {(channel.visibility === 'private' || channel.visibility === 'closed') && (
                        <span className={`dir-pill dir-pill-${channel.visibility}`}>{channel.visibility}</span>
                      )}
                      {countsLabel && <span className="template-type">{countsLabel}</span>}
                    </span>
                    {updated && <span className="template-type">{updated}</span>}
                  </div>
                  <h2>{channel.title}</h2>
                  {channel.description && <p>{channel.description}</p>}
                  <span className="index-card-cta">{linkToSource ? 'View on Are.na ↗' : 'Open collection ↗'}</span>
                </div>
              </>
            );
            if (!cardHref) return <article key={channel.slug} className="index-card dir-card">{inner}</article>;
            return (
              <a
                key={channel.slug}
                className={`index-card dir-card${idx === 0 ? ' is-featured' : ''}`}
                href={cardHref}
                target={linkToSource ? '_blank' : undefined}
                rel={linkToSource ? 'noopener noreferrer ugc nofollow' : undefined}
              >
                {inner}
              </a>
            );
          })}
        </section>
      ) : (
        <p className="archive-empty">No matching channels are available to display.</p>
      )}
      <footer className="template-footer"><span>✺ &nbsp; CURATED ON ARE.NA.</span><span>POWERED BY ARE.NA-SITES</span></footer>
    </main>
  );
}

export function resolveTemplate(templateId: string | null | undefined) {
  switch (templateId) {
    case 'portfolio':
      return PortfolioTemplate;
    case 'blog':
      return BlogTemplate;
    case 'archive-grid':
    case 'index':
    default:
      return ArchiveGridTemplate;
  }
}
export type IndexViewMode = 'mosaic' | 'bento' | 'poster' | 'stack';
export type PaletteTone = 'sage' | 'sand' | 'rust' | 'slate';
export const INDEX_VIEW_MODES: ReadonlyArray<{ id: IndexViewMode; label: string; description: string }> = [
  { id: 'mosaic', label: 'Mosaic', description: 'Mini 2x2 contact sheet of recent images' },
  { id: 'bento', label: 'Bento', description: 'Asymmetric grid with featured lead channel' },
  { id: 'poster', label: 'Posters', description: 'Editorial color-blocked typographic tiles' },
  { id: 'stack', label: 'Stack', description: 'Layered image cards that fan on hover' },
];
export function paletteToneForSlug(slug: string): PaletteTone {
  const tones: PaletteTone[] = ['sage', 'sand', 'rust', 'slate'];
  let hash = 0;
  for (let i = 0; i < slug.length; i += 1) {
    hash = (hash * 31 + slug.charCodeAt(i)) >>> 0;
  }
  return tones[hash % tones.length] ?? 'sage';
}
export function formatRelativeDate(
  value: string | null | undefined,
  nowMs: number = Date.now(),
): string | null {
  if (!value) return null;
  const timestamp = Date.parse(value);
  if (Number.isNaN(timestamp)) return null;
  const diffSec = Math.max(0, Math.floor((nowMs - timestamp) / 1000));
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) return `${diffMonths}mo ago`;
  const diffYears = Math.floor(diffDays / 365);
  return `${diffYears}y ago`;
}
export function channelMediaSources(channel: ArenaChannelSummary): string[] {
  const urls: string[] = [];
  const seen = new Set<string>();
  const add = (candidate: string | null | undefined) => {
    const safe = toSafeHttpUrl(candidate);
    if (!safe || seen.has(safe)) return;
    seen.add(safe);
    urls.push(safe);
  };
  add(channel.coverUrl);
  for (const image of channel.previewImages ?? []) {
    add(image.src);
    if (urls.length >= 4) break;
  }
  return urls.slice(0, 4);
}

'use client';

import { useEffect, useRef, useState, useCallback, type KeyboardEvent } from 'react';
import type { ArenaChannelSummary, ArenaImage } from '@arena-sites/arena';
import {
  INDEX_VIEW_MODES,
  channelMediaSources,
  formatRelativeDate,
  paletteToneForSlug,
  toSafeHttpUrl,
  type IndexViewMode,
} from '@arena-sites/templates';

const STORAGE_KEY = 'arena-sites-index-view';
const VALID_VIEWS = new Set<IndexViewMode>(['mosaic', 'bento', 'poster', 'stack']);

function formatCounts(channel: ArenaChannelSummary): string | null {
  if (
    typeof channel.blockCount === 'number' &&
    typeof channel.connectedChannelCount === 'number' &&
    channel.connectedChannelCount > 0
  ) {
    return `${channel.blockCount} blocks · ${channel.connectedChannelCount} ch`;
  }
  if (channel.totalBlocks !== null) {
    return `${channel.totalBlocks} ${channel.totalBlocks === 1 ? 'entry' : 'entries'}`;
  }
  return null;
}

function DirectoryCard({
  channel,
  index,
  linkToSource,
  channelBaseHref,
  enableLivePreviews,
  previewUrlBase,
  enqueuePreview,
  nowMs,
}: {
  channel: ArenaChannelSummary;
  index: number;
  linkToSource: boolean;
  channelBaseHref: string;
  enableLivePreviews: boolean;
  previewUrlBase: string;
  enqueuePreview: (slug: string, onImages: (images: ArenaImage[]) => void) => () => void;
  nowMs: number | null;
}) {
  const cardRef = useRef<HTMLAnchorElement | HTMLDivElement | null>(null);
  const [lazyImages, setLazyImages] = useState<ArenaImage[] | null>(null);
  const requestedRef = useRef(false);

  const hasInitialPreview = channel.previewImages !== undefined;

  useEffect(() => {
    if (!enableLivePreviews || hasInitialPreview || requestedRef.current) return;
    if (channel.visibility === 'private') return;
    const node = cardRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;

    let cancelQueued: (() => void) | null = null;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        if (requestedRef.current) return;
        requestedRef.current = true;
        cancelQueued = enqueuePreview(channel.slug, (images) => {
          setLazyImages(images);
        });
      },
      { rootMargin: '400px' },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      cancelQueued?.();
    };
  }, [channel.slug, channel.visibility, enableLivePreviews, enqueuePreview, previewUrlBase, hasInitialPreview]);

  const effectiveChannel: ArenaChannelSummary =
    lazyImages !== null ? { ...channel, previewImages: lazyImages } : channel;
  const media = channelMediaSources(effectiveChannel);
  const tone = paletteToneForSlug(channel.slug);
  const countsLabel = formatCounts(channel);
  const updated = nowMs !== null ? formatRelativeDate(channel.rawUpdatedAt, nowMs) : null;
  const cardHref = linkToSource
    ? toSafeHttpUrl(channel.url)
    : `${channelBaseHref.replace(/\/+$/, '')}/${encodeURIComponent(channel.slug)}`;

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
                <img
                  key={src}
                  src={src}
                  alt=""
                  className={`dir-stack-img dir-stack-${i}`}
                  loading="lazy"
                />
              ))}
            </div>
          </>
        )}
        <div className="dir-poster" aria-hidden={media.length > 0}>
          <span className="dir-poster-index">
            {String(index + 1).padStart(2, '0')} /{' '}
            {channel.visibility === 'private'
              ? 'PRIVATE'
              : channel.visibility === 'closed'
                ? 'CLOSED'
                : 'INDEX'}
          </span>
          <strong className="dir-poster-title">{channel.title}</strong>
          <span className="dir-poster-foot">
            {countsLabel ?? 'Are.na'} <b>✺</b>
          </span>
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
        <span className="index-card-cta">
          {linkToSource ? 'View on Are.na ↗' : 'Open collection ↗'}
        </span>
      </div>
    </>
  );

  if (!cardHref) {
    return (
      <div
        ref={(el) => {
          cardRef.current = el;
        }}
        className={`index-card dir-card${index === 0 ? ' is-featured' : ''}`}
      >
        {inner}
      </div>
    );
  }

  return (
    <a
      ref={(el) => {
        cardRef.current = el;
      }}
      className={`index-card dir-card${index === 0 ? ' is-featured' : ''}`}
      href={cardHref}
      target={linkToSource ? '_blank' : undefined}
      rel={linkToSource ? 'noopener noreferrer ugc nofollow' : undefined}
    >
      {inner}
    </a>
  );
}

export function InteractiveChannelDirectory({
  channels,
  defaultView = 'mosaic',
  linkToSource = false,
  channelBaseHref = '/c',
  enableLivePreviews = false,
  previewUrlBase = '/api/channel-preview',
}: {
  channels: ArenaChannelSummary[];
  defaultView?: IndexViewMode;
  linkToSource?: boolean;
  channelBaseHref?: string;
  enableLivePreviews?: boolean;
  previewUrlBase?: string;
}) {
  const [view, setView] = useState<IndexViewMode>(defaultView);
  const [nowMs, setNowMs] = useState<number | null>(null);
  const tabRefs = useRef<Partial<Record<IndexViewMode, HTMLButtonElement | null>>>({});
  const queueRef = useRef<
    Array<{ slug: string; onImages: (images: ArenaImage[]) => void; cancelled: boolean; retried: boolean }>
  >([]);
  const activeCountRef = useRef(0);
  const normalizedBase = previewUrlBase.replace(/\/+$/, '');

  const pumpQueueRef = useRef<() => void>(() => {});
  const pumpQueue = useCallback(() => {
    while (activeCountRef.current < 2 && queueRef.current.length > 0) {
      const task = queueRef.current.shift()!;
      if (task.cancelled) continue;
      activeCountRef.current += 1;
      fetch(`${normalizedBase}/${encodeURIComponent(task.slug)}`)
        .then(async (res) => {
          if (res.status === 429 && !task.retried && !task.cancelled) {
            const retrySec = Number(res.headers.get('Retry-After')) || 10;
            task.retried = true;
            setTimeout(() => {
              if (!task.cancelled) {
                queueRef.current.push(task);
                pumpQueueRef.current();
              }
            }, Math.min(30, Math.max(2, retrySec)) * 1000);
            return;
          }
          if (!res.ok) return;
          const payload = (await res.json()) as { images?: ArenaImage[] };
          if (!task.cancelled && Array.isArray(payload.images)) {
            task.onImages(payload.images);
          }
        })
        .catch(() => {
          // Keep typographic poster fallback on network errors.
        })
        .finally(() => {
          activeCountRef.current = Math.max(0, activeCountRef.current - 1);
          pumpQueueRef.current();
        });
    }
  }, [normalizedBase]);
  pumpQueueRef.current = pumpQueue;

  const enqueuePreview = useCallback(
    (slug: string, onImages: (images: ArenaImage[]) => void) => {
      const task = { slug, onImages, cancelled: false, retried: false };
      queueRef.current.push(task);
      pumpQueueRef.current();
      return () => {
        task.cancelled = true;
      };
    },
    [],
  );

  useEffect(() => {
    setNowMs(Date.now());
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY) as IndexViewMode | null;
      if (saved && VALID_VIEWS.has(saved)) {
        setView(saved);
      }
    } catch {
      // Ignore storage errors in private browsing.
    }
  }, []);

  function selectView(next: IndexViewMode) {
    setView(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Still updates live state for this session.
    }
  }

  function handleViewKeyDown(event: KeyboardEvent<HTMLButtonElement>, currentIndex: number) {
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % INDEX_VIEW_MODES.length;
    else if (event.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + INDEX_VIEW_MODES.length) % INDEX_VIEW_MODES.length;
    } else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = INDEX_VIEW_MODES.length - 1;
    if (nextIndex === null) return;
    event.preventDefault();
    const nextView = INDEX_VIEW_MODES[nextIndex]!.id;
    selectView(nextView);
    tabRefs.current[nextView]?.focus();
  }

  if (channels.length === 0) {
    return <p className="archive-empty">No matching channels are available to display.</p>;
  }

  return (
    <div className="dir-wrapper">
      <div className="dir-toolbar">
        <span className="dir-toolbar-label">VIEW</span>
        <div className="dir-view-toggle" role="tablist" aria-label="Directory layout style">
          {INDEX_VIEW_MODES.map((option, index) => (
            <button
              key={option.id}
              ref={(el) => {
                tabRefs.current[option.id] = el;
              }}
              id={`dir-view-tab-${option.id}`}
              type="button"
              role="tab"
              aria-selected={view === option.id}
              aria-controls="dir-view-panel"
              tabIndex={view === option.id ? 0 : -1}
              title={option.description}
              className={view === option.id ? 'is-active' : undefined}
              onClick={() => selectView(option.id)}
              onKeyDown={(event) => handleViewKeyDown(event, index)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <section
        id="dir-view-panel"
        role="tabpanel"
        aria-labelledby={`dir-view-tab-${view}`}
        className="index-grid"
        data-index-view={view}
      >
        {channels.map((channel, index) => (
          <DirectoryCard
            key={channel.slug}
            channel={channel}
            index={index}
            linkToSource={linkToSource}
            channelBaseHref={channelBaseHref}
            enableLivePreviews={enableLivePreviews}
            previewUrlBase={normalizedBase}
            enqueuePreview={enqueuePreview}
            nowMs={nowMs}
          />
        ))}
      </section>
    </div>
  );
}

import { ArchiveGridTemplate } from '@arena-sites/templates';
import type { ArenaSnapshot } from '@arena-sites/arena';
import {
  LANDING_PREVIEW_CHANNEL_SLUG,
  LANDING_PREVIEW_CHANNEL_URL,
} from '@/lib/landing-preview';

function previewHostLabel(snapshot: ArenaSnapshot | null): string {
  const slug = snapshot?.channel.slug ?? LANDING_PREVIEW_CHANNEL_SLUG;
  return `are.na/channel/${slug}`;
}

export function LandingChannelPreview({ snapshot }: { snapshot: ArenaSnapshot | null }) {
  const title = snapshot?.channel.title ?? 'Spheres.Sphered';
  const channelUrl = snapshot?.channel.url ?? LANDING_PREVIEW_CHANNEL_URL;

  return (
    <div className="hero-visual">
      <div className="visual-label">
        <span>EXAMPLE SITE</span>
        <span>{title}</span>
      </div>
      <div className="browser-frame">
        <div className="browser-top">
          <span className="browser-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <a href={channelUrl} target="_blank" rel="noopener noreferrer ugc nofollow">
            {previewHostLabel(snapshot)}
          </a>
          <a href={channelUrl} target="_blank" rel="noopener noreferrer ugc nofollow" aria-label={`Open ${title} on Are.na`}>
            ↗
          </a>
        </div>
        {snapshot ? (
          <div className="browser-preview-viewport">
            <div className="browser-preview-scale">
              <ArchiveGridTemplate channel={snapshot.channel} page={snapshot.page} embedded />
            </div>
          </div>
        ) : (
          <div className="browser-preview-fallback">
            <p className="eyebrow">Example site</p>
            <p>
              This preview could not load from Are.na right now. The rest of the page still works, and you can open the
              channel directly.
            </p>
            <a className="text-link" href={channelUrl} target="_blank" rel="noopener noreferrer ugc nofollow">
              View {title} on Are.na <span aria-hidden="true">↗</span>
            </a>
          </div>
        )}
      </div>
      <div className="visual-bottom">
        <span>LIVE ARE.NA CHANNEL, RENDERED AS A SITE</span>
        <a href={channelUrl} target="_blank" rel="noopener noreferrer ugc nofollow">
          VIEW ON ARE.NA ↗
        </a>
      </div>
    </div>
  );
}

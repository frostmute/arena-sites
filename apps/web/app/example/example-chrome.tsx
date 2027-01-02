import Link from 'next/link';
import { EXAMPLE_CHANNEL_URL } from '@/lib/landing-preview';
import { ThemeToggle } from '../theme-toggle';

export function ExampleChrome({
  channelTitle,
  channelUrl = EXAMPLE_CHANNEL_URL,
}: {
  channelTitle: string;
  channelUrl?: string;
}) {
  return (
    <div className="preview-bar">
      <Link href="/">← Back to Are.na-Sites</Link>
      <span>EXAMPLE SITE · {channelTitle}</span>
      <span className="preview-bar-actions">
        <a href={channelUrl} target="_blank" rel="noopener noreferrer ugc nofollow">
          VIEW ON ARE.NA ↗
        </a>
        <ThemeToggle />
        <Link href="/create">CREATE A DRAFT ↗</Link>
      </span>
    </div>
  );
}

export function ExampleUnavailable({ channelUrl = EXAMPLE_CHANNEL_URL }: { channelUrl?: string }) {
  return (
    <main className="app-shell narrow">
      <p className="eyebrow">EXAMPLE SITE</p>
      <h1>
        Example <em>unavailable.</em>
      </h1>
      <p className="lede">
        This example channel could not be loaded from Are.na right now. You can still open the source collection, or
        come back in a few minutes.
      </p>
      <p>
        <a className="text-link" href={channelUrl} target="_blank" rel="noopener noreferrer ugc nofollow">
          View Spheres.Sphered on Are.na <span aria-hidden="true">↗</span>
        </a>
      </p>
    </main>
  );
}

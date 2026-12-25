import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteHeader } from '../../site-header';

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function PreviewSitePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  return (
    <>
      <SiteHeader />
      <main className="app-shell narrow">
        <Link href="/" className="back-link">← Home</Link>
        <h1>Preview route moved</h1>
        <p className="lede">
          Previews now render from stored draft snapshots instead of live Are.na fetches. Create a draft for <code>{slug}</code> to view it.
        </p>
        <Link className="button primary" href={`/create?channel=${encodeURIComponent(slug)}`}>Create draft</Link>
      </main>
    </>
  );
}
